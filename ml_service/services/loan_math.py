import numpy as np
from typing import Dict, Any, List

def compute_amortization_schedule(
    principal: float,
    annual_interest_rate_percent: float,
    tenure_months: int
) -> Dict[str, Any]:
    """
    Computes precise monthly installment, principal portion, interest portion,
    and remaining balance using NumPy vector calculations.
    """
    if principal <= 0 or tenure_months <= 0:
        return {"monthly_installment": 0.0, "total_interest": 0.0, "schedule": []}

    monthly_rate = (annual_interest_rate_percent / 100.0) / 12.0

    if monthly_rate == 0:
        emi = principal / tenure_months
        total_interest = 0.0
    else:
        # Standard EMI formula: P * r * (1 + r)^n / ((1 + r)^n - 1)
        emi = principal * (monthly_rate * (1 + monthly_rate) ** tenure_months) / ((1 + monthly_rate) ** tenure_months - 1)
        total_interest = (emi * tenure_months) - principal

    schedule: List[Dict[str, float]] = []
    balance = principal

    for m in range(1, tenure_months + 1):
        interest_for_month = balance * monthly_rate
        principal_for_month = emi - interest_for_month
        balance = max(0.0, balance - principal_for_month)

        schedule.append({
            "month": m,
            "payment": round(float(emi), 2),
            "principal": round(float(principal_for_month), 2),
            "interest": round(float(interest_for_month), 2),
            "remaining_balance": round(float(balance), 2),
        })

    return {
        "monthly_installment": round(float(emi), 2),
        "total_principal": round(float(principal), 2),
        "total_interest": round(float(total_interest), 2),
        "total_payable": round(float(emi * tenure_months), 2),
        "schedule": schedule,
    }
