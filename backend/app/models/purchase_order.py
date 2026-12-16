from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, date
from backend.app.core.database import Base
from backend.app.models.organization import TenantMixin

class PurchaseOrder(TenantMixin, Base):
    __tablename__ = "purchase_orders"
    __table_args__ = (UniqueConstraint("organization_id", "po_number", name="uq_purchase_orders_org_po_number"),)

    id = Column(Integer, primary_key=True, index=True)
    po_number = Column(String, index=True, nullable=False)
    supplier = Column(String, index=True, nullable=False)
    order_date = Column(Date, default=date.today)
    expected_delivery_date = Column(Date, nullable=True)
    total_amount = Column(Float, default=0.0)
    status = Column(String, default="generated")  # draft, generated, sent, received, cancelled
    notes = Column(Text, nullable=True)
    created_by = Column(String, default="Kitchen Manager")
    created_at = Column(DateTime, default=datetime.utcnow)

    items = relationship("PurchaseOrderItem", back_populates="purchase_order", cascade="all, delete-orphan")

class PurchaseOrderItem(TenantMixin, Base):
    __tablename__ = "purchase_order_items"

    id = Column(Integer, primary_key=True, index=True)
    purchase_order_id = Column(Integer, ForeignKey("purchase_orders.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    suggested_quantity = Column(Float, nullable=False)
    ordered_quantity = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    unit_price = Column(Float, default=0.0)
    total_price = Column(Float, default=0.0)
    reorder_reason = Column(String, nullable=True)  # "Below reorder level", "Forecast demand lead-time"

    purchase_order = relationship("PurchaseOrder", back_populates="items")
    item = relationship("Item")
