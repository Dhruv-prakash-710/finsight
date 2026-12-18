from fastapi import Depends, FastAPI, Header, HTTPException, status

from app.config import settings
from app.schemas import (
    AiAskRequest,
    AiInsightsRequest,
    AnalyticsRequest,
    CategorizeRequest,
    CategorizeResponse,
    RetrainRequest,
)
from app.services.ai_assistant import answer_financial_question, generate_ai_insights
from app.services.analytics import compute_financial_analytics
from app.services.categorizer import categorizer_service
from app.services.forecasting import forecast_expenses

app = FastAPI(
    title="FinSight Python Analytics & ML Service",
    version="1.0.0",
    description="FastAPI microservice for expense categorization, Pandas/NumPy analytics, anomaly detection, forecasting, and AI financial summaries.",
)


def verify_internal_key(x_internal_api_key: str = Header(default="")) -> None:
    if settings.ANALYTICS_INTERNAL_API_KEY and x_internal_api_key != settings.ANALYTICS_INTERNAL_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal API key",
        )


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "finsight-analytics",
        "categorizerTrained": categorizer_service.is_trained,
        "feedbackSamplesCount": categorizer_service.feedback_count,
    }


@app.post("/categorize", response_model=CategorizeResponse, dependencies=[Depends(verify_internal_key)])
def categorize_expense(payload: CategorizeRequest):
    return categorizer_service.predict(
        title=payload.title,
        merchant_name=payload.merchantName,
        description=payload.description,
        feedback_samples=payload.feedbackSamples,
    )


@app.post("/categorize/retrain", dependencies=[Depends(verify_internal_key)])
def retrain_categorizer(payload: RetrainRequest):
    categorizer_service.train(payload.feedbackSamples)
    return {
        "status": "retrained",
        "feedbackSamplesCount": categorizer_service.feedback_count,
    }


@app.post("/analytics/compute", dependencies=[Depends(verify_internal_key)])
def compute_analytics(payload: AnalyticsRequest):
    return compute_financial_analytics(payload.transactions, payload.currency)


@app.post("/analytics/forecast", dependencies=[Depends(verify_internal_key)])
def compute_forecast(payload: AnalyticsRequest):
    return forecast_expenses(payload.transactions, payload.currency)


@app.post("/ai/insights", dependencies=[Depends(verify_internal_key)])
async def ai_insights(payload: AiInsightsRequest):
    return await generate_ai_insights(
        summary_stats=payload.summaryStats,
        currency=payload.currency,
        period_label=payload.periodLabel,
    )


@app.post("/ai/ask", dependencies=[Depends(verify_internal_key)])
async def ai_ask(payload: AiAskRequest):
    return await answer_financial_question(
        question=payload.question,
        summary_stats=payload.summaryStats,
        currency=payload.currency,
    )
