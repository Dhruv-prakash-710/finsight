import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, RotateCcw } from 'lucide-react';
import { categoriesApi, transactionsApi } from '@/api/endpoints';
import { getApiErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Category, PaymentMethod, Transaction, TransactionType } from '@/types';
import { formatCurrency, formatPaymentMethod } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input, Select } from '@/components/ui/Input';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { SearchBar } from '@/components/ui/SearchBar';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { TransactionDetailsDrawer } from '@/components/transactions/TransactionDetailsDrawer';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { TransactionTable } from '@/components/transactions/TransactionTable';

const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'CREDIT_CARD',
  'DEBIT_CARD',
  'NET_BANKING',
  'CASH',
  'WALLET',
  'BANK_TRANSFER',
  'OTHER',
];

export function TransactionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const currency = user?.currency ?? 'INR';
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>(searchParams.get('categoryId') ?? '');
  const [paymentFilter, setPaymentFilter] = useState<string>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'transactionDate' | 'amount'>('transactionDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'transactions',
      search,
      typeFilter,
      categoryFilter,
      paymentFilter,
      startDate,
      endDate,
      sortBy,
      sortOrder,
      page,
    ],
    queryFn: () =>
      transactionsApi.list({
        ...(search ? { search } : {}),
        ...(typeFilter ? { type: typeFilter as TransactionType } : {}),
        ...(categoryFilter ? { categoryId: categoryFilter } : {}),
        ...(paymentFilter ? { paymentMethod: paymentFilter as PaymentMethod } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
        sortBy,
        sortOrder,
        page,
        limit: 12,
      }),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    void queryClient.invalidateQueries({ queryKey: ['budgets'] });
    void queryClient.invalidateQueries({ queryKey: ['analytics-trends'] });
    void queryClient.invalidateQueries({ queryKey: ['analytics-forecast'] });
  };

  const deleteMutation = useMutation({
    mutationFn: transactionsApi.remove,
    onSuccess: () => {
      invalidateAll();
      setDeleteTarget(null);
      toast({ title: 'Transaction deleted', variant: 'info' });
    },
    onError: (err) =>
      toast({ title: 'Delete failed', description: getApiErrorMessage(err), variant: 'error' }),
  });

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingTx(null);
      setTxModalOpen(true);
      setSearchParams({}, { replace: true });
    }
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
  }, [searchParams, setSearchParams]);

  const hasFilters = Boolean(search || typeFilter || categoryFilter || paymentFilter || startDate || endDate);
  const resetFilters = () => {
    setSearch('');
    setTypeFilter('');
    setCategoryFilter('');
    setPaymentFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const pageInflow =
    data?.items.filter((i) => i.type === 'INCOME').reduce((sum, i) => sum + i.amount, 0) ?? 0;
  const pageOutflow =
    data?.items.filter((i) => i.type === 'EXPENSE').reduce((sum, i) => sum + i.amount, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Manage and track all your financial activity.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingTx(null);
            setTxModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Transaction
        </Button>
      </div>

      {/* Summary Strip */}
      {data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Matching Records</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {data.pagination.total}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Page Inflow</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#16A34A] dark:text-emerald-400">
                +{formatCurrency(pageInflow, currency)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Page Outflow</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                -{formatCurrency(pageOutflow, currency)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <SearchBar
              ariaLabel="Search transactions"
              placeholder="Search title, merchant, description..."
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
            />
          </div>

          <Select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Types</option>
            <option value="EXPENSE">Expense</option>
            <option value="INCOME">Income</option>
          </Select>

          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories.map((c: Category) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type})
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by payment method"
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Methods</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {formatPaymentMethod(pm)}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort transactions"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(':') as ['transactionDate' | 'amount', 'asc' | 'desc'];
              setSortBy(field);
              setSortOrder(dir);
            }}
          >
            <option value="transactionDate:desc">Newest First</option>
            <option value="transactionDate:asc">Oldest First</option>
            <option value="amount:desc">Amount: High to Low</option>
            <option value="amount:asc">Amount: Low to High</option>
          </Select>

          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-6">
            <Input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-40"
            />
            <span className="text-xs text-[#64748B]">to</span>
            <Input
              type="date"
              aria-label="End date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-40"
            />
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Transactions Ledger</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingSkeleton variant="table" />
          ) : isError ? (
            <ErrorState message="Failed to load transactions." onRetry={() => void refetch()} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="No matching transactions"
              description="Try clearing your filters or add a new expense/income entry."
              action={
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingTx(null);
                    setTxModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" /> Add Transaction
                </Button>
              }
            />
          ) : (
            <>
              <TransactionTable
                items={data.items}
                currency={currency}
                onSelect={(tx) => setSelectedTx(tx)}
                onEdit={(tx) => {
                  setEditingTx(tx);
                  setTxModalOpen(true);
                }}
                onDelete={(tx) => setDeleteTarget(tx)}
              />

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B] dark:border-slate-800 dark:text-[#94A3B8]">
                <span>
                  Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} total)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <TransactionModal
        open={txModalOpen}
        onOpenChange={setTxModalOpen}
        editingTx={editingTx}
        categories={categories}
        currency={currency}
        onSaved={invalidateAll}
      />

      <TransactionDetailsDrawer
        transaction={selectedTx}
        currency={currency}
        onClose={() => setSelectedTx(null)}
        onEdit={(tx) => {
          setEditingTx(tx);
          setTxModalOpen(true);
        }}
        onDelete={(tx) => setDeleteTarget(tx)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Transaction"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title ?? ''}"? This action cannot be undone.`}
        confirmLabel="Delete Transaction"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
