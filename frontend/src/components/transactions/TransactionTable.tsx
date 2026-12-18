import { Eye, Pencil, Trash2 } from 'lucide-react';
import type { Transaction } from '@/types';
import { cn, formatCurrency, formatDate, formatPaymentMethod } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CategoryBadge } from '@/components/ui/CategoryBadge';

export function TransactionTable({
  items,
  currency,
  onSelect,
  onEdit,
  onDelete,
}: {
  items: Transaction[];
  currency: string;
  onSelect: (tx: Transaction) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[#E2E8F0] text-xs font-medium text-[#64748B] dark:border-slate-800 dark:text-[#94A3B8]">
            <th className="pb-3 pr-4">Transaction</th>
            <th className="pb-3 pr-4">Category</th>
            <th className="pb-3 pr-4">Date</th>
            <th className="pb-3 pr-4">Payment Method</th>
            <th className="pb-3 pr-4 text-right">Amount</th>
            <th className="pb-3 pr-4">Status</th>
            <th className="pb-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-slate-800">
          {items.map((tx) => (
            <tr
              key={tx.id}
              onClick={() => onSelect(tx)}
              className="cursor-pointer transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
            >
              <td className="py-3.5 pr-4">
                <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{tx.title}</p>
                {(tx.merchantName || tx.description) && (
                  <p className="max-w-[260px] truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {tx.merchantName}
                    {tx.merchantName && tx.description ? ' • ' : ''}
                    {tx.description}
                  </p>
                )}
              </td>
              <td className="py-3.5 pr-4">
                <CategoryBadge
                  name={tx.category?.name ?? 'Other'}
                  color={tx.category?.color}
                  icon={tx.category?.icon}
                />
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
                {formatDate(tx.transactionDate)}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-xs text-[#0F172A] dark:text-slate-300">
                {formatPaymentMethod(tx.paymentMethod)}
              </td>
              <td
                className={cn(
                  'whitespace-nowrap py-3.5 pr-4 text-right font-semibold tabular-nums',
                  tx.type === 'INCOME'
                    ? 'text-[#16A34A] dark:text-emerald-400'
                    : 'text-[#0F172A] dark:text-[#F8FAFC]',
                )}
              >
                {tx.type === 'INCOME' ? '+' : '-'}
                {formatCurrency(tx.amount, currency)}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4">
                <Badge variant={tx.type === 'INCOME' ? 'success' : 'neutral'}>
                  {tx.type === 'INCOME' ? 'Settled Credit' : 'Completed'}
                </Badge>
              </td>
              <td
                className="whitespace-nowrap py-3.5 text-right"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="inline-flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`View ${tx.title}`}
                    onClick={() => onSelect(tx)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${tx.title}`}
                    onClick={() => onEdit(tx)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${tx.title}`}
                    onClick={() => onDelete(tx)}
                  >
                    <Trash2 className="h-4 w-4 text-[#EF4444]" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
