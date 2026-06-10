import { differenceInDays } from 'date-fns';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function TrialBanner({ subscription }) {
  if (!subscription) return null;
  if (subscription.plan_name !== 'free_trial') return null;

  const endsAtRaw = subscription.current_period_end;
  if (!endsAtRaw) return null;

  const endsAt = new Date(endsAtRaw);
  const days = Math.max(0, differenceInDays(endsAt, new Date()));
  const expired = days <= 0;

  return (
    <div className={`flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-lg border px-4 py-3 ${expired ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
      <div className="flex items-start gap-3">
        <AlertTriangle className={`h-4 w-4 mt-0.5 ${expired ? 'text-red-600' : 'text-amber-600'}`} />
        <div>
          <div className={`text-sm font-medium ${expired ? 'text-red-900' : 'text-amber-900'}`}>
            {expired ? 'Your free trial has expired.' : `${days} day${days === 1 ? '' : 's'} left in your free trial`}
          </div>
          <div className={`text-xs ${expired ? 'text-red-700' : 'text-amber-700'}`}>
            Free trial · 3 shipments · 10 document uploads. Upgrade to keep creating shipments.
          </div>
        </div>
      </div>
      <Button asChild size="sm" className="bg-slate-900 hover:bg-slate-800 shrink-0">
        <Link href="/billing">View plans</Link>
      </Button>
    </div>
  );
}
