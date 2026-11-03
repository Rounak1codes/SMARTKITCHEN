"""
KitchenIQ ML Demand Forecasting Engine
Academic Context: EVS Project, Dept. of CSBS, BMSIT&M (2026-27)
Team: Priyanshu Shekhar, Rohit Kumar Yadav, Rounak Samanta, Mohd Umair Faiyaz
Guide: Prof. Pradeep Kumar GM

Models compared:
1. Baseline: 7-Day Moving Average / Naive Seasonal
2. Ridge Linear Regression (L2 regularized)
3. Random Forest Regressor (50 decision trees)
4. Gradient Boosting Regressor (Sequential boosted trees)
"""

from backend.app.services.forecasting_service import (
    prepare_time_series_features,
    train_and_evaluate_models,
    forecast_item_demand
)

__all__ = [
    "prepare_time_series_features",
    "train_and_evaluate_models",
    "forecast_item_demand",
]
