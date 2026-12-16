import csv
import io
from datetime import date, datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, selectinload, joinedload

from backend.app.core.database import get_db
from backend.app.models.inventory import Item
from backend.app.models.purchase_order import PurchaseOrder, PurchaseOrderItem
from backend.app.schemas.purchase_order import (
    SupplierGroupedSuggestion, PurchaseOrderCreate, PurchaseOrderItemCreate,
    PurchaseOrderResponse, PurchaseOrderItemResponse
)
from backend.app.services.reorder_engine import compute_purchase_suggestions
from backend.app.api.deps import get_current_user, require_roles, require_manager_or_admin
from backend.app.models.user import User

router = APIRouter(prefix="/reorders", tags=["Reorders & Purchasing"])

@router.get("/suggestions", response_model=List[SupplierGroupedSuggestion])
def get_reorder_suggestions(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    """Computes automated purchase recommendations grouped by vendor."""
    return compute_purchase_suggestions(db)

@router.get("/orders", response_model=List[PurchaseOrderResponse])
def get_purchase_orders(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    query = db.query(PurchaseOrder)
    if status and status != "all":
        query = query.filter(PurchaseOrder.status == status)

    pos = (
        query.options(selectinload(PurchaseOrder.items).joinedload(PurchaseOrderItem.item))
        .order_by(PurchaseOrder.created_at.desc())
        .all()
    )
    results = []

    for po in pos:
        items = []
        for poi in po.items:
            it = poi.item
            items.append(PurchaseOrderItemResponse(
                id=poi.id,
                item_id=poi.item_id,
                item_name=it.name if it else "Unknown",
                suggested_quantity=poi.suggested_quantity,
                ordered_quantity=poi.ordered_quantity,
                unit=poi.unit,
                unit_price=poi.unit_price,
                total_price=poi.total_price,
                reorder_reason=poi.reorder_reason
            ))

        results.append(PurchaseOrderResponse(
            id=po.id,
            po_number=po.po_number,
            supplier=po.supplier,
            order_date=po.order_date,
            expected_delivery_date=po.expected_delivery_date,
            total_amount=po.total_amount,
            status=po.status,
            notes=po.notes,
            created_by=po.created_by,
            created_at=po.created_at,
            items=items
        ))
    return results

@router.post("/orders", response_model=PurchaseOrderResponse)
def create_purchase_order(
    po_in: PurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    """Generates official Purchase Order from suggestions with item lines."""
    po_num = f"PO-{datetime.now().strftime('%Y%m%d')}-{db.query(PurchaseOrder).count() + 101}"
    
    po = PurchaseOrder(
        po_number=po_num,
        supplier=po_in.supplier,
        order_date=date.today(),
        expected_delivery_date=po_in.expected_delivery_date or (date.today() + timedelta(days=2)),
        notes=po_in.notes or f"Generated via KitchenIQ automated suggestion engine for {po_in.supplier}",
        created_by=current_user.name,
        status="generated"
    )
    db.add(po)
    db.flush()

    total_sum = 0.0
    for it_in in po_in.items:
        it = db.query(Item).filter(Item.id == it_in.item_id).first()
        if not it:
            continue
        line_total = round(it_in.ordered_quantity * it_in.unit_price, 2)
        total_sum += line_total

        poi = PurchaseOrderItem(
            purchase_order_id=po.id,
            item_id=it.id,
            suggested_quantity=it_in.ordered_quantity,
            ordered_quantity=it_in.ordered_quantity,
            unit=it.unit,
            unit_price=it_in.unit_price,
            total_price=line_total,
            reorder_reason="Automated lead-time reorder"
        )
        db.add(poi)

    po.total_amount = round(total_sum, 2)
    db.commit()
    db.refresh(po)

    return get_purchase_orders(status=None, db=db)[0]

@router.post("/orders/generate-from-supplier", response_model=PurchaseOrderResponse)
def quick_generate_po_for_supplier(
    supplier: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    """One-click generation of PO for all suggestions of a specific supplier."""
    grouped = compute_purchase_suggestions(db)
    target_group = next((g for g in grouped if g.supplier.strip().lower() == supplier.strip().lower()), None)
    
    if not target_group:
        raise HTTPException(status_code=400, detail=f"No active purchase suggestions found for supplier '{supplier}'")

    po_items = [
        PurchaseOrderItemCreate(
            item_id=si.item_id,
            ordered_quantity=si.suggested_order_quantity,
            unit_price=si.cost_per_unit
        )
        for si in target_group.items
    ]

    po_create = PurchaseOrderCreate(
        supplier=target_group.supplier,
        expected_delivery_date=date.today() + timedelta(days=2),
        notes="Automated 1-Click PO Generation based on FEFO safety buffer & lead-time forecast",
        items=po_items
    )

    return create_purchase_order(po_create, db, current_user)

@router.get("/orders/{po_id}/export/csv")
def export_po_csv(
    po_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase Order not found")

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["PO Number", po.po_number])
    writer.writerow(["Supplier", po.supplier])
    writer.writerow(["Order Date", po.order_date])
    writer.writerow(["Expected Delivery", po.expected_delivery_date])
    writer.writerow(["Total Amount (INR)", po.total_amount])
    writer.writerow([])
    writer.writerow(["Item ID", "Item Name", "Quantity", "Unit", "Unit Price (INR)", "Line Total (INR)", "Reason"])

    for item in po.items:
        it_name = item.item.name if item.item else "Unknown"
        writer.writerow([
            item.item_id, it_name, item.ordered_quantity, item.unit,
            item.unit_price, item.total_price, item.reorder_reason or ""
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=PO_{po.po_number}.csv"}
    )
