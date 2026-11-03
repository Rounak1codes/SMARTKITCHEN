from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import date, datetime

class AlertResponse(BaseModel):
    id: int
    title: str
    message: str
    alert_type: str  # expiry, low_stock, critical_stock, menu_shortfall, order_suggested
    severity: str    # info, warning, critical
    item_id: Optional[int] = None
    item_name: Optional[str] = None
    batch_id: Optional[int] = None
    is_read: bool = False
    action_taken: Optional[str] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class PurchaseSuggestionItem(BaseModel):
    item_id: int
    item_name: str
    category: str
    unit: str
    supplier: str
    current_usable_stock: float
    reorder_level: float
    safety_stock: float
    lead_time_days: int
    forecast_demand_lead_time: float
    suggested_order_quantity: float
    cost_per_unit: float
    estimated_total_cost: float
    reorder_reason: str

class SupplierGroupedSuggestion(BaseModel):
    supplier: str
    items_count: int
    total_estimated_amount: float
    items: List[PurchaseSuggestionItem]

class PurchaseOrderItemCreate(BaseModel):
    item_id: int
    ordered_quantity: float
    unit_price: float

class PurchaseOrderCreate(BaseModel):
    supplier: str
    expected_delivery_date: Optional[date] = None
    notes: Optional[str] = None
    items: List[PurchaseOrderItemCreate]

class PurchaseOrderItemResponse(BaseModel):
    id: int
    item_id: int
    item_name: str
    suggested_quantity: float
    ordered_quantity: float
    unit: str
    unit_price: float
    total_price: float
    reorder_reason: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class PurchaseOrderResponse(BaseModel):
    id: int
    po_number: str
    supplier: str
    order_date: date
    expected_delivery_date: Optional[date] = None
    total_amount: float
    status: str
    notes: Optional[str] = None
    created_by: str
    created_at: datetime
    items: List[PurchaseOrderItemResponse] = []
    model_config = ConfigDict(from_attributes=True)
