from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime

class UserBase(BaseModel):
    email: str
    name: str
    role: str = "store_operator"
    is_active: bool = True

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    status: str = "active"
    requested_role: Optional[str] = None
    must_change_password: bool = False
    created_at: datetime
    last_login_at: Optional[datetime] = None
    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_name: str
    email: str
    status: str = "active"
    must_change_password: bool = False
    expires_in_hours: Optional[int] = None
    requires_2fa: Optional[bool] = False

class LoginRequest(BaseModel):
    email: str
    password: str
    remember_me: Optional[bool] = False
    two_factor_code: Optional[str] = None

class SignupRequest(BaseModel):
    name: str
    email: str
    password: str
    confirm_password: Optional[str] = None
    # Exactly one of these: start a new organization, or join one with an invite code.
    organization_name: Optional[str] = None
    invite_code: Optional[str] = None
    role: Optional[str] = None  # ignored: the role comes from the invite (or administrator for a new organization)

class SignupResponse(BaseModel):
    status: str
    message: str
    role: Optional[str] = None
    account_status: Optional[str] = None
    access_token: Optional[str] = None

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: Optional[str] = None

class AuthUserResponse(BaseModel):
    id: int
    organization_id: Optional[int] = None
    organization_name: Optional[str] = None
    is_demo_organization: bool = False
    name: str
    email: str
    role: str
    requested_role: Optional[str] = None
    status: str
    must_change_password: bool
    created_at: datetime
    last_login_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)

class InviteCodeCreate(BaseModel):
    role: str = "store_operator"  # administrator | kitchen_manager | store_operator
    expires_in_days: int = 7

class InviteCodeResponse(BaseModel):
    id: int
    code: Optional[str] = None  # Raw invite code shown only once at creation
    role: str
    created_by: Optional[int] = None
    creator_email: Optional[str] = None
    expires_at: datetime
    used_by: Optional[int] = None
    user_email: Optional[str] = None
    used_at: Optional[datetime] = None
    created_at: datetime
    is_expired: bool = False
    is_used: bool = False
    model_config = ConfigDict(from_attributes=True)

class UserStatusUpdate(BaseModel):
    status: str  # active, disabled, rejected
    role: Optional[str] = None  # When approving, admin can optionally change role

class UserRoleUpdate(BaseModel):
    role: str

class AdminPasswordReset(BaseModel):
    force_change: bool = True
    new_password: Optional[str] = None

# Legacy schemas preserved for backward compatibility
class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: Optional[str] = "store_operator"

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class Verify2FARequest(BaseModel):
    email: str
    code: str

class SecurityStatusResponse(BaseModel):
    # No token fields: these responses go to unauthenticated callers.
    status: str
    message: str
