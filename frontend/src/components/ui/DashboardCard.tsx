import React from 'react';
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { cn } from '@/utils/format';

export function DashboardCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card
      className={cn(
        'hover:border-purple-300/80 dark:hover:border-slate-700',
        className,
      )}
    >
      {children}
    </Card>
  );
}

const ACCENT_TOP_BAR: Record<'default' | 'green' | 'indigo' | 'orange' | 'red', string> = {
  default: 'from-violet-500 to-fuchsia-500',
  indigo: 'from-violet-500 via-purple-500 to-indigo-500',
  green: 'from-emerald-400 to-teal-500',
  orange: 'from-orange-400 to-rose-500',
  red: 'from-rose-500 to-red-500',
};

const TINTED_CARD_BG: Record<'default' | 'green' | 'indigo' | 'orange' | 'red', string> = {
  default: 'bg-gradient-to-br from-violet-50/95 via-white/95 to-purple-50/60 dark:from-[#172033] dark:to-[#172033]',
  indigo: 'bg-gradient-to-br from-indigo-50/95 via-white/95 to-violet-50/60 dark:from-[#172033] dark:to-[#172033]',
  green: 'bg-gradient-to-br from-emerald-50/95 via-white/95 to-teal-50/60 dark:from-[#172033] dark:to-[#172033]',
  orange: 'bg-gradient-to-br from-orange-50/95 via-white/95 to-amber-50/60 dark:from-[#172033] dark:to-[#172033]',
  red: 'bg-gradient-to-br from-rose-50/95 via-white/95 to-red-50/60 dark:from-[#172033] dark:to-[#172033]',
};

export function MetricCard({
  label,
  value,
  icon: Icon,
  trendPercent,
  trendLabel,
  positiveIsGood = true,
  accentColor = 'default',
  subtext,
  hero = false,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  trendPercent?: number | null;
  trendLabel?: string;
  positiveIsGood?: boolean;
  accentColor?: 'default' | 'green' | 'indigo' | 'orange' | 'red';
  subtext?: string;
  hero?: boolean;
}) {
  const isPositive = trendPercent !== null && trendPercent !== undefined && trendPercent >= 0;
  const isGood = positiveIsGood ? isPositive : !isPositive;

  if (hero) {
    return (
      <div
        className="relative overflow-hidden rounded-2xl p-5 text-white shadow-lg shadow-purple-950/20"
        style={{
          background: 'linear-gradient(135deg, #251749 0%, #1B1438 55%, #0D332B 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-fuchsia-500/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 left-4 h-24 w-24 rounded-full bg-emerald-400/20 blur-2xl"
        />
        <div className="relative z-10 flex items-center justify-between">
          <span className="text-[13px] font-medium text-purple-200">{label}</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/25 to-emerald-400/20 text-amber-300 ring-1 ring-white/15">
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <p className="relative z-10 mt-3 text-[26px] font-semibold leading-none tracking-tight tabular-nums text-white xl:text-[28px]">
          {value}
        </p>
        <div className="relative z-10 mt-3.5 flex items-center gap-2 text-xs text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span className="truncate">{subtext ?? trendLabel ?? ''}</span>
        </div>
      </div>
    );
  }

  return (
    <DashboardCard className={cn('overflow-hidden', TINTED_CARD_BG[accentColor])}>
      <div className={cn('h-1 w-full bg-gradient-to-r', ACCENT_TOP_BAR[accentColor])} />
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8]">{label}</span>
          <div
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-xl border',
              accentColor === 'default' &&
                'border-purple-200 bg-purple-100/80 text-[#7C3AED] dark:border-purple-900/50 dark:bg-purple-950/50 dark:text-purple-300',
              accentColor === 'indigo' &&
                'border-indigo-200 bg-indigo-100/80 text-[#635BFF] dark:border-indigo-900/50 dark:bg-indigo-950/50 dark:text-indigo-400',
              accentColor === 'green' &&
                'border-emerald-200 bg-emerald-100/80 text-[#16A34A] dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-400',
              accentColor === 'orange' &&
                'border-orange-200 bg-orange-100/80 text-orange-600 dark:border-orange-900/50 dark:bg-orange-950/50 dark:text-orange-400',
              accentColor === 'red' &&
                'border-red-200 bg-red-100/80 text-[#EF4444] dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-400',
            )}
          >
            <Icon className="h-4 w-4" />
          </div>
        </div>

        <p
          className={cn(
            'mt-3 text-[26px] font-semibold leading-none tracking-tight tabular-nums text-[#0F172A] dark:text-[#F8FAFC] xl:text-[28px]',
            accentColor === 'green' && 'text-[#15803D] dark:text-emerald-400',
          )}
        >
          {value}
        </p>

        <div className="mt-3 flex items-center gap-2 text-xs">
          {trendPercent !== null && trendPercent !== undefined ? (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium tabular-nums',
                isGood
                  ? 'bg-emerald-100/80 text-[#15803D] dark:bg-emerald-950/50 dark:text-emerald-400'
                  : 'bg-rose-100/80 text-[#EF4444] dark:bg-red-950/50 dark:text-red-400',
              )}
            >
              {isPositive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {isPositive ? '+' : ''}
              {trendPercent}%
            </span>
          ) : null}
          <span className="truncate text-[#64748B] dark:text-[#94A3B8]">
            {trendLabel ?? subtext ?? ''}
          </span>
        </div>
      </CardContent>
    </DashboardCard>
  );
}

export function ChartCard({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <DashboardCard className={className}>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription className="mt-0.5">{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </DashboardCard>
  );
}
