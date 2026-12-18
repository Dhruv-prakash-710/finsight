import sys
from pathlib import Path
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.schemas import FeedbackSample, TransactionItem
from app.services.categorizer import ExpenseCategorizer
from app.services.analytics import compute_financial_analytics
from app.services.forecasting import forecast_expenses
from app.services.ai_assistant import answer_financial_question, generate_ai_insights


def make_sample_transactions():
    return [
        TransactionItem(
            id="t1",
            title="Salary",
            amount=90000,
            type="INCOME",
            category="Salary",
            transactionDate="2026-09-01T10:00:00Z",
            paymentMethod="BANK_TRANSFER",
            merchantName="Employer",
        ),
        TransactionItem(
            id="t2",
            title="Swiggy dinner",
            amount=500,
            type="EXPENSE",
            category="Food & Dining",
            transactionDate="2026-09-05T19:00:00Z",
            paymentMethod="UPI",
            merchantName="Swiggy",
        ),
        TransactionItem(
            id="t3",
            title="Uber ride",
            amount=300,
            type="EXPENSE",
            category="Transportation",
            transactionDate="2026-09-08T09:00:00Z",
            paymentMethod="UPI",
            merchantName="Uber",
        ),
        TransactionItem(
            id="t4",
            title="Salary",
            amount=90000,
            type="INCOME",
            category="Salary",
            transactionDate="2026-10-01T10:00:00Z",
            paymentMethod="BANK_TRANSFER",
            merchantName="Employer",
        ),
        TransactionItem(
            id="t5",
            title="Zomato lunch",
            amount=600,
            type="EXPENSE",
            category="Food & Dining",
            transactionDate="2026-10-04T13:00:00Z",
            paymentMethod="CREDIT_CARD",
            merchantName="Zomato",
        ),
        TransactionItem(
            id="t6",
            title="Groceries",
            amount=2200,
            type="EXPENSE",
            category="Food & Dining",
            transactionDate="2026-10-12T18:00:00Z",
            paymentMethod="DEBIT_CARD",
            merchantName="BigBasket",
        ),
        TransactionItem(
            id="t7",
            title="Salary",
            amount=92000,
            type="INCOME",
            category="Salary",
            transactionDate="2026-11-01T10:00:00Z",
            paymentMethod="BANK_TRANSFER",
            merchantName="Employer",
        ),
        TransactionItem(
            id="t8",
            title="Coffee",
            amount=250,
            type="EXPENSE",
            category="Food & Dining",
            transactionDate="2026-11-05T10:00:00Z",
            paymentMethod="UPI",
            merchantName="Starbucks",
        ),
        TransactionItem(
            id="t9",
            title="Metro recharge",
            amount=800,
            type="EXPENSE",
            category="Transportation",
            transactionDate="2026-11-06T09:00:00Z",
            paymentMethod="WALLET",
            merchantName="Metro",
        ),
        TransactionItem(
            id="t10",
            title="Snack",
            amount=200,
            type="EXPENSE",
            category="Food & Dining",
            transactionDate="2026-11-07T16:00:00Z",
            paymentMethod="UPI",
            merchantName="Blinkit",
        ),
        TransactionItem(
            id="t11",
            title="Bus pass",
            amount=400,
            type="EXPENSE",
            category="Transportation",
            transactionDate="2026-11-09T09:00:00Z",
            paymentMethod="CASH",
            merchantName="BMTC",
        ),
        TransactionItem(
            id="t12",
            title="Luxury Laptop Spike",
            amount=55000,
            type="EXPENSE",
            category="Shopping",
            transactionDate="2026-11-15T15:00:00Z",
            paymentMethod="CREDIT_CARD",
            merchantName="Apple Store",
        ),
    ]


def test_categorizer_predictions_and_feedback_retraining():
    cat = ExpenseCategorizer()
    assert cat.is_trained is True

    r1 = cat.predict("Swiggy order 450")
    assert r1.predictedCategory == "Food & Dining"
    assert r1.confidence > 0.6

    r2 = cat.predict("Uber ride 220")
    assert r2.predictedCategory == "Transportation"

    r3 = cat.predict("Amazon purchase 1500")
    assert r3.predictedCategory == "Shopping"

    # Feedback retraining shifts a custom merchant
    feedback = [
        FeedbackSample(
            inputText="Blue Tokai Roasters",
            merchantName="Blue Tokai",
            correctedCategory="Food & Dining",
        )
    ]
    r4 = cat.predict("Blue Tokai Roasters", merchant_name="Blue Tokai", feedback_samples=feedback)
    assert r4.predictedCategory == "Food & Dining"
    assert r4.confidence >= 0.9


def test_analytics_calculations_and_anomaly_detection():
    txs = make_sample_transactions()
    result = compute_financial_analytics(txs, "INR")

    assert len(result["monthlyTrends"]) == 3
    assert result["highestSpendingCategory"]["category"] == "Shopping"
    assert result["averageDailySpending"] > 0
    assert len(result["topMerchants"]) > 0
    # The 55,000 laptop spike must be flagged as an anomaly compared to 200-2200 baseline
    assert any(a["id"] == "t12" for a in result["anomalies"])


def test_expense_forecasting_uses_ridge_when_3_months_available():
    txs = make_sample_transactions()
    forecast = forecast_expenses(txs, "INR")

    assert forecast["modelUsed"] == "scikit-learn-ridge-regression"
    assert forecast["nextMonthForecast"] is not None
    assert forecast["nextMonthForecast"]["lowerBound"] <= forecast["nextMonthForecast"]["predictedExpense"]
    assert forecast["nextMonthForecast"]["upperBound"] >= forecast["nextMonthForecast"]["predictedExpense"]
    assert "not guaranteed financial outcomes" in forecast["disclaimer"]


@pytest.mark.asyncio
async def test_ai_assistant_guardrails_and_deterministic_fallback():
    stats = {
        "periodLabel": "November 2026",
        "kpis": {
            "income": 92000,
            "expenses": 56650,
            "savings": 35350,
            "savingsPercentage": 38.42,
            "expenseChangePercent": 15.0,
        },
        "categoryDistribution": [
            {"name": "Shopping", "amount": 55000, "percentage": 97.0},
            {"name": "Food & Dining", "amount": 1650, "percentage": 3.0},
        ],
        "budgets": [],
        "monthlyComparison": [],
        "anomalies": [],
    }

    summary = await generate_ai_insights(stats, "INR", "November 2026")
    assert summary["calculatedFacts"]["income"] == 92000.0
    assert "Shopping" in summary["interpretation"]

    qa_spend = await answer_financial_question("Where did I spend the most money?", stats, "INR")
    assert "Shopping" in qa_spend["answer"]

    qa_guard = await answer_financial_question("Which mutual fund or stock should I invest in?", stats, "INR")
    assert qa_guard["modelUsed"] == "safety-guardrail"
    assert "cannot provide investment" in qa_guard["answer"]
