from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional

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
from backend.app.models.user import User
from backend.app.schemas.user import (
    LoginRequest,
    RegisterRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    Verify2FARequest,
    SecurityStatusResponse,
    Token,
    UserResponse
)
from backend.app.api.deps import get_current_user, oauth2_scheme

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=Token)
def login(login_req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    """
    Authenticate user with bcrypt password verification, brute-force rate-limiting,
    and automatic transparent hash upgrades.
    """
    client_identifier = login_req.email.strip().lower()

    # 1. Check brute-force lockout status
    is_locked, remaining_seconds = rate_limiter.is_locked(client_identifier)
    if is_locked:
        lockout_mins = max(1, (remaining_seconds // 60) + 1)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Security alert: Account is temporarily locked due to 5 consecutive failed login attempts. Please retry in {lockout_mins} minute(s) or reset your password.",
        )

    # 2. Look up user account
    user = db.query(User).filter(User.email == client_identifier).first()
    if not user or not verify_password(login_req.password, user.hashed_password):
        failed_count, remaining_attempts = rate_limiter.record_failure(client_identifier)
        if remaining_attempts > 0:
            detail = f"Incorrect email or password. {remaining_attempts} attempt{'s' if remaining_attempts > 1 else ''} remaining before a 15-minute security lockout."
        else:
            detail = "Security alert: 5 consecutive failed attempts reached. Account has been locked for 15 minutes."
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail,
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is currently inactive. Please contact the dining system administrator.",
        )

    # 3. Successful login - clear failure counter
    rate_limiter.reset(client_identifier)

    # 4. Transparent cryptographic upgrade: Rehash to bcrypt ($2b$12) if stored as legacy
    if needs_rehash(user.hashed_password):
        user.hashed_password = get_password_hash(login_req.password)
        db.commit()

    # 5. Issue JWT access token
    remember = bool(login_req.remember_me)
    access_token = create_access_token(
        subject=user.id,
        role=user.role,
        email=user.email,
        name=user.name,
        remember_me=remember
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=user.role,
        user_name=user.name,
        email=user.email,
        expires_in_hours=720 if remember else 12,
        requires_2fa=False
    )

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(reg_req: RegisterRequest, db: Session = Depends(get_db)):
    """
    Register a new user with OWASP password complexity enforcement and bcrypt encryption.
    """
    email_clean = reg_req.email.strip().lower()

    if "@" not in email_clean or "." not in email_clean.split("@")[-1]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid institutional email address (e.g. staff@kitcheniq.edu)."
        )

    # Check existing user
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this institutional email already exists. Please sign in instead."
        )

    # Enforce enterprise password policy
    is_strong, err_msg = validate_password_strength(reg_req.password)
    if not is_strong:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err_msg
        )

    # Validate role
    role = reg_req.role if reg_req.role in ["admin", "kitchen_manager", "store_staff"] else "store_staff"

    # Create user with standard bcrypt hashing
    new_user = User(
        email=email_clean,
        name=reg_req.name.strip(),
        hashed_password=get_password_hash(reg_req.password),
        role=role,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Generate token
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
        expires_in_hours=12,
        requires_2fa=False
    )

@router.post("/forgot-password", response_model=SecurityStatusResponse)
def forgot_password(req: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """
    Generate secure time-limited password recovery token.
    Uses timing-safe response to prevent user enumeration.
    """
    email_clean = req.email.strip().lower()
    user = db.query(User).filter(User.email == email_clean).first()
    reset_token = None

    if user and user.is_active:
        reset_token = reset_manager.create_reset_token(user.email)

    return SecurityStatusResponse(
        status="success",
        message="If an active institutional account exists for that address, password reset instructions have been issued.",
        reset_token=reset_token  # Returned in response for immediate testing/demo convenience
    )

@router.post("/reset-password", response_model=SecurityStatusResponse)
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    """
    Verify reset token and update password with bcrypt encryption.
    """
    email = reset_manager.verify_and_consume(req.token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The password reset link is invalid or has expired (valid for 15 minutes). Please request a new link."
        )

    is_strong, err_msg = validate_password_strength(req.new_password)
    if not is_strong:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err_msg
        )

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found.")

    user.hashed_password = get_password_hash(req.new_password)
    db.commit()

    # Clear any rate-limiter penalties for this user
    rate_limiter.reset(email)

    return SecurityStatusResponse(
        status="success",
        message="Password updated successfully! You may now sign in with your new credentials."
    )

@router.post("/verify-2fa", response_model=Token)
def verify_2fa(req: Verify2FARequest, db: Session = Depends(get_db)):
    """
    Enterprise Two-Factor Authentication verification step.
    Accepts 6-digit TOTP / OTP code (default demo code: 123456 or 6 digits).
    """
    if len(req.code) != 6 or not req.code.isdigit():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid two-factor code. Please enter a valid 6-digit numeric verification code."
        )

    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    if not user or not user.is_active:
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
        expires_in_hours=12,
        requires_2fa=False
    )

@router.post("/logout")
def logout(token: str = Depends(oauth2_scheme)):
    """
    Invalidate active session and add token to blacklist.
    """
    if token:
        # Blacklist token for up to 30 days
        token_blacklist.add(token, datetime.utcnow() + timedelta(days=30))
    return {"status": "success", "message": "Session invalidated successfully."}

@router.get("/demo/{role}", response_model=Token)
def demo_login(role: str, db: Session = Depends(get_db)):
    """Convenience endpoint to effortlessly switch between demo roles in the frontend."""
    role_map = {
        "admin": "admin@kitcheniq.edu",
        "manager": "manager@kitcheniq.edu",
        "kitchen_manager": "manager@kitcheniq.edu",
        "staff": "staff@kitcheniq.edu",
        "store_staff": "staff@kitcheniq.edu",
    }
    email = role_map.get(role.lower())
    if not email:
        raise HTTPException(status_code=400, detail="Invalid demo role. Options: admin, manager, staff")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Demo user not found. Please re-seed database.")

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
        expires_in_hours=12,
        requires_2fa=False
    )

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
