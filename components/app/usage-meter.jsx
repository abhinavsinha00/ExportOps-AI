export function UsageMeter({ label, used, quota, hint }) {
  const pct = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;
  const danger = pct >= 90;
  const warn = pct >= 70 && !danger;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div className="text-sm font-medium text-slate-900">{label}</div>
        <div className="text-xs text-slate-500">{used} / {quota}</div>
      </div>
      <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full ${danger ? 'bg-red-500' : warn ? 'bg-amber-500' : 'bg-slate-900'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {hint && <div className="mt-1.5 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
