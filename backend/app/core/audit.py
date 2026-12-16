from typing import Optional
from sqlalchemy.orm import Session
from fastapi import Request
from backend.app.models.audit_log import AuditLog

def log_audit_event(
    db: Optional[Session],
    event_type: str,
    user_id: Optional[int] = None,
    actor_email: Optional[str] = None,
    request: Optional[Request] = None,
    details: Optional[str] = None,
) -> Optional[AuditLog]:
    """
    Records an immutable security audit event to the audit_logs table.
    Captures event_type, user_id, actor_email, client ip, timestamp, and metadata.
    """
    if db is None or not hasattr(db, "add"):
        return None
    ip_address = None
    if request:
        # Check forward headers then direct client
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            ip_address = forwarded.split(",")[0].strip()
        elif request.client:
            ip_address = request.client.host

    # Attribute the event to the session's organization, or to the user's when the
    # session is not scoped yet (e.g. login).
    from backend.app.core.tenancy import get_tenant
    organization_id = get_tenant(db)
    if organization_id is None and user_id is not None:
        from backend.app.models.user import User
        organization_id = db.query(User.organization_id).filter(User.id == user_id).scalar()

    log_entry = AuditLog(
        organization_id=organization_id,
        event_type=event_type,
        user_id=user_id,
        actor_email=actor_email,
        ip_address=ip_address,
        details=details
    )
    try:
        db.add(log_entry)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"[Audit Log Warning] Could not persist audit log: {e}")
    return log_entry
