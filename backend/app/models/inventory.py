from sqlalchemy import Column, Integer, String, Float, Boolean, Date, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, date
from backend.app.core.database import Base
from backend.app.models.organization import TenantMixin

class Item(TenantMixin, Base):
    __tablename__ = "items"
    __table_args__ = (UniqueConstraint("organization_id", "name", name="uq_items_org_name"), UniqueConstraint("organization_id", "code", name="uq_items_org_code"),)

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    code = Column(String, index=True, nullable=True)
    category = Column(String, index=True, nullable=False)  # grain, pulse, dairy, vegetable, spice, oil, etc.
    unit = Column(String, nullable=False)  # kg, L, pkt, piece
    reorder_level = Column(Float, nullable=False, default=10.0)
    safety_stock = Column(Float, nullable=False, default=5.0)
    lead_time_days = Column(Integer, default=2)
    preferred_supplier = Column(String, nullable=True)
    storage_location = Column(String, nullable=True)  # Dry Store A, Cold Room, Dairy Chiller, Spice Rack
    cost_per_unit = Column(Float, nullable=False, default=0.0)
    shelf_life_days = Column(Integer, default=30)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    batches = relationship("Batch", back_populates="item", cascade="all, delete-orphan")
    transactions = relationship("StockTransaction", back_populates="item")

class Batch(TenantMixin, Base):
    __tablename__ = "batches"

    id = Column(Integer, primary_key=True, index=True)
    batch_number = Column(String, index=True, nullable=False)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False, index=True)
    quantity = Column(Float, nullable=False, default=0.0)
    initial_quantity = Column(Float, nullable=False, default=0.0)
    received_date = Column(Date, nullable=False, default=date.today)
    expiry_date = Column(Date, nullable=False, index=True)
    supplier = Column(String, nullable=True)
    cost_per_unit = Column(Float, nullable=False, default=0.0)
    storage_location = Column(String, nullable=True)
    status = Column(String, default="active", index=True)  # active, exhausted, expired, quarantined
    created_at = Column(DateTime, default=datetime.utcnow)

    item = relationship("Item", back_populates="batches")
    transactions = relationship("StockTransaction", back_populates="batch")
