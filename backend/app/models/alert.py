from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from backend.app.core.database import Base
from backend.app.models.organization import TenantMixin

class SystemAlert(TenantMixin, Base):
    __tablename__ = "system_alerts"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    alert_type = Column(String, index=True, nullable=False)  # expiry, low_stock, critical_stock, menu_shortfall, order_suggested
    severity = Column(String, index=True, default="info")  # info, warning, critical
    item_id = Column(Integer, ForeignKey("items.id"), nullable=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True)
    is_read = Column(Boolean, default=False)
    action_taken = Column(String, nullable=True)  # used_fefo, ordered, ignored, donated
    created_at = Column(DateTime, default=datetime.utcnow)

    item = relationship("Item")
