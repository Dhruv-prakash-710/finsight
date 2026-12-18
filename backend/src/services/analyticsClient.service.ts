import axios from 'axios';
import { env } from '../config/env';

const isVercelWithoutExternalAnalytics =
  Boolean(process.env.VERCEL) &&
  (!process.env.ANALYTICS_SERVICE_URL || env.ANALYTICS_SERVICE_URL.includes('localhost'));

const client = axios.create({
  baseURL: env.ANALYTICS_SERVICE_URL,
  timeout: 4500,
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

function fmtCurrency(amount: number, currency: string): string {
  const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  const sym = symbols[currency] ?? `${currency} `;
  return `${sym}${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function requestAutoCategorization(payload: {
  title: string;
  merchantName?: string | null;
  description?: string | null;
  amount?: number;
  feedbackSamples?: Array<{ inputText: string; merchantName?: string | null; correctedCategory: string }>;
}): Promise<CategorizeResult> {
  if (!isVercelWithoutExternalAnalytics) {
    try {
      const response = await client.post<CategorizeResult>('/categorize', payload);
      return response.data;
    } catch {
      // Fall through to deterministic Node fallback
    }
  }

  const combined = `${payload.title} ${payload.merchantName ?? ''} ${payload.description ?? ''}`.toLowerCase();

  // Honor user feedback samples first
  if (payload.feedbackSamples?.length) {
    for (const sample of payload.feedbackSamples) {
      const needle = `${sample.inputText} ${sample.merchantName ?? ''}`.trim().toLowerCase();
      if (needle && (combined.includes(needle) || needle.includes(combined.trim()))) {
        return {
          predictedCategory: sample.correctedCategory,
          confidence: 0.94,
          method: 'user-feedback-fallback',
          fallbackUsed: true,
        };
      }
    }
  }

  const rules: Array<[string, string[]]> = [
    ['Food & Dining', ['swiggy', 'zomato', 'restaurant', 'cafe', 'coffee', 'starbucks', 'grocery', 'bigbasket', 'blinkit', 'zepto', 'food', 'dinner', 'lunch', 'pizza']],
    ['Transportation', ['uber', 'ola', 'rapido', 'metro', 'fuel', 'petrol', 'diesel', 'cab', 'bus', 'train', 'parking', 'fastag']],
    ['Shopping', ['amazon', 'flipkart', 'myntra', 'ajio', 'mall', 'store', 'shopping', 'clothes', 'electronics', 'ikea']],
    ['Entertainment', ['bookmyshow', 'pvr', 'movie', 'cinema', 'concert', 'game', 'playstation']],
    ['Healthcare', ['apollo', 'pharmacy', 'hospital', 'doctor', 'clinic', 'medical', 'medicine', 'lab', '1mg']],
    ['Education', ['coursera', 'udemy', 'tuition', 'book', 'course', 'school', 'college']],
    ['Housing', ['rent', 'landlord', 'maintenance', 'society', 'mortgage', 'lease']],
    ['Utilities', ['electricity', 'water', 'gas', 'internet', 'wifi', 'broadband', 'airtel', 'jio', 'recharge', 'bill', 'bescom']],
    ['Travel', ['flight', 'airline', 'hotel', 'airbnb', 'makemytrip', 'trip', 'indigo', 'irctc']],
    ['Personal Care', ['salon', 'spa', 'gym', 'fitness', 'haircut', 'grooming', 'nykaa']],
    ['Subscriptions', ['netflix', 'spotify', 'youtube', 'subscription', 'prime', 'icloud', 'membership', 'saas']],
  ];

  for (const [category, keywords] of rules) {
    if (keywords.some((kw) => combined.includes(kw))) {
      return { predictedCategory: category, confidence: 0.82, method: 'node-keyword-fallback', fallbackUsed: true };
    }
  }
  return { predictedCategory: 'Other', confidence: 0.4, method: 'node-fallback-other', fallbackUsed: true };
}

export async function triggerCategorizerRetrain(
  feedbackSamples: Array<{ inputText: string; merchantName?: string | null; correctedCategory: string }>,
): Promise<void> {
  if (isVercelWithoutExternalAnalytics) return;
  try {
    await client.post('/categorize/retrain', { feedbackSamples });
  } catch {
    // Non-blocking
  }
}

function computeAnalyticsFallback(transactions: SanitizedTransactionForPython[], currency: string) {
  if (transactions.length === 0) {
    return {
      currency,
      monthlyTrends: [],
      savingsTrends: [],
      categoryDistribution: [],
      highestSpendingCategory: null,
      averageDailySpending: 0,
      monthOverMonthComparison: {
        currentMonth: null,
        previousMonth: null,
        currentExpense: 0,
        previousExpense: 0,
        changeAmount: 0,
        changePercent: null,
      },
      paymentMethodDistribution: [],
      topMerchants: [],
      anomalies: [],
    };
  }

  const monthMap = new Map<string, { monthKey: string; month: string; income: number; expense: number }>();
  const catMap = new Map<string, { category: string; color: string; amount: number; count: number }>();
  const pmMap = new Map<string, { paymentMethod: string; amount: number; count: number }>();
  const merchMap = new Map<string, { merchantName: string; totalSpent: number; transactionCount: number }>();
  const expenseRows: SanitizedTransactionForPython[] = [];

  let minTime = Infinity;
  let maxTime = -Infinity;
  let totalExpense = 0;

  for (const tx of transactions) {
    const dt = new Date(tx.transactionDate);
    if (Number.isNaN(dt.getTime())) continue;
    const monthKey = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    const month = dt.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    const mEntry = monthMap.get(monthKey) ?? { monthKey, month, income: 0, expense: 0 };

    if (tx.type === 'INCOME') {
      mEntry.income += tx.amount;
    } else {
      mEntry.expense += tx.amount;
      totalExpense += tx.amount;
      expenseRows.push(tx);
      const t = dt.getTime();
      if (t < minTime) minTime = t;
      if (t > maxTime) maxTime = t;

      const c = catMap.get(tx.category) ?? { category: tx.category, color: tx.categoryColor || '#6366F1', amount: 0, count: 0 };
      c.amount += tx.amount;
      c.count += 1;
      catMap.set(tx.category, c);

      const p = pmMap.get(tx.paymentMethod) ?? { paymentMethod: tx.paymentMethod, amount: 0, count: 0 };
      p.amount += tx.amount;
      p.count += 1;
      pmMap.set(tx.paymentMethod, p);

      if (tx.merchantName && tx.merchantName.trim()) {
        const mName = tx.merchantName.trim();
        const merch = merchMap.get(mName) ?? { merchantName: mName, totalSpent: 0, transactionCount: 0 };
        merch.totalSpent += tx.amount;
        merch.transactionCount += 1;
        merchMap.set(mName, merch);
      }
    }
    monthMap.set(monthKey, mEntry);
  }

  const monthlyTrends = Array.from(monthMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((m) => {
      const savings = Number((m.income - m.expense).toFixed(2));
      return {
        monthKey: m.monthKey,
        month: m.month,
        income: Number(m.income.toFixed(2)),
        expense: Number(m.expense.toFixed(2)),
        savings,
        savingsRate: m.income > 0 ? Number(((savings / m.income) * 100).toFixed(2)) : 0,
      };
    });

  const categoryDistribution = Array.from(catMap.values())
    .sort((a, b) => b.amount - a.amount)
    .map((c) => ({
      ...c,
      amount: Number(c.amount.toFixed(2)),
      percentage: totalExpense > 0 ? Number(((c.amount / totalExpense) * 100).toFixed(2)) : 0,
    }));

  const daysSpan = expenseRows.length > 0 ? Math.max(1, Math.round((maxTime - minTime) / 86400000) + 1) : 1;
  const averageDailySpending = expenseRows.length > 0 ? Number((totalExpense / daysSpan).toFixed(2)) : 0;

  const curr = monthlyTrends[monthlyTrends.length - 1];
  const prev = monthlyTrends.length >= 2 ? monthlyTrends[monthlyTrends.length - 2] : undefined;
  const changeAmount = curr && prev ? Number((curr.expense - prev.expense).toFixed(2)) : 0;

  // Z-score anomaly detection fallback
  const anomalies: Array<{
    id: string;
    title: string;
    category: string;
    merchantName: string | null;
    amount: number;
    transactionDate: string;
    zScore: number;
    reason: string;
  }> = [];

  if (expenseRows.length >= 5) {
    const amounts = expenseRows.map((e) => e.amount);
    const mean = amounts.reduce((s, v) => s + v, 0) / amounts.length;
    const variance = amounts.reduce((s, v) => s + (v - mean) ** 2, 0) / amounts.length;
    const std = Math.sqrt(variance);
    const sorted = [...amounts].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] || 1;

    if (std > 0) {
      for (const tx of expenseRows) {
        const z = (tx.amount - mean) / std;
        if (z > 2.0 && tx.amount > median * 2) {
          anomalies.push({
            id: tx.id,
            title: tx.title,
            category: tx.category,
            merchantName: tx.merchantName,
            amount: Number(tx.amount.toFixed(2)),
            transactionDate: tx.transactionDate,
            zScore: Number(z.toFixed(2)),
            reason: `Amount is ${(tx.amount / median).toFixed(1)}x your median expense (${median.toFixed(2)})`,
          });
        }
      }
    }
  }

  return {
    currency,
    monthlyTrends,
    savingsTrends: monthlyTrends.map((m) => ({ month: m.month, savings: m.savings, savingsRate: m.savingsRate })),
    categoryDistribution,
    highestSpendingCategory: categoryDistribution[0] ?? null,
    averageDailySpending,
    monthOverMonthComparison: {
      currentMonth: curr?.month ?? null,
      previousMonth: prev?.month ?? null,
      currentExpense: curr?.expense ?? 0,
      previousExpense: prev?.expense ?? 0,
      changeAmount,
      changePercent: prev && prev.expense > 0 ? Number(((changeAmount / prev.expense) * 100).toFixed(2)) : null,
    },
    paymentMethodDistribution: Array.from(pmMap.values())
      .sort((a, b) => b.amount - a.amount)
      .map((p) => ({
        ...p,
        amount: Number(p.amount.toFixed(2)),
        percentage: totalExpense > 0 ? Number(((p.amount / totalExpense) * 100).toFixed(2)) : 0,
      })),
    topMerchants: Array.from(merchMap.values())
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 8)
      .map((m) => ({ ...m, totalSpent: Number(m.totalSpent.toFixed(2)) })),
    anomalies: anomalies.sort((a, b) => b.amount - a.amount).slice(0, 5),
  };
}

function computeForecastFallback(transactions: SanitizedTransactionForPython[], currency: string) {
  const disclaimer =
    'Forecasts are statistical estimates derived from your historical spending patterns and are not guaranteed financial outcomes.';
  const expenses = transactions.filter((t) => t.type === 'EXPENSE');
  if (expenses.length === 0) {
    return {
      currency,
      historicalMonthly: [],
      nextMonthForecast: null,
      categoryForecasts: [],
      averageMonthlySpending: 0,
      trendDirection: 'insufficient_data',
      modelUsed: 'none',
      disclaimer,
    };
  }

  const monthTotals = new Map<string, { monthKey: string; month: string; actualExpense: number }>();
  const catMonthTotals = new Map<string, Map<string, number>>();

  for (const tx of expenses) {
    const dt = new Date(tx.transactionDate);
    if (Number.isNaN(dt.getTime())) continue;
    const monthKey = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    const month = dt.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    const entry = monthTotals.get(monthKey) ?? { monthKey, month, actualExpense: 0 };
    entry.actualExpense += tx.amount;
    monthTotals.set(monthKey, entry);

    const cMap = catMonthTotals.get(tx.category) ?? new Map<string, number>();
    cMap.set(monthKey, (cMap.get(monthKey) ?? 0) + tx.amount);
    catMonthTotals.set(tx.category, cMap);
  }

  const historicalMonthly = Array.from(monthTotals.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((m) => ({ ...m, actualExpense: Number(m.actualExpense.toFixed(2)) }));

  const values = historicalMonthly.map((h) => h.actualExpense);
  const avgMonthly = Number((values.reduce((s, v) => s + v, 0) / values.length).toFixed(2));
  const n = values.length;

  let predicted = avgMonthly;
  let slope = 0;
  let rmse = avgMonthly * 0.12;
  let modelUsed = 'single-month-baseline';
  let confidenceLevel = 'low';

  if (n >= 3) {
    const xMean = (n - 1) / 2;
    const yMean = avgMonthly;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - xMean) * (values[i] - yMean);
      den += (i - xMean) ** 2;
    }
    slope = den > 0 ? num / den : 0;
    const intercept = yMean - slope * xMean;
    predicted = Math.max(0, Number((intercept + slope * n).toFixed(2)));
    const sqErr = values.reduce((s, v, i) => s + (v - (intercept + slope * i)) ** 2, 0);
    rmse = Math.sqrt(sqErr / n);
    modelUsed = 'linear-trend-regression';
    confidenceLevel = n >= 5 ? 'moderate' : 'low-to-moderate';
  } else if (n === 2) {
    predicted = Number((0.6 * values[1] + 0.4 * values[0]).toFixed(2));
    slope = values[1] - values[0];
    modelUsed = 'weighted-moving-average-baseline';
  }

  const lastKey = historicalMonthly[n - 1].monthKey;
  const [yStr, mStr] = lastKey.split('-');
  const nextDt = new Date(Date.UTC(Number(yStr), Number(mStr), 1));
  const nextMonthKey = `${nextDt.getUTCFullYear()}-${String(nextDt.getUTCMonth() + 1).padStart(2, '0')}`;
  const nextMonthLabel = nextDt.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });

  const margin = Math.max(rmse, predicted * 0.08);
  const trendDirection =
    Math.abs(slope) < Math.max(avgMonthly * 0.02, 50) ? 'stable' : slope > 0 ? 'increasing' : 'decreasing';

  const categoryForecasts = Array.from(catMonthTotals.entries())
    .map(([category, mMap]) => {
      const aligned = historicalMonthly.map((h) => mMap.get(h.monthKey) ?? 0);
      const histAvg = Number((aligned.reduce((s, v) => s + v, 0) / aligned.length).toFixed(2));
      const lastAct = Number((aligned[aligned.length - 1] ?? 0).toFixed(2));
      return {
        category,
        historicalAverage: histAvg,
        lastMonthActual: lastAct,
        predictedNextMonth: histAvg,
      };
    })
    .sort((a, b) => b.predictedNextMonth - a.predictedNextMonth);

  return {
    currency,
    historicalMonthly,
    nextMonthForecast: {
      monthKey: nextMonthKey,
      month: nextMonthLabel,
      predictedExpense: predicted,
      lowerBound: Math.max(0, Number((predicted - margin).toFixed(2))),
      upperBound: Number((predicted + margin).toFixed(2)),
      confidenceLevel,
    },
    categoryForecasts,
    averageMonthlySpending: avgMonthly,
    trendDirection,
    modelUsed,
    disclaimer,
  };
}

function computeAiInsightsFallback(summaryStats: Record<string, unknown>, currency: string, periodLabel: string) {
  const kpis = (summaryStats.kpis as Record<string, number | null>) ?? {};
  const categories = (summaryStats.categoryDistribution as Array<{ name: string; amount: number; percentage: number }>) ?? [];
  const budgets = (summaryStats.budgets as Array<{ categoryName: string; status: string; utilizationPercent: number; spent: number; budgetAmount: number; remaining: number }>) ?? [];

  const income = Number(kpis.income ?? 0);
  const expenses = Number(kpis.expenses ?? 0);
  const savings = Number(kpis.savings ?? 0);
  const savingsPct = Number(kpis.savingsPercentage ?? 0);
  const topCat = categories[0];

  const highlights: string[] = [];
  const recommendations: string[] = [];

  if (topCat) {
    highlights.push(`You spent the most on ${topCat.name} (${fmtCurrency(topCat.amount, currency)}, ${topCat.percentage}% of expenses).`);
  }
  if (income > 0) {
    highlights.push(`You saved ${fmtCurrency(savings, currency)} (${savingsPct.toFixed(1)}% of your ${fmtCurrency(income, currency)} income).`);
  } else {
    highlights.push(`Total recorded expenses for ${periodLabel}: ${fmtCurrency(expenses, currency)}.`);
  }

  for (const b of budgets.filter((x) => x.status !== 'HEALTHY').slice(0, 3)) {
    recommendations.push(`${b.categoryName} budget is at ${b.utilizationPercent}% (${b.status}).`);
  }
  if (recommendations.length === 0) {
    recommendations.push('Your budgets and savings pace look healthy—keep tracking daily expenses consistently.');
  }

  return {
    title: `Financial Summary – ${periodLabel}`,
    calculatedFacts: {
      periodLabel,
      currency,
      income,
      expenses,
      savings,
      savingsPercentage: savingsPct,
      topCategory: topCat ?? null,
    },
    interpretation: highlights.join(' '),
    highlights,
    recommendations,
    modelUsed: 'deterministic-analytics-engine',
    disclaimer:
      'Calculated Facts are computed directly from your PostgreSQL transaction records. AI Interpretations are informational summaries only and do not constitute investment, loan, or tax advice.',
  };
}

function computeAiAskFallback(question: string, summaryStats: Record<string, unknown>, currency: string) {
  const disclaimer =
    'Calculated Facts are computed directly from your PostgreSQL transaction records. AI Interpretations are informational summaries only and do not constitute investment, loan, or tax advice.';
  const restricted = /\b(invest|investment|stock|stocks|mutual fund|crypto|bitcoin|etf|portfolio|loan|mortgage|borrow|credit score|tax|taxes|taxation|deduction|itr)\b/i;

  const kpis = (summaryStats.kpis as Record<string, number | null>) ?? {};
  const categories = (summaryStats.categoryDistribution as Array<{ name: string; amount: number; percentage: number }>) ?? [];
  const budgets = (summaryStats.budgets as Array<{ categoryName: string; status: string; utilizationPercent: number }>) ?? [];
  const monthly = (summaryStats.monthlyComparison as Array<{ month: string; income: number; expense: number; savings: number }>) ?? [];

  const facts = {
    periodLabel: summaryStats.periodLabel ?? 'Current Period',
    currency,
    income: Number(kpis.income ?? 0),
    expenses: Number(kpis.expenses ?? 0),
    savings: Number(kpis.savings ?? 0),
    savingsPercentage: Number(kpis.savingsPercentage ?? 0),
  };

  if (restricted.test(question)) {
    return {
      question,
      calculatedFacts: facts,
      answer:
        'I can help analyze your personal expenses, savings, and monthly budgets, but I cannot provide investment, loan, or tax recommendations.',
      modelUsed: 'safety-guardrail',
      disclaimer,
    };
  }

  const q = question.toLowerCase();
  let answer = '';
  if (q.includes('most') || q.includes('highest') || q.includes('where did i spend')) {
    answer = categories[0]
      ? `You spent the most on ${categories[0].name} at ${fmtCurrency(categories[0].amount, currency)} (${categories[0].percentage}% of total expenses).`
      : 'No expenses have been recorded in this period yet.';
  } else if (q.includes('save') || q.includes('savings')) {
    answer = `Your income was ${fmtCurrency(facts.income, currency)} and expenses were ${fmtCurrency(facts.expenses, currency)}, giving net savings of ${fmtCurrency(facts.savings, currency)} (${facts.savingsPercentage}% savings rate).`;
  } else if (q.includes('compare') || q.includes('last three') || q.includes('month')) {
    answer = monthly.length
      ? `Recent comparison: ${monthly
          .slice(-3)
          .map((m) => `${m.month}: Income ${fmtCurrency(m.income, currency)}, Expenses ${fmtCurrency(m.expense, currency)}`)
          .join(' | ')}.`
      : 'Not enough monthly history yet to compare.';
  } else if (q.includes('budget') || q.includes('exceed') || q.includes('within')) {
    const exceeded = budgets.filter((b) => b.status === 'EXCEEDED');
    answer = exceeded.length
      ? `Exceeded budgets: ${exceeded.map((b) => `${b.categoryName} (${b.utilizationPercent}%)`).join(', ')}.`
      : budgets.length
        ? `All ${budgets.length} active budgets are within limit.`
        : 'No budgets configured for this month yet.';
  } else {
    answer = `Total income is ${fmtCurrency(facts.income, currency)}, expenses are ${fmtCurrency(facts.expenses, currency)}, and net savings are ${fmtCurrency(facts.savings, currency)} (${facts.savingsPercentage}%).`;
  }

  return {
    question,
    calculatedFacts: facts,
    answer,
    modelUsed: 'deterministic-qa-fallback',
    disclaimer,
  };
}

export async function requestPythonAnalytics(payload: {
  transactions: SanitizedTransactionForPython[];
  currency: string;
}) {
  if (!isVercelWithoutExternalAnalytics) {
    try {
      const response = await client.post('/analytics/compute', payload);
      return response.data;
    } catch {
      // Fall back to deterministic TS calculation
    }
  }
  return computeAnalyticsFallback(payload.transactions, payload.currency);
}

export async function requestPythonForecast(payload: {
  transactions: SanitizedTransactionForPython[];
  currency: string;
}) {
  if (!isVercelWithoutExternalAnalytics) {
    try {
      const response = await client.post('/analytics/forecast', payload);
      return response.data;
    } catch {
      // Fall back to deterministic TS regression
    }
  }
  return computeForecastFallback(payload.transactions, payload.currency);
}

export async function requestPythonAiInsights(payload: {
  summaryStats: Record<string, unknown>;
  currency: string;
  periodLabel: string;
}) {
  if (!isVercelWithoutExternalAnalytics) {
    try {
      const response = await client.post('/ai/insights', payload);
      return response.data;
    } catch {
      // Fall back to deterministic TS summary
    }
  }
  return computeAiInsightsFallback(payload.summaryStats, payload.currency, payload.periodLabel);
}

export async function requestPythonAiAsk(payload: {
  question: string;
  summaryStats: Record<string, unknown>;
  currency: string;
}) {
  if (!isVercelWithoutExternalAnalytics) {
    try {
      const response = await client.post('/ai/ask', payload);
      return response.data;
    } catch {
      // Fall back to deterministic TS Q&A
    }
  }
  return computeAiAskFallback(payload.question, payload.summaryStats, payload.currency);
}
