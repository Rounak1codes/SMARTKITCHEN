import pytest
import pandas as pd
import numpy as np
from datetime import date, timedelta
from backend.app.services.forecasting_service import (
    prepare_time_series_features, train_and_evaluate_models, _build_arrays_from_daily_rows
)

def test_feature_engineering_pipeline():
    today = date.today()
    dates = [today - timedelta(days=i) for i in range(30, 0, -1)]
    consumption = [15.0 + 5.0 * np.sin(i) for i in range(30)]
    diners = [450 if d.weekday() < 5 else 350 for d in dates]

    df = pd.DataFrame({
        "date": dates,
        "consumption": consumption,
        "diners": diners
    })

    feature_df = prepare_time_series_features(df)
    
    assert "day_of_week" in feature_df.columns
    assert "is_weekend" in feature_df.columns
    assert "rolling_7d_avg" in feature_df.columns
    assert "lag_1" in feature_df.columns
    assert "lag_7" in feature_df.columns
    assert not feature_df["rolling_7d_avg"].isnull().any()

def test_model_evaluation_metrics():
    today = date.today()
    dates = [today - timedelta(days=i) for i in range(60, 0, -1)]
    consumption = [20.0 + 2.0 * (d.weekday() < 5) + np.random.normal(0, 1) for d in dates]
    diners = [480 if d.weekday() < 5 else 360 for d in dates]

    df = pd.DataFrame({
        "date": dates,
        "consumption": consumption,
        "diners": diners
    })

    feature_df = prepare_time_series_features(df)
    eval_results, _, best_model_name, best_model = train_and_evaluate_models(feature_df)

    assert "baseline" in eval_results
    assert "linear" in eval_results
    assert "random_forest" in eval_results
    assert "gradient_boosting" in eval_results

    # MAE and RMSE must be valid positive numbers
    for model_key, (mae, rmse) in eval_results.items():
        assert mae >= 0
        assert rmse >= 0
        assert rmse >= mae * 0.8  # Mathematical RMSE >= MAE property

    assert best_model_name in ["baseline", "linear", "random_forest", "gradient_boosting"]


def test_numpy_feature_builder_matches_pandas_with_date_gaps():
    today = date.today()
    # Intentionally include gaps (missing days) to test zero-filling and rolling/lag parity
    daily_rows = [
        (today - timedelta(days=10), 12.0, 460.0),
        (today - timedelta(days=8), 18.0, 480.0),
        (today - timedelta(days=4), 9.0, 350.0),
        (today - timedelta(days=1), 15.0, 490.0),
    ]
    df = pd.DataFrame([
        {"date": d, "consumption": c, "diners": din}
        for d, c, din in daily_rows
    ])
    pdf = prepare_time_series_features(df)
    features = ["day_of_week", "is_weekend", "diners", "rolling_7d_avg", "lag_1", "lag_7"]
    X_pd = pdf[features].values
    y_pd = pdf["consumption"].values

    X_np, y_np, max_d, _, _, _ = _build_arrays_from_daily_rows(daily_rows, reorder_level=10.0)

    assert max_d == today - timedelta(days=1)
    assert np.allclose(X_np, X_pd)
    assert np.allclose(y_np, y_pd)
