from datetime import date, datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from backend.app.core.database import get_db
from backend.app.models.inventory import Item, Batch
from backend.app.models.transaction import StockTransaction
from backend.app.schemas.inventory import BatchCreate, BatchResponse
from backend.app.api.deps import get_current_user, require_auth
from backend.app.models.user import User

router = APIRouter(prefix="/batches", tags=["Batch Inventory"])

@router.get("", response_model=List[BatchResponse])
def get_batches(
    item_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    today = date.today()
    query = db.query(Batch)
    if item_id:
        query = query.filter(Batch.item_id == item_id)
    if status and status != "all":
        query = query.filter(Batch.status == status)

    batches = query.order_by(Batch.expiry_date.asc()).all()

    return [
        BatchResponse(
            id=b.id,
            item_id=b.item_id,
            batch_number=b.batch_number,
            quantity=b.quantity,
            initial_quantity=b.initial_quantity,
            received_date=b.received_date,
            expiry_date=b.expiry_date,
            supplier=b.supplier,
            cost_per_unit=b.cost_per_unit,
            storage_location=b.storage_location,
            status=b.status,
            days_until_expiry=(b.expiry_date - today).days,
            created_at=b.created_at
        )
        for b in batches
    ]

@router.post("", response_model=BatchResponse)
def receive_stock(
    batch_in: BatchCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Goods-In: Receive new inventory batch into stock."""
    item = db.query(Item).filter(Item.id == batch_in.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    batch = Batch(
        batch_number=batch_in.batch_number,
        item_id=batch_in.item_id,
        quantity=batch_in.quantity,
        initial_quantity=batch_in.quantity,
        received_date=batch_in.received_date,
        expiry_date=batch_in.expiry_date,
        supplier=batch_in.supplier or item.preferred_supplier,
        cost_per_unit=batch_in.cost_per_unit or item.cost_per_unit,
        storage_location=batch_in.storage_location or item.storage_location,
        status="active"
    )
    db.add(batch)
    db.flush()

    # Log goods-in transaction
    tx = StockTransaction(
        transaction_type="receive",
        item_id=item.id,
        batch_id=batch.id,
        quantity=batch.quantity,
        unit_cost=batch.cost_per_unit,
        total_cost=round(batch.quantity * batch.cost_per_unit, 2),
        action_notes=f"Goods received: Batch #{batch.batch_number} from {batch.supplier}",
        created_by=current_user.name,
        transaction_date=batch.received_date
    )
    db.add(tx)
    db.commit()

    today = date.today()
    return BatchResponse(
        id=batch.id,
        item_id=batch.item_id,
        batch_number=batch.batch_number,
        quantity=batch.quantity,
        initial_quantity=batch.initial_quantity,
        received_date=batch.received_date,
        expiry_date=batch.expiry_date,
        supplier=batch.supplier,
        cost_per_unit=batch.cost_per_unit,
        storage_location=batch.storage_location,
        status=batch.status,
        days_until_expiry=(batch.expiry_date - today).days,
        created_at=batch.created_at
    )

@router.get("/expiring-board")
def get_expiring_board(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """Categorizes active batches into 3-day, 7-day, and 14-day expiry buckets for the Kanban board."""
    today = date.today()
    batches = (
        db.query(Batch)
        .options(joinedload(Batch.item))
        .filter(
            Batch.status == "active",
            Batch.quantity > 0
        )
        .order_by(Batch.expiry_date.asc())
        .all()
    )

    board = {
        "expired": [],
        "within_3_days": [],
        "within_7_days": [],
        "within_14_days": [],
        "safe": []
    }

    for b in batches:
        days_left = (b.expiry_date - today).days
        item = b.item
        item_info = {
            "batch_id": b.id,
            "batch_number": b.batch_number,
            "item_id": b.item_id,
            "item_name": item.name if item else "Unknown",
            "category": item.category if item else "general",
            "quantity": b.quantity,
            "unit": item.unit if item else "unit",
            "storage_location": b.storage_location or (item.storage_location if item else "General Store"),
            "expiry_date": b.expiry_date.strftime("%Y-%m-%d"),
            "days_until_expiry": days_left,
            "cost_loss_risk": round(b.quantity * (b.cost_per_unit or (item.cost_per_unit if item else 0)), 2),
            "suggested_actions": [
                {"action": "issue_fefo", "label": "Prioritize via FEFO Today"},
                {"action": "add_to_menu", "label": "Add to Tomorrow's Menu"},
                {"action": "donate", "label": "Flag for Community Donation"}
            ]
        }

        if days_left < 0:
            board["expired"].append(item_info)
        elif days_left <= 3:
            board["within_3_days"].append(item_info)
        elif days_left <= 7:
            board["within_7_days"].append(item_info)
        elif days_left <= 14:
            board["within_14_days"].append(item_info)
        else:
            board["safe"].append(item_info)

    return board
