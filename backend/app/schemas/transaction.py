from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import date, datetime

class FEFOBatchAllocation(BaseModel):
    batch_id: int
    batch_number: str
    expiry_date: date
    storage_location: Optional[str] = None
    available_in_batch: float
    deducted_quantity: float
    remaining_in_batch: float
    unit_cost: float
    total_cost: float
    rationale: str

class FEFOIssueRequest(BaseModel):
    item_id: int
    quantity: float
    meal_type: Optional[str] = "lunch"  # breakfast, lunch, snacks, dinner
    diners_count: Optional[int] = None
    notes: Optional[str] = None

class FEFOIssueResponse(BaseModel):
    success: bool
    item_id: int
    item_name: str
    unit: str
    requested_quantity: float
    issued_quantity: float
    shortfall: float = 0.0
    allocations: List[FEFOBatchAllocation]
    explanation: str

class WastageCreate(BaseModel):
    item_id: int
    batch_id: Optional[int] = None
    quantity: float
    wastage_reason: str  # expired, spoiled, over_prepared, damaged, handling_loss, other
    action_notes: Optional[str] = None

class TransactionResponse(BaseModel):
    id: int
    transaction_type: str
    item_id: int
    item_name: Optional[str] = None
    batch_id: Optional[int] = None
    batch_number: Optional[str] = None
    quantity: float
    unit: Optional[str] = None
    unit_cost: float
    total_cost: float
    meal_type: Optional[str] = None
    diners_count: Optional[int] = None
    wastage_reason: Optional[str] = None
    action_notes: Optional[str] = None
    created_by: str
    transaction_date: date
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
