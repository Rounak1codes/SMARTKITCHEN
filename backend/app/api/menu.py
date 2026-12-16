from datetime import date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload, joinedload
from sqlalchemy import func

from backend.app.core.database import get_db
from backend.app.models.menu import Recipe, RecipeIngredient, MenuPlan
from backend.app.models.inventory import Item, Batch
from backend.app.schemas.menu import (
    RecipeResponse, RecipeCreate, MenuPlanCreate, MenuPlanResponse, MenuRequirementItem
)
from backend.app.api.deps import get_current_user, require_roles, require_manager_or_admin
from backend.app.models.user import User

router = APIRouter(prefix="/menu", tags=["Menu & Recipes"])

@router.get("/recipes", response_model=List[RecipeResponse])
def get_recipes(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    recipes = (
        db.query(Recipe)
        .options(selectinload(Recipe.ingredients).joinedload(RecipeIngredient.item))
        .all()
    )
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
    current_user: User = Depends(require_manager_or_admin)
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
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    """Retrieves weekly menu plans and computes live ingredient requirements vs usable stock."""
    if start_date is None:
        start_date = date.today()
    end_date = start_date + timedelta(days=days)

    plans = (
        db.query(MenuPlan)
        .options(
            joinedload(MenuPlan.recipe)
            .selectinload(Recipe.ingredients)
            .joinedload(RecipeIngredient.item)
        )
        .filter(MenuPlan.plan_date >= start_date, MenuPlan.plan_date <= end_date)
        .order_by(MenuPlan.plan_date.asc(), MenuPlan.meal_type.asc())
        .all()
    )

    today = date.today()
    needed_item_ids = {
        ing.item_id
        for p in plans
        for ing in p.recipe.ingredients
    }
    stock_stats = {}
    if needed_item_ids:
        rows = (
            db.query(
                Batch.item_id,
                func.sum(Batch.quantity),
                func.min(Batch.expiry_date),
            )
            .filter(
                Batch.item_id.in_(needed_item_ids),
                Batch.status == "active",
                Batch.quantity > 0,
                Batch.expiry_date >= today,
            )
            .group_by(Batch.item_id)
            .all()
        )
        stock_stats = {
            iid: (float(qty or 0.0), min_exp)
            for iid, qty, min_exp in rows
        }

    results = []

    for p in plans:
        recipe = p.recipe
        req_items = []
        has_shortfall = False

        for ing in recipe.ingredients:
            it: Item = ing.item
            needed = round(ing.quantity_per_diner * p.planned_diners, 2)

            usable, earliest_exp = stock_stats.get(it.id, (0.0, None))
            shortfall = max(0.0, round(needed - usable, 2))

            if shortfall > 0:
                has_shortfall = True
                status = "critical_shortfall" if usable == 0 else "warning"
            else:
                status = "sufficient"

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
    current_user: User = Depends(require_manager_or_admin)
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
    matching = get_menu_plans(start_date=plan.plan_date, days=0, db=db, current_user=current_user)
    return next((p for p in matching if p.id == plan.id), matching[0])

@router.delete("/plans/{plan_id}")
def delete_menu_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    plan = db.query(MenuPlan).filter(MenuPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    db.delete(plan)
    db.commit()
    return {"message": "Plan deleted successfully"}
