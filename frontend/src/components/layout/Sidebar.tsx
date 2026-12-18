import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  PieChart,
  Receipt,
  Settings,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/utils/format';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  group: 'OVERVIEW' | 'MANAGEMENT' | 'ANALYTICS' | 'PREFERENCES';
}

export const SIDEBAR_NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, group: 'OVERVIEW' },
  { to: '/transactions', label: 'Transactions', icon: Receipt, group: 'MANAGEMENT' },
  { to: '/budgets', label: 'Budgets', icon: PieChart, group: 'MANAGEMENT' },
  { to: '/categories', label: 'Categories', icon: FolderKanban, group: 'MANAGEMENT' },
  { to: '/analytics', label: 'Financial Analytics', icon: BarChart3, group: 'ANALYTICS' },
  { to: '/predictions', label: 'Predictions', icon: TrendingUp, group: 'ANALYTICS' },
  { to: '/ai-insights', label: 'AI Insights', icon: Bot, group: 'ANALYTICS' },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet, group: 'ANALYTICS' },
  { to: '/settings', label: 'Settings', icon: Settings, group: 'PREFERENCES' },
  { to: '/help', label: 'Help & Support', icon: HelpCircle, group: 'PREFERENCES' },
];

const GROUPS: Array<NavItem['group']> = ['OVERVIEW', 'MANAGEMENT', 'ANALYTICS', 'PREFERENCES'];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  alertCount = 0,
  onNavigate,
  onLogout,
}: {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  alertCount?: number;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  const { user } = useAuth();

  return (
    <div
      className="flex h-full flex-col justify-between text-white"
      style={{
        background: 'linear-gradient(180deg, #1E163B 0%, #15122B 58%, #0C2621 100%)',
      }}
    >
      <div className="overflow-y-auto">
        {/* Branding & Collapse Toggle */}
        <div
          className={cn(
            'flex h-16 items-center border-b border-white/10 px-4',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#EC4899] to-[#F97316] text-white shadow-md shadow-fuchsia-500/25">
              <Wallet className="h-4.5 w-4.5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate text-base font-bold tracking-tight text-white">
                  FinSight
                </span>
                <span className="block truncate text-[11px] text-purple-200/75">
                  Finance OS
                </span>
              </div>
            )}
          </div>

          {onToggleCollapse && !collapsed && (
            <button
              type="button"
              aria-label="Collapse sidebar"
              onClick={onToggleCollapse}
              className="hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {onToggleCollapse && collapsed && (
          <div className="mt-2 flex justify-center">
            <button
              type="button"
              aria-label="Expand sidebar"
              onClick={onToggleCollapse}
              className="hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:inline-flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav aria-label="Primary navigation" className="space-y-5 px-3 py-4">
          {GROUPS.map((group) => {
            const items = SIDEBAR_NAV.filter((i) => i.group === group);
            return (
              <div key={group}>
                {!collapsed && (
                  <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-purple-200/50">
                    {group}
                  </p>
                )}
                <div className="space-y-0.5">
                  {items.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/'}
                      title={collapsed ? label : undefined}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex items-center rounded-xl px-3 py-2 text-[13.5px] font-medium transition-all duration-150',
                          collapsed ? 'justify-center' : 'justify-between',
                          isActive
                            ? 'border border-white/15 bg-gradient-to-r from-[#7C3AED]/35 via-[#635BFF]/25 to-emerald-500/20 text-white shadow-sm'
                            : 'text-slate-300/85 hover:bg-white/[0.07] hover:text-white',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-gradient-to-b from-amber-300 via-fuchsia-400 to-emerald-400" />
                          )}
                          <div className="flex items-center gap-3">
                            <Icon
                              className={cn(
                                'h-4 w-4 shrink-0 transition-colors',
                                isActive
                                  ? 'text-amber-300'
                                  : 'text-purple-200/70 group-hover:text-white',
                              )}
                            />
                            {!collapsed && <span className="truncate">{label}</span>}
                          </div>
                          {!collapsed && to === '/budgets' && alertCount > 0 && (
                            <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-amber-300 ring-1 ring-amber-400/30">
                              {alertCount}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Profile */}
      <div className="border-t border-white/10 p-3">
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl p-2',
            collapsed ? 'justify-center' : 'border border-white/10 bg-white/[0.06]',
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 via-fuchsia-500 to-emerald-400 text-xs font-bold text-white">
            {user?.fullName?.slice(0, 2).toUpperCase() ?? 'FS'}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
              <p className="truncate text-[11px] text-purple-200/70">{user?.email}</p>
            </div>
          )}
          {!collapsed && (
            <button
              type="button"
              aria-label="Sign out"
              title="Sign out"
              onClick={onLogout}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
