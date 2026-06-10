import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShipmentForm } from '@/components/app/shipment-form';
import { ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function NewShipmentPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: company } = await supabase
    .from('companies').select('default_currency').eq('user_id', user.id).maybeSingle();

  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/shipments" className="inline-flex items-center text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4 mr-1"/> Back to shipments
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">New shipment</h1>
        <p className="text-sm text-slate-600 mt-1">Create a record for an export order. You can add documents and run AI extraction in the next phase.</p>
      </div>
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900">Shipment details</CardTitle></CardHeader>
        <CardContent>
          <ShipmentForm defaultCurrency={company?.default_currency || 'USD'} />
        </CardContent>
      </Card>
    </div>
  );
}
