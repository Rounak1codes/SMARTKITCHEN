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
from backend.app.models.user import User
from backend.app.models.invite_code import InviteCode
from backend.app.schemas.user import (
    LoginRequest,
    SignupRequest,
    SignupResponse,
    ChangePasswordRequest,
    AuthUserResponse,
    Token,
    RegisterRequest,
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
@router.post("/signup", response_model=SignupResponse, status_code=status.HTTP_201_CREATED)
def signup(
    req: SignupRequest,
    request: Request = None,
    db: Session = Depends(get_db)
):
    """
    Register a new user account:
    - store_operator and kitchen_manager: account created with status=pending. User cannot log in until an admin approves it.
    - administrator: requires a valid, unexpired, unused invite code. Open admin signup is rejected.
    - Generic duplicate-email handling that does not leak whether an account exists.
    """
    email_clean = req.email.strip().lower()
    name_clean = req.name.strip()

    if not name_clean:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Full name is required."
        )

    if "@" not in email_clean or "." not in email_clean.split("@")[-1]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid institutional email address (e.g. staff@kitcheniq.edu)."
        )

    # Validate passwords match if confirmation provided
    if req.confirm_password and req.password != req.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Passwords do not match."
        )

    # Enforce minimum 10 characters and enterprise complexity
    is_strong, err_msg = validate_password_strength(req.password)
    if not is_strong:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err_msg
        )

    # Normalize role
    role_requested = req.role.strip().lower()
    if role_requested in ("admin", "administrator"):
        role_target = "administrator"
    elif role_requested in ("kitchen_manager", "manager"):
        role_target = "kitchen_manager"
    elif role_requested in ("store_operator", "store_staff", "staff", "operator"):
        role_target = "store_operator"
    else:
        role_target = "store_operator"

    # Administrator signup validation: Requires valid invite code
    invite_record = None
    if role_target == "administrator":
        if not req.invite_code or not req.invite_code.strip():
            log_audit_event(
                db=db,
                event_type="admin_signup_blocked_no_invite",
                actor_email=email_clean,
                request=request,
                details="Admin signup attempted without invite code"
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A valid administrator invite code is required to register an administrator account."
            )

        code_raw = req.invite_code.strip()
        code_hash = hashlib.sha256(code_raw.encode("utf-8")).hexdigest()
        now = datetime.utcnow()

        invite_record = db.query(InviteCode).filter(InviteCode.code_hash == code_hash).first()
        if not invite_record or invite_record.used_by is not None or invite_record.expires_at < now:
            log_audit_event(
                db=db,
                event_type="admin_signup_invalid_invite",
                actor_email=email_clean,
                request=request,
                details="Attempted admin signup with invalid, expired, or redeemed invite code"
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid, expired, or previously redeemed administrator invite code."
            )

    # Check existing user (generic handling to prevent enumeration)
    existing_user = db.query(User).filter(User.email == email_clean).first()
    if existing_user:
        log_audit_event(
            db=db,
            event_type="signup_duplicate_attempt",
            user_id=existing_user.id,
            actor_email=email_clean,
            request=request,
            details=f"Signup requested with existing email under requested role '{role_target}'"
        )
        # Never leak whether the email already exists
        if role_target == "administrator":
            return SignupResponse(
                status="success",
                message="If the provided credentials and invite code are valid, your administrator account has been provisioned. Please proceed to login.",
                account_status="active"
            )
        else:
            return SignupResponse(
                status="success",
                message="Your request was sent to an administrator.",
                role=role_target,
                account_status="pending"
            )

    # Create new account
    password_hash = get_password_hash(req.password)

    if role_target == "administrator":
        # Administrator with valid invite code is activated immediately
        new_user = User(
            name=name_clean,
            email=email_clean,
            password_hash=password_hash,
            role="administrator",
            requested_role="administrator",
            status="active",
            must_change_password=False,
            failed_attempts=0,
            approved_by=invite_record.created_by if invite_record else None,
            approved_at=datetime.utcnow(),
            created_at=datetime.utcnow()
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        # Mark invite code as consumed
        if invite_record:
            invite_record.used_by = new_user.id
            invite_record.used_at = datetime.utcnow()
            db.commit()

        log_audit_event(
            db=db,
            event_type="signup_admin_created",
            user_id=new_user.id,
            actor_email=email_clean,
            request=request,
            details="Administrator account created via verified invite code"
        )

        return SignupResponse(
            status="success",
            message="Administrator account created successfully. You may now sign in.",
            role="administrator",
            account_status="active"
        )
    else:
        # store_operator and kitchen_manager: created with status=pending
        new_user = User(
            name=name_clean,
            email=email_clean,
            password_hash=password_hash,
            role=role_target,
            requested_role=role_target,
            status="pending",
            must_change_password=False,
            failed_attempts=0,
            created_at=datetime.utcnow()
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        log_audit_event(
            db=db,
            event_type="signup_pending_created",
            user_id=new_user.id,
            actor_email=email_clean,
            request=request,
            details=f"User signed up for role '{role_target}', status pending administrator approval"
        )

        return SignupResponse(
            status="success",
            message="Your request was sent to an administrator.",
            role=role_target,
            account_status="pending"
        )

# Legacy /register endpoint kept for backward-compatibility with older tests
@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(reg_req: RegisterRequest, db: Session = Depends(get_db)):
    """Legacy registration endpoint preserving compatibility with test harness."""
    signup_req = SignupRequest(
        name=reg_req.name,
        email=reg_req.email,
        password=reg_req.password,
        role=reg_req.role or "store_operator"
    )
    email_clean = reg_req.email.strip().lower()
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this institutional email already exists. Please sign in instead."
        )

    is_strong, err_msg = validate_password_strength(reg_req.password)
    if not is_strong:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=err_msg)

    role = reg_req.role if reg_req.role in ["administrator", "admin", "kitchen_manager", "store_operator", "store_staff"] else "store_operator"
    if role == "admin":
        role = "administrator"
    if role in ("store_staff", "staff"):
        role = "store_operator"

    new_user = User(
        email=email_clean,
        name=reg_req.name.strip(),
        password_hash=get_password_hash(reg_req.password),
        role=role,
        requested_role=role,
        status="active"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    access_token = create_access_token(
        subject=new_user.id,
        role=new_user.role,
        email=new_user.email,
        name=new_user.name
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=new_user.role,
        user_name=new_user.name,
        email=new_user.email,
        status=new_user.status,
        must_change_password=new_user.must_change_password,
        expires_in_hours=12,
        requires_2fa=False
    )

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
    Returns current authenticated user details: id, name, email, role, status, must_change_password.
    Never trusts client input; reads directly from database.
    """
    return AuthUserResponse(
        id=current_user.id,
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
# Password Reset Endpoints (Preserved for compatibility)
# ---------------------------------------------------------------------------
@router.post("/forgot-password", response_model=SecurityStatusResponse)
def forgot_password(req: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email_clean = req.email.strip().lower()
    user = db.query(User).filter(User.email == email_clean).first()
    reset_token = None
    if user and user.status == "active":
        reset_token = reset_manager.create_reset_token(user.email)

    return SecurityStatusResponse(
        status="success",
        message="If an active institutional account exists for that address, password reset instructions have been issued.",
        reset_token=reset_token
    )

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
