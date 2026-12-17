from datetime import date, timedelta
from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func

from backend.app.core.database import get_db
from backend.app.models.inventory import Item, Batch
from backend.app.models.transaction import StockTransaction
from backend.app.models.alert import SystemAlert
from backend.app.models.forecast import ForecastRun
from backend.app.services.reorder_engine import compute_purchase_suggestions
from backend.app.api.deps import require_manager_or_admin
from backend.app.models.user import User

router = APIRouter(prefix="/dashboard", tags=["Hero Dashboard"])

@router.get("/overview")
def get_dashboard_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
) -> Dict[str, Any]:
    today = date.today()
    thirty_days_ago = today - timedelta(days=30)
    seven_days_ahead = today + timedelta(days=7)
    fourteen_days_ahead = today + timedelta(days=14)

    # 1. KPI Cards
    all_items = db.query(Item).filter(Item.is_active == True).all()
    total_items = len(all_items)

    # Pre-aggregate usable stock across all active batches in 1 single SQL query
    usable_rows = (
        db.query(Batch.item_id, func.sum(Batch.quantity))
        .filter(
            Batch.status == "active",
            Batch.quantity > 0,
            Batch.expiry_date >= today
        )
        .group_by(Batch.item_id)
        .all()
    )
    usable_map = {row[0]: float(row[1] or 0.0) for row in usable_rows}

    total_stock_value = 0.0
    low_stock_count = 0
    category_map = {}

    for it in all_items:
        usable = usable_map.get(it.id, 0.0)
        val = usable * it.cost_per_unit
        total_stock_value += val
        if usable <= it.reorder_level:
            low_stock_count += 1

        cat = it.category.title()
        if cat not in category_map:
            category_map[cat] = {"count": 0, "value": 0.0, "usable_units": 0.0}
        category_map[cat]["count"] += 1
        category_map[cat]["value"] += val
        category_map[cat]["usable_units"] += usable

    # Items with at least one forecast run. There is no measured accuracy figure yet,
    # so the dashboard reports coverage instead of a made-up percentage.
    items_forecast = db.query(func.count(func.distinct(ForecastRun.item_id))).scalar() or 0

    # 2. Charts Data
    # A) Stock by Category
    stock_by_category = [
        {"category": k, "value": round(v["value"], 2), "item_count": v["count"], "units": round(v["usable_units"], 1)}
        for k, v in sorted(category_map.items(), key=lambda x: x[1]["value"], reverse=True)
    ]

    # B) Consumption Trend (Past 30 Days)
    daily_consumption_records = (
        db.query(
            StockTransaction.transaction_date,
            func.sum(StockTransaction.total_cost).label("cost"),
            func.sum(StockTransaction.quantity).label("qty"),
            func.avg(StockTransaction.diners_count).label("diners")
        )
        .filter(
            StockTransaction.transaction_type.in_(["issue_fefo", "issue"]),
            StockTransaction.transaction_date >= thirty_days_ago
        )
        .group_by(StockTransaction.transaction_date)
        .order_by(StockTransaction.transaction_date.asc())
        .all()
    )

    consumption_trend = [
        {
            "date": r[0].strftime("%b %d"),
            "cost": round(float(r[1] or 0), 2),
            "quantity": round(float(r[2] or 0), 1),
            "diners": int(r[3]) if r[3] else None
        }
        for r in daily_consumption_records
    ]

    # C) Wastage by Reason (optimized to aggregate directly in SQL)
    wastage_reason_rows = (
        db.query(
            StockTransaction.wastage_reason,
            func.sum(StockTransaction.total_cost)
        )
        .filter(
            StockTransaction.transaction_type == "waste",
            StockTransaction.transaction_date >= thirty_days_ago
        )
        .group_by(StockTransaction.wastage_reason)
        .all()
    )

    wastage_cost_month = round(sum(float(row[1] or 0.0) for row in wastage_reason_rows), 2)
    wastage_by_reason = [
        {
            "name": (row[0] or "other").replace("_", " ").title(),
            "value": round(float(row[1] or 0.0), 2)
        }
        for row in sorted(wastage_reason_rows, key=lambda x: float(x[1] or 0.0), reverse=True)
    ]

    # D) Expiry Timeline (Next 14 Days) - single aggregated GROUP BY query instead of 14 loop queries
    expiry_rows = (
        db.query(
            Batch.expiry_date,
            func.count(Batch.id),
            func.sum(Batch.quantity * Batch.cost_per_unit)
        )
        .filter(
            Batch.status == "active",
            Batch.quantity > 0,
            Batch.expiry_date >= today,
            Batch.expiry_date < fourteen_days_ahead
        )
        .group_by(Batch.expiry_date)
        .all()
    )
    expiry_map = {row[0]: (int(row[1] or 0), float(row[2] or 0.0)) for row in expiry_rows}

    expiry_timeline = []
    for d in range(14):
        target_day = today + timedelta(days=d)
        cnt, val = expiry_map.get(target_day, (0, 0.0))
        expiry_timeline.append({
            "date": target_day.strftime("%b %d"),
            "iso_date": target_day.strftime("%Y-%m-%d"),
            "day_name": target_day.strftime("%a"),
            "day_number": target_day.strftime("%d"),
            "batches_count": cnt,
            "risk_value": round(val, 2)
        })

    # 3. Live Alert Feed
    recent_alerts = (
        db.query(SystemAlert)
        .order_by(SystemAlert.created_at.desc())
        .limit(6)
        .all()
    )
    alerts_feed = [
        {
            "id": a.id,
            "title": a.title,
            "message": a.message,
            "severity": a.severity,
            "alert_type": a.alert_type,
            "time_ago": "Recent"
        }
        for a in recent_alerts
    ]

    # 4. Top FEFO Picks Preview (Eager load Item in 1 JOIN query to avoid N+1 queries)
    urgent_batches = (
        db.query(Batch)
        .options(joinedload(Batch.item))
        .filter(
            Batch.status == "active",
            Batch.quantity > 0,
            Batch.expiry_date >= today,
            Batch.expiry_date <= today + timedelta(days=14)
        )
        .order_by(Batch.expiry_date.asc())
        .limit(30)
        .all()
    )
    fefo_picks_preview = [
        {
            "id": b.id,
            "item_name": b.item.name,
            "category": b.item.category,
            "batch_number": b.batch_number,
            "quantity": b.quantity,
            "unit": b.item.unit,
            "expiry_date": b.expiry_date.strftime("%Y-%m-%d"),
            "days_left": (b.expiry_date - today).days,
            "cost_loss_risk": round(b.quantity * b.cost_per_unit, 2),
            "location": b.storage_location or b.item.storage_location
        }
        for b in urgent_batches
    ]

    # 5. Today's Briefing calculation (aligned with KPI & timeline 7-day window)
    expiring_batches_7d = (
        db.query(Batch)
        .options(joinedload(Batch.item))
        .filter(
            Batch.status == "active",
            Batch.quantity > 0,
            Batch.expiry_date >= today,
            Batch.expiry_date <= seven_days_ahead
        )
        .order_by(Batch.expiry_date.asc())
        .all()
    )
    expiring_in_7d_count = len(expiring_batches_7d)
    if expiring_batches_7d:
        total_crit_risk = sum(b.quantity * b.cost_per_unit for b in expiring_batches_7d)
        top_risk_batch = max(expiring_batches_7d, key=lambda b: b.quantity * b.cost_per_unit)
        top_item = top_risk_batch.item.name
        top_qty = top_risk_batch.quantity
        top_unit = top_risk_batch.item.unit
        top_expiry = top_risk_batch.expiry_date.strftime("%d %b")
        top_val = round(top_risk_batch.quantity * top_risk_batch.cost_per_unit)

        # Format quantity cleanly without trailing zero (e.g. "54 kg" instead of "54.0 kg")
        qty_str = f"{int(top_qty)}" if top_qty == int(top_qty) else f"{top_qty:.1f}"

        # Extract core short name for button (e.g. "Paneer" from "Fresh Malai Paneer")
        top_item_short = "Paneer" if "paneer" in top_item.lower() else top_item.split()[-1]

        # Distinguish urgent (<3d) vs upcoming (<=7d) window
        urgent_3d = [b for b in expiring_batches_7d if b.expiry_date <= today + timedelta(days=3)]
        if urgent_3d:
            time_window = "72 hours"
            briefing_severity = "critical"
        else:
            time_window = "7 days"
            briefing_severity = "warning"

        # Exactly two sentences: Sentence 1 about total risk, Sentence 2 about single best action (no duplicate batch count, uses "wastage")
        briefing_sentence = (
            f"Total inventory risk stands at ₹{round(total_crit_risk):,} across batches expiring within {time_window}. "
            f"Issue {qty_str} {top_unit} of {top_item} before {top_expiry} to avoid ₹{top_val:,} in wastage."
        )
        briefing_action_item = top_item
        briefing_action_label = f"Issue {qty_str} {top_unit} {top_item_short}"
        briefing_top_qty_str = f"{qty_str} {top_unit}"
        briefing_top_item_short = top_item_short
    else:
        briefing_sentence = (
            "Total inventory is healthy with zero critical expiries scheduled over the next 7 days. "
            "All planned dining sessions remain on track."
        )
        briefing_severity = "healthy"
        briefing_action_item = None
        briefing_action_label = "Issue stock"
        briefing_top_qty_str = None
        briefing_top_item_short = None

    return {
        "kpis": {
            "total_items": total_items,
            "stock_value_inr": round(total_stock_value, 2),
            "low_stock_items": low_stock_count,
            "expiring_in_7_days": expiring_in_7d_count,
            "wastage_cost_month_inr": wastage_cost_month,
            "items_forecast": items_forecast,
            # Kept for older clients; no measured accuracy exists, so these are empty.
            "forecast_accuracy_pct": None,
            "forecast_delta_pct": None
        },
        "charts": {
            "stock_by_category": stock_by_category,
            "consumption_trend": consumption_trend,
            "wastage_by_reason": wastage_by_reason,
            "expiry_timeline": expiry_timeline
        },
        "today_briefing": {
            "sentence": briefing_sentence,
            "severity": briefing_severity,
            "critical_count": len(expiring_batches_7d),
            "risk_value": round(total_crit_risk) if expiring_batches_7d else 0,
            "action_item": briefing_action_item,
            "action_label": briefing_action_label,
            "top_qty_str": briefing_top_qty_str,
            "top_item_short": briefing_top_item_short
        },
        "alerts_feed": alerts_feed,
        "fefo_picks_preview": fefo_picks_preview
    }
