from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

class UserBase(BaseModel):
    email: str
    name: str
    role: str = "store_staff"
    is_active: bool = True

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_name: str
    email: str
    expires_in_hours: Optional[int] = None
    requires_2fa: Optional[bool] = False

class LoginRequest(BaseModel):
    email: str
    password: str
    remember_me: Optional[bool] = False
    two_factor_code: Optional[str] = None

class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: Optional[str] = "store_staff"

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class Verify2FARequest(BaseModel):
    email: str
    code: str

class SecurityStatusResponse(BaseModel):
    status: str
    message: str
    reset_token: Optional[str] = None
