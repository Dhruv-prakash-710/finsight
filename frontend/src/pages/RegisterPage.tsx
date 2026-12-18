import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Wallet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/api/client';
import { Input, Label, Select } from '@/components/ui/Input';

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/[a-z]/, 'Must include a lowercase letter')
    .regex(/[0-9]/, 'Must include a number'),
});

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { currency: 'INR' },
  });

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    try {
      await registerUser(values);
      navigate('/');
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden lg:grid lg:grid-cols-12">
      <div
        className="relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:col-span-6 lg:flex"
        style={{
          background: 'linear-gradient(145deg, #1E163B 0%, #17132B 52%, #0B2923 100%)',
        }}
      >
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-10 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] via-[#EC4899] to-[#F97316] text-white shadow-lg shadow-fuchsia-500/30 ring-1 ring-white/20">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight">FinSight</span>
            <p className="text-xs text-purple-200/80">Smart Expense &amp; Financial Analytics</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            Build smarter money habits in under a minute.
          </h2>
          <ul className="space-y-3 text-sm text-slate-200">
            {[
              '12 ready-to-use expense categories plus your own custom tags',
              'Friendly monthly budget alerts before you overspend',
              'Easy PDF & CSV reports whenever you need them',
              'Your personal finance space, private and always organized',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-300">
          Your financial workspace is private and organized around your goals.
        </p>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:col-span-6"
        style={{
          background: 'linear-gradient(135deg, #FFF3E8 0%, #F5EEFF 48%, #E7FBF3 100%)',
        }}
      >
        <div className="w-full max-w-[465px] space-y-5">
          <div className="text-center lg:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1625] sm:text-[28px]">
              Create your FinSight Account
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Start tracking expenses, budgets &amp; savings in one place.
            </p>
          </div>

          <div className="overflow-hidden rounded-[22px] border border-white/80 bg-white/95 shadow-[0_20px_50px_-15px_rgba(109,40,217,0.18)] backdrop-blur-md">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#F97316] via-[#8B5CF6] to-[#10B981]" />

            <div className="p-6 sm:p-8">
              {serverError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-600"
                >
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Label htmlFor="fullName" className="text-slate-700">
                    Full Name
                  </Label>
                  <Input
                    id="fullName"
                    placeholder="Anshika Srivastava"
                    className="h-11 rounded-xl border-purple-100 bg-[#FAF8FF] text-slate-900"
                    {...register('fullName')}
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="email" className="text-slate-700">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    className="h-11 rounded-xl border-purple-100 bg-[#FAF8FF] text-slate-900"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="currency" className="text-slate-700">
                    Primary Currency
                  </Label>
                  <Select
                    id="currency"
                    className="h-11 rounded-xl border-purple-100 bg-[#FAF8FF] text-slate-900"
                    {...register('currency')}
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="password" className="text-slate-700">
                    Password
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Min 8 chars, upper, lower & digit"
                    className="h-11 rounded-xl border-purple-100 bg-[#FAF8FF] text-slate-900"
                    {...register('password')}
                  />
                  {errors.password && (
                    <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] via-[#6D28D9] to-[#4F46E5] px-4 text-sm font-semibold text-white shadow-md shadow-purple-600/25 transition-all duration-150 hover:brightness-110 disabled:opacity-60"
                >
                  {isSubmitting ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-slate-600">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-[#7C3AED] hover:text-[#6D28D9]">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
