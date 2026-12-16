from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from typing import List, Optional

from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.core.security import token_blacklist
from backend.app.core.audit import log_audit_event
from backend.app.core.tenancy import set_tenant
from backend.app.models.organization import Organization
from backend.app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/token", auto_error=False)

def get_token_from_request(request: Request, header_token: Optional[str] = Depends(oauth2_scheme)) -> Optional[str]:
    """
    Extract JWT authentication token from httpOnly cookie or Authorization header.
    Prefers cookie if available; falls back to Bearer header.
    """
    # 1. Check secure httpOnly cookie
    cookie_token = request.cookies.get("access_token")
    if cookie_token:
        if cookie_token.startswith("Bearer "):
            return cookie_token[7:].strip()
        return cookie_token.strip()

    # 2. Check Authorization: Bearer <token>
    if header_token:
        return header_token.strip()

    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        return auth_header[7:].strip()

    return None

def get_current_user(
    request: Request,
    token: Optional[str] = Depends(get_token_from_request),
    db: Session = Depends(get_db)
) -> User:
    """
    Retrieves and validates the authenticated user from the database.
    Never trusts client-supplied roles. Rejects unauthenticated, inactive, pending, or disabled accounts with 401.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not token:
        raise credentials_exception

    if token_blacklist.is_blacklisted(token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has been logged out or revoked. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception

    if user.status != "active":
        if user.status == "pending":
            detail = "Your account is awaiting administrator approval."
        elif user.status == "disabled":
            detail = "Your account has been disabled. Please contact an administrator."
        elif user.status == "rejected":
            detail = "Your registration request was rejected by an administrator."
        else:
            detail = "Account is inactive."
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)

    organization = db.get(Organization, user.organization_id)
    if organization is None or not organization.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This organization's account is inactive. Please contact support.",
        )

    # From here on every query and insert on this request's session is limited to
    # the user's organization (see core/tenancy.py).
    set_tenant(db, user.organization_id)
    return user

def require_roles(allowed_roles: List[str]):
    """
    Role-based authorization dependency.
    Always checks current_user.role directly from the database record.
    Returns 401 if unauthenticated and 403 if forbidden.
    Logs audit event if access is denied.
    """
    def role_checker(
        request: Request,
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db)
    ) -> User:
        user_role = current_user.role
        matched = False

        for allowed in allowed_roles:
            if user_role == allowed:
                matched = True
                break
            # Backward compatibility aliases
            if allowed == "admin" and user_role == "administrator":
                matched = True
                break
            if allowed == "administrator" and user_role == "admin":
                matched = True
                break
            if allowed in ("store_staff", "staff") and user_role == "store_operator":
                matched = True
                break
            if allowed == "store_operator" and user_role in ("store_staff", "staff"):
                matched = True
                break

        if not matched:
            log_audit_event(
                db=db,
                event_type="permission_denied",
                user_id=current_user.id,
                actor_email=current_user.email,
                request=request,
                details=f"Denied {request.method} {request.url.path} requiring {allowed_roles}; user has '{current_user.role}'"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: Insufficient permissions for role '{current_user.role}'."
            )
        return current_user
    return role_checker

# Convenience dependencies
require_auth = get_current_user
require_manager_or_admin = require_roles(["administrator", "kitchen_manager"])
require_admin_only = require_roles(["administrator"])
