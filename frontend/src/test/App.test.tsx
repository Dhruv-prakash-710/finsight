import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/context/ThemeContext';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { BudgetsPage } from '@/pages/BudgetsPage';
import { formatCurrency } from '@/utils/format';

const mockLogin = vi.fn();
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'u1',
      email: 'demo@finsight.app',
      fullName: 'Anshika Srivastava',
      currency: 'INR',
      monthlyIncomeGoal: 95000,
      createdAt: new Date().toISOString(),
    },
    isLoading: false,
    login: mockLogin,
    register: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

vi.mock('@/api/endpoints', () => ({
  analyticsApi: {
    overview: vi.fn().mockResolvedValue({
      period: { range: 'this_month', label: 'This Month', startDate: '', endDate: '' },
      kpis: {
        totalBalance: 250000,
        income: 92000,
        expenses: 45000,
        savings: 47000,
        savingsPercentage: 51.09,
        previousExpenses: 40000,
        previousIncome: 88000,
        expenseChangePercent: 12.5,
        budgetUtilizationPercent: 81.82,
        totalBudgetLimit: 55000,
        totalBudgetSpent: 45000,
      },
      categoryDistribution: [{ name: 'Housing', color: '#6366F1', amount: 24000, count: 1, percentage: 53.33 }],
      monthlyComparison: [{ month: 'Dec 26', income: 92000, expense: 45000, savings: 47000 }],
      dailySpending: [{ date: '2026-12-01', income: 92000, expense: 1500 }],
      recentTransactions: [
        {
          id: 'tx1',
          title: 'Swiggy Dinner',
          amount: 480,
          type: 'EXPENSE',
          transactionDate: '2026-12-10T00:00:00.000Z',
          paymentMethod: 'UPI',
          category: { id: 'c1', name: 'Food & Dining', color: '#EF4444', icon: 'utensils', type: 'EXPENSE' },
        },
      ],
      budgets: [
        {
          id: 'b1',
          categoryId: null,
          categoryName: 'Overall Monthly Budget',
          categoryColor: '#111827',
          month: 12,
          year: 2026,
          amount: 55000,
          spent: 45000,
          remaining: 10000,
          utilizationPercent: 81.82,
          status: 'WARNING',
          alertMessage: 'Approaching budget limit (81.82% utilized)',
        },
      ],
    }),
  },
  budgetsApi: {
    list: vi.fn().mockResolvedValue({
      month: 12,
      year: 2026,
      budgets: [
        {
          id: 'b1',
          categoryId: 'c1',
          categoryName: 'Food & Dining',
          categoryColor: '#EF4444',
          month: 12,
          year: 2026,
          amount: 5000,
          spent: 3500,
          remaining: 1500,
          utilizationPercent: 70,
          status: 'HEALTHY',
          alertMessage: null,
        },
        {
          id: 'b2',
          categoryId: 'c2',
          categoryName: 'Shopping',
          categoryColor: '#8B5CF6',
          month: 12,
          year: 2026,
          amount: 4000,
          spent: 4600,
          remaining: -600,
          utilizationPercent: 115,
          status: 'EXCEEDED',
          alertMessage: 'Budget exceeded by 600.00 (115%)',
        },
      ],
    }),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
  categoriesApi: {
    list: vi.fn().mockResolvedValue([]),
  },
}));

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={qc}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe('FinSight Frontend Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates login form, toggles password visibility, and submits demo credentials', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    const passwordInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput.type).toBe('text');

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /try demo account/i }));
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('demo@finsight.app', 'DemoPass@123');
    });
  });

  it('renders dynamic dashboard KPIs and recent transactions', async () => {
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText(/Anshika/i)).toBeInTheDocument();
    expect(screen.getByText('51.09% savings rate')).toBeInTheDocument();
    expect(screen.getByText('Swiggy Dinner')).toBeInTheDocument();
    expect(screen.getByText('81.82%')).toBeInTheDocument();
  });

  it('displays budget utilization bars and exceeded alerts', async () => {
    renderWithProviders(<BudgetsPage />);

    expect(await screen.findByText('Food & Dining')).toBeInTheDocument();
    expect(screen.getByText(/Budget Threshold Alerts/i)).toBeInTheDocument();
    expect(screen.getByText(/115% • EXCEEDED/i)).toBeInTheDocument();
  });

  it('formats INR currency properly', () => {
    expect(formatCurrency(5000, 'INR')).toContain('5,000');
  });
});
