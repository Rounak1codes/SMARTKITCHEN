from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Integer, String

from backend.app.core.database import Base
from backend.app.core.tenancy import TenantMixin  # re-exported for the tenant models

__all__ = ["Organization", "TenantMixin"]


class Organization(Base):
    """One customer account: a kitchen or group of kitchens. Not tenant-scoped itself."""

    __tablename__ = "organizations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    # The sample kitchen used for demos. Only a demo organization can be reset.
    is_demo = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
