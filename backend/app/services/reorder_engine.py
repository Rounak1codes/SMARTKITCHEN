from datetime import date, datetime, timedelta
from typing import List, Dict, Any
from collections import defaultdict
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.app.models.inventory import Item, Batch
from backend.app.models.transaction import StockTransaction
from backend.app.models.alert import SystemAlert
from backend.app.schemas.purchase_order import PurchaseSuggestionItem, SupplierGroupedSuggestion

def get_usable_stock(db: Session, item_id: int, as_of_date: date = None) -> float:
    """Returns non-expired, active quantity across all batches for an item."""
    if as_of_date is None:
        as_of_date = date.today()
    batches = db.query(Batch).filter(
        Batch.item_id == item_id,
        Batch.status == "active",
        Batch.quantity > 0,
        Batch.expiry_date >= as_of_date
    ).all()
    return sum(b.quantity for b in batches)

def estimate_daily_demand(db: Session, item_id: int) -> float:
    """Estimates daily demand based on past 30 days consumption, or item reorder level heuristic."""
    thirty_days_ago = date.today() - timedelta(days=30)
    txs = db.query(StockTransaction).filter(
        StockTransaction.item_id == item_id,
        StockTransaction.transaction_type.in_(["issue_fefo", "issue"]),
        StockTransaction.transaction_date >= thirty_days_ago
    ).all()
    
    if txs:
        total_used = sum(t.quantity for t in txs)
        return max(1.0, total_used / 30.0)
    
    # Heuristic fallback
    item = db.query(Item).filter(Item.id == item_id).first()
    if item:
        return max(1.0, item.reorder_level / 4.0)
    return 5.0

def compute_purchase_suggestions(db: Session) -> List[SupplierGroupedSuggestion]:
    """
    Computes reorder requirements using:
    Suggested Qty = Forecast Demand (over Lead Time) + Safety Stock - Usable Stock
    Triggers when usable stock <= reorder_level OR forecast demand over lead time > usable stock.
    Groups results by supplier.
    Batches queries to prevent N+1 query performance bottleneck.
    """
    today = date.today()
    items = db.query(Item).filter(Item.is_active == True).all()

    # Pre-fetch usable stock for all active items in a single grouped query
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
    usable_stock_map = {row[0]: float(row[1] or 0.0) for row in usable_rows}

    # Pre-fetch 30-day consumption for all items in a single grouped query
    thirty_days_ago = today - timedelta(days=30)
    tx_rows = (
        db.query(StockTransaction.item_id, func.sum(StockTransaction.quantity))
        .filter(
            StockTransaction.transaction_type.in_(["issue_fefo", "issue"]),
            StockTransaction.transaction_date >= thirty_days_ago
        )
        .group_by(StockTransaction.item_id)
        .all()
    )
    consumption_map = {row[0]: float(row[1] or 0.0) for row in tx_rows}

    suggestions_by_supplier = defaultdict(list)

    for item in items:
        usable_stock = usable_stock_map.get(item.id, 0.0)
        lead_time = item.lead_time_days or 2
        
        past_used = consumption_map.get(item.id, 0.0)
        if past_used > 0:
            daily_rate = max(1.0, past_used / 30.0)
        elif item.reorder_level > 0:
            daily_rate = max(1.0, item.reorder_level / 4.0)
        else:
            daily_rate = 5.0

        forecast_demand_lead_time = round(daily_rate * lead_time, 1)

        # Reorder trigger condition
        needs_reorder = (
            usable_stock <= item.reorder_level or
            forecast_demand_lead_time >= usable_stock
        )

        if needs_reorder:
            # Formula: forecast demand over lead time + safety stock - usable stock
            raw_suggested = (forecast_demand_lead_time + item.safety_stock) - usable_stock
            # Standard packaging / batch sizing (min 5 or round up)
            suggested_qty = round(max(item.safety_stock, raw_suggested), 1)

            if usable_stock == 0:
                reorder_reason = "Out of Stock (Stock-out Emergency)"
            elif usable_stock <= item.safety_stock:
                reorder_reason = "Critical: Breached Safety Stock Buffer"
            elif usable_stock <= item.reorder_level:
                reorder_reason = f"Below Reorder Level ({usable_stock:.1f} <= {item.reorder_level:.1f} {item.unit})"
            else:
                reorder_reason = f"Lead-time demand ({forecast_demand_lead_time:.1f}) exceeds usable stock ({usable_stock:.1f})"

            supplier = item.preferred_supplier or "Standard Kitchen Wholesale"
            est_cost = round(suggested_qty * item.cost_per_unit, 2)

            suggestion_item = PurchaseSuggestionItem(
                item_id=item.id,
                item_name=item.name,
                category=item.category,
                unit=item.unit,
                supplier=supplier,
                current_usable_stock=round(usable_stock, 1),
                reorder_level=item.reorder_level,
                safety_stock=item.safety_stock,
                lead_time_days=lead_time,
                forecast_demand_lead_time=forecast_demand_lead_time,
                suggested_order_quantity=suggested_qty,
                cost_per_unit=item.cost_per_unit,
                estimated_total_cost=est_cost,
                reorder_reason=reorder_reason
            )
            suggestions_by_supplier[supplier].append(suggestion_item)

    # Convert to grouped list
    grouped: List[SupplierGroupedSuggestion] = []
    for supplier, s_items in sorted(suggestions_by_supplier.items()):
        total_amt = sum(si.estimated_total_cost for si in s_items)
        grouped.append(SupplierGroupedSuggestion(
            supplier=supplier,
            items_count=len(s_items),
            total_estimated_amount=round(total_amt, 2),
            items=s_items
        ))

    return grouped
