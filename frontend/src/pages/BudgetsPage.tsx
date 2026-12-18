import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Pencil, PieChart, Plus, Trash2, TrendingUp, Wallet } from 'lucide-react';
import { budgetsApi, categoriesApi } from '@/api/endpoints';
import { getApiErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Budget } from '@/types';
import { formatCurrency } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';
import { BudgetProgress } from '@/components/ui/BudgetProgress';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { CategoryBadge } from '@/components/ui/CategoryBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { MetricCard } from '@/components/ui/DashboardCard';
import { Input, Label, Select } from '@/components/ui/Input';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState } from '@/components/ui/States';

export function BudgetsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const currency = user?.currency ?? 'INR';
  const queryClient = useQueryClient();
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [categoryId, setCategoryId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['budgets', month, year],
    queryFn: () => budgetsApi.list(month, year),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['budgets'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
  };

  const createMutation = useMutation({
    mutationFn: budgetsApi.create,
    onSuccess: (created) => {
      invalidate();
      setModalOpen(false);
      toast({
        title: 'Budget created',
        description: `${created.categoryName}: ${formatCurrency(created.amount, currency)}`,
      });
    },
    onError: (err) => setErrorMsg(getApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, amt }: { id: string; amt: number }) => budgetsApi.update(id, { amount: amt }),
    onSuccess: (updated) => {
      invalidate();
      setModalOpen(false);
      toast({
        title: 'Budget updated',
        description: `${updated.categoryName}: ${formatCurrency(updated.amount, currency)}`,
      });
    },
    onError: (err) => setErrorMsg(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: budgetsApi.remove,
    onSuccess: () => {
      invalidate();
      setDeleteTarget(null);
      toast({ title: 'Budget deleted', variant: 'info' });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setCategoryId('');
    setAmount('');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditing(b);
    setCategoryId(b.categoryId ?? '');
    setAmount(String(b.amount));
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setErrorMsg('Enter a valid positive budget amount.');
      return;
    }
    if (editing) {
      updateMutation.mutate({ id: editing.id, amt: numericAmount });
    } else {
      createMutation.mutate({
        categoryId: categoryId || null,
        month,
        year,
        amount: numericAmount,
      });
    }
  };

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE');
  const budgets = data?.budgets ?? [];
  const alerts = budgets.filter((b) => b.status !== 'HEALTHY');

  const overallBudget = budgets.find((b) => b.categoryId === null);
  const categoryBudgets = budgets.filter((b) => b.categoryId !== null);
  const totalBudgeted = overallBudget
    ? overallBudget.amount
    : categoryBudgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent = overallBudget
    ? overallBudget.spent
    : categoryBudgets.reduce((s, b) => s + b.spent, 0);
  const totalRemaining = Number((totalBudgeted - totalSpent).toFixed(2));
  const overallUtilization =
    totalBudgeted > 0 ? Number(((totalSpent / totalBudgeted) * 100).toFixed(1)) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Budgets
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Plan your spending and stay within your limits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Select month"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="w-32"
          >
            {Array.from({ length: 12 }).map((_, idx) => (
              <option key={idx + 1} value={idx + 1}>
                {new Date(2000, idx, 1).toLocaleString('en-US', { month: 'long' })}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Select year"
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
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Create Budget
          </Button>
        </div>
      </div>

      {/* Four Budget Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Budget"
          value={formatCurrency(totalBudgeted, currency)}
          icon={Wallet}
          accentColor="indigo"
          subtext={`${budgets.length} active budget${budgets.length === 1 ? '' : 's'}`}
        />
        <MetricCard
          label="Total Spent"
          value={formatCurrency(totalSpent, currency)}
          icon={TrendingUp}
          subtext="Tracked this month"
        />
        <MetricCard
          label="Remaining Budget"
          value={formatCurrency(totalRemaining, currency)}
          icon={PieChart}
          accentColor={totalRemaining < 0 ? 'red' : 'green'}
          subtext={totalRemaining < 0 ? 'Exceeded overall cap' : 'Available to spend'}
        />
        <MetricCard
          label="Overall Utilization"
          value={`${overallUtilization}%`}
          icon={AlertTriangle}
          accentColor={overallUtilization > 100 ? 'red' : overallUtilization >= 80 ? 'default' : 'green'}
          subtext={`${alerts.length} active alert${alerts.length === 1 ? '' : 's'}`}
        />
      </div>

      {alerts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                Budget Threshold Alerts ({alerts.length})
              </p>
              <ul className="space-y-0.5 text-xs text-amber-800 dark:text-amber-300">
                {alerts.map((a) => (
                  <li key={a.id}>
                    <strong>{a.categoryName}:</strong> {a.alertMessage}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <LoadingSkeleton variant="cards" />
      ) : isError ? (
        <ErrorState message="Unable to load budgets." onRetry={() => void refetch()} />
      ) : budgets.length === 0 ? (
        <EmptyState
          title="No budgets configured for this month"
          description="Set an overall monthly budget or category-specific spending caps."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Create First Budget
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {budgets.map((b) => {
            const badgeVariant =
              b.status === 'EXCEEDED'
                ? 'danger'
                : b.status === 'REACHED' || b.status === 'WARNING'
                  ? 'warning'
                  : 'success';

            return (
              <Card key={b.id}>
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <CategoryBadge name={b.categoryName} color={b.categoryColor} />
                    <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Monthly Cap:{' '}
                      <strong className="font-semibold tabular-nums text-[#0F172A] dark:text-white">
                        {formatCurrency(b.amount, currency)}
                      </strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge variant={badgeVariant}>
                      {b.utilizationPercent}% • {b.status}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${b.categoryName} budget`}
                      onClick={() => openEdit(b)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${b.categoryName} budget`}
                      onClick={() => setDeleteTarget(b)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#EF4444]" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent>
                  <BudgetProgress
                    spent={b.spent}
                    limit={b.amount}
                    utilizationPercent={b.utilizationPercent}
                    status={b.status}
                    currency={currency}
                    alertMessage={b.alertMessage}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit Monthly Budget' : 'Create Monthly Budget'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#EF4444]">
              {errorMsg}
            </div>
          )}

          {!editing && (
            <div>
              <Label htmlFor="budget-cat">Budget Scope</Label>
              <Select
                id="budget-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Overall Monthly Budget (All Expenses)</option>
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <Label htmlFor="budget-amount">Monthly Limit ({currency})</Label>
            <Input
              id="budget-amount"
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="5000.00"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Update Budget' : 'Save Budget'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Budget"
        description={`Are you sure you want to delete the monthly budget for "${deleteTarget?.categoryName ?? ''}"?`}
        confirmLabel="Delete Budget"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
