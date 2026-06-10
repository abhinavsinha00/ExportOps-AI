import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/app/status-badge';
import { ShipmentActions } from '@/components/app/shipment-actions';
import { DocumentsTab } from '@/components/app/documents-tab';
import { ExtractionTab } from '@/components/app/extraction-tab';
import { ReviewTab } from '@/components/app/review-tab';
import { GeneratedDocsTab } from '@/components/app/generated-docs-tab';
import { ChecklistTab } from '@/components/app/checklist-tab';
import { ArrowLeft, Clock, ShieldCheck, FileCheck2, ListChecks, History } from 'lucide-react';
import { format } from 'date-fns';

export const dynamic = 'force-dynamic';

function Row({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-2.5 border-b border-slate-100 last:border-0">
      <div className="text-xs uppercase tracking-wider text-slate-500 font-medium col-span-1">{label}</div>
      <div className="text-sm text-slate-900 col-span-2 break-words">{value || <span className="text-slate-400">—</span>}</div>
    </div>
  );
}

function Soon({ title, description, icon: Icon }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="mx-auto h-10 w-10 rounded-md bg-slate-100 flex items-center justify-center text-slate-500">
        <Icon className="h-5 w-5"/>
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">{description}</p>
      <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">
        <Clock className="h-3 w-3"/> Coming in next phase
      </div>
    </div>
  );
}

export default async function ShipmentDetailPage({ params }) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: shipment } = await supabase
    .from('shipments')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!shipment) return notFound();

  const [{ data: logs }, { data: documents }, { data: subscription }, { data: extracted }, { data: reviewed }, { data: generatedDocs }, { data: checklist }] = await Promise.all([
    supabase
      .from('audit_logs')
      .select('*')
      .eq('user_id', user.id)
      .or(`entity_id.eq.${shipment.id},metadata->>shipment_id.eq.${shipment.id}`)
      .order('created_at', { ascending: false })
      .limit(40),
    supabase
      .from('documents')
      .select('*')
      .eq('user_id', user.id)
      .eq('shipment_id', shipment.id)
      .order('uploaded_at', { ascending: false }),
    supabase
      .from('subscriptions')
      .select('documents_used, documents_quota')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('extracted_fields')
      .select('*')
      .eq('user_id', user.id)
      .eq('shipment_id', shipment.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('reviewed_fields')
      .select('*')
      .eq('user_id', user.id)
      .eq('shipment_id', shipment.id)
      .maybeSingle(),
    supabase
      .from('generated_documents')
      .select('*')
      .eq('user_id', user.id)
      .eq('shipment_id', shipment.id)
      .order('updated_at', { ascending: false }),
    supabase
      .from('compliance_checklists')
      .select('*')
      .eq('user_id', user.id)
      .eq('shipment_id', shipment.id)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-6">
      <Link href="/shipments" className="inline-flex items-center text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4 mr-1"/> Back to shipments
      </Link>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 truncate">{shipment.shipment_name}</h1>
            <StatusBadge status={shipment.status} />
          </div>
          <p className="text-sm text-slate-600 mt-1">
            {shipment.buyer_name || 'No buyer set'} · {shipment.buyer_country || '—'} · {shipment.incoterms || '—'} · {shipment.currency}
          </p>
        </div>
        <ShipmentActions id={shipment.id} status={shipment.status} />
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-slate-100">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="extraction">Extraction</TabsTrigger>
          <TabsTrigger value="review">Review</TabsTrigger>
          <TabsTrigger value="generated">Generated Docs</TabsTrigger>
          <TabsTrigger value="checklist">Checklist</TabsTrigger>
          <TabsTrigger value="audit">Audit Log</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border-slate-200 shadow-none">
              <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900">Buyer</CardTitle></CardHeader>
              <CardContent>
                <Row label="Buyer name"    value={shipment.buyer_name} />
                <Row label="Buyer country" value={shipment.buyer_country} />
                <Row label="Buyer address" value={shipment.buyer_address} />
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-none">
              <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900">Commercials</CardTitle></CardHeader>
              <CardContent>
                <Row label="Invoice no."    value={shipment.invoice_number} />
                <Row label="Invoice date"   value={shipment.invoice_date ? format(new Date(shipment.invoice_date), 'd MMM yyyy') : null} />
                <Row label="Shipment date"  value={shipment.shipment_date ? format(new Date(shipment.shipment_date), 'd MMM yyyy') : null} />
                <Row label="Incoterms"      value={shipment.incoterms} />
                <Row label="Currency"       value={shipment.currency} />
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-none lg:col-span-2">
              <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900">Logistics</CardTitle></CardHeader>
              <CardContent>
                <Row label="Port of loading"   value={shipment.port_of_loading} />
                <Row label="Port of discharge" value={shipment.port_of_discharge} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="documents">
          <DocumentsTab
            userId={user.id}
            shipment={shipment}
            subscription={subscription}
            initialDocuments={documents || []}
          />
        </TabsContent>
        <TabsContent value="extraction">
          <ExtractionTab
            shipment={shipment}
            documents={documents || []}
            initialExtraction={extracted || null}
          />
        </TabsContent>
        <TabsContent value="review">
          <ReviewTab
            shipment={shipment}
            initialReviewed={reviewed || null}
            initialExtraction={extracted || null}
          />
        </TabsContent>
        <TabsContent value="generated">
          <GeneratedDocsTab
            shipment={shipment}
            initialDocuments={generatedDocs || []}
            initialSource={generatedDocs?.[0]?.source_data_type || null}
          />
        </TabsContent>
        <TabsContent value="checklist">
          <ChecklistTab checklist={checklist || null} />
        </TabsContent>

        <TabsContent value="audit">
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-2 flex flex-row items-center gap-2">
              <History className="h-4 w-4 text-slate-500"/>
              <CardTitle className="text-base text-slate-900">Audit log</CardTitle>
            </CardHeader>
            <CardContent>
              {(!logs || logs.length === 0) ? (
                <p className="text-sm text-slate-600">No activity yet for this shipment.</p>
              ) : (
                <ul className="space-y-3">
                  {logs.map((l) => {
                    const detail =
                      l.metadata?.original_filename ||
                      l.metadata?.status ||
                      null;
                    return (
                      <li key={l.id} className="flex items-start gap-3 text-sm">
                        <div className="mt-1 h-1.5 w-1.5 rounded-full bg-slate-400" />
                        <div className="min-w-0">
                          <div className="text-slate-900">
                            <span className="font-medium">{l.action}</span>
                            {detail ? <span className="text-slate-500"> · {detail}</span> : null}
                          </div>
                          <div className="text-xs text-slate-500">
                            {format(new Date(l.created_at), 'd MMM yyyy, HH:mm')}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
