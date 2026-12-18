import {
  Briefcase,
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  Repeat,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Tag,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/utils/format';

const ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  film: Film,
  'heart-pulse': HeartPulse,
  'graduation-cap': GraduationCap,
  home: Home,
  zap: Zap,
  plane: Plane,
  sparkles: Sparkles,
  repeat: Repeat,
  tag: Tag,
  briefcase: Briefcase,
  laptop: Laptop,
  'rotate-ccw': RotateCcw,
  wallet: Wallet,
};

export function getCategoryIcon(iconName?: string | null): LucideIcon {
  if (!iconName) return Tag;
  return ICON_MAP[iconName.toLowerCase()] ?? Tag;
}

export function CategoryBadge({
  name,
  color = '#635BFF',
  icon,
  className,
}: {
  name: string;
  color?: string;
  icon?: string | null;
  className?: string;
}) {
  const Icon = getCategoryIcon(icon);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-slate-50/70 px-2.5 py-1 text-xs font-medium text-[#0F172A] dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-200',
        className,
      )}
    >
      <span
        className="flex h-4 w-4 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}20`, color }}
      >
        <Icon className="h-2.5 w-2.5" />
      </span>
      <span className="truncate">{name}</span>
    </span>
  );
}
