import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { BudgetStatus } from '@/types';
import { cn, formatCurrency } from '@/utils/format';

export function BudgetProgress({
  spent,
  limit,
  utilizationPercent,
  status,
  currency = 'INR',
  alertMessage,
  showThresholdTick = true,
}: {
  spent: number;
  limit: number;
  utilizationPercent: number;
  status: BudgetStatus;
  currency?: string;
  alertMessage?: string | null;
  showThresholdTick?: boolean;
}) {
  const remaining = Number((limit - spent).toFixed(2));

  const barColor =
    status === 'EXCEEDED'
      ? 'bg-[#EF4444]'
      : status === 'REACHED' || status === 'WARNING'
        ? 'bg-[#F59E0B]'
        : 'bg-[#16A34A]';

  return (
    <div className="space-y-2">
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={cn('h-full rounded-full transition-all duration-300', barColor)}
          style={{ width: `${Math.min(100, utilizationPercent)}%` }}
        />
        {showThresholdTick && (
          <div
            title="80% warning threshold"
            className="absolute bottom-0 top-0 left-[80%] w-px bg-slate-300 dark:bg-slate-600"
          />
        )}
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-[#64748B] dark:text-[#94A3B8]">
          Spent{' '}
          <strong className="font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {formatCurrency(spent, currency)}
          </strong>
        </span>
        <span
          className={cn(
            'font-medium tabular-nums',
            remaining < 0 ? 'text-[#EF4444]' : 'text-[#16A34A] dark:text-emerald-400',
          )}
        >
          {remaining >= 0
            ? `${formatCurrency(remaining, currency)} left`
            : `Over by ${formatCurrency(Math.abs(remaining), currency)}`}
        </span>
      </div>

      {alertMessage ? (
        <div
          className={cn(
            'flex items-center gap-1.5 text-[11px] font-medium',
            status === 'EXCEEDED' ? 'text-[#EF4444]' : 'text-amber-600 dark:text-amber-400',
          )}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{alertMessage}</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#16A34A] dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Healthy pacing</span>
        </div>
      )}
    </div>
  );
}
