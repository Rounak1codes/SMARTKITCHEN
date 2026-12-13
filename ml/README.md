<p>
  <img src="../frontend/assets/brand/logo-wordmark.svg" alt="KitchenIQ" height="44" />
</p>

# KitchenIQ ML Demand Forecasting Engine

## Methodology
The forecasting pipeline predicts 7-day and 14-day institutional ingredient consumption using historical dining usage, meal types, diner headcounts, and calendar features.

### Features
1. **day_of_week**: Day of week (0 to 6, Monday to Sunday)
2. **is_weekend**: Binary flag indicating weekend attendance variations
3. **diners**: Number of planned or recorded diners per meal service
4. **rolling_7d_avg**: 7-day rolling trailing average
5. **lag_1**: Previous day consumption
6. **lag_7**: Consumption from exactly 7 days prior (seasonal weekly lag)

### Algorithms Compared
1. **7-Day Moving Average (Baseline)**: Serves as the naive seasonal benchmark.
2. **Ridge Linear Regression**: Fast, L2-penalized linear feature estimator.
3. **Random Forest Regressor**: Non-linear tree ensemble capturing weekend and student population shifts.
4. **Gradient Boosting Regressor**: Sequential loss minimization optimizing RMSE on time-split validation data.

### Validation
A chronological train/test split (80% train, 20% test) is applied. The system calculates **MAE** (Mean Absolute Error) and **RMSE** (Root Mean Squared Error) per item and auto-selects the best model.
