import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bot, FileSpreadsheet, LayoutDashboard, PieChart, Receipt, X } from 'lucide-react';
import { budgetsApi } from '@/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/utils/format';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

const MOBILE_BOTTOM_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: Receipt },
  { to: '/budgets', label: 'Budgets', icon: PieChart },
  { to: '/ai-insights', label: 'AI Insights', icon: Bot },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet },
];

export function AppLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const now = new Date();
  const { data: budgetData } = useQuery({
    queryKey: ['budgets', now.getMonth() + 1, now.getFullYear()],
    queryFn: () => budgetsApi.list(now.getMonth() + 1, now.getFullYear()),
    staleTime: 60_000,
  });

  const alerts =
    budgetData?.budgets.filter(
      (b) => b.status === 'WARNING' || b.status === 'REACHED' || b.status === 'EXCEEDED',
    ) ?? [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#EAE8FF] via-[#F4EEFF] to-[#E3FAF0] dark:bg-none dark:bg-[#0B1120]">
      {/* Fixed Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-purple-950/15 transition-all duration-200 dark:border-slate-800 lg:block',
          collapsed ? 'w-[76px]' : 'w-[250px]',
        )}
      >
        <div className="sticky top-0 h-screen">
          <Sidebar
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((c) => !c)}
            alertCount={alerts.length}
            onLogout={() => void handleLogout()}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm animate-in fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[250px] shadow-2xl">
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
            <Sidebar
              collapsed={false}
              alertCount={alerts.length}
              onNavigate={() => setMobileOpen(false)}
              onLogout={() => void handleLogout()}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        <Topbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          alerts={alerts}
          onLogout={() => void handleLogout()}
        />

        <main className="mx-auto w-full max-w-[1500px] flex-1 p-5 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 lg:hidden"
      >
        {MOBILE_BOTTOM_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
                isActive
                  ? 'text-[#635BFF] dark:text-indigo-400'
                  : 'text-[#64748B] dark:text-[#94A3B8]',
              )
            }
          >
            <Icon className="h-4 w-4" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
