import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, Send, ShieldCheck, Sparkles, Trash2, User as UserIcon } from 'lucide-react';
import { aiApi } from '@/api/endpoints';
import { getApiErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { AiAskResponse, AiSummaryResponse, DateRangePreset } from '@/types';
import { formatCurrency } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';

const EXAMPLE_QUESTIONS = [
  'Where did I spend the most?',
  'How much did I save this month?',
  'Compare this month with last month.',
  'Which expenses can I reduce?',
  'Am I exceeding my budget?',
];

export function AiAssistantPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const currency = user?.currency ?? 'INR';
  const queryClient = useQueryClient();

  const [range, setRange] = useState<DateRangePreset>('this_month');
  const [question, setQuestion] = useState('');
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [summary, setSummary] = useState<AiSummaryResponse | null>(null);
  const [qaHistory, setQaHistory] = useState<AiAskResponse[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const historyQuery = useQuery({
    queryKey: ['ai-history'],
    queryFn: aiApi.history,
  });

  const summaryMutation = useMutation({
    mutationFn: () => {
      const now = new Date();
      return aiApi.summary({ month: now.getMonth() + 1, year: now.getFullYear() });
    },
    onSuccess: (res) => {
      setSummary(res);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['ai-history'] });
      toast({ title: 'Monthly summary generated', description: `Engine: ${res.modelUsed}` });
    },
    onError: (err) => setErrorMsg(getApiErrorMessage(err)),
  });

  const askMutation = useMutation({
    mutationFn: (q: string) => {
      setPendingQuestion(q);
      return aiApi.ask({ question: q, range });
    },
    onSuccess: (res) => {
      setPendingQuestion(null);
      setQaHistory((prev) => [...prev, res]);
      setQuestion('');
      setErrorMsg(null);
    },
    onError: (err) => {
      setPendingQuestion(null);
      setErrorMsg(getApiErrorMessage(err));
    },
  });

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || askMutation.isPending) return;
    askMutation.mutate(question.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            AI Insights
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Personalized spending analysis and conversational Q&amp;A backed by your live data.
          </p>
        </div>
        <Button onClick={() => summaryMutation.mutate()} isLoading={summaryMutation.isPending}>
          <Sparkles className="h-4 w-4" />
          Generate Monthly Summary
        </Button>
      </div>

      {/* Guardrail Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-[#EEF2FF]/60 p-4 text-xs text-[#0F172A] dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#635BFF]" />
        <div>
          <p className="font-semibold">Privacy &amp; Financial Safety Guardrails</p>
          <p className="mt-0.5 text-[#64748B] dark:text-indigo-300/80">
            Only aggregated statistics are analyzed. Calculated facts are strictly separated from AI
            interpretations, and no investment, loan, or tax recommendations are provided.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-[#EF4444]">
          {errorMsg}
        </div>
      )}

      {/* Generated Monthly Summary */}
      {summary && (
        <Card className="border-[#635BFF]/30">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{summary.title}</CardTitle>
              <CardDescription>Model: {summary.modelUsed}</CardDescription>
            </div>
            <Badge variant="indigo">Facts + AI Synthesis</Badge>
          </CardHeader>
          <CardContent className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Calculated Facts (From PostgreSQL)
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 dark:border-slate-800 dark:bg-[#172033]">
                  <span className="text-[#64748B]">Income</span>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-[#16A34A]">
                    {formatCurrency(Number(summary.calculatedFacts.income ?? 0), currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 dark:border-slate-800 dark:bg-[#172033]">
                  <span className="text-[#64748B]">Expenses</span>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-[#0F172A] dark:text-white">
                    {formatCurrency(Number(summary.calculatedFacts.expenses ?? 0), currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 dark:border-slate-800 dark:bg-[#172033]">
                  <span className="text-[#64748B]">Net Savings</span>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-[#635BFF]">
                    {formatCurrency(Number(summary.calculatedFacts.savings ?? 0), currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 dark:border-slate-800 dark:bg-[#172033]">
                  <span className="text-[#64748B]">Savings Rate</span>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {String(summary.calculatedFacts.savingsPercentage ?? 0)}%
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#635BFF]">
                AI Interpretation &amp; Suggestions
              </p>
              <p className="text-sm leading-relaxed text-[#0F172A] dark:text-slate-200">
                {summary.interpretation}
              </p>
              {summary.recommendations.length > 0 && (
                <ul className="list-disc space-y-1.5 pl-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {summary.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-[#64748B]">{summary.disclaimer}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Conversational Assistant */}
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#635BFF] dark:bg-indigo-950 dark:text-indigo-400">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>Ask FinSight Assistant</CardTitle>
                <CardDescription>Instant answers grounded in your financial ledger</CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Select
                aria-label="Analysis period"
                value={range}
                onChange={(e) => setRange(e.target.value as DateRangePreset)}
                className="w-36"
              >
                <option value="this_week">This Week</option>
                <option value="this_month">This Month</option>
                <option value="last_month">Last Month</option>
                <option value="last_3_months">Last 3 Months</option>
                <option value="this_year">This Year</option>
              </Select>
              {qaHistory.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQaHistory([])}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={askMutation.isPending}
                onClick={() => askMutation.mutate(q)}
                className="rounded-full border border-[#E2E8F0] bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#635BFF] hover:bg-[#EEF2FF] hover:text-[#635BFF] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-indigo-950/40"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="min-h-[220px] max-h-[420px] space-y-4 overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-[#0B1120]">
            {qaHistory.length === 0 && !pendingQuestion ? (
              <div className="flex h-44 flex-col items-center justify-center text-center">
                <Bot className="mb-2 h-8 w-8 text-[#635BFF]/60" />
                <p className="text-sm font-medium text-[#0F172A] dark:text-white">
                  Ask a question about your finances
                </p>
                <p className="mt-1 max-w-sm text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Click a suggested prompt above or type your own question below.
                </p>
              </div>
            ) : (
              <>
                {qaHistory.map((item, idx) => (
                  <div key={idx} className="space-y-3">
                    <div className="flex justify-end gap-2">
                      <div className="max-w-lg rounded-2xl rounded-tr-sm bg-[#635BFF] px-4 py-2.5 text-xs font-medium text-white shadow-sm">
                        {item.question}
                      </div>
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[#0F172A] dark:bg-slate-800 dark:text-white">
                        <UserIcon className="h-3.5 w-3.5" />
                      </div>
                    </div>

                    <div className="flex gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#635BFF] dark:bg-indigo-950 dark:text-indigo-400">
                        <Bot className="h-3.5 w-3.5" />
                      </div>
                      <div className="max-w-2xl rounded-2xl rounded-tl-sm border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#172033]">
                        <p className="text-sm leading-relaxed text-[#0F172A] dark:text-slate-200">
                          {item.answer}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2 text-[11px] text-[#64748B] dark:border-slate-800 dark:text-[#94A3B8]">
                          <span>Engine: {item.modelUsed}</span>
                          <span>
                            Income {formatCurrency(Number(item.calculatedFacts.income ?? 0), currency)} •
                            Expenses {formatCurrency(Number(item.calculatedFacts.expenses ?? 0), currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {pendingQuestion && (
                  <div className="space-y-3">
                    <div className="flex justify-end gap-2">
                      <div className="max-w-lg rounded-2xl rounded-tr-sm bg-[#635BFF] px-4 py-2.5 text-xs font-medium text-white shadow-sm">
                        {pendingQuestion}
                      </div>
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[#0F172A] dark:bg-slate-800 dark:text-white">
                        <UserIcon className="h-3.5 w-3.5" />
                      </div>
                    </div>
                    <div className="flex gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#635BFF] dark:bg-indigo-950">
                        <Bot className="h-3.5 w-3.5" />
                      </div>
                      <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm border border-[#E2E8F0] bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#172033]">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#635BFF]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#635BFF] [animation-delay:0.15s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#635BFF] [animation-delay:0.3s]" />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <form onSubmit={handleAsk} className="flex gap-2">
            <Input
              placeholder="Ask e.g., Where did I spend the most?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <Button type="submit" isLoading={askMutation.isPending}>
              <Send className="h-4 w-4" /> Ask
            </Button>
          </form>
        </CardContent>
      </Card>

      {historyQuery.data && historyQuery.data.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Saved Summaries</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {historyQuery.data.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E2E8F0] p-3.5 text-xs dark:border-slate-800"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0F172A] dark:text-white">{item.title}</span>
                  <Badge variant="neutral">{item.modelUsed}</Badge>
                </div>
                <p className="mt-1.5 leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {item.interpretation}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
