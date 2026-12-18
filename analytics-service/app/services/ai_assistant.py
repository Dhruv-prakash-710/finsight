import json
import re
from typing import Any, Dict, List
import httpx

from app.config import settings

RESTRICTED_TOPICS_PATTERN = re.compile(
    r"\b(invest|investment|stock|stocks|mutual fund|crypto|bitcoin|etf|portfolio|loan|mortgage|borrow|credit score|tax|taxes|taxation|deduction|itr)\b",
    re.IGNORECASE,
)

AI_SAFETY_DISCLAIMER = (
    "Calculated Facts are computed directly from your PostgreSQL transaction records. "
    "AI Interpretations are informational summaries only and do not constitute investment, loan, or tax advice."
)


def _fmt_currency(amount: float, currency: str) -> str:
    symbols = {"INR": "₹", "USD": "$", "EUR": "€", "GBP": "£"}
    sym = symbols.get(currency, f"{currency} ")
    return f"{sym}{amount:,.2f}"


def _build_calculated_facts(summary_stats: Dict[str, Any], currency: str) -> Dict[str, Any]:
    kpis = summary_stats.get("kpis", {}) or {}
    categories = summary_stats.get("categoryDistribution", []) or []
    budgets = summary_stats.get("budgets", []) or []
    monthly = summary_stats.get("monthlyComparison", []) or []
    anomalies = summary_stats.get("anomalies", []) or []
    forecast = summary_stats.get("forecast")

    top_cat = categories[0] if categories else None
    at_risk_budgets = [b for b in budgets if b.get("status") in ("WARNING", "REACHED", "EXCEEDED")]

    return {
        "periodLabel": summary_stats.get("periodLabel", "Current Period"),
        "currency": currency,
        "income": float(kpis.get("income", 0)),
        "expenses": float(kpis.get("expenses", 0)),
        "savings": float(kpis.get("savings", 0)),
        "savingsPercentage": float(kpis.get("savingsPercentage", 0)),
        "expenseChangePercent": kpis.get("expenseChangePercent"),
        "topCategory": top_cat,
        "atRiskBudgets": at_risk_budgets,
        "anomalyCount": len(anomalies),
        "monthlySnapshots": monthly[-3:] if monthly else [],
        "nextMonthForecast": forecast,
    }


def _deterministic_insights(summary_stats: Dict[str, Any], currency: str, period_label: str) -> Dict[str, Any]:
    facts = _build_calculated_facts(summary_stats, currency)
    income = facts["income"]
    expenses = facts["expenses"]
    savings = facts["savings"]
    savings_pct = facts["savingsPercentage"]
    change_pct = facts["expenseChangePercent"]
    top_cat = facts["topCategory"]
    at_risk = facts["atRiskBudgets"]
    anomalies = summary_stats.get("anomalies", []) or []

    highlights: List[str] = []
    recommendations: List[str] = []

    if top_cat:
        highlights.append(
            f"You spent the most on {top_cat['name']} ({_fmt_currency(top_cat['amount'], currency)}, {top_cat['percentage']}% of expenses)."
        )

    if change_pct is not None:
        direction = "increased" if change_pct > 0 else "decreased"
        highlights.append(
            f"Your total spending {direction} by {abs(change_pct):.1f}% compared to the previous period."
        )

    if income > 0:
        highlights.append(
            f"You saved {_fmt_currency(savings, currency)} ({savings_pct:.1f}% of your {_fmt_currency(income, currency)} income)."
        )
    else:
        highlights.append(f"Total recorded expenses for {period_label}: {_fmt_currency(expenses, currency)}.")

    for b in at_risk[:3]:
        if b.get("status") == "EXCEEDED":
            highlights.append(
                f"Your {b['categoryName']} budget is exceeded at {b['utilizationPercent']}% ({_fmt_currency(b['spent'], currency)} of {_fmt_currency(b['budgetAmount'], currency)})."
            )
            recommendations.append(
                f"Review recent {b['categoryName']} transactions and consider capping discretionary spend for the remainder of the month."
            )
        else:
            highlights.append(
                f"Your {b['categoryName']} budget is at {b['utilizationPercent']}% utilization ({b['status']})."
            )
            recommendations.append(
                f"Monitor {b['categoryName']} closely—you have {_fmt_currency(b['remaining'], currency)} remaining."
            )

    if anomalies:
        top_anom = anomalies[0]
        recommendations.append(
            f"Unusual spend detected: '{top_anom['title']}' ({_fmt_currency(top_anom['amount'], currency)}) was significantly above your median transaction."
        )

    if not recommendations:
        if savings_pct >= 20:
            recommendations.append("Your savings rate is above 20%—keep maintaining consistent category limits.")
        else:
            recommendations.append("Setting category-level monthly budgets for your top 3 expense categories can improve monthly savings.")

    interpretation = " ".join(highlights)

    return {
        "title": f"Financial Summary – {period_label}",
        "calculatedFacts": facts,
        "interpretation": interpretation,
        "highlights": highlights,
        "recommendations": recommendations,
        "modelUsed": "deterministic-analytics-engine",
        "disclaimer": AI_SAFETY_DISCLAIMER,
    }


async def _call_optional_llm(system_prompt: str, user_prompt: str) -> tuple[str | None, str | None]:
    # Try OpenAI if configured
    if settings.OPENAI_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={
                        "model": settings.OPENAI_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.3,
                        "max_tokens": 400,
                    },
                )
                if resp.status_code == 200:
                    data = resp.json()
                    content = data["choices"][0]["message"]["content"]
                    return content, f"openai:{settings.OPENAI_MODEL}"
        except Exception:
            pass

    # Try Gemini if configured
    if settings.GEMINI_API_KEY:
        try:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
            )
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    url,
                    json={
                        "contents": [{"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
                    },
                )
                if resp.status_code == 200:
                    data = resp.json()
                    content = data["candidates"][0]["content"]["parts"][0]["text"]
                    return content, f"gemini:{settings.GEMINI_MODEL}"
        except Exception:
            pass

    return None, None


async def generate_ai_insights(summary_stats: Dict[str, Any], currency: str, period_label: str) -> Dict[str, Any]:
    baseline = _deterministic_insights(summary_stats, currency, period_label)
    facts = baseline["calculatedFacts"]

    system_prompt = (
        "You are FinSight's personal expense analytics assistant. "
        "Summarize ONLY the provided aggregated statistics accurately. "
        "Do NOT invent numbers. Do NOT provide investment, loan, or tax advice. "
        "Keep the interpretation concise (3-4 sentences) and actionable for budgeting."
    )
    user_prompt = f"Period: {period_label}\nSanitized Aggregated Facts:\n{json.dumps(facts)}"

    llm_text, model_name = await _call_optional_llm(system_prompt, user_prompt)
    if llm_text and model_name:
        baseline["interpretation"] = llm_text.strip()
        baseline["modelUsed"] = model_name

    return baseline


def _deterministic_qa(question: str, summary_stats: Dict[str, Any], currency: str) -> Dict[str, Any]:
    q = question.lower()
    facts = _build_calculated_facts(summary_stats, currency)
    kpis = summary_stats.get("kpis", {}) or {}
    categories = summary_stats.get("categoryDistribution", []) or []
    budgets = summary_stats.get("budgets", []) or []
    monthly = summary_stats.get("monthlyComparison", []) or []
    top_merchants = summary_stats.get("topMerchants", []) or []

    # Topic guardrails
    if RESTRICTED_TOPICS_PATTERN.search(question):
        return {
            "question": question,
            "calculatedFacts": facts,
            "answer": (
                "I can help analyze your personal expenses, savings, and monthly budgets, "
                "but I cannot provide investment, loan, or tax recommendations. "
                "Try asking about your top spending categories, monthly comparisons, or budget utilization."
            ),
            "modelUsed": "safety-guardrail",
            "disclaimer": AI_SAFETY_DISCLAIMER,
        }

    if any(w in q for w in ["most", "highest", "top category", "where did i spend"]):
        if categories:
            top = categories[0]
            top_list = ", ".join(f"{c['name']} ({_fmt_currency(c['amount'], currency)})" for c in categories[:3])
            answer = (
                f"You spent the most on {top['name']} at {_fmt_currency(top['amount'], currency)} "
                f"({top['percentage']}% of total expenses). Your top 3 categories are: {top_list}."
            )
        else:
            answer = "No expenses have been recorded in this period yet."
    elif any(w in q for w in ["save", "savings", "saved"]):
        answer = (
            f"In {facts['periodLabel']}, your income was {_fmt_currency(facts['income'], currency)} and "
            f"your expenses were {_fmt_currency(facts['expenses'], currency)}, resulting in net savings of "
            f"{_fmt_currency(facts['savings'], currency)} ({facts['savingsPercentage']}% savings rate)."
        )
    elif any(w in q for w in ["compare", "last three", "3 months", "trend", "months"]):
        if monthly:
            lines = [
                f"{m['month']}: Income {_fmt_currency(m['income'], currency)}, Expenses {_fmt_currency(m['expense'], currency)}, Savings {_fmt_currency(m['savings'], currency)}"
                for m in monthly[-3:]
            ]
            answer = "Here is your recent 3-month comparison: " + " | ".join(lines) + "."
        else:
            answer = "There is not enough multi-month transaction history yet to compare."
    elif any(w in q for w in ["budget", "within", "exceed", "limit"]):
        if budgets:
            exceeded = [b for b in budgets if b["status"] == "EXCEEDED"]
            warnings = [b for b in budgets if b["status"] in ("WARNING", "REACHED")]
            if exceeded:
                names = ", ".join(f"{b['categoryName']} ({b['utilizationPercent']}%)" for b in exceeded)
                answer = f"You have exceeded the following budget(s): {names}."
            elif warnings:
                names = ", ".join(f"{b['categoryName']} ({b['utilizationPercent']}%)" for b in warnings)
                answer = f"You are currently within your limits, but approaching the cap on: {names}."
            else:
                answer = f"Yes, all {len(budgets)} tracked budgets are currently in healthy status (under 80% utilization)."
        else:
            answer = "You have not created any budgets for the current month yet."
    elif any(w in q for w in ["merchant", "shop", "vendor", "swiggy", "amazon", "uber"]):
        if top_merchants:
            merch_str = ", ".join(
                f"{m['merchantName']} ({_fmt_currency(m['totalSpent'], currency)} across {m['transactionCount']} tx)"
                for m in top_merchants[:3]
            )
            answer = f"Your top merchants by spend are: {merch_str}."
        else:
            answer = "No merchant data is available for your expenses yet."
    elif any(w in q for w in ["increase", "increased", "change", "growth"]):
        pct = kpis.get("expenseChangePercent")
        if pct is not None:
            direction = "increased" if pct > 0 else "decreased"
            answer = (
                f"Overall spending {direction} by {abs(pct):.1f}% compared to the prior period "
                f"({_fmt_currency(kpis.get('previousExpenses', 0), currency)} -> {_fmt_currency(kpis.get('expenses', 0), currency)})."
            )
        else:
            answer = f"Current period spending is {_fmt_currency(facts['expenses'], currency)}; no prior-period baseline is available for comparison."
    else:
        top_part = (
            f"Your highest spending category is {categories[0]['name']} ({_fmt_currency(categories[0]['amount'], currency)})."
            if categories
            else ""
        )
        answer = (
            f"For {facts['periodLabel']}, your total income is {_fmt_currency(facts['income'], currency)}, "
            f"expenses are {_fmt_currency(facts['expenses'], currency)}, and net savings are "
            f"{_fmt_currency(facts['savings'], currency)} ({facts['savingsPercentage']}%). {top_part}"
        ).strip()

    return {
        "question": question,
        "calculatedFacts": facts,
        "answer": answer,
        "modelUsed": "deterministic-qa-fallback",
        "disclaimer": AI_SAFETY_DISCLAIMER,
    }


async def answer_financial_question(question: str, summary_stats: Dict[str, Any], currency: str) -> Dict[str, Any]:
    if RESTRICTED_TOPICS_PATTERN.search(question):
        return _deterministic_qa(question, summary_stats, currency)

    baseline = _deterministic_qa(question, summary_stats, currency)
    system_prompt = (
        "You are FinSight's expense analytics assistant. Answer the user's question using ONLY "
        "the sanitized aggregated financial statistics provided. Never give investment, loan, or tax advice. "
        "Clearly keep numbers accurate and concise."
    )
    user_prompt = f"Question: {question}\nAggregated Facts:\n{json.dumps(baseline['calculatedFacts'])}"

    llm_text, model_name = await _call_optional_llm(system_prompt, user_prompt)
    if llm_text and model_name:
        baseline["answer"] = llm_text.strip()
        baseline["modelUsed"] = model_name

    return baseline
