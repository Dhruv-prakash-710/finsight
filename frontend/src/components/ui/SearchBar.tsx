import { Search, X } from 'lucide-react';
import { cn } from '@/utils/format';

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search...',
  className,
  ariaLabel = 'Search',
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#64748B]" />
      <input
        type="search"
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmit) {
            e.preventDefault();
            onSubmit();
          }
        }}
        placeholder={placeholder}
        className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-slate-50/70 pl-9 pr-8 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#635BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#635BFF]/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8] dark:focus:bg-[#172033]"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="absolute right-2.5 rounded-md p-0.5 text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
