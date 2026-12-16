from sqlalchemy import Column, Integer, String, DateTime, Text
from datetime import datetime
from backend.app.core.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String, index=True, nullable=False)  # signup, approval, rejection, login, failed_login, logout, role_change, permission_denied, password_change, invite_created
    user_id = Column(Integer, index=True, nullable=True)
    actor_email = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True, nullable=False)

