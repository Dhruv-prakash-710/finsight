import { Pencil, Sparkles, Trash2, X } from 'lucide-react';
import type { Transaction } from '@/types';
import { cn, formatCurrency, formatDate, formatPaymentMethod } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CategoryBadge } from '@/components/ui/CategoryBadge';

export function TransactionDetailsDrawer({
  transaction,
  currency,
  onClose,
  onEdit,
  onDelete,
}: {
  transaction: Transaction | null;
  currency: string;
  onClose: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}) {
  if (!transaction) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm animate-in fade-in"
        onClick={onClose}
      />
      <aside
        aria-label="Transaction details"
        className="relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-[#E2E8F0] bg-white p-6 shadow-2xl animate-in slide-in-from-right dark:border-slate-800 dark:bg-[#172033]"
      >
        <div className="space-y-6 overflow-y-auto">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Transaction Details
              </span>
              <h2 className="mt-1 text-lg font-semibold text-[#0F172A] dark:text-white">
                {transaction.title}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close drawer"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Amount</span>
            <p
              className={cn(
                'mt-1 text-3xl font-semibold tabular-nums',
                transaction.type === 'INCOME'
                  ? 'text-[#16A34A] dark:text-emerald-400'
                  : 'text-[#0F172A] dark:text-[#F8FAFC]',
              )}
            >
              {transaction.type === 'INCOME' ? '+' : '-'}
              {formatCurrency(transaction.amount, currency)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant={transaction.type === 'INCOME' ? 'success' : 'indigo'}>
                {transaction.type}
              </Badge>
              <CategoryBadge
                name={transaction.category?.name ?? 'Other'}
                color={transaction.category?.color}
                icon={transaction.category?.icon}
              />
            </div>
          </div>

          <dl className="divide-y divide-[#E2E8F0] text-xs dark:divide-slate-800">
            <div className="flex justify-between py-3">
              <dt className="text-[#64748B]">Date</dt>
              <dd className="font-medium text-[#0F172A] dark:text-white">
                {formatDate(transaction.transactionDate)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-[#64748B]">Payment Method</dt>
              <dd className="font-medium text-[#0F172A] dark:text-white">
                {formatPaymentMethod(transaction.paymentMethod)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-[#64748B]">Merchant</dt>
              <dd className="font-medium text-[#0F172A] dark:text-white">
                {transaction.merchantName || '—'}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-[#64748B]">Description</dt>
              <dd className="mt-1 text-[#0F172A] dark:text-slate-200">
                {transaction.description || 'No additional notes provided.'}
              </dd>
            </div>
            {transaction.aiPredictedCategory && (
              <div className="flex items-center justify-between py-3">
                <dt className="flex items-center gap-1 text-[#64748B]">
                  <Sparkles className="h-3.5 w-3.5 text-[#635BFF]" /> ML Prediction
                </dt>
                <dd className="font-medium text-[#635BFF]">
                  {transaction.aiPredictedCategory} (
                  {Math.round((transaction.aiConfidence ?? 0) * 100)}%)
                </dd>
              </div>
            )}
            <div className="flex justify-between py-3">
              <dt className="text-[#64748B]">Record ID</dt>
              <dd className="font-mono text-[11px] text-[#64748B]">{transaction.id.slice(0, 12)}…</dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center gap-2 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => {
              onClose();
              onEdit(transaction);
            }}
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => {
              onClose();
              onDelete(transaction);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
        </div>
      </aside>
    </div>
  );
}
