from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime

class BatchBase(BaseModel):
    batch_number: str
    quantity: float
    received_date: date
    expiry_date: date
    supplier: Optional[str] = None
    cost_per_unit: float = 0.0
    storage_location: Optional[str] = None

class BatchCreate(BatchBase):
    item_id: int

class BatchResponse(BatchBase):
    id: int
    item_id: int
    initial_quantity: float
    status: str
    days_until_expiry: int = 0
    created_at: datetime

    class Config:
        from_attributes = True

class ItemBase(BaseModel):
    name: str
    code: Optional[str] = None
    category: str
    unit: str
    reorder_level: float = 10.0
    safety_stock: float = 5.0
    lead_time_days: int = 2
    preferred_supplier: Optional[str] = None
    storage_location: Optional[str] = None
    cost_per_unit: float = 0.0
    shelf_life_days: int = 30
    is_active: bool = True

class ItemCreate(ItemBase):
    initial_quantity: Optional[float] = 0.0
    initial_expiry_date: Optional[date] = None

class ItemUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    unit: Optional[str] = None
    reorder_level: Optional[float] = None
    safety_stock: Optional[float] = None
    lead_time_days: Optional[int] = None
    preferred_supplier: Optional[str] = None
    storage_location: Optional[str] = None
    cost_per_unit: Optional[float] = None
    shelf_life_days: Optional[int] = None
    is_active: Optional[bool] = None

class ItemResponse(ItemBase):
    id: int
    current_stock: float = 0.0
    usable_stock: float = 0.0
    expired_stock: float = 0.0
    stock_value: float = 0.0
    status: str = "in_stock"  # in_stock, low, critical, out_of_stock, expiring_soon, expired
    batches_count: int = 0
    batches: Optional[List[BatchResponse]] = None
    created_at: datetime

    class Config:
        from_attributes = True
