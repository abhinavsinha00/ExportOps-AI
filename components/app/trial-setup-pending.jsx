'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AlertTriangle, Loader2 } from 'lucide-react';

export function TrialSetupPending() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const retry = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/setup', { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        toast.error(json.error || `Setup failed (${res.status})`);
        return;
      }
      toast.success('Trial activated');
      router.refresh();
    } catch (e) {
      toast.error('Network error during setup retry');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-600" />
        <div>
          <div className="text-sm font-medium text-amber-900">Trial setup pending.</div>
          <div className="text-xs text-amber-700">
            We couldn&apos;t initialize your free-trial subscription automatically. Click retry to finish setup.
          </div>
        </div>
      </div>
      <Button onClick={retry} size="sm" disabled={loading} className="bg-slate-900 hover:bg-slate-800 shrink-0">
        {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
        Retry setup
      </Button>
    </div>
  );
}
