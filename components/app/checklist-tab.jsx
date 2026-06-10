'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, ListChecks } from 'lucide-react';

function ScoreRing({ score }) {
  const safe = Math.max(0, Math.min(100, score || 0));
  const color =
    safe >= 80 ? 'bg-emerald-500' :
    safe >= 60 ? 'bg-amber-500'  :
    'bg-red-500';
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-32 w-32 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center">
        <div className={`absolute inset-x-0 bottom-0 ${color}`} style={{ height: `${safe}%` }} />
        <div className="relative text-center">
          <div className="text-3xl font-semibold text-slate-900">{safe}</div>
          <div className="text-xs text-slate-600">/ 100</div>
        </div>
      </div>
      <div className="mt-3 text-xs uppercase tracking-widest text-slate-500">Readiness score</div>
    </div>
  );
}

function BulletList({ items, accent }) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-slate-600">None.</p>;
  }
  const dot =
    accent === 'red'     ? 'bg-red-500' :
    accent === 'amber'   ? 'bg-amber-500' :
    accent === 'emerald' ? 'bg-emerald-500' :
    'bg-slate-400';
  return (
    <ul className="space-y-1.5 text-sm text-slate-800">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2">
          <span className={`mt-1 h-1.5 w-1.5 rounded-full ${dot} shrink-0`} />
          <span className="break-words">{it}</span>
        </li>
      ))}
    </ul>
  );
}

export function ChecklistTab({ checklist }) {
  if (!checklist) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
        <div className="mx-auto h-10 w-10 rounded-md bg-slate-100 flex items-center justify-center text-slate-500">
          <ListChecks className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900">No checklist yet</h3>
        <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
          Click <span className="font-medium">Generate documents</span> in the Generated Docs tab
          — the export-readiness checklist is built at the same time.
        </p>
      </div>
    );
  }

  const j = checklist.checklist_json || {};
  const score = checklist.readiness_score ?? j.readiness_score ?? 0;
  const completed = checklist.completed_fields || j.completed_fields || [];
  const missing   = checklist.missing_fields   || j.missing_fields   || [];
  const risks     = checklist.risk_fields      || j.risk_fields      || [];
  const human     = j.human_review_fields || [];
  const actions   = j.next_actions || [];

  return (
    <div className="space-y-4">
      <Card className="border-slate-200 shadow-none">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <ScoreRing score={score} />
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-600" />
                <div className="text-sm text-slate-700">
                  <span className="font-medium text-slate-900">{completed.length}</span> field{completed.length === 1 ? '' : 's'} complete
                </div>
              </div>
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-600" />
                <div className="text-sm text-slate-700">
                  <span className="font-medium text-slate-900">{missing.length}</span> field{missing.length === 1 ? '' : 's'} missing &middot; each ‒10 points
                </div>
              </div>
              <div className="flex items-start gap-3">
                <AlertCircle className="h-4 w-4 mt-0.5 text-red-600" />
                <div className="text-sm text-slate-700">
                  <span className="font-medium text-slate-900">{risks.length}</span> risk field{risks.length === 1 ? '' : 's'} &middot; each ‒5 points
                </div>
              </div>
              {checklist.updated_at && (
                <div className="text-xs text-slate-500 pt-1">
                  Updated {new Date(checklist.updated_at).toLocaleString()}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-amber-200 shadow-none bg-amber-50/40">
          <CardHeader className="pb-2 flex flex-row items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            <CardTitle className="text-sm text-amber-900">Missing fields ({missing.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <BulletList items={missing} accent="amber" />
          </CardContent>
        </Card>

        <Card className="border-red-200 shadow-none bg-red-50/40">
          <CardHeader className="pb-2 flex flex-row items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-700" />
            <CardTitle className="text-sm text-red-900">Risk fields ({risks.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <BulletList items={risks} accent="red" />
          </CardContent>
        </Card>

        <Card className="border-emerald-200 shadow-none bg-emerald-50/40">
          <CardHeader className="pb-2 flex flex-row items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <CardTitle className="text-sm text-emerald-900">Completed fields ({completed.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <BulletList items={completed} accent="emerald" />
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-none">
          <CardHeader className="pb-2 flex flex-row items-center gap-2">
            <Info className="h-4 w-4 text-slate-500" />
            <CardTitle className="text-sm text-slate-900">Human-review fields ({human.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <BulletList items={human} />
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-900">Next actions</CardTitle>
        </CardHeader>
        <CardContent>
          <BulletList items={actions} />
        </CardContent>
      </Card>
    </div>
  );
}
