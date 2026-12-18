from typing import Any, Dict, List
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

from app.schemas import TransactionItem


def compute_financial_analytics(transactions: List[TransactionItem], currency: str = "INR") -> Dict[str, Any]:
    if not transactions:
        return {
            "currency": currency,
            "monthlyTrends": [],
            "savingsTrends": [],
            "categoryDistribution": [],
            "highestSpendingCategory": None,
            "averageDailySpending": 0.0,
            "monthOverMonthComparison": {
                "currentMonth": None,
                "previousMonth": None,
                "currentExpense": 0.0,
                "previousExpense": 0.0,
                "changeAmount": 0.0,
                "changePercent": None,
            },
            "paymentMethodDistribution": [],
            "topMerchants": [],
            "anomalies": [],
        }

    df = pd.DataFrame([t.model_dump() for t in transactions])
    df["dt"] = pd.to_datetime(df["transactionDate"], utc=True, errors="coerce")
    df = df.dropna(subset=["dt"])
    df["monthKey"] = df["dt"].dt.strftime("%Y-%m")
    df["monthLabel"] = df["dt"].dt.strftime("%b %y")
    df["amount"] = pd.to_numeric(df["amount"], errors="coerce").fillna(0.0)

    # 1, 2, 6: Monthly income, expense & savings trends
    monthly_rows = []
    for month_key, grp in df.groupby("monthKey", sort=True):
        income = float(grp.loc[grp["type"] == "INCOME", "amount"].sum())
        expense = float(grp.loc[grp["type"] == "EXPENSE", "amount"].sum())
        savings = round(income - expense, 2)
        savings_rate = round((savings / income) * 100, 2) if income > 0 else 0.0
        label = grp["monthLabel"].iloc[0]
        monthly_rows.append(
            {
                "monthKey": month_key,
                "month": label,
                "income": round(income, 2),
                "expense": round(expense, 2),
                "savings": savings,
                "savingsRate": savings_rate,
            }
        )

    expenses_df = df[df["type"] == "EXPENSE"].copy()

    # 3 & 4: Category-wise expense distribution & highest spending category
    category_distribution = []
    total_expense = float(expenses_df["amount"].sum()) if not expenses_df.empty else 0.0
    if not expenses_df.empty:
        cat_grp = (
            expenses_df.groupby("category", as_index=False)
            .agg(
                amount=("amount", "sum"),
                count=("id", "count"),
                color=("categoryColor", "first"),
            )
            .sort_values("amount", ascending=False)
        )
        for _, row in cat_grp.iterrows():
            amt = round(float(row["amount"]), 2)
            pct = round((amt / total_expense) * 100, 2) if total_expense > 0 else 0.0
            category_distribution.append(
                {
                    "category": str(row["category"]),
                    "color": str(row["color"] or "#6366F1"),
                    "amount": amt,
                    "count": int(row["count"]),
                    "percentage": pct,
                }
            )

    highest_category = category_distribution[0] if category_distribution else None

    # 5: Average daily spending (across active span of expense dates)
    avg_daily_spending = 0.0
    if not expenses_df.empty:
        min_date = expenses_df["dt"].min().normalize()
        max_date = expenses_df["dt"].max().normalize()
        days_span = max(1, int((max_date - min_date).days) + 1)
        avg_daily_spending = round(total_expense / days_span, 2)

    # 7: Month-over-month spending comparison
    mom = {
        "currentMonth": None,
        "previousMonth": None,
        "currentExpense": 0.0,
        "previousExpense": 0.0,
        "changeAmount": 0.0,
        "changePercent": None,
    }
    if len(monthly_rows) >= 1:
        curr = monthly_rows[-1]
        mom["currentMonth"] = curr["month"]
        mom["currentExpense"] = curr["expense"]
        if len(monthly_rows) >= 2:
            prev = monthly_rows[-2]
            mom["previousMonth"] = prev["month"]
            mom["previousExpense"] = prev["expense"]
            diff = round(curr["expense"] - prev["expense"], 2)
            mom["changeAmount"] = diff
            if prev["expense"] > 0:
                mom["changePercent"] = round((diff / prev["expense"]) * 100, 2)

    # 8: Payment method distribution
    payment_distribution = []
    if not expenses_df.empty:
        pm_grp = (
            expenses_df.groupby("paymentMethod", as_index=False)
            .agg(amount=("amount", "sum"), count=("id", "count"))
            .sort_values("amount", ascending=False)
        )
        for _, row in pm_grp.iterrows():
            amt = round(float(row["amount"]), 2)
            payment_distribution.append(
                {
                    "paymentMethod": str(row["paymentMethod"]),
                    "amount": amt,
                    "count": int(row["count"]),
                    "percentage": round((amt / total_expense) * 100, 2) if total_expense > 0 else 0.0,
                }
            )

    # 9: Top merchants
    top_merchants = []
    if not expenses_df.empty:
        merch_df = expenses_df.dropna(subset=["merchantName"])
        merch_df = merch_df[merch_df["merchantName"].astype(str).str.strip() != ""]
        if not merch_df.empty:
            m_grp = (
                merch_df.groupby("merchantName", as_index=False)
                .agg(amount=("amount", "sum"), count=("id", "count"))
                .sort_values("amount", ascending=False)
                .head(8)
            )
            for _, row in m_grp.iterrows():
                top_merchants.append(
                    {
                        "merchantName": str(row["merchantName"]),
                        "totalSpent": round(float(row["amount"]), 2),
                        "transactionCount": int(row["count"]),
                    }
                )

    # 10: Unusual spending detection (IsolationForest + Z-score verification)
    anomalies = detect_anomalies(expenses_df)

    return {
        "currency": currency,
        "monthlyTrends": monthly_rows,
        "savingsTrends": [
            {"month": r["month"], "savings": r["savings"], "savingsRate": r["savingsRate"]}
            for r in monthly_rows
        ],
        "categoryDistribution": category_distribution,
        "highestSpendingCategory": highest_category,
        "averageDailySpending": avg_daily_spending,
        "monthOverMonthComparison": mom,
        "paymentMethodDistribution": payment_distribution,
        "topMerchants": top_merchants,
        "anomalies": anomalies,
    }


def detect_anomalies(expenses_df: pd.DataFrame) -> List[Dict[str, Any]]:
    if expenses_df.empty or len(expenses_df) < 5:
        return []

    amounts = expenses_df["amount"].to_numpy(dtype=float)
    mean_amt = float(np.mean(amounts))
    std_amt = float(np.std(amounts))
    median_amt = float(np.median(amounts))

    # Exclude recurring monthly rent/housing if it dominates variance? Keep IsolationForest on log1p amounts
    # and combine with robust upper fence (mean + 1.8*std) so only genuinely high-spend outliers flag
    flagged_indices = set()
    if len(expenses_df) >= 8:
        features = np.log1p(amounts).reshape(-1, 1)
        iso = IsolationForest(contamination=0.08, random_state=42)
        preds = iso.fit_predict(features)
        for idx, pred in enumerate(preds):
            if pred == -1 and amounts[idx] > max(mean_amt, median_amt * 1.8):
                flagged_indices.add(idx)

    # Also check high z-score outliers (> 2.2 std above mean)
    if std_amt > 0:
        for idx, val in enumerate(amounts):
            z_score = (val - mean_amt) / std_amt
            if z_score > 2.2 and val > median_amt * 2.0:
                flagged_indices.add(idx)

    anomalies: List[Dict[str, Any]] = []
    for idx in sorted(flagged_indices, key=lambda i: amounts[i], reverse=True)[:5]:
        row = expenses_df.iloc[idx]
        amt = round(float(row["amount"]), 2)
        z = round((amt - mean_amt) / std_amt, 2) if std_amt > 0 else 0.0
        anomalies.append(
            {
                "id": str(row["id"]),
                "title": str(row["title"]),
                "category": str(row["category"]),
                "merchantName": row["merchantName"] if pd.notna(row["merchantName"]) else None,
                "amount": amt,
                "transactionDate": str(row["transactionDate"]),
                "zScore": z,
                "reason": f"Amount is {round(amt / max(median_amt, 1.0), 1)}x your median expense ({round(median_amt, 2)})",
            }
        )

    return anomalies
