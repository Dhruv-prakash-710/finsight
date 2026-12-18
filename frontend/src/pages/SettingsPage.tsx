import { useState } from 'react';
import { Bell, Download, Globe, Lock, Moon, Shield, Sun, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { authApi, reportsApi } from '@/api/endpoints';
import { getApiErrorMessage } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input, Label, Select } from '@/components/ui/Input';

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">{label}</p>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          checked ? 'bg-[#635BFF]' : 'bg-slate-200 dark:bg-slate-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [currency, setCurrency] = useState<'INR' | 'USD' | 'EUR' | 'GBP'>(user?.currency ?? 'INR');
  const [incomeGoal, setIncomeGoal] = useState(
    user?.monthlyIncomeGoal !== null && user?.monthlyIncomeGoal !== undefined
      ? String(user.monthlyIncomeGoal)
      : '',
  );
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [budgetAlerts, setBudgetAlerts] = useState(() => localStorage.getItem('fs_notif_budget') !== 'false');
  const [anomalyAlerts, setAnomalyAlerts] = useState(() => localStorage.getItem('fs_notif_anomaly') !== 'false');
  const [monthlyDigest, setMonthlyDigest] = useState(() => localStorage.getItem('fs_notif_digest') !== 'false');
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    try {
      await authApi.updateProfile({
        fullName,
        currency,
        monthlyIncomeGoal: incomeGoal ? Number(incomeGoal) : null,
      });
      await refreshUser();
      toast({ title: 'Profile & currency saved', description: 'Your preferences are now active.' });
    } catch (err) {
      setProfileError(getApiErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    setPwError(null);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      toast({ title: 'Password updated', description: 'Please sign in with your new password.', variant: 'info' });
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(() => {
        void logout();
      }, 1500);
    } catch (err) {
      setPwError(getApiErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  const handleExport = async (format: 'csv' | 'pdf') => {
    setExporting(format);
    try {
      const now = new Date();
      const blob = await reportsApi.exportFile({
        period: 'yearly',
        year: now.getFullYear(),
        format,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finsight-annual-${now.getFullYear()}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: `Exported ${format.toUpperCase()}`, description: `Annual ${now.getFullYear()} data` });
    } catch {
      toast({ title: 'Export failed', variant: 'error' });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Manage your profile, security, appearance, regional currency, and exports.
        </p>
      </div>

      {/* 1. Profile & Regional Currency */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2.5">
          <UserIcon className="h-4 w-4 text-[#635BFF]" />
          <div>
            <CardTitle>Profile &amp; Currency Preferences</CardTitle>
            <CardDescription>Identity, display currency, and monthly income target</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileError && (
              <div className="rounded-xl bg-red-50 px-3 py-2 text-xs text-[#EF4444]">
                {profileError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prof-name">Full Name</Label>
                <Input
                  id="prof-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="prof-email">Email Address</Label>
                <Input id="prof-email" value={user?.email ?? ''} disabled />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prof-currency" className="flex items-center gap-1">
                  <Globe className="h-3 w-3" /> Currency &amp; Region
                </Label>
                <Select
                  id="prof-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'INR' | 'USD' | 'EUR' | 'GBP')}
                >
                  <option value="INR">Indian Rupee — INR (₹)</option>
                  <option value="USD">US Dollar — USD ($)</option>
                  <option value="EUR">Euro — EUR (€)</option>
                  <option value="GBP">British Pound — GBP (£)</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="prof-goal">Monthly Income Goal (Optional)</Label>
                <Input
                  id="prof-goal"
                  type="number"
                  step="0.01"
                  value={incomeGoal}
                  onChange={(e) => setIncomeGoal(e.target.value)}
                  placeholder="95000"
                />
              </div>
            </div>

            <Button type="submit" isLoading={savingProfile}>
              Save Profile &amp; Currency
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 2. Appearance & Notifications */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-[#635BFF]" />
            ) : (
              <Sun className="h-4 w-4 text-[#F59E0B]" />
            )}
            <div>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Switch between light and dark themes</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ToggleSwitch
              checked={theme === 'dark'}
              onChange={() => toggleTheme()}
              label="Dark Mode"
              description="Use high-contrast #0B1120 dark slate surfaces"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2.5">
            <Bell className="h-4 w-4 text-[#635BFF]" />
            <div>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Control in-app budget and anomaly alerts</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            <ToggleSwitch
              checked={budgetAlerts}
              onChange={(val) => {
                setBudgetAlerts(val);
                localStorage.setItem('fs_notif_budget', String(val));
                toast({ title: 'Notification preference updated', variant: 'info' });
              }}
              label="Budget Threshold Alerts"
              description="Notify at 80%, 100%, and overspend"
            />
            <ToggleSwitch
              checked={anomalyAlerts}
              onChange={(val) => {
                setAnomalyAlerts(val);
                localStorage.setItem('fs_notif_anomaly', String(val));
              }}
              label="Unusual Spending Alerts"
              description="Highlight statistical outlier expenses"
            />
            <ToggleSwitch
              checked={monthlyDigest}
              onChange={(val) => {
                setMonthlyDigest(val);
                localStorage.setItem('fs_notif_digest', String(val));
              }}
              label="Monthly AI Digest"
              description="Prepare monthly AI financial summaries"
            />
          </CardContent>
        </Card>
      </div>

      {/* 3. Account Security */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2.5">
          <Lock className="h-4 w-4 text-[#635BFF]" />
          <div>
            <CardTitle>Account Security</CardTitle>
            <CardDescription>Rotate your password and invalidate active refresh tokens</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {pwError && (
              <div className="rounded-xl bg-red-50 px-3 py-2 text-xs text-[#EF4444]">{pwError}</div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="cur-pw">Current Password</Label>
                <Input
                  id="cur-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="new-pw">New Password</Label>
                <Input
                  id="new-pw"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, upper, lower & number"
                />
              </div>
            </div>

            <Button type="submit" variant="secondary" isLoading={savingPw}>
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 4. Data Export & Account Management */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2.5">
            <Download className="h-4 w-4 text-[#16A34A]" />
            <div>
              <CardTitle>Data Export</CardTitle>
              <CardDescription>Download your full annual financial archive</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => void handleExport('csv')}
              isLoading={exporting === 'csv'}
            >
              Export Annual CSV
            </Button>
            <Button onClick={() => void handleExport('pdf')} isLoading={exporting === 'pdf'}>
              Download Annual PDF
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2.5">
            <Shield className="h-4 w-4 text-[#EF4444]" />
            <div>
              <CardTitle>Account Management</CardTitle>
              <CardDescription>Session revocation &amp; sign out</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Button variant="danger" onClick={() => setSignOutConfirmOpen(true)}>
              Sign Out &amp; Revoke Session
            </Button>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={signOutConfirmOpen}
        onOpenChange={setSignOutConfirmOpen}
        title="Sign Out of FinSight"
        description="This will revoke your current refresh token family on this browser. You can sign back in anytime."
        confirmLabel="Sign Out"
        onConfirm={() => {
          setSignOutConfirmOpen(false);
          void logout();
        }}
      />
    </div>
  );
}
