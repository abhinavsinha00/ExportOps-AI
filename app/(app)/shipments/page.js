import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/app/status-badge';
import { EmptyState } from '@/components/app/empty-state';
import { Package, Plus } from 'lucide-react';
import { format } from 'date-fns';

export const dynamic = 'force-dynamic';

export default async function ShipmentsPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: shipments } = await supabase
    .from('shipments')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Shipments</h1>
          <p className="text-sm text-slate-600 mt-1">All your export shipments in one place.</p>
        </div>
        <Button asChild className="bg-slate-900 hover:bg-slate-800">
          <Link href="/shipments/new"><Plus className="h-4 w-4 mr-2"/>New shipment</Link>
        </Button>
      </div>

      <Card className="border-slate-200 shadow-none">
        <CardContent className="p-0">
          {(!shipments || shipments.length === 0) ? (
            <div className="p-8">
              <EmptyState
                icon={Package}
                title="No shipments yet"
                description="Create your first export shipment. Track buyer, invoice, ports and status from a single workspace."
                ctaHref="/shipments/new"
                ctaLabel="Create first shipment"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200">
                  <tr className="text-xs uppercase tracking-wider text-slate-500">
                    <th className="text-left font-medium px-5 py-3">Shipment</th>
                    <th className="text-left font-medium py-3 pr-4">Buyer</th>
                    <th className="text-left font-medium py-3 pr-4">Invoice</th>
                    <th className="text-left font-medium py-3 pr-4">Incoterms</th>
                    <th className="text-left font-medium py-3 pr-4">Status</th>
                    <th className="text-left font-medium py-3 pr-4">Created</th>
                    <th className="py-3 pr-5"></th>
                  </tr>
                </thead>
                <tbody>
                  {shipments.map((s) => (
                    <tr key={s.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link href={`/shipments/${s.id}`} className="font-medium text-slate-900 hover:underline">{s.shipment_name}</Link>
                        <div className="text-xs text-slate-500">{s.port_of_loading || '—'} → {s.port_of_discharge || '—'}</div>
                      </td>
                      <td className="py-3 pr-4 text-slate-700">{s.buyer_name || '—'}<div className="text-xs text-slate-500">{s.buyer_country || '—'}</div></td>
                      <td className="py-3 pr-4 text-slate-700">{s.invoice_number || '—'}<div className="text-xs text-slate-500">{s.invoice_date ? format(new Date(s.invoice_date), 'd MMM yyyy') : '—'}</div></td>
                      <td className="py-3 pr-4 text-slate-700">{s.incoterms || '—'} <span className="text-slate-500">{s.currency}</span></td>
                      <td className="py-3 pr-4"><StatusBadge status={s.status} /></td>
                      <td className="py-3 pr-4 text-slate-600">{format(new Date(s.created_at), 'd MMM yyyy')}</td>
                      <td className="py-3 pr-5 text-right">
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
