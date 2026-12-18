from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.inventory import Item
from backend.app.models.forecast import ForecastRun, ItemForecast
from backend.app.schemas.forecast import ForecastResponse, RetrainResponse
from backend.app.services.forecasting_service import (
    forecast_item_demand,
    forecast_items_batch,
    invalidate_forecast_cache,
)
from backend.app.api.deps import get_current_user, require_roles, require_manager_or_admin
from backend.app.models.user import User

router = APIRouter(prefix="/forecasts", tags=["Demand Forecasting (ML)"])

@router.get("/item/{item_id}", response_model=ForecastResponse)
def get_forecast_for_item(
    item_id: int,
    days_ahead: int = 14,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    """
    Computes time-series features, evaluates Baseline vs Linear vs RF vs GBR,
    and returns 14-day demand forecast with confidence intervals.
    """
    try:
        return forecast_item_demand(db, item_id, days_ahead)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/summary")
def get_all_forecasts_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    """
    Returns top forecasted items for the upcoming 7 days to display in dashboard charts and widgets.
    """
    core_items = (
        db.query(Item)
        .filter(Item.is_active == True)
        .order_by(Item.reorder_level.desc())
        .limit(8)
        .all()
    )

    forecasts = forecast_items_batch(db, core_items, 7)
    summaries = []
    for it, fc in zip(core_items, forecasts):
        summaries.append({
            "item_id": it.id,
            "item_name": it.name,
            "category": it.category,
            "unit": it.unit,
            "best_model": fc.best_model,
            "total_7d_demand": fc.total_forecast_7d,
            "models_comparison": [
                {"model": m.model_name, "mae": m.mae, "rmse": m.rmse, "is_best": m.is_best}
                for m in fc.models_evaluation
            ],
            "daily_forecast": [
                {"date": p.target_date.strftime("%Y-%m-%d"), "day": p.day_name, "demand": p.predicted_demand}
                for p in fc.forecast_points
            ]
        })

    return {
        "dataset_notice": "Simulated Institutional Benchmark Dataset",
        "items": summaries
    }

@router.post("/retrain", response_model=RetrainResponse)
def retrain_models(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin)
):
    """
    Retrains the models for every active item on its issue history and saves the result:
    one ForecastRun per item (each model's MAE/RMSE and the winner) plus its 14 daily
    predictions. Earlier runs are kept so predictions can later be compared with actuals.
    """
    items = db.query(Item).filter(Item.is_active == True).all()
    invalidate_forecast_cache()  # retrain on current data, not a cached fit
    results = forecast_items_batch(db, items, days_ahead=14)

    for res in results:
        # models_evaluation is always baseline, linear, random forest, gradient boosting.
        (b, l, rf, gbr) = res.models_evaluation
        run = ForecastRun(
            item_id=res.item_id,
            baseline_mae=b.mae, baseline_rmse=b.rmse,
            linear_mae=l.mae, linear_rmse=l.rmse,
            rf_mae=rf.mae, rf_rmse=rf.rmse,
            gbr_mae=gbr.mae, gbr_rmse=gbr.rmse,
            best_model=res.best_model.lower().replace(" ", "_"),
            is_simulated=True,
        )
        run.predictions = [
            ItemForecast(
                item_id=res.item_id,
                target_date=p.target_date,
                predicted_demand=p.predicted_demand,
                confidence_lower=p.confidence_lower,
                confidence_upper=p.confidence_upper,
            )
            for p in res.forecast_points
        ]
        db.add(run)
    db.commit()
    count = len(results)

    return RetrainResponse(
        success=True,
        items_retrained=count,
        timestamp=datetime.utcnow(),
        message=f"Successfully retrained ML models (Baseline, Linear, RF, GBR) across {count} items with updated train/test metrics."
    )
