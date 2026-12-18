import { apiClient } from './client';
import type {
  AiAskResponse,
  AiSummaryResponse,
  Budget,
  Category,
  DashboardOverview,
  DateRangePreset,
  ForecastResponse,
  FullAnalyticsResponse,
  PaymentMethod,
  Transaction,
  TransactionType,
  User,
} from '@/types';

export const authApi = {
  register: async (payload: {
    email: string;
    password: string;
    fullName: string;
    currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  }) => {
    const res = await apiClient.post('/auth/register', payload);
    return res.data.data as { user: User; accessToken: string; refreshToken: string };
  },
  login: async (payload: { email: string; password: string }) => {
    const res = await apiClient.post('/auth/login', payload);
    return res.data.data as { user: User; accessToken: string; refreshToken: string };
  },
  logout: async (refreshToken?: string | null) => {
    await apiClient.post('/auth/logout', { refreshToken: refreshToken || undefined });
  },
  me: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data.data.user as User;
  },
  updateProfile: async (payload: {
    fullName?: string;
    currency?: 'INR' | 'USD' | 'EUR' | 'GBP';
    monthlyIncomeGoal?: number | null;
  }) => {
    const res = await apiClient.put('/auth/profile', payload);
    return res.data.data.user as User;
  },
  changePassword: async (payload: { currentPassword: string; newPassword: string }) => {
    const res = await apiClient.put('/auth/change-password', payload);
    return res.data;
  },
  forgotPassword: async (email: string) => {
    const res = await apiClient.post('/auth/forgot-password', { email });
    return res.data.data as { message: string; devResetToken?: string };
  },
  resetPassword: async (payload: { token: string; newPassword: string }) => {
    const res = await apiClient.post('/auth/reset-password', payload);
    return res.data;
  },
};

export const analyticsApi = {
  overview: async (params: {
    range: DateRangePreset;
    startDate?: string;
    endDate?: string;
  }) => {
    const res = await apiClient.get('/analytics/overview', { params });
    return res.data.data as DashboardOverview;
  },
  trends: async () => {
    const res = await apiClient.get('/analytics/trends');
    return res.data.data as FullAnalyticsResponse;
  },
  forecast: async () => {
    const res = await apiClient.get('/analytics/forecast');
    return res.data.data as ForecastResponse;
  },
};

export const transactionsApi = {
  list: async (params: {
    search?: string;
    categoryId?: string;
    type?: TransactionType;
    paymentMethod?: PaymentMethod;
    startDate?: string;
    endDate?: string;
    sortBy?: 'transactionDate' | 'amount' | 'createdAt';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get('/transactions', { params });
    return res.data.data as {
      items: Transaction[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    };
  },
  create: async (payload: {
    title: string;
    amount: number;
    type: TransactionType;
    categoryId: string;
    description?: string | null;
    transactionDate: string;
    paymentMethod: PaymentMethod;
    merchantName?: string | null;
    aiPredictedCategory?: string | null;
    aiConfidence?: number | null;
  }) => {
    const res = await apiClient.post('/transactions', payload);
    return res.data.data as Transaction;
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.put(`/transactions/${id}`, payload);
    return res.data.data as Transaction;
  },
  remove: async (id: string) => {
    await apiClient.delete(`/transactions/${id}`);
  },
  categorize: async (payload: {
    title: string;
    merchantName?: string | null;
    description?: string | null;
    amount?: number;
  }) => {
    const res = await apiClient.post('/transactions/categorize', payload);
    return res.data.data as {
      predictedCategory: string;
      confidence: number;
      method: string;
      fallbackUsed: boolean;
      matchedCategoryId: string | null;
    };
  },
  sendFeedback: async (payload: {
    transactionId?: string | null;
    inputText: string;
    merchantName?: string | null;
    predictedCategory: string;
    predictedConfidence: number;
    correctedCategory: string;
  }) => {
    const res = await apiClient.post('/transactions/categorize/feedback', payload);
    return res.data.data;
  },
};

export const categoriesApi = {
  list: async () => {
    const res = await apiClient.get('/categories');
    return res.data.data as Category[];
  },
  create: async (payload: {
    name: string;
    type: TransactionType;
    color: string;
    icon?: string;
  }) => {
    const res = await apiClient.post('/categories', payload);
    return res.data.data as Category;
  },
  update: async (id: string, payload: Partial<Category>) => {
    const res = await apiClient.put(`/categories/${id}`, payload);
    return res.data.data as Category;
  },
  remove: async (id: string) => {
    await apiClient.delete(`/categories/${id}`);
  },
};

export const budgetsApi = {
  list: async (month: number, year: number) => {
    const res = await apiClient.get('/budgets', { params: { month, year } });
    return res.data.data as { month: number; year: number; budgets: Budget[] };
  },
  create: async (payload: {
    categoryId?: string | null;
    month: number;
    year: number;
    amount: number;
  }) => {
    const res = await apiClient.post('/budgets', payload);
    return res.data.data as Budget;
  },
  update: async (id: string, payload: { amount?: number }) => {
    const res = await apiClient.put(`/budgets/${id}`, payload);
    return res.data.data as Budget;
  },
  remove: async (id: string) => {
    await apiClient.delete(`/budgets/${id}`);
  },
};

export const aiApi = {
  summary: async (payload: { month?: number; year?: number }) => {
    const res = await apiClient.post('/ai/summary', payload);
    return res.data.data as AiSummaryResponse;
  },
  ask: async (payload: { question: string; range?: DateRangePreset }) => {
    const res = await apiClient.post('/ai/ask', payload);
    return res.data.data as AiAskResponse;
  },
  history: async () => {
    const res = await apiClient.get('/ai/history');
    return res.data.data as Array<{
      id: string;
      periodLabel: string;
      title: string;
      interpretation: string;
      modelUsed: string;
      createdAt: string;
    }>;
  },
};

export const reportsApi = {
  getMonthly: async (params: { period: 'monthly' | 'yearly'; month?: number; year?: number }) => {
    const res = await apiClient.get('/reports/monthly', { params });
    return res.data.data;
  },
  exportFile: async (params: {
    period: 'monthly' | 'yearly';
    month?: number;
    year?: number;
    format: 'csv' | 'pdf';
  }) => {
    const res = await apiClient.get('/reports/export', {
      params,
      responseType: 'blob',
    });
    return res.data as Blob;
  },
};
