from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class FeedbackSample(BaseModel):
    inputText: str
    merchantName: Optional[str] = None
    correctedCategory: str


class CategorizeRequest(BaseModel):
    title: str
    merchantName: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    feedbackSamples: List[FeedbackSample] = Field(default_factory=list)


class CategorizeResponse(BaseModel):
    predictedCategory: str
    confidence: float
    method: str
    fallbackUsed: bool


class RetrainRequest(BaseModel):
    feedbackSamples: List[FeedbackSample] = Field(default_factory=list)


class TransactionItem(BaseModel):
    id: str
    title: str
    amount: float
    type: Literal["INCOME", "EXPENSE"]
    category: str
    categoryColor: Optional[str] = "#6366F1"
    transactionDate: str
    paymentMethod: str
    merchantName: Optional[str] = None


class AnalyticsRequest(BaseModel):
    transactions: List[TransactionItem]
    currency: str = "INR"


class AiInsightsRequest(BaseModel):
    summaryStats: Dict[str, Any]
    currency: str = "INR"
    periodLabel: str


class AiAskRequest(BaseModel):
    question: str
    summaryStats: Dict[str, Any]
    currency: str = "INR"
