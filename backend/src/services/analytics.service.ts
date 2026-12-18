import { TransactionType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { DateRangePreset, resolveDateRange } from '../utils/dates';
import { listBudgetsWithProgress } from './budget.service';
import {
  requestPythonAiAsk,
  requestPythonAiInsights,
  requestPythonAnalytics,
  requestPythonForecast,
  SanitizedTransactionForPython,
} from './analyticsClient.service';

async function getUserSanitizedTransactions(
  userId: string,
  startDate?: Date,
  endDate?: Date,
): Promise<SanitizedTransactionForPython[]> {
  const rows = await prisma.transaction.findMany({
    where: {
      userId,
      ...(startDate || endDate
        ? {
            transactionDate: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {}),
    },
    include: {
      category: { select: { name: true, color: true } },
    },
    orderBy: { transactionDate: 'asc' },
  });

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    amount: Number(r.amount),
    type: r.type,
    category: r.category.name,
    categoryColor: r.category.color,
    transactionDate: r.transactionDate.toISOString(),
    paymentMethod: r.paymentMethod,
    merchantName: r.merchantName,
  }));
}

export async function getDashboardOverview(
  userId: string,
  range: DateRangePreset,
  customStart?: Date,
  customEnd?: Date,
) {
  const resolved = resolveDateRange(range, customStart, customEnd);
  const now = new Date();

  const [allTimeTotals, periodTx, prevPeriodTx, recentTx, budgets] = await Promise.all([
    prisma.transaction.groupBy({
      by: ['type'],
      where: { userId },
      _sum: { amount: true },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        transactionDate: { gte: resolved.startDate, lte: resolved.endDate },
      },
      include: { category: { select: { id: true, name: true, color: true } } },
      orderBy: { transactionDate: 'asc' },
    }),
    prisma.transaction.groupBy({
      by: ['type'],
      where: {
        userId,
        transactionDate: { gte: resolved.prevStartDate, lte: resolved.prevEndDate },
      },
      _sum: { amount: true },
    }),
    prisma.transaction.findMany({
      where: { userId },
      include: { category: { select: { id: true, name: true, color: true, icon: true } } },
      orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
      take: 6,
    }),
    listBudgetsWithProgress(userId, now.getMonth() + 1, now.getFullYear()),
  ]);

  let allIncome = 0;
  let allExpense = 0;
  for (const row of allTimeTotals) {
    if (row.type === TransactionType.INCOME) allIncome = Number(row._sum.amount ?? 0);
    if (row.type === TransactionType.EXPENSE) allExpense = Number(row._sum.amount ?? 0);
  }
  const totalBalance = Number((allIncome - allExpense).toFixed(2));

  let periodIncome = 0;
  let periodExpense = 0;
  const categorySpendMap = new Map<string, { name: string; color: string; amount: number; count: number }>();
  const dailySpendMap = new Map<string, { date: string; income: number; expense: number }>();

  for (const tx of periodTx) {
    const amt = Number(tx.amount);
    const dayKey = tx.transactionDate.toISOString().slice(0, 10);
    const dayEntry = dailySpendMap.get(dayKey) ?? { date: dayKey, income: 0, expense: 0 };

    if (tx.type === TransactionType.INCOME) {
      periodIncome += amt;
      dayEntry.income = Number((dayEntry.income + amt).toFixed(2));
    } else {
      periodExpense += amt;
      dayEntry.expense = Number((dayEntry.expense + amt).toFixed(2));
      const catEntry = categorySpendMap.get(tx.category.id) ?? {
        name: tx.category.name,
        color: tx.category.color,
        amount: 0,
        count: 0,
      };
      catEntry.amount = Number((catEntry.amount + amt).toFixed(2));
      catEntry.count += 1;
      categorySpendMap.set(tx.category.id, catEntry);
    }
    dailySpendMap.set(dayKey, dayEntry);
  }

  let prevIncome = 0;
  let prevExpense = 0;
  for (const row of prevPeriodTx) {
    if (row.type === TransactionType.INCOME) prevIncome = Number(row._sum.amount ?? 0);
    if (row.type === TransactionType.EXPENSE) prevExpense = Number(row._sum.amount ?? 0);
  }

  const savings = Number((periodIncome - periodExpense).toFixed(2));
  const savingsPercentage = periodIncome > 0 ? Number(((savings / periodIncome) * 100).toFixed(2)) : 0;
  const expenseChangePercent =
    prevExpense > 0 ? Number((((periodExpense - prevExpense) / prevExpense) * 100).toFixed(2)) : null;

  // Monthly Income vs Expense over last 6 months
  const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
  const sixMonthTx = await prisma.transaction.findMany({
    where: { userId, transactionDate: { gte: sixMonthsStart } },
    select: { amount: true, type: true, transactionDate: true },
  });

  const monthlyBuckets = new Map<string, { month: string; income: number; expense: number; savings: number }>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    monthlyBuckets.set(key, { month: label, income: 0, expense: 0, savings: 0 });
  }
  for (const tx of sixMonthTx) {
    const key = `${tx.transactionDate.getFullYear()}-${String(tx.transactionDate.getMonth() + 1).padStart(2, '0')}`;
    const bucket = monthlyBuckets.get(key);
    if (!bucket) continue;
    const amt = Number(tx.amount);
    if (tx.type === TransactionType.INCOME) bucket.income = Number((bucket.income + amt).toFixed(2));
    else bucket.expense = Number((bucket.expense + amt).toFixed(2));
    bucket.savings = Number((bucket.income - bucket.expense).toFixed(2));
  }

  const categoryDistribution = Array.from(categorySpendMap.values())
    .sort((a, b) => b.amount - a.amount)
    .map((c) => ({
      ...c,
      percentage: periodExpense > 0 ? Number(((c.amount / periodExpense) * 100).toFixed(2)) : 0,
    }));

  const overallBudget = budgets.find((b) => b.categoryId === null);
  const totalCategoryBudget = budgets
    .filter((b) => b.categoryId !== null)
    .reduce((sum, b) => sum + b.amount, 0);
  const totalBudgetLimit = overallBudget ? overallBudget.amount : totalCategoryBudget;
  const totalBudgetSpent = overallBudget
    ? overallBudget.spent
    : budgets.filter((b) => b.categoryId !== null).reduce((sum, b) => sum + b.spent, 0);

  return {
    period: {
      range,
      label: resolved.label,
      startDate: resolved.startDate,
      endDate: resolved.endDate,
    },
    kpis: {
      totalBalance,
      income: Number(periodIncome.toFixed(2)),
      expenses: Number(periodExpense.toFixed(2)),
      savings,
      savingsPercentage,
      previousExpenses: Number(prevExpense.toFixed(2)),
      previousIncome: Number(prevIncome.toFixed(2)),
      expenseChangePercent,
      budgetUtilizationPercent:
        totalBudgetLimit > 0 ? Number(((totalBudgetSpent / totalBudgetLimit) * 100).toFixed(2)) : 0,
      totalBudgetLimit: Number(totalBudgetLimit.toFixed(2)),
      totalBudgetSpent: Number(totalBudgetSpent.toFixed(2)),
    },
    categoryDistribution,
    monthlyComparison: Array.from(monthlyBuckets.values()),
    dailySpending: Array.from(dailySpendMap.values()),
    recentTransactions: recentTx.map((tx) => ({
      id: tx.id,
      title: tx.title,
      amount: Number(tx.amount),
      type: tx.type,
      transactionDate: tx.transactionDate,
      paymentMethod: tx.paymentMethod,
      merchantName: tx.merchantName,
      category: tx.category,
    })),
    budgets,
  };
}

export async function getFullAnalytics(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { currency: true } });
  const transactions = await getUserSanitizedTransactions(userId);
  return requestPythonAnalytics({
    transactions,
    currency: user?.currency ?? 'INR',
  });
}

export async function getExpenseForecast(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { currency: true } });
  const transactions = await getUserSanitizedTransactions(userId);
  return requestPythonForecast({
    transactions,
    currency: user?.currency ?? 'INR',
  });
}

export async function buildUserSummaryStatsForAI(userId: string, range: DateRangePreset = 'this_month') {
  const overview = await getDashboardOverview(userId, range);
  let analytics: Record<string, unknown> = {};
  let forecast: Record<string, unknown> = {};
  try {
    analytics = await getFullAnalytics(userId);
    forecast = await getExpenseForecast(userId);
  } catch {
    // Allow overview stats to serve AI even if Python is unavailable
  }

  return {
    periodLabel: overview.period.label,
    kpis: overview.kpis,
    categoryDistribution: overview.categoryDistribution,
    monthlyComparison: overview.monthlyComparison,
    budgets: overview.budgets.map((b) => ({
      categoryName: b.categoryName,
      budgetAmount: b.amount,
      spent: b.spent,
      remaining: b.remaining,
      utilizationPercent: b.utilizationPercent,
      status: b.status,
    })),
    topMerchants: (analytics as { topMerchants?: unknown[] }).topMerchants ?? [],
    anomalies: (analytics as { anomalies?: unknown[] }).anomalies ?? [],
    averageDailySpending: (analytics as { averageDailySpending?: number }).averageDailySpending ?? 0,
    highestSpendingCategory:
      (analytics as { highestSpendingCategory?: unknown }).highestSpendingCategory ??
      overview.categoryDistribution[0] ??
      null,
    forecast: (forecast as { nextMonthForecast?: unknown }).nextMonthForecast ?? null,
  };
}

export async function generateAiSummary(userId: string, month?: number, year?: number) {
  const now = new Date();
  const targetMonth = month ?? now.getMonth() + 1;
  const targetYear = year ?? now.getFullYear();

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { currency: true } });
  const currency = user?.currency ?? 'INR';
  const startDate = new Date(targetYear, targetMonth - 1, 1);
  const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59, 999);
  const periodLabel = startDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const overview = await getDashboardOverview(userId, 'custom', startDate, endDate);
  const summaryStats = await buildUserSummaryStatsForAI(userId, 'this_month');
  summaryStats.kpis = overview.kpis;
  summaryStats.categoryDistribution = overview.categoryDistribution;
  summaryStats.periodLabel = periodLabel;

  const result = await requestPythonAiInsights({
    summaryStats,
    currency,
    periodLabel,
  });

  // Save generated insight record for auditability/history
  await prisma.financialInsight.create({
    data: {
      userId,
      insightType: 'MONTHLY_SUMMARY',
      periodLabel,
      title: result.title ?? `Financial Summary for ${periodLabel}`,
      factsJson: result.calculatedFacts ?? {},
      interpretation: result.interpretation ?? '',
      recommendationsJson: result.recommendations ?? [],
      modelUsed: result.modelUsed ?? 'deterministic-fallback',
    },
  });

  return result;
}

export async function askAiAssistant(userId: string, question: string, range: DateRangePreset) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { currency: true } });
  const currency = user?.currency ?? 'INR';
  const summaryStats = await buildUserSummaryStatsForAI(userId, range);

  return requestPythonAiAsk({
    question,
    summaryStats,
    currency,
  });
}
