import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { Button } from './Button';

export function AIInsightCard({
  summary,
  insights,
  actionHref = '/ai-insights',
  actionLabel = 'View detailed analysis',
}: {
  summary: string;
  insights: string[];
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <Card className="border-purple-200/90 bg-gradient-to-br from-[#EFE9FE]/95 via-white/95 to-[#E6FAF2]/85 dark:border-indigo-900/60 dark:from-indigo-950/40 dark:via-[#172033] dark:to-[#172033]">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#10B981] text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <CardTitle>AI Financial Insights</CardTitle>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Smart highlights from your data
            </p>
          </div>
        </div>
        <Link to={actionHref}>
          <Button variant="ghost" size="sm" className="text-[#7C3AED] hover:bg-purple-100/70">
            {actionLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm font-medium leading-relaxed text-[#0F172A] dark:text-[#F8FAFC]">
          {summary}
        </p>
        <ul className="space-y-2">
          {insights.slice(0, 3).map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-purple-100/90 bg-white/90 px-3 py-2 text-xs text-[#0F172A] dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-200"
            >
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#10B981]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
