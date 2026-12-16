from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, Boolean, Text
from sqlalchemy.orm import relationship
from datetime import datetime, date
from backend.app.core.database import Base
from backend.app.models.organization import TenantMixin

class ForecastRun(TenantMixin, Base):
    __tablename__ = "forecast_runs"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    baseline_mae = Column(Float, nullable=True)
    baseline_rmse = Column(Float, nullable=True)
    linear_mae = Column(Float, nullable=True)
    linear_rmse = Column(Float, nullable=True)
    rf_mae = Column(Float, nullable=True)
    rf_rmse = Column(Float, nullable=True)
    gbr_mae = Column(Float, nullable=True)
    gbr_rmse = Column(Float, nullable=True)
    best_model = Column(String, nullable=False)  # baseline, linear, random_forest, gradient_boosting
    is_simulated = Column(Boolean, default=True)

    item = relationship("Item")
    predictions = relationship("ItemForecast", back_populates="forecast_run", cascade="all, delete-orphan")

class ItemForecast(TenantMixin, Base):
    __tablename__ = "item_forecasts"

    id = Column(Integer, primary_key=True, index=True)
    forecast_run_id = Column(Integer, ForeignKey("forecast_runs.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    target_date = Column(Date, index=True, nullable=False)
    predicted_demand = Column(Float, nullable=False)
    confidence_lower = Column(Float, nullable=True)
    confidence_upper = Column(Float, nullable=True)
    actual_consumption = Column(Float, nullable=True)

    forecast_run = relationship("ForecastRun", back_populates="predictions")
    item = relationship("Item")
