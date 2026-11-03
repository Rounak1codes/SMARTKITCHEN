from pydantic import BaseModel
from typing import Optional
from datetime import datetime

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

    class Config:
        from_attributes = True
