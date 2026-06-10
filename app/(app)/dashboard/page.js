import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/app/stat-card';
import { UsageMeter } from '@/components/app/usage-meter';
import { StatusBadge } from '@/components/app/status-badge';
import { EmptyState } from '@/components/app/empty-state';
import { PLANS } from '@/lib/exportops/constants';
import { Package, Plus, ArrowRight, Building2, FileText } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null; // layout handles redirect

  const [{ data: company }, { data: subscription }, { data: shipments }, { count: totalShipments }, { count: draftCount }, { count: needReviewCount }] = await Promise.all([
    supabase.from('companies').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('shipments').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
    supabase.from('shipments').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    supabase.from('shipments').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Draft'),
    supabase.from('shipments').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Extraction Completed'),
  ]);

  const planKey = subscription?.plan_name || 'free_trial';
  const plan = PLANS[planKey] || PLANS.free_trial;

  const periodEnd = subscription?.current_period_end || null;
  const trialDaysLeft = periodEnd
    ? Math.max(0, differenceInDays(new Date(periodEnd), new Date()))
    : null;

  // Prefer counter columns; fall back to live counts so the dashboard is
  // still accurate if shipments_used hasn't been incremented yet.
  const shipmentsUsed =
    typeof subscription?.shipments_used === 'number'
      ? subscription.shipments_used
      : (totalShipments || 0);
  const docsUsed =
    typeof subscription?.documents_used === 'number'
      ? subscription.documents_used
      : 0;

  const rawStatus = subscription?.status;
  const statusLabel = rawStatus
    ? rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1)
    : 'Inactive';
  const trialDaysDisplay = periodEnd ? trialDaysLeft : '—';
  const trialEndsHint = periodEnd
    ? `Ends ${format(new Date(periodEnd), 'd MMM yyyy')}`
    : 'No trial';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">Overview of your export operations.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="border-slate-300">
            <Link href="/company"><Building2 className="h-4 w-4 mr-2"/>Company profile</Link>
          </Button>
          <Button asChild className="bg-slate-900 hover:bg-slate-800">
            <Link href="/shipments/new"><Plus className="h-4 w-4 mr-2"/>New shipment</Link>
          </Button>
        </div>
      </div>

      {/* Onboarding callout */}
      {!company && (
        <Card className="border-slate-900 bg-slate-900 text-white">
          <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium">Finish setting up your exporter profile</div>
              <div className="text-sm text-slate-300 mt-0.5">We need your IEC number, GSTIN and contact details before you create shipments.</div>
            </div>
            <Button asChild className="bg-white text-slate-900 hover:bg-slate-100">
              <Link href="/company?onboarding=1">Complete profile <ArrowRight className="h-4 w-4 ml-1"/></Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Current plan"            value={plan.label} hint={statusLabel} />
        <StatCard label="Trial days left"         value={trialDaysDisplay} hint={trialEndsHint} />
        <StatCard label="Total shipments"         value={totalShipments || 0} hint="All-time" />
        <StatCard label="Drafts"                  value={draftCount || 0} hint="In progress" />
      </div>

      {/* Usage + needs-review */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-slate-200 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-slate-900">Usage this billing period</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <UsageMeter label="Shipments"         used={shipmentsUsed} quota={subscription?.shipments_quota || plan.shipments} hint={`${plan.label} — ${subscription?.shipments_quota || plan.shipments} shipments included`} />
            <UsageMeter label="Document uploads"  used={docsUsed}      quota={subscription?.documents_quota || plan.documents} hint="Counts each uploaded document. Coming with document upload." />
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-slate-900">Needs your review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-semibold tracking-tight text-slate-900">{needReviewCount || 0}</div>
            <div className="text-sm text-slate-600 mt-1">Shipments awaiting review after extraction.</div>
            <Button asChild variant="outline" className="mt-4 w-full border-slate-300">
              <Link href="/shipments">Open shipments</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent shipments */}
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base text-slate-900">Recent shipments</CardTitle>
          <Button asChild variant="ghost" size="sm" className="text-slate-600 hover:text-slate-900">
            <Link href="/shipments">View all <ArrowRight className="h-4 w-4 ml-1"/></Link>
          </Button>
        </CardHeader>
        <CardContent>
          {(!shipments || shipments.length === 0) ? (
            <EmptyState
              icon={Package}
              title="No shipments yet"
              description="Create your first export shipment to start tracking documents, buyers, and compliance status."
              ctaHref="/shipments/new"
              ctaLabel="Create first shipment"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wider text-slate-500">
                    <th className="text-left font-medium py-2 pr-4">Shipment</th>
                    <th className="text-left font-medium py-2 pr-4">Buyer</th>
                    <th className="text-left font-medium py-2 pr-4">Status</th>
                    <th className="text-left font-medium py-2 pr-4">Created</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {shipments.map((s) => (
                    <tr key={s.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="py-3 pr-4">
                        <Link href={`/shipments/${s.id}`} className="font-medium text-slate-900 hover:underline">{s.shipment_name}</Link>
                        <div className="text-xs text-slate-500">{s.invoice_number || '—'}</div>
                      </td>
                      <td className="py-3 pr-4 text-slate-700">{s.buyer_name || '—'} <span className="text-slate-500">· {s.buyer_country || '—'}</span></td>
                      <td className="py-3 pr-4"><StatusBadge status={s.status} /></td>
                      <td className="py-3 pr-4 text-slate-600">{format(new Date(s.created_at), 'd MMM yyyy')}</td>
                      <td className="py-3 text-right">
                        <Button asChild size="sm" variant="ghost" className="text-slate-600 hover:text-slate-900">
                          <Link href={`/shipments/${s.id}`}>Open</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
