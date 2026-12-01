import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from typing import List, Dict, Any

def detect_transaction_anomalies(transactions: List[Dict[str, Any]], contamination: float = 0.05) -> List[Dict[str, Any]]:
    """
    Uses Scikit-Learn IsolationForest to detect unusual spending spikes or outliers.
    """
    if len(transactions) < 5:
        return []

    df = pd.DataFrame(transactions)
    df["amount_num"] = pd.to_numeric(df["amount"], errors="coerce").fillna(0)

    # Train Isolation Forest on transaction amounts
    X = df[["amount_num"]].values
    clf = IsolationForest(contamination=contamination, random_state=42)
    df["is_anomaly"] = clf.fit_predict(X)

    # -1 indicates anomaly in IsolationForest
    anomalies = df[df["is_anomaly"] == -1]

    flagged = []
    for _, row in anomalies.iterrows():
        flagged.append({
            "id": row.get("id"),
            "title": row.get("title", "Unknown"),
            "amount": float(row["amount_num"]),
            "category": row.get("category", "General"),
            "reason": f"Spending amount of {row['amount_num']} is statistically irregular compared to baseline spending patterns.",
        })

    return flagged
