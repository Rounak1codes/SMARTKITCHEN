from datetime import date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func

from backend.app.core.database import get_db
from backend.app.models.transaction import StockTransaction
from backend.app.models.inventory import Item, Batch
from backend.app.schemas.transaction import WastageCreate, TransactionResponse
from backend.app.api.deps import get_current_user, require_auth
from backend.app.models.user import User

router = APIRouter(prefix="/wastage", tags=["Wastage & Food Loss"])

@router.get("", response_model=List[TransactionResponse])
def get_wastage_logs(
    reason: Optional[str] = None,
    days: int = 60,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    since_date = date.today() - timedelta(days=days)
    query = db.query(StockTransaction).filter(
        StockTransaction.transaction_type == "waste",
        StockTransaction.transaction_date >= since_date
    )
    if reason and reason != "all":
        query = query.filter(StockTransaction.wastage_reason == reason)

    txs = (
        query.options(joinedload(StockTransaction.item), joinedload(StockTransaction.batch))
        .order_by(StockTransaction.transaction_date.desc(), StockTransaction.created_at.desc())
        .all()
    )

    results = []
    for t in txs:
        it = t.item
        b = t.batch
        results.append(TransactionResponse(
            id=t.id,
            transaction_type=t.transaction_type,
            item_id=t.item_id,
            item_name=it.name if it else "Unknown",
            batch_id=t.batch_id,
            batch_number=b.batch_number if b else None,
            quantity=t.quantity,
            unit=it.unit if it else "unit",
            unit_cost=t.unit_cost,
            total_cost=t.total_cost,
            wastage_reason=t.wastage_reason,
            action_notes=t.action_notes,
            created_by=t.created_by,
            transaction_date=t.transaction_date,
            created_at=t.created_at
        ))
    return results

@router.post("", response_model=TransactionResponse)
def log_wastage(
    req: WastageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Logs food wastage, deducts batch stock if specified, and calculates financial loss."""
    item = db.query(Item).filter(Item.id == req.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    unit_cost = item.cost_per_unit
    batch = None

    if req.batch_id:
        batch = db.query(Batch).filter(Batch.id == req.batch_id).first()
        if batch:
            unit_cost = batch.cost_per_unit
            batch.quantity = max(0.0, batch.quantity - req.quantity)
            if batch.quantity == 0:
                batch.status = "discarded" if req.wastage_reason in ["expired", "spoiled"] else "exhausted"

    total_cost = round(req.quantity * unit_cost, 2)

    tx = StockTransaction(
        transaction_type="waste",
        item_id=item.id,
        batch_id=req.batch_id,
        quantity=req.quantity,
        unit_cost=unit_cost,
        total_cost=total_cost,
        wastage_reason=req.wastage_reason,
        action_notes=req.action_notes or f"Logged as {req.wastage_reason}",
        created_by=current_user.name,
        transaction_date=date.today()
    )
    db.add(tx)
    db.commit()

    return TransactionResponse(
        id=tx.id,
        transaction_type=tx.transaction_type,
        item_id=tx.item_id,
        item_name=item.name,
        batch_id=tx.batch_id,
        batch_number=batch.batch_number if batch else None,
        quantity=tx.quantity,
        unit=item.unit,
        unit_cost=tx.unit_cost,
        total_cost=tx.total_cost,
        wastage_reason=tx.wastage_reason,
        action_notes=tx.action_notes,
        created_by=tx.created_by,
        transaction_date=tx.transaction_date,
        created_at=tx.created_at
    )

@router.get("/analytics")
def get_wastage_analytics(
    days: int = 90,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """Multi-dimensional wastage analytics: by reason, by top item, by week, and total financial loss."""
    since_date = date.today() - timedelta(days=days)
    txs = (
        db.query(StockTransaction)
        .filter(
            StockTransaction.transaction_type == "waste",
            StockTransaction.transaction_date >= since_date
        )
        .all()
    )

    total_kg = sum(t.quantity for t in txs)
    total_cost = sum(t.total_cost for t in txs)

    # 1. By Reason
    reason_map = {}
    for t in txs:
        r = t.wastage_reason or "other"
        reason_map[r] = reason_map.get(r, 0.0) + t.total_cost

    by_reason = [
        {"reason": k.replace("_", " ").title(), "amount": round(v, 2), "percentage": round((v / total_cost * 100) if total_cost > 0 else 0, 1)}
        for k, v in sorted(reason_map.items(), key=lambda x: x[1], reverse=True)
    ]

    # 2. Top Wasted Items
    item_map = {}
    for t in txs:
        name = t.item.name if t.item else f"Item #{t.item_id}"
        if name not in item_map:
            item_map[name] = {"quantity": 0.0, "cost": 0.0, "unit": t.item.unit if t.item else "kg"}
        item_map[name]["quantity"] += t.quantity
        item_map[name]["cost"] += t.total_cost

    top_items = [
        {"item_name": k, "quantity": round(v["quantity"], 1), "cost": round(v["cost"], 2), "unit": v["unit"]}
        for k, v in sorted(item_map.items(), key=lambda x: x[1]["cost"], reverse=True)[:8]
    ]

    # 3. Weekly Trend (past 8 weeks)
    today = date.today()
    weekly_trend = []
    for w in range(7, -1, -1):
        w_start = today - timedelta(days=(w + 1) * 7)
        w_end = today - timedelta(days=w * 7)
        w_txs = [t for t in txs if w_start <= t.transaction_date < w_end]
        w_cost = sum(t.total_cost for t in w_txs)
        w_qty = sum(t.quantity for t in w_txs)
        weekly_trend.append({
            "week_label": f"W-{w_start.strftime('%d %b')}",
            "cost": round(w_cost, 2),
            "quantity_kg": round(w_qty, 1)
        })

    return {
        "period_days": days,
        "total_wastage_quantity_kg": round(total_kg, 1),
        "total_cost_lost_inr": round(total_cost, 2),
        "by_reason": by_reason,
        "top_items": top_items,
        "weekly_trend": weekly_trend
    }
