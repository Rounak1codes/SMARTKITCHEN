from datetime import date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.menu import Recipe, RecipeIngredient, MenuPlan
from backend.app.models.inventory import Item, Batch
from backend.app.schemas.menu import (
    RecipeResponse, RecipeCreate, MenuPlanCreate, MenuPlanResponse, MenuRequirementItem
)
from backend.app.api.deps import get_current_user, require_roles
from backend.app.models.user import User

router = APIRouter(prefix="/menu", tags=["Menu & Recipes"])

@router.get("/recipes", response_model=List[RecipeResponse])
def get_recipes(db: Session = Depends(get_db)):
    recipes = db.query(Recipe).all()
    out = []
    for r in recipes:
        ings = []
        for ri in r.ingredients:
            it = ri.item
            ings.append({
                "id": ri.id,
                "item_id": ri.item_id,
                "quantity_per_diner": ri.quantity_per_diner,
                "item_name": it.name if it else "Unknown",
                "unit": it.unit if it else "unit",
                "cost_per_unit": it.cost_per_unit if it else 0.0
            })
        out.append(RecipeResponse(
            id=r.id,
            name=r.name,
            category=r.category,
            description=r.description,
            ingredients=ings,
            created_at=r.created_at
        ))
    return out

@router.post("/recipes", response_model=RecipeResponse)
def create_recipe(
    recipe_in: RecipeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "kitchen_manager"]))
):
    recipe = Recipe(
        name=recipe_in.name,
        category=recipe_in.category,
        description=recipe_in.description
    )
    db.add(recipe)
    db.flush()

    for ing in recipe_in.ingredients:
        ri = RecipeIngredient(
            recipe_id=recipe.id,
            item_id=ing.item_id,
            quantity_per_diner=ing.quantity_per_diner
        )
        db.add(ri)

    db.commit()
    db.refresh(recipe)
    return get_recipes(db)[-1]

@router.get("/plans", response_model=List[MenuPlanResponse])
def get_menu_plans(
    start_date: Optional[date] = None,
    days: int = 7,
    db: Session = Depends(get_db)
):
    """Retrieves weekly menu plans and computes live ingredient requirements vs usable stock."""
    if start_date is None:
        start_date = date.today()
    end_date = start_date + timedelta(days=days)

    plans = (
        db.query(MenuPlan)
        .filter(MenuPlan.plan_date >= start_date, MenuPlan.plan_date <= end_date)
        .order_by(MenuPlan.plan_date.asc(), MenuPlan.meal_type.asc())
        .all()
    )

    today = date.today()
    results = []

    for p in plans:
        recipe = p.recipe
        req_items = []
        has_shortfall = False

        for ing in recipe.ingredients:
            it: Item = ing.item
            needed = round(ing.quantity_per_diner * p.planned_diners, 2)
            
            # Usable non-expired stock
            usable = sum(
                b.quantity for b in it.batches 
                if b.status == "active" and b.quantity > 0 and b.expiry_date >= today
            )
            shortfall = max(0.0, round(needed - usable, 2))

            if shortfall > 0:
                has_shortfall = True
                status = "critical_shortfall" if usable == 0 else "warning"
            else:
                status = "sufficient"

            earliest_exp = None
            active_batches = [b for b in it.batches if b.status == "active" and b.quantity > 0 and b.expiry_date >= today]
            if active_batches:
                earliest_exp = min(b.expiry_date for b in active_batches)

            req_items.append(MenuRequirementItem(
                item_id=it.id,
                item_name=it.name,
                category=it.category,
                unit=it.unit,
                required_quantity=needed,
                current_usable_stock=round(usable, 1),
                shortfall=shortfall,
                status=status,
                cost_estimate=round(needed * it.cost_per_unit, 2),
                earliest_batch_expiry=earliest_exp
            ))

        results.append(MenuPlanResponse(
            id=p.id,
            plan_date=p.plan_date,
            meal_type=p.meal_type,
            recipe_id=p.recipe_id,
            recipe_name=recipe.name,
            recipe_category=recipe.category,
            planned_diners=p.planned_diners,
            notes=p.notes,
            requirements=req_items,
            has_shortfall=has_shortfall,
            created_at=p.created_at
        ))

    return results

@router.post("/plans", response_model=MenuPlanResponse)
def create_menu_plan(
    plan_in: MenuPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "kitchen_manager"]))
):
    plan = MenuPlan(
        plan_date=plan_in.plan_date,
        meal_type=plan_in.meal_type,
        recipe_id=plan_in.recipe_id,
        planned_diners=plan_in.planned_diners,
        notes=plan_in.notes
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    matching = get_menu_plans(start_date=plan.plan_date, days=0, db=db)
    return next((p for p in matching if p.id == plan.id), matching[0])

@router.delete("/plans/{plan_id}")
def delete_menu_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "kitchen_manager"]))
):
    plan = db.query(MenuPlan).filter(MenuPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    db.delete(plan)
    db.commit()
    return {"message": "Plan deleted successfully"}
