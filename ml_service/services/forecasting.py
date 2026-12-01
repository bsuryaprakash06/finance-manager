import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from typing import List, Dict, Any

def predict_cashflow_trajectory(transactions: List[Dict[str, Any]], days_ahead: int = 30) -> Dict[str, Any]:
    """
    Given historical transactions, uses Pandas for time series aggregation
    and Scikit-Learn Ridge regression to forecast the next N days.
    """
    if not transactions:
        return {"forecast": [], "trend": "neutral", "projected_net_change": 0.0}

    df = pd.DataFrame(transactions)
    df["date"] = pd.to_datetime(df["date"])
    df["signed_amount"] = df.apply(
        lambda r: float(r["amount"]) if r["type"] == "income" else -float(r["amount"]), axis=1
    )

    # Group by date and calculate daily net
    daily = df.groupby(df["date"].dt.date)["signed_amount"].sum().reset_index()
    daily = daily.sort_values("date")
    daily["day_index"] = np.arange(len(daily))
    daily["cumulative_balance"] = daily["signed_amount"].cumsum()

    if len(daily) < 3:
        # Fallback for very sparse historical data
        recent_avg = daily["signed_amount"].mean() if len(daily) > 0 else 0
        forecast = [
            {"day": i + 1, "predicted_balance": round(float(recent_avg * (i + 1)), 2)}
            for i in range(days_ahead)
        ]
        return {"forecast": forecast, "trend": "neutral", "projected_net_change": round(float(recent_avg * days_ahead), 2)}

    # Model training with Scikit-Learn
    X = daily[["day_index"]].values
    y = daily["cumulative_balance"].values

    model = Ridge(alpha=1.0)
    model.fit(X, y)

    # Predict future days
    last_day = daily["day_index"].max()
    future_X = np.arange(last_day + 1, last_day + 1 + days_ahead).reshape(-1, 1)
    predictions = model.predict(future_X)

    forecast_points = []
    for i, pred in enumerate(predictions):
        forecast_points.append({
            "day": i + 1,
            "predicted_balance": round(float(pred), 2)
        })

    slope = model.coef_[0]
    trend = "increasing" if slope > 5 else "decreasing" if slope < -5 else "stable"
    projected_net = round(float(predictions[-1] - y[-1]), 2)

    return {
        "forecast": forecast_points,
        "trend": trend,
        "slope_daily": round(float(slope), 2),
        "projected_net_change": projected_net,
    }
