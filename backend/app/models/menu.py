from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, date
from backend.app.core.database import Base
from backend.app.models.organization import TenantMixin

class Recipe(TenantMixin, Base):
    __tablename__ = "recipes"
    __table_args__ = (UniqueConstraint("organization_id", "name", name="uq_recipes_org_name"),)

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    category = Column(String, default="curry")  # rice_dish, dal, curry, bread, dessert, breakfast
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    ingredients = relationship("RecipeIngredient", back_populates="recipe", cascade="all, delete-orphan")
    menu_plans = relationship("MenuPlan", back_populates="recipe")

class RecipeIngredient(TenantMixin, Base):
    __tablename__ = "recipe_ingredients"

    id = Column(Integer, primary_key=True, index=True)
    recipe_id = Column(Integer, ForeignKey("recipes.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    quantity_per_diner = Column(Float, nullable=False)  # in item's unit per diner
    
    recipe = relationship("Recipe", back_populates="ingredients")
    item = relationship("Item")

class MenuPlan(TenantMixin, Base):
    __tablename__ = "menu_plans"

    id = Column(Integer, primary_key=True, index=True)
    plan_date = Column(Date, index=True, nullable=False)
    meal_type = Column(String, index=True, nullable=False)  # breakfast, lunch, snacks, dinner
    recipe_id = Column(Integer, ForeignKey("recipes.id"), nullable=False)
    planned_diners = Column(Integer, nullable=False, default=450)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    recipe = relationship("Recipe", back_populates="menu_plans")
