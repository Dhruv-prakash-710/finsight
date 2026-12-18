import { Calendar } from 'lucide-react';
import type { DateRangePreset } from '@/types';
import { cn } from '@/utils/format';
import { Input } from './Input';

const PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'last_3_months', label: 'Last 3 Months' },
  { value: 'custom', label: 'Custom' },
];

export function DateRangePicker({
  value,
  onChange,
  customStart,
  customEnd,
  onCustomStartChange,
  onCustomEndChange,
}: {
  value: DateRangePreset;
  onChange: (preset: DateRangePreset) => void;
  customStart: string;
  customEnd: string;
  onCustomStartChange: (v: string) => void;
  onCustomEndChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Date range selector"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1 dark:border-slate-800 dark:bg-[#172033]"
      >
        <Calendar className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[#64748B] sm:block" />
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => onChange(p.value)}
            className={cn(
              'rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
              value === p.value
                ? 'bg-[#635BFF] text-white'
                : 'text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-slate-800 dark:hover:text-white',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {value === 'custom' && (
        <div className="flex items-center gap-2">
          <Input
            type="date"
            aria-label="Custom start date"
            value={customStart}
            onChange={(e) => onCustomStartChange(e.target.value)}
            className="h-9 w-36 text-xs"
          />
          <span className="text-xs text-[#64748B]">to</span>
          <Input
            type="date"
            aria-label="Custom end date"
            value={customEnd}
            onChange={(e) => onCustomEndChange(e.target.value)}
            className="h-9 w-36 text-xs"
          />
        </div>
      )}
    </div>
  );
}
