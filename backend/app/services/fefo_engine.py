from datetime import date, datetime
from typing import List, Dict, Any, Tuple, Optional
from sqlalchemy.orm import Session
from backend.app.models.inventory import Item, Batch
from backend.app.models.transaction import StockTransaction
from backend.app.schemas.transaction import FEFOBatchAllocation, FEFOIssueResponse

class FEFOException(Exception):
    def __init__(self, message: str, shortfall: float = 0.0, available: float = 0.0):
        super().__init__(message)
        self.shortfall = shortfall
        self.available = available

def allocate_batches_fefo(
    item: Item,
    batches: List[Batch],
    requested_qty: float,
    as_of_date: date
) -> Tuple[List[Dict[str, Any]], float, float]:
    """Allocates requested quantity across pre-fetched batches ordered by earliest expiry."""
    allocations = []
    remaining_needed = requested_qty
    total_allocated = 0.0

    for batch in batches:
        if batch.expiry_date < as_of_date:
            continue

        if remaining_needed <= 0:
            break

        take_qty = min(batch.quantity, remaining_needed)
        days_to_expiry = (batch.expiry_date - as_of_date).days

        rationale = (
            f"Prioritized Batch #{batch.batch_number} (Exp: {batch.expiry_date.strftime('%Y-%m-%d')}, "
            f"{days_to_expiry} days remaining) under First-Expired First-Out rules."
        )

        allocations.append({
            "batch": batch,
            "batch_id": batch.id,
            "batch_number": batch.batch_number,
            "expiry_date": batch.expiry_date,
            "storage_location": batch.storage_location or item.storage_location or "General Store",
            "available_in_batch": batch.quantity,
            "deducted_quantity": take_qty,
            "remaining_in_batch": batch.quantity - take_qty,
            "unit_cost": batch.cost_per_unit or item.cost_per_unit,
            "total_cost": round(take_qty * (batch.cost_per_unit or item.cost_per_unit), 2),
            "rationale": rationale,
        })

        remaining_needed -= take_qty
        total_allocated += take_qty

    shortfall = max(0.0, requested_qty - total_allocated)
    return allocations, total_allocated, shortfall


def get_fefo_allocations(
    db: Session,
    item_id: int,
    requested_qty: float,
    as_of_date: Optional[date] = None
) -> Tuple[List[Dict[str, Any]], float, float]:
    """
    Simulates or computes FEFO batch allocations without committing transactions.
    Returns: (allocations, total_allocated, shortfall)
    """
    if as_of_date is None:
        as_of_date = date.today()

    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise FEFOException(f"Item with ID {item_id} not found.")

    # Select all active batches with quantity > 0, ordered by expiry date ASC, received date ASC
    batches = (
        db.query(Batch)
        .filter(
            Batch.item_id == item_id,
            Batch.quantity > 0,
            Batch.status == "active"
        )
        .order_by(Batch.expiry_date.asc(), Batch.received_date.asc())
        .all()
    )

    return allocate_batches_fefo(item, batches, requested_qty, as_of_date)

def issue_stock_fefo(
    db: Session,
    item_id: int,
    quantity: float,
    meal_type: Optional[str] = "lunch",
    diners_count: Optional[int] = None,
    notes: Optional[str] = None,
    created_by: str = "Store Staff",
    as_of_date: Optional[date] = None
) -> FEFOIssueResponse:
    """
    Executes actual FEFO deduction across earliest-expiring batches and records transaction ledger.
    """
    if as_of_date is None:
        as_of_date = date.today()

    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise FEFOException(f"Item with ID {item_id} not found.")

    allocations_data, total_allocated, shortfall = get_fefo_allocations(
        db, item_id, quantity, as_of_date
    )

    if total_allocated == 0 and quantity > 0:
        raise FEFOException(
            f"Zero usable stock available for {item.name}. All batches are either exhausted or expired.",
            shortfall=quantity,
            available=0.0
        )

    formatted_allocations: List[FEFOBatchAllocation] = []

    for alloc in allocations_data:
        batch: Batch = alloc["batch"]
        deduct = alloc["deducted_quantity"]

        batch.quantity -= deduct
        if batch.quantity <= 0.0001:
            batch.quantity = 0.0
            batch.status = "exhausted"

        # Record stock transaction for each batch deduction
        tx = StockTransaction(
            transaction_type="issue_fefo",
            item_id=item.id,
            batch_id=batch.id,
            quantity=deduct,
            unit_cost=alloc["unit_cost"],
            total_cost=alloc["total_cost"],
            meal_type=meal_type,
            diners_count=diners_count,
            action_notes=f"FEFO issued for {meal_type}: {notes or ''} ({alloc['rationale']})",
            created_by=created_by,
            transaction_date=as_of_date
        )
        db.add(tx)

        formatted_allocations.append(FEFOBatchAllocation(
            batch_id=alloc["batch_id"],
            batch_number=alloc["batch_number"],
            expiry_date=alloc["expiry_date"],
            storage_location=alloc["storage_location"],
            available_in_batch=alloc["available_in_batch"],
            deducted_quantity=alloc["deducted_quantity"],
            remaining_in_batch=alloc["remaining_in_batch"],
            unit_cost=alloc["unit_cost"],
            total_cost=alloc["total_cost"],
            rationale=alloc["rationale"]
        ))

    db.commit()

    if shortfall > 0:
        explanation = (
            f"Partial FEFO fulfillment: Issued {total_allocated:.1f} {item.unit} from "
            f"{len(formatted_allocations)} batch(es). Shortfall of {shortfall:.1f} {item.unit} encountered."
        )
    else:
        explanation = (
            f"Full FEFO fulfillment: Issued {total_allocated:.1f} {item.unit} strictly from the "
            f"earliest-expiring batch(es) to prevent spoilage."
        )

    return FEFOIssueResponse(
        success=(shortfall == 0),
        item_id=item.id,
        item_name=item.name,
        unit=item.unit,
        requested_quantity=quantity,
        issued_quantity=total_allocated,
        shortfall=shortfall,
        allocations=formatted_allocations,
        explanation=explanation
    )
