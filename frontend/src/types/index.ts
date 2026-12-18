export type TransactionType = 'INCOME' | 'EXPENSE';

export type PaymentMethod =
  | 'UPI'
  | 'CREDIT_CARD'
  | 'DEBIT_CARD'
  | 'NET_BANKING'
  | 'CASH'
  | 'WALLET'
  | 'BANK_TRANSFER'
  | 'OTHER';

export type DateRangePreset =
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'custom';

export interface User {
  id: string;
  email: string;
  fullName: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  monthlyIncomeGoal: number | null;
  createdAt: string;
}

export interface Category {
  id: string;
  userId: string | null;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  categoryId: string;
  category: Pick<Category, 'id' | 'name' | 'color' | 'icon' | 'type'> | null;
  title: string;
  amount: number;
  type: TransactionType;
  description: string | null;
  transactionDate: string;
  paymentMethod: PaymentMethod;
  merchantName: string | null;
  aiPredictedCategory: string | null;
  aiConfidence: number | null;
  createdAt: string;
  updatedAt: string;
}

export type BudgetStatus = 'HEALTHY' | 'WARNING' | 'REACHED' | 'EXCEEDED';

export interface Budget {
  id: string;
  categoryId: string | null;
  categoryName: string;
  categoryColor: string;
  month: number;
  year: number;
  amount: number;
  spent: number;
  remaining: number;
  utilizationPercent: number;
  status: BudgetStatus;
  alertMessage: string | null;
}

export interface DashboardOverview {
  period: {
    range: DateRangePreset;
    label: string;
    startDate: string;
    endDate: string;
  };
  kpis: {
    totalBalance: number;
    income: number;
    expenses: number;
    savings: number;
    savingsPercentage: number;
    previousExpenses: number;
    previousIncome: number;
    expenseChangePercent: number | null;
    budgetUtilizationPercent: number;
    totalBudgetLimit: number;
    totalBudgetSpent: number;
  };
  categoryDistribution: Array<{
    name: string;
    color: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
  monthlyComparison: Array<{
    month: string;
    income: number;
    expense: number;
    savings: number;
  }>;
  dailySpending: Array<{
    date: string;
    income: number;
    expense: number;
  }>;
  recentTransactions: Transaction[];
  budgets: Budget[];
}

export interface FullAnalyticsResponse {
  currency: string;
  monthlyTrends: Array<{
    monthKey: string;
    month: string;
    income: number;
    expense: number;
    savings: number;
    savingsRate: number;
  }>;
  savingsTrends: Array<{
    month: string;
    savings: number;
    savingsRate: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    color: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
  highestSpendingCategory: {
    category: string;
    amount: number;
    percentage: number;
  } | null;
  averageDailySpending: number;
  monthOverMonthComparison: {
    currentMonth: string | null;
    previousMonth: string | null;
    currentExpense: number;
    previousExpense: number;
    changeAmount: number;
    changePercent: number | null;
  };
  paymentMethodDistribution: Array<{
    paymentMethod: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
  topMerchants: Array<{
    merchantName: string;
    totalSpent: number;
    transactionCount: number;
  }>;
  anomalies: Array<{
    id: string;
    title: string;
    category: string;
    merchantName: string | null;
    amount: number;
    transactionDate: string;
    zScore: number;
    reason: string;
  }>;
}

export interface ForecastResponse {
  currency: string;
  historicalMonthly: Array<{
    monthKey: string;
    month: string;
    actualExpense: number;
  }>;
  nextMonthForecast: {
    monthKey: string;
    month: string;
    predictedExpense: number;
    lowerBound: number;
    upperBound: number;
    confidenceLevel: string;
  } | null;
  categoryForecasts: Array<{
    category: string;
    historicalAverage: number;
    lastMonthActual: number;
    predictedNextMonth: number;
  }>;
  averageMonthlySpending: number;
  trendDirection: string;
  modelUsed: string;
  disclaimer: string;
}

export interface AiSummaryResponse {
  title: string;
  calculatedFacts: Record<string, unknown>;
  interpretation: string;
  highlights: string[];
  recommendations: string[];
  modelUsed: string;
  disclaimer: string;
}

export interface AiAskResponse {
  question: string;
  calculatedFacts: Record<string, unknown>;
  answer: string;
  modelUsed: string;
  disclaimer: string;
}
