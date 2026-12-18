import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { reportsApi } from '@/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { cn, formatCurrency, formatDate } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/States';

type ReportTab = 'overview' | 'income_expense' | 'category' | 'budget';

export function ReportsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const currency = user?.currency ?? 'INR';
  const now = new Date();

  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [downloading, setDownloading] = useState<'csv' | 'pdf' | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['report', period, month, year],
    queryFn: () => reportsApi.getMonthly({ period, month, year }),
  });

  const handleDownload = async (format: 'csv' | 'pdf') => {
    setDownloading(format);
    try {
      const blob = await reportsApi.exportFile({ period, month, year, format });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finsight-${period}-${year}${period === 'monthly' ? `-${month}` : ''}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({
        title: `${format.toUpperCase()} report downloaded`,
        description: data?.periodLabel,
      });
    } catch {
      toast({ title: 'Export failed', variant: 'error' });
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center no-print">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Reports
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Monthly, annual, category, and budget statements with PDF, CSV, and print previews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Report period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'monthly' | 'yearly')}
            className="w-32"
          >
            <option value="monthly">Monthly</option>
            <option value="yearly">Annual</option>
          </Select>

          {period === 'monthly' && (
            <Select
              aria-label="Report month"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="w-32"
            >
              {Array.from({ length: 12 }).map((_, i) => (
                <option key={i + 1} value={i + 1}>
                  {new Date(2000, i, 1).toLocaleString('en-US', { month: 'long' })}
                </option>
              ))}
            </Select>
          )}

          <Select
            aria-label="Report year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-24"
          >
            {[year - 1, year, year + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>

          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print Preview
          </Button>
          <Button
            variant="outline"
            onClick={() => void handleDownload('csv')}
            isLoading={downloading === 'csv'}
          >
            <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" /> Export CSV
          </Button>
          <Button onClick={() => void handleDownload('pdf')} isLoading={downloading === 'pdf'}>
            <Download className="h-4 w-4" /> Download PDF
          </Button>
        </div>
      </div>

      {/* Report Focus Tabs */}
      <div className="inline-flex flex-wrap rounded-xl border border-[#E2E8F0] bg-white p-1 dark:border-slate-800 dark:bg-[#172033] no-print">
        {[
          { id: 'overview', label: 'Executive Summary' },
          { id: 'income_expense', label: 'Income vs Expense' },
          { id: 'category', label: 'Category Report' },
          { id: 'budget', label: 'Budget Performance' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as ReportTab)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              activeTab === tab.id
                ? 'bg-[#635BFF] text-white'
                : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton variant="dashboard" />
      ) : isError || !data ? (
        <ErrorState message="Unable to generate financial report." onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">{data.periodLabel}</CardTitle>
                <CardDescription>
                  Prepared for {data.user.fullName} ({data.user.email})
                </CardDescription>
              </div>
              <div className="rounded-xl bg-[#EEF2FF] p-2.5 text-[#635BFF] dark:bg-indigo-950 dark:text-indigo-400">
                <FileText className="h-5 w-5" />
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <span className="text-xs text-[#64748B]">Total Income</span>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#16A34A]">
                  {formatCurrency(data.summary.income, currency)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <span className="text-xs text-[#64748B]">Total Expenses</span>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#0F172A] dark:text-white">
                  {formatCurrency(data.summary.expenses, currency)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <span className="text-xs text-[#64748B]">Net Savings</span>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#635BFF]">
                  {formatCurrency(data.summary.savings, currency)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <span className="text-xs text-[#64748B]">Savings Rate</span>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {data.summary.savingsPercentage}%
                </p>
              </div>
            </CardContent>
          </Card>

          {(activeTab === 'overview' || activeTab === 'category' || activeTab === 'budget') && (
            <div className="grid gap-6 lg:grid-cols-2">
              {(activeTab === 'overview' || activeTab === 'category') && (
                <Card className={activeTab === 'category' ? 'lg:col-span-2' : ''}>
                  <CardHeader>
                    <CardTitle>Category-wise Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    {data.categoryBreakdown.length === 0 ? (
                      <p className="text-xs text-[#64748B]">No expenses in this period.</p>
                    ) : (
                      data.categoryBreakdown.map(
                        (cat: { name: string; color: string; amount: number; percentage: number }) => (
                          <div key={cat.name} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: cat.color }}
                                />
                                <span className="font-medium">{cat.name}</span>
                              </div>
                              <span className="font-medium tabular-nums">
                                {formatCurrency(cat.amount, currency)} ({cat.percentage}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                              />
                            </div>
                          </div>
                        ),
                      )
                    )}
                  </CardContent>
                </Card>
              )}

              {(activeTab === 'overview' || activeTab === 'budget') && (
                <Card className={activeTab === 'budget' ? 'lg:col-span-2' : ''}>
                  <CardHeader>
                    <CardTitle>Budget Performance</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    {data.budgetPerformance.length === 0 ? (
                      <p className="text-xs text-[#64748B]">No budgets set for this period.</p>
                    ) : (
                      data.budgetPerformance.map(
                        (b: {
                          id: string;
                          categoryName: string;
                          spent: number;
                          amount: number;
                          utilizationPercent: number;
                          status: string;
                        }) => (
                          <div key={b.id} className="flex items-center justify-between py-1">
                            <span className="font-medium">{b.categoryName}</span>
                            <div className="flex items-center gap-2">
                              <span className="tabular-nums text-xs text-[#64748B]">
                                {formatCurrency(b.spent, currency)} / {formatCurrency(b.amount, currency)}
                              </span>
                              <Badge
                                variant={
                                  b.status === 'EXCEEDED'
                                    ? 'danger'
                                    : b.status === 'HEALTHY'
                                      ? 'success'
                                      : 'warning'
                                }
                              >
                                {b.utilizationPercent}%
                              </Badge>
                            </div>
                          </div>
                        ),
                      )
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {(activeTab === 'overview' || activeTab === 'income_expense') && (
            <Card>
              <CardHeader>
                <CardTitle>Statement Ledger ({data.transactions.length} entries)</CardTitle>
              </CardHeader>
              <CardContent>
                {data.transactions.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No transactions found in this period.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] text-[#64748B] dark:border-slate-800">
                          <th className="pb-2 pr-4">Date</th>
                          <th className="pb-2 pr-4">Title</th>
                          <th className="pb-2 pr-4">Category</th>
                          <th className="pb-2 pr-4">Type</th>
                          <th className="pb-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]/60 dark:divide-slate-800">
                        {data.transactions.slice(0, 30).map(
                          (tx: {
                            id: string;
                            date: string;
                            title: string;
                            category: string;
                            type: string;
                            amount: number;
                          }) => (
                            <tr key={tx.id}>
                              <td className="py-2 pr-4 text-[#64748B]">{formatDate(tx.date)}</td>
                              <td className="py-2 pr-4 font-medium text-[#0F172A] dark:text-white">
                                {tx.title}
                              </td>
                              <td className="py-2 pr-4 text-[#64748B]">{tx.category}</td>
                              <td className="py-2 pr-4">
                                <Badge variant={tx.type === 'INCOME' ? 'success' : 'neutral'}>
                                  {tx.type}
                                </Badge>
                              </td>
                              <td
                                className={cn(
                                  'py-2 text-right font-semibold tabular-nums',
                                  tx.type === 'INCOME' ? 'text-[#16A34A]' : 'text-[#0F172A] dark:text-white',
                                )}
                              >
                                {tx.type === 'INCOME' ? '+' : '-'}
                                {formatCurrency(tx.amount, currency)}
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
