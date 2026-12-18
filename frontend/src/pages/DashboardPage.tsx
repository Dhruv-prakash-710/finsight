import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PiggyBank, Plus, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { analyticsApi } from '@/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import type { DateRangePreset } from '@/types';
import { cn, formatCurrency, formatDate, formatPaymentMethod } from '@/utils/format';
import { AIInsightCard } from '@/components/ui/AIInsightCard';
import { BudgetProgress } from '@/components/ui/BudgetProgress';
import { Button } from '@/components/ui/Button';
import { CategoryBadge } from '@/components/ui/CategoryBadge';
import { ChartCard, DashboardCard, MetricCard } from '@/components/ui/DashboardCard';
import { DateRangePicker } from '@/components/ui/DateRangePicker';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'INR';
  const firstName = user?.fullName?.split(' ')[0] ?? 'there';

  const [range, setRange] = useState<DateRangePreset>('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['dashboard-overview', range, customStart, customEnd],
    queryFn: () =>
      analyticsApi.overview({
        range,
        ...(range === 'custom' && customStart ? { startDate: customStart } : {}),
        ...(range === 'custom' && customEnd ? { endDate: customEnd } : {}),
      }),
    enabled: range !== 'custom' || (Boolean(customStart) && Boolean(customEnd)),
  });

  if (isLoading) {
    return <LoadingSkeleton variant="dashboard" />;
  }

  if (isError || !data) {
    return <ErrorState message="Failed to load financial dashboard." onRetry={() => void refetch()} />;
  }

  const { kpis, categoryDistribution, monthlyComparison, dailySpending, recentTransactions, budgets } =
    data;

  const topCat = categoryDistribution[0];
  const atRiskBudget = budgets.find(
    (b) => b.status === 'EXCEEDED' || b.status === 'WARNING' || b.status === 'REACHED',
  );
  const aiSummary =
    kpis.income > 0
      ? `In ${data.period.label.toLowerCase()}, you saved ${formatCurrency(kpis.savings, currency)} (${kpis.savingsPercentage}% of income) while keeping total expenses at ${formatCurrency(kpis.expenses, currency)}.`
      : `Total recorded spending for ${data.period.label.toLowerCase()} is ${formatCurrency(kpis.expenses, currency)}.`;

  const dynamicInsights: string[] = [
    topCat
      ? `${topCat.name} is your largest expense category at ${formatCurrency(topCat.amount, currency)} (${topCat.percentage}% of total spending).`
      : 'Add expense transactions to uncover your top spending category.',
    kpis.expenseChangePercent !== null
      ? `Spending ${kpis.expenseChangePercent >= 0 ? 'increased' : 'decreased'} by ${Math.abs(kpis.expenseChangePercent)}% compared to the previous period (${formatCurrency(kpis.previousExpenses, currency)}).`
      : `You have ${recentTransactions.length} recent ledger entries tracked in this workspace.`,
    atRiskBudget
      ? `${atRiskBudget.categoryName} is at ${atRiskBudget.utilizationPercent}% utilization (${atRiskBudget.status.toLowerCase()}).`
      : budgets.length > 0
        ? `All ${budgets.length} active budgets are pacing within healthy limits.`
        : 'Create category budgets to receive early 80% and 100% pacing alerts.',
  ];

  return (
    <div className="space-y-6 lg:space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Here&apos;s your financial overview for{' '}
            <span className="font-medium text-[#0F172A] dark:text-slate-200">{data.period.label}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            value={range}
            onChange={setRange}
            customStart={customStart}
            customEnd={customEnd}
            onCustomStartChange={setCustomStart}
            onCustomEndChange={setCustomEnd}
          />
          <Link to="/transactions?new=1">
            <Button className="bg-gradient-to-r from-[#7C3AED] to-[#635BFF] shadow-md shadow-purple-500/20 hover:brightness-110">
              <Plus className="h-4 w-4" />
              Add Transaction
            </Button>
          </Link>
        </div>
      </div>

      {/* Four Premium KPI Cards in a balanced 4-col row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          hero
          label="Total Balance"
          value={formatCurrency(kpis.totalBalance, currency)}
          icon={Wallet}
          subtext="All-time net account balance"
        />
        <MetricCard
          label="Monthly Income"
          value={formatCurrency(kpis.income, currency)}
          icon={TrendingUp}
          accentColor="green"
          subtext={`${data.period.label} inflow`}
        />
        <MetricCard
          label="Monthly Expenses"
          value={formatCurrency(kpis.expenses, currency)}
          icon={TrendingDown}
          accentColor="orange"
          trendPercent={kpis.expenseChangePercent}
          positiveIsGood={false}
          trendLabel={kpis.expenseChangePercent !== null ? 'vs previous period' : data.period.label}
        />
        <MetricCard
          label="Monthly Savings"
          value={formatCurrency(kpis.savings, currency)}
          icon={PiggyBank}
          accentColor="default"
          subtext={`${kpis.savingsPercentage}% savings rate`}
        />
      </div>

      {/* Row 1: Monthly Financial Overview + Expense Breakdown Donut */}
      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          title="Monthly Financial Overview"
          description="Income vs expense comparison across recent months"
          className="lg:col-span-2"
          action={
            <div className="hidden items-center gap-4 text-xs text-[#64748B] sm:flex">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" /> Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" /> Expenses
              </span>
            </div>
          }
        >
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyComparison} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.18} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, currency)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 24px -6px rgba(15,23,42,0.12)',
                  }}
                />
                <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Expense Breakdown" description={`${data.period.label} distribution`}>
          {categoryDistribution.length === 0 ? (
            <EmptyState title="No expenses" description="Add expenses to visualize category share." />
          ) : (
            <div className="space-y-4">
              <div className="relative h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryDistribution}
                      dataKey="amount"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {categoryDistribution.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value, currency)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Total Spent
                  </span>
                  <span className="text-sm font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                    {formatCurrency(kpis.expenses, currency)}
                  </span>
                </div>
              </div>

              <div className="max-h-28 space-y-2 overflow-y-auto pr-1 text-xs">
                {categoryDistribution.slice(0, 5).map((cat) => (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="truncate font-medium text-[#0F172A] dark:text-slate-200">
                          {cat.name}
                        </span>
                      </div>
                      <span className="ml-2 shrink-0 tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                        {cat.percentage}%
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Row 2: Spending Trends + Budget Overview */}
      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          title="Spending Trends"
          description={`Daily outflow (${data.period.label}) • Prev period: ${formatCurrency(kpis.previousExpenses, currency)}`}
          className="lg:col-span-2"
        >
          <div className="h-64">
            {dailySpending.length === 0 ? (
              <EmptyState title="No daily activity" description="No transactions recorded for this period." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySpending}>
                  <defs>
                    <linearGradient id="dailySpendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.18} vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value: number) => formatCurrency(value, currency)} />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Daily Spend"
                    stroke="#7C3AED"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#dailySpendGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>

        <DashboardCard>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Budget Overview</CardTitle>
              <CardDescription>Category spending caps</CardDescription>
            </div>
            <Link to="/budgets" className="text-xs font-medium text-[#7C3AED] hover:underline">
              Manage
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {budgets.length === 0 ? (
              <EmptyState title="No budgets yet" description="Set monthly caps to monitor spending." />
            ) : (
              budgets.slice(0, 4).map((b) => (
                <div key={b.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                      {b.categoryName}
                    </span>
                    <span className="tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                      {b.utilizationPercent}%
                    </span>
                  </div>
                  <BudgetProgress
                    spent={b.spent}
                    limit={b.amount}
                    utilizationPercent={b.utilizationPercent}
                    status={b.status}
                    currency={currency}
                    alertMessage={b.alertMessage}
                    showThresholdTick={false}
                  />
                </div>
              ))
            )}
          </CardContent>
        </DashboardCard>
      </div>

      {/* Row 3: Recent Transactions + AI Financial Insights */}
      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest activity across your accounts</CardDescription>
            </div>
            <Link to="/transactions" className="text-xs font-medium text-[#7C3AED] hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <EmptyState
                title="No transactions recorded"
                description="Add your first income or expense entry to see activity here."
              />
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {recentTransactions.map((tx) => (
                  <div key={tx.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryBadge
                        name={tx.category?.name ?? 'Other'}
                        color={tx.category?.color}
                        icon={tx.category?.icon}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                          {tx.title}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {formatDate(tx.transactionDate)} • {formatPaymentMethod(tx.paymentMethod)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={cn(
                          'text-sm font-semibold tabular-nums',
                          tx.type === 'INCOME'
                            ? 'text-[#16A34A] dark:text-emerald-400'
                            : 'text-[#0F172A] dark:text-[#F8FAFC]',
                        )}
                      >
                        {tx.type === 'INCOME' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </span>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                        {tx.type}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </DashboardCard>

        <AIInsightCard summary={aiSummary} insights={dynamicInsights} />
      </div>
    </div>
  );
}
