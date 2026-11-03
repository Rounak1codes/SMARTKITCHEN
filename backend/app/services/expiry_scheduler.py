from datetime import date, timedelta
from sqlalchemy.orm import Session
from backend.app.models.inventory import Item, Batch
from backend.app.models.alert import SystemAlert

def scan_and_generate_alerts(db: Session):
    """
    Scans inventory batches against 3, 7, and 14-day expiry thresholds and
    checks stock levels against reorder levels, generating proactive alerts.
    """
    today = date.today()
    three_days = today + timedelta(days=3)
    seven_days = today + timedelta(days=7)
    fourteen_days = today + timedelta(days=14)

    # 1. Batch Expiry Scanning
    active_batches = (
        db.query(Batch)
        .filter(Batch.status == "active", Batch.quantity > 0)
        .all()
    )

    for b in active_batches:
        item = b.item
        item_name = item.name if item else f"Item #{b.item_id}"
        days_left = (b.expiry_date - today).days

        if days_left < 0:
            # Already expired!
            b.status = "expired"
            existing = db.query(SystemAlert).filter(
                SystemAlert.batch_id == b.id,
                SystemAlert.alert_type == "expired"
            ).first()
            if not existing:
                alert = SystemAlert(
                    title=f"Expired Batch: {item_name}",
                    message=f"Batch #{b.batch_number} ({b.quantity} {item.unit}) expired on {b.expiry_date}. Must be removed from storage.",
                    alert_type="expired",
                    severity="critical",
                    item_id=b.item_id,
                    batch_id=b.id
                )
                db.add(alert)
        elif days_left <= 3:
            existing = db.query(SystemAlert).filter(
                SystemAlert.batch_id == b.id,
                SystemAlert.alert_type == "expiry_3d"
            ).first()
            if not existing:
                alert = SystemAlert(
                    title=f"Urgent Expiry (<=3 Days): {item_name}",
                    message=f"Batch #{b.batch_number} ({b.quantity} {item.unit}) expires in {days_left} day(s) on {b.expiry_date}. Action: Issue via FEFO immediately or donate.",
                    alert_type="expiry_3d",
                    severity="critical",
                    item_id=b.item_id,
                    batch_id=b.id
                )
                db.add(alert)
        elif days_left <= 7:
            existing = db.query(SystemAlert).filter(
                SystemAlert.batch_id == b.id,
                SystemAlert.alert_type == "expiry_7d"
            ).first()
            if not existing:
                alert = SystemAlert(
                    title=f"Near-Expiry (7 Days): {item_name}",
                    message=f"Batch #{b.batch_number} ({b.quantity} {item.unit}) expires on {b.expiry_date}. Plan into upcoming weekly menu.",
                    alert_type="expiry_7d",
                    severity="warning",
                    item_id=b.item_id,
                    batch_id=b.id
                )
                db.add(alert)

    # 2. Low Stock & Reorder Scanning
    items = db.query(Item).filter(Item.is_active == True).all()
    for it in items:
        usable = sum(
            b.quantity for b in it.batches 
            if b.status == "active" and b.quantity > 0 and b.expiry_date >= today
        )
        if usable == 0:
            existing = db.query(SystemAlert).filter(
                SystemAlert.item_id == it.id,
                SystemAlert.alert_type == "stockout",
                SystemAlert.is_read == False
            ).first()
            if not existing:
                db.add(SystemAlert(
                    title=f"Stock-Out: {it.name}",
                    message=f"{it.name} has zero usable stock in storage! Kitchen operations at risk.",
                    alert_type="stockout",
                    severity="critical",
                    item_id=it.id
                ))
        elif usable <= it.safety_stock:
            existing = db.query(SystemAlert).filter(
                SystemAlert.item_id == it.id,
                SystemAlert.alert_type == "safety_stock_breach",
                SystemAlert.is_read == False
            ).first()
            if not existing:
                db.add(SystemAlert(
                    title=f"Safety Buffer Breached: {it.name}",
                    message=f"{it.name} is at {usable:.1f} {it.unit}, below safety buffer ({it.safety_stock} {it.unit}). Emergency reorder advised.",
                    alert_type="safety_stock_breach",
                    severity="critical",
                    item_id=it.id
                ))
        elif usable <= it.reorder_level:
            existing = db.query(SystemAlert).filter(
                SystemAlert.item_id == it.id,
                SystemAlert.alert_type == "reorder_alert",
                SystemAlert.is_read == False
            ).first()
            if not existing:
                db.add(SystemAlert(
                    title=f"Reorder Level Reached: {it.name}",
                    message=f"{it.name} stock ({usable:.1f} {it.unit}) has dropped below reorder point ({it.reorder_level} {it.unit}).",
                    alert_type="reorder_alert",
                    severity="warning",
                    item_id=it.id
                ))

    db.commit()
