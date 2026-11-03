from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.alert import SystemAlert
from backend.app.schemas.alert import AlertResponse
from backend.app.services.expiry_scheduler import scan_and_generate_alerts

router = APIRouter(prefix="/alerts", tags=["System Alerts & Notifications"])

@router.get("", response_model=List[AlertResponse])
def get_alerts(
    unread_only: bool = False,
    severity: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(SystemAlert)
    if unread_only:
        query = query.filter(SystemAlert.is_read == False)
    if severity and severity != "all":
        query = query.filter(SystemAlert.severity == severity)

    alerts = query.order_by(SystemAlert.created_at.desc()).limit(limit).all()

    results = []
    for a in alerts:
        it = a.item
        results.append(AlertResponse(
            id=a.id,
            title=a.title,
            message=a.message,
            alert_type=a.alert_type,
            severity=a.severity,
            item_id=a.item_id,
            item_name=it.name if it else None,
            batch_id=a.batch_id,
            is_read=a.is_read,
            action_taken=a.action_taken,
            created_at=a.created_at
        ))
    return results

@router.get("/count")
def get_unread_count(db: Session = Depends(get_db)):
    unread_count = db.query(SystemAlert).filter(SystemAlert.is_read == False).count()
    has_critical = db.query(SystemAlert).filter(
        SystemAlert.is_read == False,
        SystemAlert.severity == "critical"
    ).count() > 0

    return {
        "unread_count": unread_count,
        "has_critical": has_critical,
        "badge_color": "critical" if has_critical else ("warning" if unread_count > 0 else "neutral")
    }

@router.post("/{alert_id}/read")
def mark_alert_as_read(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(SystemAlert).filter(SystemAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.is_read = True
    db.commit()
    return {"message": "Alert marked as read"}

@router.post("/mark-all-read")
def mark_all_alerts_read(db: Session = Depends(get_db)):
    db.query(SystemAlert).filter(SystemAlert.is_read == False).update({"is_read": True})
    db.commit()
    return {"message": "All alerts marked as read"}

@router.post("/scan")
def trigger_alert_scan(db: Session = Depends(get_db)):
    """Triggers an on-demand scan of inventory batches and stock levels."""
    scan_and_generate_alerts(db)
    return {"message": "Alert scan executed successfully"}
