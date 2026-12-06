import os
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from services.forecasting import predict_cashflow_trajectory
from services.anomaly_detector import detect_transaction_anomalies
from services.loan_math import compute_amortization_schedule

app = FastAPI(
    title="Finance Manager — ML & Analytics Microservice",
    description="Predictive intelligence engine powered by Pandas, NumPy, and Scikit-Learn",
    version="1.0.0",
)

# CORS configuration for Next.js app communication
allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request Models
class TransactionItem(BaseModel):
    id: Optional[str] = None
    title: Optional[str] = "Transaction"
    amount: float
    type: str  # 'income' or 'expense'
    category: Optional[str] = "General"
    date: str  # ISO string or YYYY-MM-DD

class ForecastRequest(BaseModel):
    workspace_id: str
    transactions: List[TransactionItem]
    days_ahead: int = 30

class AnomalyRequest(BaseModel):
    workspace_id: str
    transactions: List[TransactionItem]
    contamination: float = 0.05

class AmortizationRequest(BaseModel):
    principal: float
    interest_rate: float
    tenure_months: int

@app.get("/")
def root():
    return {
        "status": "online",
        "service": "Finance Manager Python Analytics Engine",
        "libraries": ["FastAPI", "Pandas", "NumPy", "Scikit-Learn"],
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}

def verify_ml_secret(x_ml_secret: Optional[str]):
    expected = os.getenv("ML_SERVICE_SECRET")
    if expected and expected != "replace-with-shared-ml-service-secret":
        if not x_ml_secret or x_ml_secret != expected:
            raise HTTPException(status_code=403, detail="Forbidden: invalid ML service secret")

@app.post("/api/v1/predict/cashflow")
def predict_cashflow(req: ForecastRequest, x_ml_secret: Optional[str] = Header(default=None)):
    """
    Computes 30-day balance forecast trajectory using Pandas time-series aggregation
    and Scikit-Learn Ridge regression.
    """
    verify_ml_secret(x_ml_secret)
    raw_txs = [tx.model_dump() for tx in req.transactions]
    result = predict_cashflow_trajectory(raw_txs, req.days_ahead)
    return {
        "workspace_id": req.workspace_id,
        "results": result,
    }

@app.post("/api/v1/detect/anomalies")
def detect_anomalies(req: AnomalyRequest, x_ml_secret: Optional[str] = Header(default=None)):
    """
    Detects unusual transaction spikes using Scikit-Learn IsolationForest.
    """
    verify_ml_secret(x_ml_secret)
    raw_txs = [tx.model_dump() for tx in req.transactions]
    anomalies = detect_transaction_anomalies(raw_txs, req.contamination)
    return {
        "workspace_id": req.workspace_id,
        "anomalies_detected": len(anomalies),
        "items": anomalies,
    }

@app.post("/api/v1/loans/amortization")
def get_loan_amortization(req: AmortizationRequest, x_ml_secret: Optional[str] = Header(default=None)):
    """
    Computes precise loan amortization schedule using NumPy.
    """
    verify_ml_secret(x_ml_secret)
    schedule = compute_amortization_schedule(
        principal=req.principal,
        annual_interest_rate_percent=req.interest_rate,
        tenure_months=req.tenure_months,
    )
    return schedule

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
