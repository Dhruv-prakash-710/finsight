from typing import Any, Dict, List
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge

from app.schemas import TransactionItem

FORECAST_DISCLAIMER = (
    "Forecasts are statistical estimates derived from your historical spending patterns "
    "and are not guaranteed financial outcomes."
)


def forecast_expenses(transactions: List[TransactionItem], currency: str = "INR") -> Dict[str, Any]:
    expenses = [t.model_dump() for t in transactions if t.type == "EXPENSE"]
    if not expenses:
        return {
            "currency": currency,
            "historicalMonthly": [],
            "nextMonthForecast": None,
            "categoryForecasts": [],
            "averageMonthlySpending": 0.0,
            "trendDirection": "insufficient_data",
            "modelUsed": "none",
            "disclaimer": FORECAST_DISCLAIMER,
        }

    df = pd.DataFrame(expenses)
    df["dt"] = pd.to_datetime(df["transactionDate"], utc=True, errors="coerce")
    df = df.dropna(subset=["dt"])
    df["monthKey"] = df["dt"].dt.strftime("%Y-%m")
    df["monthLabel"] = df["dt"].dt.strftime("%b %y")
    df["amount"] = pd.to_numeric(df["amount"], errors="coerce").fillna(0.0)

    monthly_grp = (
        df.groupby("monthKey", sort=True)
        .agg(amount=("amount", "sum"), label=("monthLabel", "first"))
        .reset_index()
    )

    historical = [
        {
            "monthKey": str(row["monthKey"]),
            "month": str(row["label"]),
            "actualExpense": round(float(row["amount"]), 2),
        }
        for _, row in monthly_grp.iterrows()
    ]

    values = monthly_grp["amount"].to_numpy(dtype=float)
    avg_monthly = round(float(np.mean(values)), 2)

    # Next month label
    last_dt = pd.to_datetime(monthly_grp["monthKey"].iloc[-1] + "-01")
    next_dt = last_dt + pd.DateOffset(months=1)
    next_month_key = next_dt.strftime("%Y-%m")
    next_month_label = next_dt.strftime("%b %y")

    n_months = len(values)
    if n_months >= 3:
        X = np.arange(n_months, dtype=float).reshape(-1, 1)
        model = Ridge(alpha=1.0)
        model.fit(X, values)
        raw_pred = float(model.predict(np.array([[float(n_months)]]))[0])
        predicted_total = max(0.0, round(raw_pred, 2))
        preds_hist = model.predict(X)
        residuals = values - preds_hist
        rmse = float(np.sqrt(np.mean(residuals ** 2)))
        slope = float(model.coef_[0])
        model_used = "scikit-learn-ridge-regression"
        confidence_label = "moderate" if n_months >= 5 else "low-to-moderate"
    elif n_months == 2:
        predicted_total = round(float(0.6 * values[-1] + 0.4 * values[-2]), 2)
        rmse = round(float(np.std(values)), 2)
        slope = float(values[-1] - values[-2])
        model_used = "weighted-moving-average-baseline"
        confidence_label = "low"
    else:
        predicted_total = round(float(values[0]), 2)
        rmse = round(float(values[0] * 0.15), 2)
        slope = 0.0
        model_used = "single-month-baseline"
        confidence_label = "low"

    margin = max(rmse, predicted_total * 0.08)
    lower_bound = max(0.0, round(predicted_total - margin, 2))
    upper_bound = round(predicted_total + margin, 2)

    if abs(slope) < max(avg_monthly * 0.02, 50.0):
        trend_direction = "stable"
    elif slope > 0:
        trend_direction = "increasing"
    else:
        trend_direction = "decreasing"

    # Category-wise forecasts
    category_forecasts = []
    for cat_name, cat_df in df.groupby("category"):
        cat_monthly = cat_df.groupby("monthKey", sort=True)["amount"].sum()
        # Align with all observed months (0 for months without spend)
        aligned = np.array([float(cat_monthly.get(mk, 0.0)) for mk in monthly_grp["monthKey"]], dtype=float)
        if len(aligned) >= 3:
            X_c = np.arange(len(aligned), dtype=float).reshape(-1, 1)
            c_model = Ridge(alpha=1.5)
            c_model.fit(X_c, aligned)
            c_pred = max(0.0, round(float(c_model.predict(np.array([[float(len(aligned))]]))[0]), 2))
        else:
            c_pred = round(float(np.mean(aligned)), 2)

        c_avg = round(float(np.mean(aligned)), 2)
        c_last = round(float(aligned[-1]), 2)
        category_forecasts.append(
            {
                "category": str(cat_name),
                "historicalAverage": c_avg,
                "lastMonthActual": c_last,
                "predictedNextMonth": c_pred,
            }
        )

    category_forecasts.sort(key=lambda x: x["predictedNextMonth"], reverse=True)

    return {
        "currency": currency,
        "historicalMonthly": historical,
        "nextMonthForecast": {
            "monthKey": next_month_key,
            "month": next_month_label,
            "predictedExpense": predicted_total,
            "lowerBound": lower_bound,
            "upperBound": upper_bound,
            "confidenceLevel": confidence_label,
        },
        "categoryForecasts": category_forecasts,
        "averageMonthlySpending": avg_monthly,
        "trendDirection": trend_direction,
        "modelUsed": model_used,
        "disclaimer": FORECAST_DISCLAIMER,
    }
