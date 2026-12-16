from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from backend.app.core.database import Base
from backend.app.models.organization import TenantMixin

class User(TenantMixin, Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    hashed_password = Column(String, nullable=True)  # Mirror legacy column to satisfy existing DB constraints
    role = Column(String, index=True, nullable=False, default="store_operator")  # administrator, kitchen_manager, store_operator
    requested_role = Column(String, nullable=True)
    status = Column(String, index=True, nullable=False, default="pending")  # pending | active | disabled | rejected
    must_change_password = Column(Boolean, default=False, nullable=False)
    failed_attempts = Column(Integer, default=0, nullable=False)
    locked_until = Column(DateTime, nullable=True)
    approved_by = Column(Integer, nullable=True)
    approved_at = Column(DateTime, nullable=True)
    last_login_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    organization = relationship("Organization")

    def __init__(self, **kwargs):
        # Automatically sync password_hash and hashed_password for seamless DB compatibility
        if "password_hash" in kwargs and "hashed_password" not in kwargs:
            kwargs["hashed_password"] = kwargs["password_hash"]
        elif "hashed_password" in kwargs and "password_hash" not in kwargs:
            kwargs["password_hash"] = kwargs["hashed_password"]
        super().__init__(**kwargs)

    # Backwards-compatibility properties for existing components / tests
    @property
    def is_active(self) -> bool:
        return self.status == "active"

    @is_active.setter
    def is_active(self, val: bool):
        self.status = "active" if val else "disabled"
