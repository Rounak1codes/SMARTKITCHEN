from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload, selectinload

from backend.app.core.database import get_db
from backend.app.models.inventory import Item, Batch
from backend.app.models.menu import MenuPlan, Recipe, RecipeIngredient
from backend.app.schemas.transaction import (
    FEFOIssueRequest, FEFOIssueResponse, FEFOBatchAllocation
)
from backend.app.services.fefo_engine import (
    issue_stock_fefo, get_fefo_allocations, allocate_batches_fefo, FEFOException
)
from backend.app.api.deps import get_current_user, require_auth
from backend.app.models.user import User

router = APIRouter(prefix="/fefo", tags=["FEFO Engine"])

@router.post("/preview", response_model=FEFOIssueResponse)
def preview_fefo_allocation(
    req: FEFOIssueRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """Previews batch allocation breakdown without updating database stock."""
    item = db.query(Item).filter(Item.id == req.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    try:
        allocs, total_allocated, shortfall = get_fefo_allocations(
            db, req.item_id, req.quantity, date.today()
        )
    except FEFOException as e:
        raise HTTPException(status_code=400, detail=str(e))

    formatted_allocs = [
        FEFOBatchAllocation(
            batch_id=a["batch_id"],
            batch_number=a["batch_number"],
            expiry_date=a["expiry_date"],
            storage_location=a["storage_location"],
            available_in_batch=a["available_in_batch"],
            deducted_quantity=a["deducted_quantity"],
            remaining_in_batch=a["remaining_in_batch"],
            unit_cost=a["unit_cost"],
            total_cost=a["total_cost"],
            rationale=a["rationale"]
        )
        for a in allocs
    ]

    return FEFOIssueResponse(
        success=(shortfall == 0),
        item_id=item.id,
        item_name=item.name,
        unit=item.unit,
        requested_quantity=req.quantity,
        issued_quantity=total_allocated,
        shortfall=shortfall,
        allocations=formatted_allocs,
        explanation=f"FEFO Preview: {total_allocated:.1f} {item.unit} split across {len(formatted_allocs)} batch(es)."
    )

@router.post("/issue", response_model=FEFOIssueResponse)
def execute_fefo_issue(
    req: FEFOIssueRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Executes FEFO stock issue with multi-batch deduction and audit trail."""
    try:
        res = issue_stock_fefo(
            db=db,
            item_id=req.item_id,
            quantity=req.quantity,
            meal_type=req.meal_type,
            diners_count=req.diners_count,
            notes=req.notes,
            created_by=current_user.name,
            as_of_date=date.today()
        )
        return res
    except FEFOException as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/pick-list")
def get_today_fefo_pick_list(
    plan_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """
    FEFO Pick List: Analyzes planned menu for the date, calculates aggregate ingredient needs,
    and returns a sequence of exact batches to pick by earliest expiry and storage location.
    """
    if plan_date is None:
        plan_date = date.today()

    plans = (
        db.query(MenuPlan)
        .options(
            joinedload(MenuPlan.recipe)
            .selectinload(Recipe.ingredients)
            .joinedload(RecipeIngredient.item)
        )
        .filter(MenuPlan.plan_date == plan_date)
        .all()
    )
    
    # Aggregate requirements by item_id
    item_requirements = {}
    for plan in plans:
        recipe = plan.recipe
        for ing in recipe.ingredients:
            total_needed = round(ing.quantity_per_diner * plan.planned_diners, 2)
            if ing.item_id not in item_requirements:
                item_requirements[ing.item_id] = {
                    "item": ing.item,
                    "total_needed": 0.0,
                    "meals": []
                }
            item_requirements[ing.item_id]["total_needed"] += total_needed
            item_requirements[ing.item_id]["meals"].append(f"{plan.meal_type.title()} ({plan.planned_diners} diners)")

    # Pre-fetch all active batches for required items in 1 query
    batches_by_item = {}
    if item_requirements:
        all_batches = (
            db.query(Batch)
            .filter(
                Batch.item_id.in_(item_requirements.keys()),
                Batch.quantity > 0,
                Batch.status == "active",
                Batch.expiry_date >= plan_date,
            )
            .order_by(Batch.expiry_date.asc(), Batch.received_date.asc())
            .all()
        )
        for b in all_batches:
            batches_by_item.setdefault(b.item_id, []).append(b)

    pick_items = []
    pick_sequence = 1

    for item_id, data in item_requirements.items():
        it: Item = data["item"]
        needed = data["total_needed"]

        allocs, total_allocated, shortfall = allocate_batches_fefo(
            it, batches_by_item.get(it.id, []), needed, plan_date
        )

        for a in allocs:
            pick_items.append({
                "sequence": pick_sequence,
                "item_id": it.id,
                "item_name": it.name,
                "category": it.category,
                "unit": it.unit,
                "batch_id": a["batch_id"],
                "batch_number": a["batch_number"],
                "expiry_date": a["expiry_date"].strftime("%Y-%m-%d"),
                "days_to_expiry": (a["expiry_date"] - plan_date).days,
                "storage_location": a["storage_location"],
                "pick_quantity": a["deducted_quantity"],
                "available_in_batch": a["available_in_batch"],
                "status": "Ready to Pick",
                "used_for_meals": ", ".join(data["meals"]),
                "rationale": a["rationale"]
            })
            pick_sequence += 1

        if shortfall > 0:
            pick_items.append({
                "sequence": pick_sequence,
                "item_id": it.id,
                "item_name": it.name,
                "category": it.category,
                "unit": it.unit,
                "batch_id": None,
                "batch_number": "SHORTFALL",
                "expiry_date": "N/A",
                "days_to_expiry": 0,
                "storage_location": it.storage_location or "General Store",
                "pick_quantity": shortfall,
                "available_in_batch": 0.0,
                "status": "SHORTFALL / DEFICIT",
                "used_for_meals": ", ".join(data["meals"]),
                "rationale": f"Insufficient stock: Short by {shortfall:.1f} {it.unit}!"
            })
            pick_sequence += 1

    return {
        "plan_date": plan_date.strftime("%Y-%m-%d"),
        "total_pick_tasks": len(pick_items),
        "picks": pick_items
    }
