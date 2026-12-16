import hashlib
import secrets
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.security import get_password_hash, validate_password_strength, rate_limiter
from backend.app.core.audit import log_audit_event
from backend.app.models.user import User
from backend.app.models.invite_code import InviteCode
from backend.app.models.settings import SystemSetting
from backend.app.schemas.user import (
    UserResponse,
    UserCreate,
    UserStatusUpdate,
    UserRoleUpdate,
    AdminPasswordReset,
    InviteCodeCreate,
    InviteCodeResponse,
)
from backend.app.models.organization import Organization
from backend.app.services.seed_data import clear_organization_data, seed_database
from backend.app.api.deps import require_admin_only

router = APIRouter(prefix="/admin", tags=["Settings & Administration"])

VALID_ROLES = {"administrator", "kitchen_manager", "store_operator"}
VALID_STATUSES = {"active", "disabled", "rejected", "pending"}
# Role -> short tag shown in the invite code, e.g. KIQ-STAFF-1A2B3C4D-...
INVITE_ROLES = {"administrator": "ADMIN", "kitchen_manager": "MANAGER", "store_operator": "STAFF"}

# ---------------------------------------------------------------------------
# 1. USER MANAGEMENT (Administrator Only)
# ---------------------------------------------------------------------------

@router.get("/users", response_model=List[UserResponse])
def get_users(
    status_filter: Optional[str] = Query(None, alias="status"),
    role_filter: Optional[str] = Query(None, alias="role"),
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """
    List registered institutional users with status, role, and search filters.
    """
    query = db.query(User)

    if isinstance(status_filter, str) and status_filter.lower() != "all":
        query = query.filter(User.status == status_filter.lower())

    if isinstance(role_filter, str) and role_filter.lower() != "all":
        r = role_filter.lower()
        if r == "admin":
            r = "administrator"
        elif r in ("store_staff", "staff"):
            r = "store_operator"
        query = query.filter(User.role == r)

    if search:
        s = f"%{search.strip().lower()}%"
        query = query.filter(User.name.ilike(s) | User.email.ilike(s))

    users = query.order_by(User.created_at.desc()).all()
    return users

@router.post("/users", response_model=UserResponse)
def create_user(
    user_in: UserCreate,
    request: Request = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """
    Admin-provisioned user creation with immediate activation.
    """
    email_clean = user_in.email.strip().lower()
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(status_code=400, detail="A user with this email address already exists.")

    is_strong, err_msg = validate_password_strength(user_in.password)
    if not is_strong:
        raise HTTPException(status_code=400, detail=err_msg)

    role = user_in.role if user_in.role in VALID_ROLES else "store_operator"

    user = User(
        email=email_clean,
        name=user_in.name.strip(),
        role=role,
        requested_role=role,
        password_hash=get_password_hash(user_in.password),
        status="active" if user_in.is_active else "disabled",
        approved_by=current_user.id,
        approved_at=datetime.utcnow()
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_audit_event(
        db=db,
        event_type="admin_created_user",
        user_id=user.id,
        actor_email=current_user.email,
        request=request,
        details=f"Admin created user '{email_clean}' with role '{role}'"
    )

    return user

@router.put("/users/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: int,
    req: UserStatusUpdate,
    request: Request = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """
    Approve, reject, disable, or enable a user:
    - Approving pending accounts can also specify or modify their assigned role.
    - Protection rules: An admin cannot disable or reject themselves, nor disable the last remaining administrator.
    """
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")

    new_status = req.status.strip().lower()
    if new_status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status '{new_status}'. Allowed: {VALID_STATUSES}")

    # Self-protection safeguard
    if target.id == current_user.id and new_status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot disable, reject, or deactivate your own administrator account."
        )

    # Last remaining active administrator safeguard
    if target.role == "administrator" and target.status == "active" and new_status != "active":
        other_admins = db.query(User).filter(
            User.role == "administrator",
            User.status == "active",
            User.id != target.id
        ).count()
        if other_admins == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Action denied: Cannot disable or deactivate the last remaining active administrator."
            )

    old_status = target.status
    target.status = new_status

    # Role assignment when approving
    assigned_role_note = ""
    if new_status == "active":
        if req.role and req.role in VALID_ROLES:
            target.role = req.role
            assigned_role_note = f" with role '{req.role}'"
        elif target.requested_role and target.requested_role in VALID_ROLES:
            target.role = target.requested_role

        target.approved_by = current_user.id
        target.approved_at = datetime.utcnow()

    db.commit()
    db.refresh(target)

    # Audit logging
    if old_status == "pending" and new_status == "active":
        event = "approval"
    elif old_status == "pending" and new_status == "rejected":
        event = "rejection"
    elif new_status == "disabled":
        event = "user_disabled"
    elif new_status == "active":
        event = "user_enabled"
    else:
        event = "status_change"

    log_audit_event(
        db=db,
        event_type=event,
        user_id=target.id,
        actor_email=current_user.email,
        request=request,
        details=f"Admin {current_user.email} changed status of '{target.email}' from '{old_status}' to '{new_status}'{assigned_role_note}"
    )

    return target

@router.put("/users/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    req: UserRoleUpdate,
    request: Request = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """
    Change a user's operational role.
    Safeguards: An admin cannot demote themselves or demote the last remaining administrator.
    """
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")

    new_role = req.role.strip().lower()
    if new_role == "admin":
        new_role = "administrator"
    elif new_role in ("store_staff", "staff"):
        new_role = "store_operator"

    if new_role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role '{new_role}'. Allowed: {VALID_ROLES}")

    if target.role == new_role:
        return target

    # Self-demotion protection
    if target.id == current_user.id and new_role != "administrator":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot demote yourself from the administrator role."
        )

    # Last remaining active administrator safeguard
    if target.role == "administrator" and new_role != "administrator":
        other_admins = db.query(User).filter(
            User.role == "administrator",
            User.status == "active",
            User.id != target.id
        ).count()
        if other_admins == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Action denied: Cannot demote the last remaining active administrator."
            )

    old_role = target.role
    target.role = new_role
    db.commit()
    db.refresh(target)

    log_audit_event(
        db=db,
        event_type="role_change",
        user_id=target.id,
        actor_email=current_user.email,
        request=request,
        details=f"Admin {current_user.email} changed role of '{target.email}' from '{old_role}' to '{new_role}'"
    )

    return target

@router.post("/users/{user_id}/reset-password")
def admin_reset_password(
    user_id: int,
    req: Optional[AdminPasswordReset] = None,
    request: Request = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """
    Admin-initiated password reset:
    Sets password and forces 'must_change_password=True' on next login.
    """
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")

    if req and req.new_password and req.new_password.strip():
        temp_password = req.new_password.strip()
        is_strong, err_msg = validate_password_strength(temp_password)
        if not is_strong:
            raise HTTPException(status_code=400, detail=err_msg)
    else:
        # Generate a secure 12-char temporary password meeting all complexity rules
        raw_token = secrets.token_urlsafe(9)
        temp_password = f"Temp!{raw_token}9A"

    target.password_hash = get_password_hash(temp_password)
    target.must_change_password = bool(req.force_change) if req is not None else True
    target.failed_attempts = 0
    target.locked_until = None
    db.commit()

    rate_limiter.reset(target.email)

    log_audit_event(
        db=db,
        event_type="admin_password_reset",
        user_id=target.id,
        actor_email=current_user.email,
        request=request,
        details=f"Admin {current_user.email} reset password for '{target.email}' (force_change={target.must_change_password})"
    )

    return {
        "status": "success",
        "message": f"Password reset for {target.email}. Temporary credentials issued.",
        "temporary_password": temp_password,
        "must_change_password": target.must_change_password
    }

# ---------------------------------------------------------------------------
# 2. INVITE CODES (Administrator Only)
# ---------------------------------------------------------------------------

@router.post("/invites", response_model=InviteCodeResponse)
def create_invite_code(
    req: InviteCodeCreate,
    request: Request = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """
    Generate a single-use administrator invite code with expiry.
    The plain code is shown once in the response. Only its cryptographic SHA-256 hash is saved.
    """
    role = (req.role or "").strip().lower()
    if role not in INVITE_ROLES:
        raise HTTPException(status_code=400, detail=f"Role must be one of: {', '.join(INVITE_ROLES)}.")
    raw_code = f"KIQ-{INVITE_ROLES[role]}-{secrets.token_hex(4).upper()}-{secrets.token_hex(4).upper()}"
    code_hash = hashlib.sha256(raw_code.encode("utf-8")).hexdigest()
    expires_at = datetime.utcnow() + timedelta(days=min(30, max(1, req.expires_in_days)))

    invite = InviteCode(
        code_hash=code_hash,
        role=role,
        created_by=current_user.id,
        expires_at=expires_at,
        created_at=datetime.utcnow()
    )
    db.add(invite)
    db.commit()
    db.refresh(invite)

    log_audit_event(
        db=db,
        event_type="invite_created",
        user_id=current_user.id,
        actor_email=current_user.email,
        request=request,
        details=f"Admin {current_user.email} generated {role} invite code #{invite.id} (expires {expires_at.date()})"
    )

    return InviteCodeResponse(
        id=invite.id,
        code=raw_code,
        role=invite.role,
        created_by=invite.created_by,
        creator_email=current_user.email,
        expires_at=invite.expires_at,
        used_by=None,
        used_at=None,
        created_at=invite.created_at,
        is_expired=False,
        is_used=False
    )

@router.get("/invites", response_model=List[InviteCodeResponse])
def get_invite_codes(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """
    List all generated invite codes with active, redeemed, and expired status.
    """
    invites = db.query(InviteCode).order_by(InviteCode.created_at.desc()).all()
    now = datetime.utcnow()
    results = []

    # Map user emails for display
    user_ids = {inv.created_by for inv in invites if inv.created_by} | {inv.used_by for inv in invites if inv.used_by}
    users_map = {u.id: u.email for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}

    for inv in invites:
        is_used = inv.used_by is not None
        is_expired = inv.expires_at < now and not is_used

        results.append(InviteCodeResponse(
            id=inv.id,
            code=None,  # Never expose hashed code
            role=inv.role,
            created_by=inv.created_by,
            creator_email=users_map.get(inv.created_by),
            expires_at=inv.expires_at,
            used_by=inv.used_by,
            user_email=users_map.get(inv.used_by),
            used_at=inv.used_at,
            created_at=inv.created_at,
            is_expired=is_expired,
            is_used=is_used
        ))
    return results

@router.delete("/invites/{invite_id}")
def revoke_invite_code(
    invite_id: int,
    request: Request = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """
    Revoke an unredeemed invite code before it expires.
    """
    invite = db.query(InviteCode).filter(InviteCode.id == invite_id).first()
    if not invite:
        raise HTTPException(status_code=404, detail="Invite code not found.")

    if invite.used_by:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot revoke an invite code that has already been redeemed."
        )

    db.delete(invite)
    db.commit()

    log_audit_event(
        db=db,
        event_type="invite_revoked",
        user_id=current_user.id,
        actor_email=current_user.email,
        request=request,
        details=f"Admin {current_user.email} revoked invite code #{invite_id}"
    )

    return {"status": "success", "message": "Invite code revoked successfully."}

# ---------------------------------------------------------------------------
# 3. SETTINGS & SYSTEM BENCHMARKS
# ---------------------------------------------------------------------------

@router.get("/settings")
def get_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    settings_records = db.query(SystemSetting).all()
    sensitive_substrings = ["key", "secret", "token", "password", "credential"]
    output = {}
    for s in settings_records:
        if any(sub in s.setting_key.lower() for sub in sensitive_substrings):
            output[s.setting_key] = "••••••••"
        else:
            output[s.setting_key] = s.setting_value
    return output

@router.put("/settings")
def update_settings(
    settings_dict: Dict[str, str],
    request: Request = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    for key, val in settings_dict.items():
        existing = db.query(SystemSetting).filter(SystemSetting.setting_key == key).first()
        if existing:
            existing.setting_value = str(val)
        else:
            db.add(SystemSetting(setting_key=key, setting_value=str(val)))
    db.commit()

    log_audit_event(
        db=db,
        event_type="settings_updated",
        user_id=current_user.id,
        actor_email=current_user.email,
        request=request,
        details=f"Admin {current_user.email} updated system settings keys: {list(settings_dict.keys())}"
    )

    return {"message": "Settings updated successfully"}

@router.post("/reset-demo-data")
def reset_demo_data(
    request: Request = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_only)
):
    """Admin-only, demo organization only: wipe this organization's data and reload the demo kitchen."""
    organization = db.get(Organization, current_user.organization_id)
    if organization is None or not organization.is_demo:
        raise HTTPException(status_code=403, detail="Only the demo kitchen can be reset.")
    admin_email, admin_id = current_user.email, current_user.id
    try:
        clear_organization_data(db, organization.id)
        seed_database(db, organization)  # recreates the demo logins, so the caller signs in again
        log_audit_event(
            db=db,
            event_type="demo_reset",
            user_id=admin_id,
            actor_email=admin_email,
            request=request,
            details=f"Admin {admin_email} reset the demo kitchen"
        )
        return {
            "success": True,
            "message": "Demo data successfully re-seeded to the demo kitchen with 60+ items, batches, menus, and 180-day history."
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to reset the demo kitchen: {str(e)}")
