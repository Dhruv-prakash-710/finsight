import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import type { Budget } from '@/types';
import { SearchBar } from '@/components/ui/SearchBar';
import { SIDEBAR_NAV } from './Sidebar';

export function Topbar({
  onOpenMobileMenu,
  alerts,
  onLogout,
}: {
  onOpenMobileMenu: () => void;
  alerts: Budget[];
  onLogout: () => void;
}) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [globalSearch, setGlobalSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const currentNav = SIDEBAR_NAV.find((n) =>
    n.to === '/' ? location.pathname === '/' : location.pathname.startsWith(n.to),
  );

  const groupLabel = currentNav
    ? currentNav.group.charAt(0) + currentNav.group.slice(1).toLowerCase()
    : 'Overview';

  const handleGlobalSearch = () => {
    const trimmed = globalSearch.trim();
    if (!trimmed) return;
    navigate(`/transactions?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-purple-200/70 bg-white/75 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/85 lg:px-8">
      {/* Left: Mobile Menu + Breadcrumbs */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open menu"
          onClick={onOpenMobileMenu}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
          <Link to="/" className="font-medium text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white">
            FinSight
          </Link>
          <ChevronRight className="hidden h-3.5 w-3.5 text-[#64748B] sm:block" />
          <span className="hidden text-[#64748B] dark:text-[#94A3B8] sm:inline">{groupLabel}</span>
          <ChevronRight className="h-3.5 w-3.5 text-[#64748B]" />
          <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {currentNav?.label ?? 'Dashboard'}
          </span>
        </nav>
      </div>

      {/* Right: Global Search + Notifications + Theme + Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden w-56 md:block lg:w-64">
          <SearchBar
            value={globalSearch}
            onChange={setGlobalSearch}
            onSubmit={handleGlobalSearch}
            placeholder="Search transactions..."
            ariaLabel="Global transaction search"
          />
        </div>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-slate-50 hover:text-[#0F172A] dark:border-slate-700 dark:bg-[#172033] dark:text-[#94A3B8] dark:hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {alerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F59E0B] text-[10px] font-bold text-white">
                {alerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-xl animate-in fade-in slide-in-from-top-2 dark:border-slate-800 dark:bg-[#172033]">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                  Budget Alerts
                </span>
                <Link
                  to="/budgets"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] font-medium text-[#635BFF] hover:underline"
                >
                  View all
                </Link>
              </div>
              {alerts.length === 0 ? (
                <p className="rounded-xl bg-slate-50 px-3 py-4 text-center text-xs text-[#64748B] dark:bg-slate-900 dark:text-[#94A3B8]">
                  All budgets are within healthy limits.
                </p>
              ) : (
                <div className="max-h-60 space-y-1.5 overflow-y-auto">
                  {alerts.map((a) => (
                    <Link
                      key={a.id}
                      to="/budgets"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2.5 rounded-xl p-2 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70"
                    >
                      <AlertTriangle
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          a.status === 'EXCEEDED' ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                        }`}
                      />
                      <div>
                        <p className="font-semibold text-[#0F172A] dark:text-white">
                          {a.categoryName} ({a.utilizationPercent}%)
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {a.alertMessage}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          aria-label="Toggle theme"
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-slate-50 hover:text-[#0F172A] dark:border-slate-700 dark:bg-[#172033] dark:text-[#94A3B8] dark:hover:text-white"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-label="User profile menu"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex h-9 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white pl-1.5 pr-2.5 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#172033] dark:hover:bg-slate-800"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#635BFF] text-[10px] font-bold text-white">
              {user?.fullName?.slice(0, 2).toUpperCase() ?? 'FS'}
            </div>
            <span className="hidden max-w-[110px] truncate text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] sm:inline">
              {user?.fullName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E2E8F0] bg-white p-2 shadow-xl animate-in fade-in slide-in-from-top-2 dark:border-slate-800 dark:bg-[#172033]">
              <div className="border-b border-[#E2E8F0] px-3 py-2 dark:border-slate-800">
                <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
                  {user?.fullName}
                </p>
                <p className="truncate text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {user?.email} • {user?.currency ?? 'INR'}
                </p>
              </div>
              <div className="mt-1 space-y-0.5">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Settings className="h-3.5 w-3.5 text-[#64748B]" /> Settings
                </Link>
                <Link
                  to="/help"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-[#64748B]" /> Help &amp; Support
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
