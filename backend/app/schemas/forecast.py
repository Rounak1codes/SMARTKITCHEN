from pydantic import BaseModel
from typing import Optional, List, Dict
from datetime import date, datetime

class ModelEvaluation(BaseModel):
    model_name: str
    mae: float
    rmse: float
    description: str
    is_best: bool = False

class ForecastItemPoint(BaseModel):
    target_date: date
    day_name: str
    predicted_demand: float
    confidence_lower: float
    confidence_upper: float
    actual_consumption: Optional[float] = None

class ForecastResponse(BaseModel):
    item_id: int
    item_name: str
    category: str
    unit: str
    best_model: str
    models_evaluation: List[ModelEvaluation]
    forecast_points: List[ForecastItemPoint]
    total_forecast_7d: float
    total_forecast_14d: float
    is_simulated_note: str = "Simulated Benchmark Data"
    last_retrained_at: datetime

class RetrainResponse(BaseModel):
    success: bool
    items_retrained: int
    timestamp: datetime
    message: str
