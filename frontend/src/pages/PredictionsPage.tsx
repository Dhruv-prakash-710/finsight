import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertOctagon, BarChart3, Info, Sparkles, TrendingUp } from 'lucide-react';
import { analyticsApi } from '@/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';
import { ChartCard, DashboardCard, MetricCard } from '@/components/ui/DashboardCard';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';

export function PredictionsPage() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'INR';

  const forecastQuery = useQuery({
    queryKey: ['analytics-forecast'],
    queryFn: analyticsApi.forecast,
  });

  const trendsQuery = useQuery({
    queryKey: ['analytics-trends'],
    queryFn: analyticsApi.trends,
  });

  if (forecastQuery.isLoading || trendsQuery.isLoading) {
    return <LoadingSkeleton variant="dashboard" />;
  }

  if (forecastQuery.isError || !forecastQuery.data) {
    return (
      <ErrorState
        message="Unable to load expense predictions."
        onRetry={() => void forecastQuery.refetch()}
      />
    );
  }

  const forecast = forecastQuery.data;
  const anomalies = trendsQuery.data?.anomalies ?? [];

  const forecastChartData = [
    ...forecast.historicalMonthly.map((h) => ({
      month: h.month,
      actual: h.actualExpense,
      predicted: null as number | null,
    })),
    ...(forecast.nextMonthForecast
      ? [
          {
            month: `${forecast.nextMonthForecast.month} (Est.)`,
            actual: null as number | null,
            predicted: forecast.nextMonthForecast.predictedExpense,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Predictions &amp; Anomaly Detection
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Next-month expense forecasts and statistical anomaly alerts via Scikit-learn.
        </p>
      </div>

      {/* Forecast Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Predicted Next Month"
          value={
            forecast.nextMonthForecast
              ? formatCurrency(forecast.nextMonthForecast.predictedExpense, currency)
              : 'N/A'
          }
          icon={Sparkles}
          accentColor="indigo"
          subtext={
            forecast.nextMonthForecast
              ? `For ${forecast.nextMonthForecast.month}`
              : 'Need historical expenses'
          }
        />
        <MetricCard
          label="Average Monthly Spend"
          value={formatCurrency(forecast.averageMonthlySpending, currency)}
          icon={BarChart3}
          subtext="Historical monthly baseline"
        />
        <MetricCard
          label="Spending Trend"
          value={forecast.trendDirection.replace('_', ' ')}
          icon={TrendingUp}
          subtext={`Confidence: ${forecast.nextMonthForecast?.confidenceLevel ?? 'low'}`}
        />
        <MetricCard
          label="Detected Anomalies"
          value={String(anomalies.length)}
          icon={AlertOctagon}
          accentColor={anomalies.length > 0 ? 'red' : 'green'}
          subtext="IsolationForest & Z-score"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          title="Historical Spending vs Next-Month Forecast"
          description={`Model: ${forecast.modelUsed}`}
          className="lg:col-span-2"
          action={
            forecast.nextMonthForecast && (
              <Badge variant="indigo">
                Range: {formatCurrency(forecast.nextMonthForecast.lowerBound, currency)} –{' '}
                {formatCurrency(forecast.nextMonthForecast.upperBound, currency)}
              </Badge>
            )
          }
        >
          <div className="space-y-4">
            <div className="h-72">
              {forecastChartData.length === 0 ? (
                <EmptyState title="No historical data" description="Add expenses to generate forecasts." />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={forecastChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.18} vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => formatCurrency(v, currency)} />
                    <Bar dataKey="actual" name="Actual Expense" fill="#0F172A" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="predicted" name="Forecasted Expense" fill="#635BFF" radius={[6, 6, 0, 0]} />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-slate-50 p-3 text-xs text-[#64748B] dark:border-slate-800 dark:bg-slate-900 dark:text-[#94A3B8]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#635BFF]" />
              <span>{forecast.disclaimer}</span>
            </div>
          </div>
        </ChartCard>

        <DashboardCard>
          <CardHeader>
            <CardTitle>Category-Wise Forecasts</CardTitle>
            <CardDescription>Projected spend next month by category</CardDescription>
          </CardHeader>
          <CardContent>
            {forecast.categoryForecasts.length === 0 ? (
              <EmptyState title="No category data" description="Add expenses to forecast categories." />
            ) : (
              <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                {forecast.categoryForecasts.map((cf) => (
                  <div
                    key={cf.category}
                    className="flex items-center justify-between rounded-xl border border-[#E2E8F0] p-3 text-xs dark:border-slate-800"
                  >
                    <div>
                      <p className="font-semibold text-[#0F172A] dark:text-white">{cf.category}</p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Avg: {formatCurrency(cf.historicalAverage, currency)} • Last:{' '}
                        {formatCurrency(cf.lastMonthActual, currency)}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-[#635BFF]">
                      {formatCurrency(cf.predictedNextMonth, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </DashboardCard>
      </div>

      {/* Unusual Spending Alerts */}
      <DashboardCard>
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-4 w-4 text-[#EF4444]" />
            <CardTitle>Unusual Spending Detection</CardTitle>
          </div>
          <CardDescription>
            Transactions flagged as statistical outliers relative to your median spend
          </CardDescription>
        </CardHeader>
        <CardContent>
          {anomalies.length === 0 ? (
            <EmptyState
              title="No unusual spending detected"
              description="All recorded expenses fall within your normal spending range."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {anomalies.map((anom) => (
                <div
                  key={anom.id}
                  className="rounded-xl border border-red-200/80 bg-red-50/40 p-4 dark:border-red-900/50 dark:bg-red-950/20"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {anom.title}
                    </span>
                    <span className="font-semibold tabular-nums text-[#EF4444]">
                      {formatCurrency(anom.amount, currency)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {anom.category} • {formatDate(anom.transactionDate)} • Z-score: {anom.zScore}
                  </p>
                  <p className="mt-1.5 text-xs text-[#EF4444]">{anom.reason}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </DashboardCard>
    </div>
  );
}
