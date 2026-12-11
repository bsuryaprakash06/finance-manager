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
    if "date" not in df.columns or "amount" not in df.columns or "type" not in df.columns:
        return {"forecast": [], "trend": "neutral", "projected_net_change": 0.0}

    # Exclude internal transfers so inter-wallet moves do not skew net cashflow negative
    df = df[df["type"].isin(["income", "expense"])].copy()
    if df.empty:
        return {"forecast": [], "trend": "neutral", "projected_net_change": 0.0}

    df["date"] = pd.to_datetime(df["date"], errors="coerce", format="mixed")
    df["amount_num"] = pd.to_numeric(df["amount"], errors="coerce")
    df = df.dropna(subset=["date", "amount_num"])
    if df.empty:
        return {"forecast": [], "trend": "neutral", "projected_net_change": 0.0}

    df["signed_amount"] = np.where(df["type"] == "income", df["amount_num"], -df["amount_num"])

    # Group by date and calculate daily net
    daily = df.groupby(df["date"].dt.date)["signed_amount"].sum().reset_index()
    daily = daily.sort_values("date")
    daily["day_index"] = np.arange(len(daily))
    daily["cumulative_balance"] = daily["signed_amount"].cumsum()

    if len(daily) < 3:
        recent_avg = daily["signed_amount"].mean() if len(daily) > 0 else 0.0
        forecast = [
            {"day": i + 1, "predicted_balance": round(float(recent_avg * (i + 1)), 2)}
            for i in range(days_ahead)
        ]
        return {
            "forecast": forecast,
            "trend": "neutral",
            "projected_net_change": round(float(recent_avg * days_ahead), 2),
        }

    X = daily[["day_index"]].values
    y = daily["cumulative_balance"].values

    model = Ridge(alpha=1.0)
    model.fit(X, y)

    last_day = daily["day_index"].max()
    future_X = np.arange(last_day + 1, last_day + 1 + days_ahead).reshape(-1, 1)
    predictions = model.predict(future_X)

    forecast_points = [
        {"day": i + 1, "predicted_balance": round(float(pred), 2)}
        for i, pred in enumerate(predictions)
    ]

    slope = model.coef_[0]
    trend = "increasing" if slope > 5 else "decreasing" if slope < -5 else "stable"
    projected_net = round(float(predictions[-1] - y[-1]), 2)

    return {
        "forecast": forecast_points,
        "trend": trend,
        "slope_daily": round(float(slope), 2),
        "projected_net_change": projected_net,
    }
