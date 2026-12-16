from datetime import date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func

from backend.app.core.database import get_db
from backend.app.models.transaction import StockTransaction
from backend.app.models.inventory import Item
from backend.app.schemas.transaction import TransactionResponse, FEFOIssueRequest, FEFOIssueResponse
from backend.app.services.fefo_engine import issue_stock_fefo, FEFOException
from backend.app.api.deps import get_current_user, require_auth
from backend.app.models.user import User

router = APIRouter(prefix="/consumption", tags=["Meal Consumption"])

@router.get("", response_model=List[TransactionResponse])
def get_consumption_history(
    meal_type: Optional[str] = None,
    item_id: Optional[int] = None,
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    since_date = date.today() - timedelta(days=days)
    query = db.query(StockTransaction).filter(
        StockTransaction.transaction_type.in_(["issue_fefo", "issue"]),
        StockTransaction.transaction_date >= since_date
    )
    if meal_type and meal_type != "all":
        query = query.filter(StockTransaction.meal_type == meal_type)
    if item_id:
        query = query.filter(StockTransaction.item_id == item_id)

    txs = (
        query.options(joinedload(StockTransaction.item), joinedload(StockTransaction.batch))
        .order_by(StockTransaction.transaction_date.desc(), StockTransaction.created_at.desc())
        .limit(100)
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
            meal_type=t.meal_type,
            diners_count=t.diners_count,
            action_notes=t.action_notes,
            created_by=t.created_by,
            transaction_date=t.transaction_date,
            created_at=t.created_at
        ))
    return results

@router.post("", response_model=FEFOIssueResponse)
def log_meal_consumption(
    req: FEFOIssueRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Logs consumption against a meal with diners count, deducting stock automatically via FEFO."""
    try:
        return issue_stock_fefo(
            db=db,
            item_id=req.item_id,
            quantity=req.quantity,
            meal_type=req.meal_type or "lunch",
            diners_count=req.diners_count,
            notes=req.notes,
            created_by=current_user.name,
            as_of_date=date.today()
        )
    except FEFOException as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/summary")
def get_consumption_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """Computes aggregate consumption metrics by meal type and past 7 days trend."""
    today = date.today()
    past_7_days = today - timedelta(days=7)

    by_meal = (
        db.query(
            StockTransaction.meal_type,
            func.count(StockTransaction.id).label("transactions_count"),
            func.sum(StockTransaction.total_cost).label("total_cost"),
            func.avg(StockTransaction.diners_count).label("avg_diners")
        )
        .filter(
            StockTransaction.transaction_type.in_(["issue_fefo", "issue"]),
            StockTransaction.transaction_date >= past_7_days
        )
        .group_by(StockTransaction.meal_type)
        .all()
    )

    return {
        "period": "Past 7 Days",
        "meals": [
            {
                "meal_type": m[0] or "unspecified",
                "count": m[1],
                "cost": round(float(m[2] or 0), 2),
                "avg_diners": round(float(m[3] or 450), 0)
            }
            for m in by_meal
        ]
    }
