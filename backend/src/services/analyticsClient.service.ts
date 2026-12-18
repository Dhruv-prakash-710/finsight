import axios from 'axios';
import { env } from '../config/env';

const client = axios.create({
  baseURL: env.ANALYTICS_SERVICE_URL,
  timeout: 10000,
  headers: {
    'X-Internal-API-Key': env.ANALYTICS_INTERNAL_API_KEY,
    'Content-Type': 'application/json',
  },
});

export interface SanitizedTransactionForPython {
  id: string;
  title: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  categoryColor: string;
  transactionDate: string;
  paymentMethod: string;
  merchantName: string | null;
}

export interface CategorizeResult {
  predictedCategory: string;
  confidence: number;
  method: string;
  fallbackUsed: boolean;
}

export async function requestAutoCategorization(payload: {
  title: string;
  merchantName?: string | null;
  description?: string | null;
  amount?: number;
  feedbackSamples?: Array<{ inputText: string; merchantName?: string | null; correctedCategory: string }>;
}): Promise<CategorizeResult> {
  try {
    const response = await client.post<CategorizeResult>('/categorize', payload);
    return response.data;
  } catch {
    // Deterministic local keyword fallback if Python service is offline
    const combined = `${payload.title} ${payload.merchantName ?? ''} ${payload.description ?? ''}`.toLowerCase();
    const rules: Array<[string, string[]]> = [
      ['Food & Dining', ['swiggy', 'zomato', 'restaurant', 'cafe', 'coffee', 'grocery', 'bigbasket', 'blinkit', 'food', 'dinner', 'lunch']],
      ['Transportation', ['uber', 'ola', 'rapido', 'metro', 'fuel', 'petrol', 'diesel', 'cab', 'bus', 'train', 'parking']],
      ['Shopping', ['amazon', 'flipkart', 'myntra', 'ajio', 'mall', 'store', 'shopping', 'clothes', 'electronics']],
      ['Entertainment', ['netflix', 'bookmyshow', 'movie', 'cinema', 'concert', 'game', 'spotify']],
      ['Healthcare', ['apollo', 'pharmacy', 'hospital', 'doctor', 'clinic', 'medical', 'medicine', 'lab']],
      ['Education', ['coursera', 'udemy', 'tuition', 'book', 'course', 'school', 'college']],
      ['Housing', ['rent', 'landlord', 'maintenance', 'society', 'mortgage', 'lease']],
      ['Utilities', ['electricity', 'water', 'gas', 'internet', 'wifi', 'broadband', 'airtel', 'jio', 'recharge', 'bill']],
      ['Travel', ['flight', 'airline', 'hotel', 'airbnb', 'makemytrip', 'trip', 'indigo']],
      ['Personal Care', ['salon', 'spa', 'gym', 'fitness', 'haircut', 'grooming']],
      ['Subscriptions', ['subscription', 'prime', 'youtube', 'icloud', 'membership', 'saas']],
    ];

    for (const [category, keywords] of rules) {
      if (keywords.some((kw) => combined.includes(kw))) {
        return { predictedCategory: category, confidence: 0.78, method: 'node-keyword-fallback', fallbackUsed: true };
      }
    }
    return { predictedCategory: 'Other', confidence: 0.4, method: 'node-fallback-other', fallbackUsed: true };
  }
}

export async function triggerCategorizerRetrain(
  feedbackSamples: Array<{ inputText: string; merchantName?: string | null; correctedCategory: string }>,
): Promise<void> {
  try {
    await client.post('/categorize/retrain', { feedbackSamples });
  } catch {
    // Non-blocking: feedback is already persisted in PostgreSQL
  }
}

export async function requestPythonAnalytics(payload: {
  transactions: SanitizedTransactionForPython[];
  currency: string;
}) {
  const response = await client.post('/analytics/compute', payload);
  return response.data;
}

export async function requestPythonForecast(payload: {
  transactions: SanitizedTransactionForPython[];
  currency: string;
}) {
  const response = await client.post('/analytics/forecast', payload);
  return response.data;
}

export async function requestPythonAiInsights(payload: {
  summaryStats: Record<string, unknown>;
  currency: string;
  periodLabel: string;
}) {
  const response = await client.post('/ai/insights', payload);
  return response.data;
}

export async function requestPythonAiAsk(payload: {
  question: string;
  summaryStats: Record<string, unknown>;
  currency: string;
}) {
  const response = await client.post('/ai/ask', payload);
  return response.data;
}
