from sqlalchemy import Column, Integer, String, Float, DateTime, Date, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime, date
from backend.app.core.database import Base
from backend.app.models.organization import TenantMixin

class StockTransaction(TenantMixin, Base):
    __tablename__ = "stock_transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_type = Column(String, index=True, nullable=False)  # receive, issue_fefo, waste, adjustment
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True, index=True)
    quantity = Column(Float, nullable=False)
    unit_cost = Column(Float, default=0.0)
    total_cost = Column(Float, default=0.0)
    
    # Contextual data
    meal_type = Column(String, nullable=True)  # breakfast, lunch, snacks, dinner
    diners_count = Column(Integer, nullable=True)
    wastage_reason = Column(String, nullable=True)  # expired, spoiled, over_prepared, damaged, handling_loss, other
    action_notes = Column(Text, nullable=True)
    created_by = Column(String, default="system")
    transaction_date = Column(Date, default=date.today, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    item = relationship("Item", back_populates="transactions")
    batch = relationship("Batch", back_populates="transactions")
