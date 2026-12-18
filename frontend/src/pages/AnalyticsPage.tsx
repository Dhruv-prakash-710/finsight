import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Award, CreditCard, Store, TrendingUp } from 'lucide-react';
import { analyticsApi } from '@/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatPaymentMethod } from '@/utils/format';
import { ChartCard, MetricCard } from '@/components/ui/DashboardCard';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';

const PALETTE = ['#635BFF', '#16A34A', '#F59E0B', '#3B82F6', '#EC4899', '#64748B'];

export function AnalyticsPage() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'INR';

  const { data: analytics, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics-trends'],
    queryFn: analyticsApi.trends,
  });

  if (isLoading) {
    return <LoadingSkeleton variant="dashboard" />;
  }

  if (isError || !analytics) {
    return (
      <ErrorState
        message="Unable to load financial analytics."
        onRetry={() => void refetch()}
      />
    );
  }

  const mom = analytics.monthOverMonthComparison;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Financial Analytics
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Deep cashflow, category, payment method, and merchant analysis powered by Pandas &amp; NumPy.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Top Spending Category"
          value={analytics.highestSpendingCategory?.category ?? 'N/A'}
          icon={Award}
          accentColor="indigo"
          subtext={
            analytics.highestSpendingCategory
              ? `${formatCurrency(analytics.highestSpendingCategory.amount, currency)} (${analytics.highestSpendingCategory.percentage}%)`
              : 'No expense data'
          }
        />
        <MetricCard
          label="Average Daily Spending"
          value={formatCurrency(analytics.averageDailySpending, currency)}
          icon={Activity}
          subtext="Across active expense span"
        />
        <MetricCard
          label="Month-over-Month Change"
          value={
            mom.changePercent !== null
              ? `${mom.changePercent > 0 ? '+' : ''}${mom.changePercent}%`
              : 'N/A'
          }
          icon={TrendingUp}
          trendPercent={mom.changePercent}
          positiveIsGood={false}
          trendLabel={mom.previousMonth ? `${mom.previousMonth} → ${mom.currentMonth}` : 'Need 2+ months'}
        />
        <MetricCard
          label="Top Payment Rail"
          value={
            analytics.paymentMethodDistribution[0]
              ? formatPaymentMethod(analytics.paymentMethodDistribution[0].paymentMethod)
              : 'N/A'
          }
          icon={CreditCard}
          subtext={
            analytics.paymentMethodDistribution[0]
              ? `${analytics.paymentMethodDistribution[0].percentage}% of total spend`
              : 'No transactions'
          }
        />
      </div>

      {/* Monthly Income vs Expenses & Expense Trends */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Monthly Income vs Expenses"
          description="Cashflow comparison across recorded months"
        >
          {analytics.monthlyTrends.length === 0 ? (
            <EmptyState title="No monthly data" description="Record transactions to inspect trends." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthlyTrends} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.18} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v: number) => formatCurrency(v, currency)} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="income" name="Income" fill="#16A34A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#635BFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Monthly Savings & Expense Trends"
          description="Net savings progression over time"
        >
          {analytics.monthlyTrends.length === 0 ? (
            <EmptyState title="No savings history" description="Add income and expenses to track savings." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.18} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v: number) => formatCurrency(v, currency)} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="expense" name="Expenses" stroke="#EF4444" strokeWidth={2} />
                  <Line type="monotone" dataKey="savings" name="Net Savings" stroke="#16A34A" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Category Distribution & Payment Methods */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Top Spending Categories"
          description="Cumulative expense distribution by category"
        >
          {analytics.categoryDistribution.length === 0 ? (
            <EmptyState title="No categories" description="Add expenses to view category rankings." />
          ) : (
            <div className="space-y-3">
              {analytics.categoryDistribution.slice(0, 7).map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {cat.category}
                      </span>
                      <span className="text-[#64748B]">({cat.count} tx)</span>
                    </div>
                    <span className="font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                      {formatCurrency(cat.amount, currency)} • {cat.percentage}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Spending by Payment Method"
          description="Distribution across UPI, cards, bank transfer, and wallets"
        >
          {analytics.paymentMethodDistribution.length === 0 ? (
            <EmptyState title="No payment data" description="Log transactions to analyze payment methods." />
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.paymentMethodDistribution}
                      dataKey="amount"
                      nameKey="paymentMethod"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {analytics.paymentMethodDistribution.map((_, idx) => (
                        <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5 text-xs">
                {analytics.paymentMethodDistribution.map((pm, idx) => (
                  <div key={pm.paymentMethod} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                      />
                      <span className="font-medium text-[#0F172A] dark:text-slate-200">
                        {formatPaymentMethod(pm.paymentMethod)}
                      </span>
                    </div>
                    <span className="font-semibold tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                      {pm.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Merchant Analysis */}
      <ChartCard
        title="Merchant Analysis"
        description="Highest cumulative spending by merchant"
        action={<Store className="h-4 w-4 text-[#635BFF]" />}
      >
        {analytics.topMerchants.length === 0 ? (
          <EmptyState title="No merchant data" description="Add merchant names when creating transactions." />
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.topMerchants.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.18} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  dataKey="merchantName"
                  type="category"
                  width={130}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v: number) => formatCurrency(v, currency)} />
                <Bar dataKey="totalSpent" name="Total Spent" fill="#635BFF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>
    </div>
  );
}
