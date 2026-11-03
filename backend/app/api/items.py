import csv
import io
from datetime import date, datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.inventory import Item, Batch
from backend.app.schemas.inventory import ItemCreate, ItemUpdate, ItemResponse, BatchResponse
from backend.app.api.deps import get_current_user, require_roles
from backend.app.models.user import User

router = APIRouter(prefix="/items", tags=["Inventory Items"])

def compute_item_status(item: Item, today: date) -> str:
    active_batches = [b for b in item.batches if b.status == "active" and b.quantity > 0]
    usable_stock = sum(b.quantity for b in active_batches if b.expiry_date >= today)
    expired_batches = [b for b in active_batches if b.expiry_date < today]
    expiring_soon_batches = [b for b in active_batches if today <= b.expiry_date <= today + timedelta(days=7)]

    if usable_stock == 0:
        if expired_batches:
            return "expired"
        return "out_of_stock"
    if usable_stock <= item.safety_stock:
        return "critical"
    if usable_stock <= item.reorder_level:
        return "low"
    if expiring_soon_batches:
        return "expiring_soon"
    return "in_stock"

def enrich_item_response(item: Item, today: date) -> ItemResponse:
    active_batches = [b for b in item.batches if b.status == "active" and b.quantity > 0]
    usable_stock = sum(b.quantity for b in active_batches if b.expiry_date >= today)
    expired_stock = sum(b.quantity for b in active_batches if b.expiry_date < today)
    total_stock = usable_stock + expired_stock
    stock_val = sum(b.quantity * (b.cost_per_unit or item.cost_per_unit) for b in active_batches)

    batches_resp = [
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
        for b in sorted(item.batches, key=lambda x: (x.expiry_date, x.received_date))
    ]

    status = compute_item_status(item, today)

    return ItemResponse(
        id=item.id,
        name=item.name,
        code=item.code,
        category=item.category,
        unit=item.unit,
        reorder_level=item.reorder_level,
        safety_stock=item.safety_stock,
        lead_time_days=item.lead_time_days or 2,
        preferred_supplier=item.preferred_supplier,
        storage_location=item.storage_location,
        cost_per_unit=item.cost_per_unit,
        shelf_life_days=item.shelf_life_days,
        is_active=item.is_active,
        current_stock=round(total_stock, 1),
        usable_stock=round(usable_stock, 1),
        expired_stock=round(expired_stock, 1),
        stock_value=round(stock_val, 2),
        status=status,
        batches_count=len(active_batches),
        batches=batches_resp,
        created_at=item.created_at
    )

@router.get("", response_model=List[ItemResponse])
def get_items(
    category: Optional[str] = None,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = "name",
    db: Session = Depends(get_db)
):
    today = date.today()
    query = db.query(Item).filter(Item.is_active == True)

    if category and category.lower() != "all":
        query = query.filter(Item.category == category.lower())

    if search:
        s = f"%{search.lower()}%"
        query = query.filter(Item.name.ilike(s) | Item.code.ilike(s) | Item.preferred_supplier.ilike(s))

    items = query.all()
    enriched = [enrich_item_response(it, today) for it in items]

    if status_filter and status_filter.lower() != "all":
        enriched = [it for it in enriched if it.status == status_filter.lower()]

    if sort_by == "name":
        enriched.sort(key=lambda x: x.name)
    elif sort_by == "stock_asc":
        enriched.sort(key=lambda x: x.usable_stock)
    elif sort_by == "stock_desc":
        enriched.sort(key=lambda x: x.usable_stock, reverse=True)
    elif sort_by == "value_desc":
        enriched.sort(key=lambda x: x.stock_value, reverse=True)

    return enriched

@router.get("/export/csv")
def export_items_csv(db: Session = Depends(get_db)):
    today = date.today()
    items = db.query(Item).filter(Item.is_active == True).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "ID", "Item Code", "Item Name", "Category", "Unit", "Current Usable Stock",
        "Reorder Level", "Safety Stock", "Cost Per Unit (INR)", "Stock Value (INR)",
        "Preferred Supplier", "Storage Location", "Status"
    ])

    for it in items:
        resp = enrich_item_response(it, today)
        writer.writerow([
            resp.id, resp.code or "", resp.name, resp.category, resp.unit, resp.usable_stock,
            resp.reorder_level, resp.safety_stock, resp.cost_per_unit, resp.stock_value,
            resp.preferred_supplier or "", resp.storage_location or "", resp.status
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=kitcheniq_inventory_{today}.csv"}
    )

@router.post("/import/csv")
def import_items_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = file.file.read().decode("utf-8")
    reader = csv.DictReader(io.StringIO(content))
    added_count = 0
    updated_count = 0

    for row in reader:
        name = row.get("Item Name") or row.get("name")
        if not name:
            continue
        
        category = row.get("Category", "grain").lower()
        unit = row.get("Unit", "kg")
        reorder = float(row.get("Reorder Level", 10.0))
        safety = float(row.get("Safety Stock", 5.0))
        cost = float(row.get("Cost Per Unit (INR)", row.get("cost_per_unit", 50.0)))
        supplier = row.get("Preferred Supplier", row.get("supplier", "Wholesale Mandi"))
        location = row.get("Storage Location", "General Store")

        existing = db.query(Item).filter(Item.name == name).first()
        if existing:
            existing.category = category
            existing.unit = unit
            existing.reorder_level = reorder
            existing.safety_stock = safety
            existing.cost_per_unit = cost
            existing.preferred_supplier = supplier
            existing.storage_location = location
            updated_count += 1
        else:
            new_item = Item(
                name=name,
                category=category,
                unit=unit,
                reorder_level=reorder,
                safety_stock=safety,
                cost_per_unit=cost,
                preferred_supplier=supplier,
                storage_location=location
            )
            db.add(new_item)
            added_count += 1

    db.commit()
    return {"message": "CSV imported successfully", "added": added_count, "updated": updated_count}

@router.post("", response_model=ItemResponse)
def create_item(
    item_in: ItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "kitchen_manager"]))
):
    existing = db.query(Item).filter(Item.name == item_in.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Item with this name already exists")

    item = Item(
        name=item_in.name,
        code=item_in.code,
        category=item_in.category.lower(),
        unit=item_in.unit,
        reorder_level=item_in.reorder_level,
        safety_stock=item_in.safety_stock,
        lead_time_days=item_in.lead_time_days,
        preferred_supplier=item_in.preferred_supplier,
        storage_location=item_in.storage_location,
        cost_per_unit=item_in.cost_per_unit,
        shelf_life_days=item_in.shelf_life_days,
        is_active=True
    )
    db.add(item)
    db.flush()

    # Optional initial batch creation
    if item_in.initial_quantity and item_in.initial_quantity > 0:
        today = date.today()
        exp = item_in.initial_expiry_date or (today + timedelta(days=item_in.shelf_life_days))
        batch = Batch(
            batch_number=f"B-{datetime.now().strftime('%y%m%d%H%M')}",
            item_id=item.id,
            quantity=item_in.initial_quantity,
            initial_quantity=item_in.initial_quantity,
            received_date=today,
            expiry_date=exp,
            supplier=item.preferred_supplier,
            cost_per_unit=item.cost_per_unit,
            storage_location=item.storage_location,
            status="active"
        )
        db.add(batch)

    db.commit()
    return enrich_item_response(item, date.today())

@router.get("/{item_id}", response_model=ItemResponse)
def get_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return enrich_item_response(item, date.today())

@router.put("/{item_id}", response_model=ItemResponse)
def update_item(
    item_id: int,
    item_in: ItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "kitchen_manager"]))
):
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    update_data = item_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(item, field, val)

    db.commit()
    return enrich_item_response(item, date.today())

@router.delete("/{item_id}")
def delete_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin"]))
):
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Soft delete
    item.is_active = False
    db.commit()
    return {"message": f"Item '{item.name}' deactivated successfully"}
