from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db, SessionLocal
from backend.app.models.user import User
from backend.app.models.settings import SystemSetting
from backend.app.schemas.user import UserResponse, UserCreate
from backend.app.core.security import get_password_hash
from backend.app.services.seed_data import seed_database
from backend.app.api.deps import require_roles

router = APIRouter(prefix="/admin", tags=["Settings & Administration"])

@router.get("/users", response_model=List[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin"]))
):
    return db.query(User).all()

@router.post("/users", response_model=UserResponse)
def create_user(
    user_in: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin"]))
):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    user = User(
        email=user_in.email,
        name=user_in.name,
        role=user_in.role,
        hashed_password=get_password_hash(user_in.password),
        is_active=user_in.is_active
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    settings_records = db.query(SystemSetting).all()
    # Mask any sensitive keys, tokens, or secrets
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
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin"]))
):
    for key, val in settings_dict.items():
        existing = db.query(SystemSetting).filter(SystemSetting.setting_key == key).first()
        if existing:
            existing.setting_value = str(val)
        else:
            db.add(SystemSetting(setting_key=key, setting_value=str(val)))
    db.commit()
    return {"message": "Settings updated successfully"}

@router.post("/reset-demo-data")
def reset_demo_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin"]))
):
    """Admin-only: Resets the SQLite database to factory simulated demo state with 60 items, batches, and 6 months history."""
    try:
        seed_database(db, force_reset=True)
        return {
            "success": True,
            "message": "Demo data successfully re-seeded to pristine academic state with 60+ items, batches, menus, and 180-day history."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to reset database: {str(e)}")
