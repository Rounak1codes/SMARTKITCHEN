from sqlalchemy import Column, Integer, String, Float, DateTime, UniqueConstraint
from datetime import datetime
from backend.app.core.database import Base
from backend.app.models.organization import TenantMixin

class SystemSetting(TenantMixin, Base):
    __tablename__ = "system_settings"
    __table_args__ = (UniqueConstraint("organization_id", "setting_key", name="uq_system_settings_org_setting_key"),)

    id = Column(Integer, primary_key=True, index=True)
    setting_key = Column(String, index=True, nullable=False)
    setting_value = Column(String, nullable=False)
    description = Column(String, nullable=True)
    category = Column(String, default="general")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
