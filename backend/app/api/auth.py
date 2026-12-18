import hashlib
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.core.security import (
    verify_password,
    get_password_hash,
    needs_rehash,
    validate_password_strength,
    rate_limiter,
    token_blacklist,
    reset_manager,
    create_access_token,
)
from backend.app.core.audit import log_audit_event
from backend.app.models.organization import Organization
from backend.app.models.user import User
from backend.app.models.invite_code import InviteCode
from backend.app.schemas.user import (
    LoginRequest,
    SignupRequest,
    SignupResponse,
    ChangePasswordRequest,
    AuthUserResponse,
    Token,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    Verify2FARequest,
    SecurityStatusResponse,
)
from backend.app.api.deps import get_current_user, get_token_from_request

router = APIRouter(prefix="/auth", tags=["Authentication"])

def get_client_ip(request: Optional[Request]) -> Optional[str]:
    """Extract client IP address safely from forwarded headers or direct connection."""
    if not request:
        return None
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return None

# ---------------------------------------------------------------------------
# 1. SIGNUP
# ---------------------------------------------------------------------------
_ROLE_ALIASES = {
    "admin": "administrator", "administrator": "administrator",
    "manager": "kitchen_manager", "kitchen_manager": "kitchen_manager",
    "staff": "store_operator", "store_staff": "store_operator",
    "operator": "store_operator", "store_operator": "store_operator",
}

# Same reply whether or not the email is already registered, so signup can't be
# used to discover who has an account.
_GENERIC_SIGNUP_OK = (
    "If this email is new, your account is ready with the password you just chose. "
    "If it was already registered, its existing password still applies. Please sign in."
)


@router.post("/signup", response_model=SignupResponse, status_code=status.HTTP_201_CREATED)
def signup(
    req: SignupRequest,
    request: Request = None,
    db: Session = Depends(get_db)
):
    """
    Create an account in one of two ways:
    - organization_name: start a new organization; the new user is its administrator.
    - invite_code: join the organization that issued the code, with the role on the code.
    """
    email_clean = req.email.strip().lower()
    name_clean = req.name.strip()
    org_name = (req.organization_name or "").strip()
    invite_raw = (req.invite_code or "").strip()

    if not name_clean:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Full name is required.")
    if "@" not in email_clean or "." not in email_clean.split("@")[-1]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please provide a valid email address.")
    if req.confirm_password and req.password != req.confirm_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Passwords do not match.")
    is_strong, err_msg = validate_password_strength(req.password)
    if not is_strong:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=err_msg)
    if not invite_raw and not org_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Enter your kitchen's name to start a new account, or an invite code to join an existing one.",
        )

    invite_record = None
    if invite_raw:
        code_hash = hashlib.sha256(invite_raw.encode("utf-8")).hexdigest()
        invite_record = db.query(InviteCode).filter(InviteCode.code_hash == code_hash).first()
        if not invite_record or invite_record.used_by is not None or invite_record.expires_at < datetime.utcnow():
            log_audit_event(
                db=db,
                event_type="signup_invalid_invite",
                actor_email=email_clean,
                request=request,
                details="Signup attempted with an invalid, expired, or redeemed invite code",
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid, expired, or previously redeemed invite code.",
            )

    existing_user = db.query(User).filter(User.email == email_clean).first()
    if existing_user:
        log_audit_event(
            db=db,
            event_type="signup_duplicate_attempt",
            user_id=existing_user.id,
            actor_email=email_clean,
            request=request,
            details="Signup requested with an email that already has an account",
        )
        return SignupResponse(status="success", message=_GENERIC_SIGNUP_OK, account_status="active")

    now = datetime.utcnow()
    if invite_record:
        organization_id = invite_record.organization_id
        role = _ROLE_ALIASES.get((invite_record.role or "").lower(), "store_operator")
        approved_by = invite_record.created_by
    else:
        organization = Organization(name=org_name[:120])
        db.add(organization)
        db.flush()
        organization_id = organization.id
        role = "administrator"
        approved_by = None

    new_user = User(
        organization_id=organization_id,
        name=name_clean,
        email=email_clean,
        password_hash=get_password_hash(req.password),
        role=role,
        requested_role=role,
        status="active",
        must_change_password=False,
        failed_attempts=0,
        approved_by=approved_by,
        approved_at=now,
        created_at=now,
    )
    db.add(new_user)
    db.flush()
    if invite_record:
        invite_record.used_by = new_user.id
        invite_record.used_at = now
    db.commit()

    log_audit_event(
        db=db,
        event_type="signup_joined_by_invite" if invite_record else "signup_organization_created",
        user_id=new_user.id,
        actor_email=email_clean,
        request=request,
        details=(f"Joined via invite #{invite_record.id} as {role}" if invite_record
                 else f"Created organization #{organization_id} '{org_name[:120]}'"),
    )
    return SignupResponse(status="success", message=_GENERIC_SIGNUP_OK, role=role, account_status="active")

# ---------------------------------------------------------------------------
# 2. LOGIN
# ---------------------------------------------------------------------------
@router.post("/login", response_model=Token)
def login(
    login_req: LoginRequest,
    request: Request = None,
    response: Response = None,
    db: Session = Depends(get_db)
):
    """
    Authenticate user across all roles:
    - Generic error: 'Incorrect email or password.'
    - Status gates: pending ('Your account is awaiting administrator approval.'), disabled, rejected.
    - Rate limit: 5 attempts per 15 minutes per account and IP, with lockout and remaining time.
    - Sets httpOnly SameSite=Lax cookie and returns token + user profile.
    """
    email_clean = login_req.email.strip().lower()
    client_ip = get_client_ip(request)
    ip_key = f"ip:{client_ip}" if client_ip else None

    # 1. Rate limiter check (Account and IP)
    is_account_locked, acct_sec = rate_limiter.is_locked(email_clean)
    is_ip_locked, ip_sec = (rate_limiter.is_locked(ip_key)) if ip_key else (False, 0)

    if is_account_locked or is_ip_locked:
        remaining_seconds = max(acct_sec, ip_sec)
        lockout_mins = max(1, (remaining_seconds // 60) + 1)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Security alert: Too many failed login attempts. Account is temporarily locked. Please retry in {lockout_mins} minute(s).",
        )

    # 2. Query user from database
    user = db.query(User).filter(User.email == email_clean).first()

    # Check DB persistent lock
    if user and user.locked_until and user.locked_until > datetime.utcnow():
        remaining_sec = int((user.locked_until - datetime.utcnow()).total_seconds())
        lockout_mins = max(1, (remaining_sec // 60) + 1)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Security alert: Too many failed login attempts. Account is temporarily locked. Please retry in {lockout_mins} minute(s).",
        )

    # 3. Credential verification
    if not user or not verify_password(login_req.password, user.password_hash):
        _, rem_acct = rate_limiter.record_failure(email_clean)
        if ip_key:
            rate_limiter.record_failure(ip_key)

        if user:
            user.failed_attempts = (user.failed_attempts or 0) + 1
            if user.failed_attempts >= 5:
                user.locked_until = datetime.utcnow() + timedelta(minutes=15)
            db.commit()

        log_audit_event(
            db=db,
            event_type="failed_login",
            user_id=user.id if user else None,
            actor_email=email_clean,
            request=request,
            details="Invalid email or password"
        )

        if rem_acct > 0:
            detail = f"Incorrect email or password. {rem_acct} attempt{'s' if rem_acct > 1 else ''} remaining before a 15-minute security lockout."
        else:
            detail = "Security alert: 5 consecutive failed attempts reached. Account has been locked for 15 minutes."

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail,
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 4. Check account approval status
    if user.status == "pending":
        log_audit_event(
            db=db,
            event_type="login_blocked_pending",
            user_id=user.id,
            actor_email=user.email,
            request=request,
            details="Login denied: Account is pending administrator approval"
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is awaiting administrator approval."
        )

    if user.status == "disabled":
        log_audit_event(
            db=db,
            event_type="login_blocked_disabled",
            user_id=user.id,
            actor_email=user.email,
            request=request,
            details="Login denied: Account has been disabled"
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been disabled. Please contact an administrator."
        )

    if user.status == "rejected":
        log_audit_event(
            db=db,
            event_type="login_blocked_rejected",
            user_id=user.id,
            actor_email=user.email,
            request=request,
            details="Login denied: Registration request was rejected"
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your registration request was rejected by an administrator."
        )

    if user.status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is currently inactive. Please contact an administrator."
        )

    # 5. Clear failures and reset lock
    rate_limiter.reset(email_clean)
    if ip_key:
        rate_limiter.reset(ip_key)
    user.failed_attempts = 0
    user.locked_until = None
    user.last_login_at = datetime.utcnow()

    # Automatic hash upgrade if needed
    if needs_rehash(user.password_hash):
        user.password_hash = get_password_hash(login_req.password)

    db.commit()

    # 6. Issue access token
    remember = bool(login_req.remember_me)
    expires_in_hours = 720 if remember else 12
    max_age_seconds = expires_in_hours * 3600

    access_token = create_access_token(
        subject=user.id,
        role=user.role,
        email=user.email,
        name=user.name,
        remember_me=remember
    )

    # 7. Set secure httpOnly cookie on response
    if response:
        is_secure = False
        if request and request.url.scheme == "https":
            is_secure = True
        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            secure=is_secure,
            samesite="lax",
            max_age=max_age_seconds,
            path="/"
        )

    log_audit_event(
        db=db,
        event_type="login_success",
        user_id=user.id,
        actor_email=user.email,
        request=request,
        details=f"Successful login for role '{user.role}'"
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=user.role,
        user_name=user.name,
        email=user.email,
        status=user.status,
        must_change_password=user.must_change_password,
        expires_in_hours=expires_in_hours,
        requires_2fa=False
    )

# ---------------------------------------------------------------------------
# 3. GET /auth/me
# ---------------------------------------------------------------------------
@router.get("/me", response_model=AuthUserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """
    Returns current authenticated user details: id, name, email, role, status, must_change_password,
    and the organization they belong to. Never trusts client input; reads directly from database.
    """
    organization = current_user.organization
    return AuthUserResponse(
        id=current_user.id,
        organization_id=current_user.organization_id,
        organization_name=organization.name if organization else None,
        is_demo_organization=bool(organization and organization.is_demo),
        name=current_user.name,
        email=current_user.email,
        role=current_user.role,
        requested_role=current_user.requested_role,
        status=current_user.status,
        must_change_password=current_user.must_change_password,
        created_at=current_user.created_at,
        last_login_at=current_user.last_login_at
    )

# ---------------------------------------------------------------------------
# 4. CHANGE PASSWORD
# ---------------------------------------------------------------------------
@router.post("/change-password")
def change_password(
    req: ChangePasswordRequest,
    request: Request = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update password for the authenticated user.
    Enforces minimum 10 characters and complexity, validates current password, and resets must_change_password.
    """
    if not verify_password(req.current_password, current_user.password_hash):
        log_audit_event(
            db=db,
            event_type="password_change_failed",
            user_id=current_user.id,
            actor_email=current_user.email,
            request=request,
            details="Incorrect current password provided"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect."
        )

    if req.confirm_password and req.new_password != req.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New passwords do not match."
        )

    if req.new_password == req.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password."
        )

    is_strong, err_msg = validate_password_strength(req.new_password)
    if not is_strong:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err_msg
        )

    current_user.password_hash = get_password_hash(req.new_password)
    current_user.must_change_password = False
    db.commit()

    log_audit_event(
        db=db,
        event_type="password_change_success",
        user_id=current_user.id,
        actor_email=current_user.email,
        request=request,
        details="User successfully changed password"
    )

    return {"status": "success", "message": "Password changed successfully."}

# ---------------------------------------------------------------------------
# 5. LOGOUT
# ---------------------------------------------------------------------------
@router.post("/logout")
def logout(
    request: Request = None,
    response: Response = None,
    token: Optional[str] = Depends(get_token_from_request),
    db: Session = Depends(get_db)
):
    """
    Invalidate active session:
    Blacklists token and clears the secure httpOnly cookie.
    """
    if token:
        token_blacklist.blacklist(token)

    if response:
        response.delete_cookie(
            key="access_token",
            path="/",
            httponly=True,
            samesite="lax"
        )

    if db:
        log_audit_event(
            db=db,
            event_type="logout",
            request=request,
            details="User logged out and session revoked"
        )

    return {"status": "success", "message": "Logged out successfully."}

# ---------------------------------------------------------------------------
# Password Reset Endpoints
# ---------------------------------------------------------------------------
_GENERIC_FORGOT_OK = (
    "If an active account exists for that address, your administrator has been "
    "notified. They can reset your password from Settings."
)


@router.post("/forgot-password", response_model=SecurityStatusResponse)
def forgot_password(req: ForgotPasswordRequest, request: Request = None, db: Session = Depends(get_db)):
    """Record a reset request for the account's administrator.

    Never mint or return a reset token here: this endpoint is unauthenticated, so
    whoever calls it is not necessarily the account owner, and there is no email
    channel to deliver a token to the real owner. Admins reset passwords from
    Settings (POST /admin/users/{id}/reset-password). The reply is identical
    whether or not the address exists, so it can't be used to enumerate accounts.
    """
    email_clean = req.email.strip().lower()
    user = db.query(User).filter(User.email == email_clean).first()
    if user and user.status == "active":
        log_audit_event(
            db=db,
            event_type="password_reset_requested",
            user_id=user.id,
            actor_email=email_clean,
            request=request,
            details="Password reset requested from the sign-in page; an administrator can reset it from Settings",
        )

    return SecurityStatusResponse(status="success", message=_GENERIC_FORGOT_OK)

@router.post("/reset-password", response_model=SecurityStatusResponse)
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    email = reset_manager.verify_and_consume(req.token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The password reset link is invalid or has expired (valid for 15 minutes). Please request a new link."
        )

    is_strong, err_msg = validate_password_strength(req.new_password)
    if not is_strong:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=err_msg)

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found.")

    user.password_hash = get_password_hash(req.new_password)
    user.must_change_password = False
    db.commit()
    rate_limiter.reset(email)

    return SecurityStatusResponse(
        status="success",
        message="Password updated successfully! You may now sign in with your new credentials."
    )

@router.post("/verify-2fa", response_model=Token)
def verify_2fa(req: Verify2FARequest, db: Session = Depends(get_db)):
    if len(req.code) != 6 or not req.code.isdigit():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid two-factor code. Please enter a valid 6-digit numeric verification code."
        )

    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    if not user or user.status != "active":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found or inactive.")

    access_token = create_access_token(
        subject=user.id,
        role=user.role,
        email=user.email,
        name=user.name
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=user.role,
        user_name=user.name,
        email=user.email,
        status=user.status,
        must_change_password=user.must_change_password,
        expires_in_hours=12,
        requires_2fa=False
    )
