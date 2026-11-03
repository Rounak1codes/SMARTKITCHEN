from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime

class RecipeIngredientBase(BaseModel):
    item_id: int
    quantity_per_diner: float

class RecipeIngredientResponse(RecipeIngredientBase):
    id: int
    item_name: str
    unit: str
    cost_per_unit: float

    class Config:
        from_attributes = True

class RecipeBase(BaseModel):
    name: str
    category: str = "curry"
    description: Optional[str] = None

class RecipeCreate(RecipeBase):
    ingredients: List[RecipeIngredientBase]

class RecipeResponse(RecipeBase):
    id: int
    ingredients: List[RecipeIngredientResponse] = []
    created_at: datetime

    class Config:
        from_attributes = True

class MenuPlanCreate(BaseModel):
    plan_date: date
    meal_type: str  # breakfast, lunch, snacks, dinner
    recipe_id: int
    planned_diners: int = 450
    notes: Optional[str] = None

class MenuRequirementItem(BaseModel):
    item_id: int
    item_name: str
    category: str
    unit: str
    required_quantity: float
    current_usable_stock: float
    shortfall: float
    status: str  # sufficient, warning, critical_shortfall
    cost_estimate: float
    earliest_batch_expiry: Optional[date] = None

class MenuPlanResponse(BaseModel):
    id: int
    plan_date: date
    meal_type: str
    recipe_id: int
    recipe_name: str
    recipe_category: str
    planned_diners: int
    notes: Optional[str] = None
    requirements: List[MenuRequirementItem] = []
    has_shortfall: bool = False

    class Config:
        from_attributes = True
