import { useQuery } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, HelpCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { apiClient } from '@/api/client';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

const FAQS = [
  {
    q: 'How does Automatic Expense Categorization work?',
    a: 'When you click Auto-Categorize in the Transaction modal, FinSight calls the Python FastAPI service running a Scikit-learn TF-IDF + Logistic Regression pipeline paired with keyword rules. If you change the predicted category before saving, your correction is saved to retrain future predictions.',
  },
  {
    q: 'How are Budget Alerts triggered?',
    a: 'Budgets are evaluated live against PostgreSQL transactions for the selected month. Progress bars turn Amber at 80–99% (Warning), Amber/Reached at 100%, and Red above 100% (Exceeded).',
  },
  {
    q: 'How reliable are Expense Predictions?',
    a: 'Predictions use Scikit-learn Ridge regression when 3+ months of spending exist (or weighted averages otherwise) and provide uncertainty bounds. They are statistical estimates, not guaranteed financial outcomes.',
  },
  {
    q: 'What financial advice guardrails apply to AI Insights?',
    a: 'FinSight separates Calculated Facts from AI Interpretations and never provides investment, loan, or tax recommendations. No credentials or other users’ records are ever exposed.',
  },
];

export function HelpSupportPage() {
  const healthQuery = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const res = await apiClient.get('/health');
      return res.data as { status: string; database: string; timestamp: string };
    },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Help &amp; Support
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Documentation, platform status, and privacy guarantees for FinSight.
        </p>
      </div>

      {/* System Status */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
            <div>
              <CardTitle>Live Service Status</CardTitle>
              <CardDescription>Node.js API &amp; PostgreSQL connectivity</CardDescription>
            </div>
          </div>
          <Badge variant={healthQuery.data?.database === 'connected' ? 'success' : 'warning'}>
            {healthQuery.isLoading
              ? 'Checking...'
              : healthQuery.data?.database === 'connected'
                ? 'All Systems Operational'
                : 'Check Connection'}
          </Badge>
        </CardHeader>
      </Card>

      {/* Feature Guides */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <Sparkles className="mb-2 h-5 w-5 text-[#635BFF]" />
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              ML Categorization
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              Type a merchant or title like &ldquo;Swiggy order 450&rdquo; and click Auto-Categorize.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <BookOpen className="mb-2 h-5 w-5 text-[#16A34A]" />
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              PDF &amp; CSV Reports
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              Export monthly or annual statements cleanly from the Reports tab or print directly.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <ShieldCheck className="mb-2 h-5 w-5 text-[#635BFF]" />
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Data Isolation
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              Every record is scoped strictly to your JWT-authenticated user ID with refresh rotation.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* FAQs */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#635BFF]" />
          <CardTitle>Frequently Asked Questions</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
          {FAQS.map((item) => (
            <div key={item.q} className="py-4 first:pt-1 last:pb-1">
              <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{item.q}</h4>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                {item.a}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
