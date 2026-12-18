import React from 'react';
import { cn } from '@/utils/format';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'indigo' | 'neutral';

const STYLES: Record<BadgeVariant, string> = {
  default: 'bg-slate-100 text-[#0F172A] dark:bg-slate-800 dark:text-slate-200',
  success: 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-400',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  danger: 'bg-red-50 text-[#EF4444] dark:bg-red-950/60 dark:text-red-400',
  indigo: 'bg-[#EEF2FF] text-[#635BFF] dark:bg-indigo-950/60 dark:text-indigo-300',
  neutral: 'bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-[#94A3B8]',
};

export function Badge({
  variant = 'default',
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        STYLES[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
