import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowUpRight,
  BarChart3,
  Eye,
  EyeOff,
  PiggyBank,
  Receipt,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getApiErrorMessage } from '@/api/client';
import { Input, Label } from '@/components/ui/Input';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Please enter your password'),
});

type LoginForm = z.infer<typeof loginSchema>;

const BENEFITS = [
  {
    icon: Receipt,
    cardStyle: 'border-orange-400/25 bg-gradient-to-r from-orange-500/15 to-amber-500/5',
    iconBg: 'bg-gradient-to-br from-orange-400 to-rose-500 text-white shadow-sm shadow-orange-500/30',
    title: 'Manage Expenses',
    description: 'Keep track of your daily spending and income in one place.',
  },
  {
    icon: BarChart3,
    cardStyle: 'border-fuchsia-400/25 bg-gradient-to-r from-fuchsia-500/15 to-violet-500/5',
    iconBg: 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-sm shadow-fuchsia-500/30',
    title: 'Understand Spending',
    description: 'See where your money goes through simple charts and insights.',
  },
  {
    icon: PiggyBank,
    cardStyle: 'border-emerald-400/25 bg-gradient-to-r from-emerald-500/15 to-teal-500/5',
    iconBg: 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-sm shadow-emerald-500/30',
    title: 'Save Smarter',
    description: 'Set budgets, monitor your progress and plan ahead.',
  },
];

const MINI_BARS = [
  { height: '42%', color: 'bg-orange-400' },
  { height: '66%', color: 'bg-amber-300' },
  { height: '54%', color: 'bg-fuchsia-400' },
  { height: '84%', color: 'bg-emerald-400' },
  { height: '72%', color: 'bg-teal-300' },
];

export function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    setDemoNotice(null);
    try {
      await login(values.email, values.password);
      toast({
        title: 'Welcome back!',
        description: 'Your personal finance dashboard is ready.',
      });
      navigate('/');
    } catch (err) {
      setServerError(
        getApiErrorMessage(err, 'Unable to sign in. Please check your email and password.'),
      );
    }
  };

  const fillDemo = () => {
    setServerError(null);
    setValue('email', 'demo@finsight.app', { shouldValidate: true });
    setValue('password', 'DemoPass@123', { shouldValidate: true });
    setDemoNotice('Demo account details filled in. Click Sign In below to explore.');
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden lg:grid lg:grid-cols-12">
      {/* Left Panel – Rich Deep Plum / Emerald / Warm Coral Fintech Showcase */}
      <div
        className="relative flex flex-col justify-between overflow-hidden px-6 py-7 text-white sm:px-10 sm:py-9 lg:col-span-6 lg:p-12 xl:p-14"
        style={{
          background:
            'linear-gradient(145deg, #1E163B 0%, #17132B 52%, #0B2923 100%)',
        }}
      >
        {/* Colourful ambient radial glows (violet, coral peach, emerald) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/3 h-72 w-72 rounded-full bg-orange-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-10 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
        />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] via-[#EC4899] to-[#F97316] text-white shadow-lg shadow-fuchsia-500/30 ring-1 ring-white/20">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">FinSight</span>
            <p className="text-xs text-purple-200/80">Smart Expense &amp; Financial Analytics</p>
          </div>
        </div>

        {/* Main Headline & Three Colourful Benefits */}
        <div className="relative z-10 mt-6 space-y-6 lg:my-auto lg:py-8">
          <div className="space-y-3">
            <h2 className="max-w-lg text-2xl font-bold leading-snug tracking-tight text-white sm:text-[31px] lg:text-[36px] lg:leading-[1.18]">
              Your money, your control,{' '}
              <span className="bg-gradient-to-r from-amber-300 via-emerald-300 to-teal-200 bg-clip-text text-transparent">
                your smarter tomorrow.
              </span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-slate-200/85">
              Track your expenses, understand your spending habits and build better saving habits
              — all in one simple place.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {BENEFITS.map(({ icon: Icon, cardStyle, iconBg, title, description }) => (
              <div
                key={title}
                className={`flex items-start gap-3.5 rounded-2xl border p-3.5 backdrop-blur-sm transition-transform duration-150 hover:-translate-y-0.5 sm:flex-col sm:gap-2.5 lg:flex-row lg:items-center lg:gap-4 lg:p-4 ${cardStyle}`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-200/80">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Colourful Bento Preview */}
        <div className="relative z-10 mt-6 hidden items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3.5 backdrop-blur-sm lg:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-semibold text-white">Healthy Saving Pace</p>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <ArrowUpRight className="h-2.5 w-2.5" /> On track
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-300">
                <span className="font-medium text-orange-300">Expenses</span> ·{' '}
                <span className="font-medium text-fuchsia-300">Budgets</span> ·{' '}
                <span className="font-medium text-emerald-300">Savings</span>
              </p>
            </div>
          </div>

          <div aria-hidden="true" className="flex h-10 items-end gap-1.5">
            {MINI_BARS.map((bar, idx) => (
              <span
                key={idx}
                className={`w-2 rounded-full ${bar.color}`}
                style={{ height: bar.height }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel – Vibrant Warm Peach / Soft Lavender / Fresh Mint Canvas */}
      <div
        className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-8 dark:bg-[#0B1120] sm:px-8 lg:col-span-6 lg:py-12"
        style={{
          background:
            'linear-gradient(135deg, #FFF3E8 0%, #F5EEFF 48%, #E7FBF3 100%)',
        }}
      >
        {/* Decorative soft floating blobs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gradient-to-br from-violet-300/40 to-fuchsia-200/35 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-gradient-to-tr from-orange-200/50 to-amber-100/40 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 right-12 h-48 w-48 rounded-full bg-emerald-200/40 blur-2xl"
        />

        <div className="relative z-10 w-full max-w-[465px] space-y-5">
          {/* Header & Multi-Tone Pill */}
          <div className="space-y-3 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/90 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#6D28D9] shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-gradient-to-r from-orange-400 to-emerald-500" />
              <span>Personal Finance Workspace</span>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#1A1625] sm:text-[29px]">
                Welcome back to FinSight
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Your personal finance dashboard is just one step away.
              </p>
            </div>
          </div>

          {/* Floating Login Card with Tri-Colour Top Accent */}
          <div className="overflow-hidden rounded-[22px] border border-white/80 bg-white/95 shadow-[0_20px_50px_-15px_rgba(109,40,217,0.18)] backdrop-blur-md">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#F97316] via-[#8B5CF6] to-[#10B981]" />

            <div className="p-6 sm:p-8">
              {serverError && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600"
                >
                  {serverError}
                </div>
              )}

              {demoNotice && !serverError && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700"
                >
                  {demoNotice}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Label htmlFor="email" className="text-slate-700">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    className="h-11 rounded-xl border-purple-100 bg-[#FAF8FF] px-3.5 text-slate-900 focus:border-[#7C3AED] focus:bg-white focus:ring-[#7C3AED]/20"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-rose-600">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-slate-700">
                      Password
                    </Label>
                    <Link
                      to="/forgot-password"
                      className="mb-1.5 text-xs font-semibold text-[#7C3AED] transition-colors hover:text-[#6D28D9]"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="h-11 rounded-xl border-purple-100 bg-[#FAF8FF] pl-3.5 pr-11 text-slate-900 focus:border-[#7C3AED] focus:bg-white focus:ring-[#7C3AED]/20"
                      {...register('password')}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-purple-100/70 hover:text-[#6D28D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1.5 text-xs text-rose-600">{errors.password.message}</p>
                  )}
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] via-[#6D28D9] to-[#4F46E5] px-4 text-sm font-semibold text-white shadow-md shadow-purple-600/25 transition-all duration-150 hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60"
                  >
                    {isSubmitting && (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    )}
                    {isSubmitting ? 'Signing in...' : 'Sign In'}
                  </button>
                </div>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs font-medium text-slate-400">or</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <button
                type="button"
                onClick={fillDemo}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 px-3 text-xs font-semibold text-emerald-700 transition-colors duration-150 hover:border-emerald-300 hover:from-emerald-100 hover:to-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                Try Demo Account
              </button>

              <p className="mt-5 text-center text-xs text-slate-600">
                New to FinSight?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[#7C3AED] transition-colors hover:text-[#6D28D9]"
                >
                  Create Account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
