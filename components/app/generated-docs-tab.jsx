'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  FileCheck2,
  Loader2,
  Sparkles,
  Copy,
  Printer,
  AlertTriangle,
  AlertCircle,
  Info,
} from 'lucide-react';
import { format } from 'date-fns';
import {
  DOC_TYPE_LABELS,
  DOC_TYPE_ORDER,
  AI_WARNING,
  DISCLAIMER,
  UNREVIEWED_WARNING,
} from '@/lib/exportops/generation/constants';

function DocPreviewHeader({ title }) {
  return (
    <div className="mb-4">
      <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        <div className="font-semibold">{AI_WARNING}</div>
        <div className="text-amber-800">{DISCLAIMER}</div>
      </div>
      <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
    </div>
  );
}

function KV({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-1.5 border-b border-slate-100 last:border-0">
      <div className="text-xs uppercase tracking-wider text-slate-500">{label}</div>
      <div className="col-span-2 text-sm text-slate-900 break-words">
        {value || <span className="text-slate-400">—</span>}
      </div>
    </div>
  );
}

function InvoiceView({ data }) {
  return (
    <div>
      <DocPreviewHeader title={data.title} />
      <div className="grid md:grid-cols-2 gap-6">
        <section>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Seller</h3>
          <KV label="Name" value={data.seller?.name} />
          <KV label="Address" value={data.seller?.address} />
          <KV label="IEC" value={data.seller?.iec} />
          <KV label="GSTIN" value={data.seller?.gstin} />
        </section>
        <section>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Buyer</h3>
          <KV label="Name" value={data.buyer?.name} />
          <KV label="Address" value={data.buyer?.address} />
          <KV label="Country" value={data.buyer?.country} />
        </section>
        <section>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Invoice</h3>
          <KV label="Invoice no." value={data.invoice?.number} />
          <KV label="Invoice date" value={data.invoice?.date} />
          <KV label="Currency" value={data.invoice?.currency} />
          <KV label="Incoterms" value={data.invoice?.incoterms} />
        </section>
        <section>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Shipment</h3>
          <KV label="Shipment date" value={data.shipment?.shipment_date} />
          <KV label="Port of loading" value={data.shipment?.port_of_loading} />
          <KV label="Port of discharge" value={data.shipment?.port_of_discharge} />
          <KV label="Country of origin" value={data.shipment?.country_of_origin} />
        </section>
      </div>

      <div className="mt-6">
        <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Items</h3>
        <div className="overflow-x-auto rounded border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wider text-slate-500">
                <th className="text-left font-medium px-3 py-2">#</th>
                <th className="text-left font-medium py-2 pr-3">Product</th>
                <th className="text-left font-medium py-2 pr-3">HS code</th>
                <th className="text-right font-medium py-2 pr-3">Qty</th>
                <th className="text-left font-medium py-2 pr-3">Unit</th>
                <th className="text-right font-medium py-2 pr-3">Unit price</th>
                <th className="text-right font-medium py-2 pr-3">Total</th>
                <th className="text-left font-medium py-2 pr-3">Material</th>
              </tr>
            </thead>
            <tbody>
              {(data.items || []).map((it, i) => (
                <tr key={i} className="border-t border-slate-100">
                  <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                  <td className="py-2 pr-3 text-slate-900">{it.product_name || '—'}<div className="text-xs text-slate-500">{it.product_description}</div></td>
                  <td className="py-2 pr-3 text-slate-700">{it.hs_code || '—'}</td>
                  <td className="py-2 pr-3 text-slate-700 text-right">{it.quantity || '—'}</td>
                  <td className="py-2 pr-3 text-slate-700">{it.unit || '—'}</td>
                  <td className="py-2 pr-3 text-slate-700 text-right">{it.unit_price || '—'}</td>
                  <td className="py-2 pr-3 text-slate-900 text-right font-medium">{it.total_price || '—'}</td>
                  <td className="py-2 pr-3 text-slate-700">{it.material || '—'}</td>
                </tr>
              ))}
              {(data.items || []).length === 0 && (
                <tr><td colSpan={8} className="py-4 text-center text-slate-500 text-sm">No items.</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50">
                <td colSpan={6} className="px-3 py-2 text-right text-xs uppercase tracking-wider text-slate-500 font-medium">Total invoice value</td>
                <td className="px-3 py-2 text-right font-semibold text-slate-900">{data.totals?.invoice_value || '—'}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <ReviewNotes notes={data.review_notes} />
    </div>
  );
}

function PackingView({ data }) {
  return (
    <div>
      <DocPreviewHeader title={data.title} />
      <div className="grid md:grid-cols-2 gap-6">
        <section>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Seller</h3>
          <KV label="Name" value={data.seller?.name} />
          <KV label="Address" value={data.seller?.address} />
          <KV label="IEC" value={data.seller?.iec} />
        </section>
        <section>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Buyer & ref</h3>
          <KV label="Buyer" value={data.buyer?.name} />
          <KV label="Country" value={data.buyer?.country} />
          <KV label="Invoice ref" value={data.invoice_ref} />
          <KV label="Shipment date" value={data.shipment_date} />
        </section>
      </div>
      <div className="mt-6 grid md:grid-cols-3 gap-3">
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Package count</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1">{data.totals?.package_count || '—'}</div>
        </div>
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Total gross (kg)</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1">{data.totals?.total_gross_weight_kg || '—'}</div>
        </div>
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Total net (kg)</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1">{data.totals?.total_net_weight_kg || '—'}</div>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr className="text-xs uppercase tracking-wider text-slate-500">
              <th className="text-left font-medium px-3 py-2">#</th>
              <th className="text-left font-medium py-2 pr-3">Product</th>
              <th className="text-right font-medium py-2 pr-3">Qty</th>
              <th className="text-left font-medium py-2 pr-3">Unit</th>
              <th className="text-right font-medium py-2 pr-3">Gross kg</th>
              <th className="text-right font-medium py-2 pr-3">Net kg</th>
              <th className="text-left font-medium py-2 pr-3">Material</th>
            </tr>
          </thead>
          <tbody>
            {(data.items || []).map((it, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                <td className="py-2 pr-3 text-slate-900">{it.product_name || '—'}</td>
                <td className="py-2 pr-3 text-slate-700 text-right">{it.quantity || '—'}</td>
                <td className="py-2 pr-3 text-slate-700">{it.unit || '—'}</td>
                <td className="py-2 pr-3 text-slate-700 text-right">{it.gross_weight_kg || '—'}</td>
                <td className="py-2 pr-3 text-slate-700 text-right">{it.net_weight_kg || '—'}</td>
                <td className="py-2 pr-3 text-slate-700">{it.material || '—'}</td>
              </tr>
            ))}
            {(data.items || []).length === 0 && (
              <tr><td colSpan={7} className="py-4 text-center text-slate-500 text-sm">No items.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <ReviewNotes notes={data.review_notes} />
    </div>
  );
}

function BuyerEmailView({ data }) {
  return (
    <div>
      <DocPreviewHeader title="Buyer Email (Draft)" />
      <div className="rounded-md border border-slate-200 bg-white">
        <div className="px-4 py-2 border-b border-slate-100 text-sm">
          <span className="text-slate-500">Subject: </span>
          <span className="font-medium text-slate-900">{data.subject}</span>
        </div>
        <pre className="whitespace-pre-wrap break-words text-sm text-slate-800 px-4 py-3 font-sans">{data.body}</pre>
      </div>
    </div>
  );
}

function CbamView({ data }) {
  return (
    <div>
      <DocPreviewHeader title={data.title} />
      <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900 mb-4">
        {data.cbam_note}
      </div>

      <div className="grid md:grid-cols-3 gap-3 mb-6">
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Buyer country</div>
          <div className="mt-1 text-sm font-medium text-slate-900">{data.buyer_country || '—'}</div>
        </div>
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Country of origin</div>
          <div className="mt-1 text-sm font-medium text-slate-900">{data.country_of_origin || '—'}</div>
        </div>
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Buyer in EU</div>
          <div className="mt-1 text-sm font-medium">
            {data.buyer_is_in_eu ? (
              <span className="text-red-700">Yes — CBAM may apply</span>
            ) : (
              <span className="text-slate-700">No</span>
            )}
          </div>
        </div>
      </div>

      <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Products</h3>
      <div className="overflow-x-auto rounded border border-slate-200 mb-6">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr className="text-xs uppercase tracking-wider text-slate-500">
              <th className="text-left font-medium px-3 py-2">#</th>
              <th className="text-left font-medium py-2 pr-3">Product</th>
              <th className="text-left font-medium py-2 pr-3">HS code</th>
              <th className="text-left font-medium py-2 pr-3">Material</th>
            </tr>
          </thead>
          <tbody>
            {(data.products || []).map((p, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                <td className="py-2 pr-3 text-slate-900">{p.product_name || '—'}</td>
                <td className="py-2 pr-3 text-slate-700">{p.hs_code || '—'}</td>
                <td className="py-2 pr-3 text-slate-700">{p.material || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <section>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Data required</h3>
          <ul className="space-y-1.5 text-sm text-slate-800">
            {(data.data_required || []).map((d, i) => (
              <li key={i} className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />{d}</li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Missing carbon data</h3>
          <ul className="space-y-1.5 text-sm text-amber-900">
            {(data.missing_carbon_data || []).map((m, i) => (
              <li key={i} className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />{m}</li>
            ))}
          </ul>
        </section>
      </div>

      <ReviewNotes notes={data.review_notes} />
    </div>
  );
}

function InternalView({ data }) {
  return (
    <div>
      <DocPreviewHeader title={data.title} />
      <div className="grid md:grid-cols-3 gap-3 mb-4">
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Shipment</div>
          <div className="mt-1 text-sm font-medium text-slate-900">{data.shipment_name || '—'}</div>
          <div className="text-xs text-slate-500">{data.shipment_status}</div>
        </div>
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Buyer</div>
          <div className="mt-1 text-sm font-medium text-slate-900">{data.buyer || '—'}</div>
          <div className="text-xs text-slate-500">{data.buyer_country}</div>
        </div>
        <div className="rounded-md border border-slate-200 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Readiness score</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">{data.readiness_score ?? '—'}<span className="text-sm text-slate-500"> / 100</span></div>
        </div>
      </div>
      <KV label="Invoice no." value={data.invoice_number} />

      <div className="mt-4">
        <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Product summary</h3>
        {(data.product_summary || []).length === 0 ? (
          <p className="text-sm text-slate-600">No items yet.</p>
        ) : (
          <ul className="space-y-1 text-sm text-slate-800">
            {data.product_summary.map((p, i) => <li key={i}>• {p}</li>)}
          </ul>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-4">
        <div>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Missing fields</h3>
          {(data.missing_fields || []).length === 0 ? (
            <p className="text-sm text-slate-600">None.</p>
          ) : (
            <ul className="space-y-1 text-sm text-amber-900">
              {data.missing_fields.map((m, i) => <li key={i}>• {m}</li>)}
            </ul>
          )}
        </div>
        <div>
          <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Risk fields</h3>
          {(data.risk_fields || []).length === 0 ? (
            <p className="text-sm text-slate-600">None.</p>
          ) : (
            <ul className="space-y-1 text-sm text-red-900">
              {data.risk_fields.map((r, i) => <li key={i}>• {r}</li>)}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-xs uppercase tracking-widest text-slate-500 font-medium mb-2">Next actions</h3>
        <ul className="space-y-1 text-sm text-slate-800">
          {(data.next_actions || []).map((a, i) => <li key={i}>• {a}</li>)}
        </ul>
      </div>
    </div>
  );
}

function ReviewNotes({ notes }) {
  if (!notes || notes.length === 0) return null;
  return (
    <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
      <div className="text-xs uppercase tracking-wider font-medium text-amber-900 mb-2">Human review notes</div>
      <ul className="space-y-1 text-sm text-amber-900">
        {notes.map((n, i) => <li key={i} className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />{n}</li>)}
      </ul>
    </div>
  );
}

function renderDocument(doc) {
  const data = doc.content_json || {};
  switch (doc.document_type) {
    case 'commercial_invoice': return <InvoiceView data={data} />;
    case 'packing_list':       return <PackingView data={data} />;
    case 'buyer_email':        return <BuyerEmailView data={data} />;
    case 'cbam_readiness':     return <CbamView data={data} />;
    case 'internal_summary':   return <InternalView data={data} />;
    default:
      return <pre className="whitespace-pre-wrap text-sm text-slate-800">{doc.content}</pre>;
  }
}

export function GeneratedDocsTab({ shipment, initialDocuments = [], initialSource = null }) {
  const router = useRouter();
  const [docs, setDocs] = useState(
    [...initialDocuments].sort(
      (a, b) => DOC_TYPE_ORDER.indexOf(a.document_type) - DOC_TYPE_ORDER.indexOf(b.document_type)
    )
  );
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [source, setSource] = useState(initialSource || docs[0]?.source_data_type || null);
  const [, startTransition] = useTransition();
  const [active, setActive] = useState(docs[0]?.document_type || 'commercial_invoice');

  const unreviewed = source === 'extracted_fields';

  const run = async () => {
    setError(null);
    setRunning(true);
    try {
      const res = await fetch('/api/generation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shipment_id: shipment.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        const msg = json.error || `Generation failed (${res.status})`;
        setError(msg);
        toast.error(msg);
        return;
      }
      const sorted = [...(json.documents || [])].sort(
        (a, b) => DOC_TYPE_ORDER.indexOf(a.document_type) - DOC_TYPE_ORDER.indexOf(b.document_type)
      );
      setDocs(sorted);
      setSource(json.source);
      setActive(sorted[0]?.document_type || 'commercial_invoice');
      toast.success('Documents generated');
      startTransition(() => router.refresh());
    } catch (e) {
      const msg = e?.message || 'Generation failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setRunning(false);
    }
  };

  const audit = (action, doc) => {
    fetch('/api/generation/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        shipment_id: shipment.id,
        document_id: doc?.id || null,
        document_type: doc?.document_type || null,
      }),
    }).catch(() => {});
  };

  const copyDoc = async (doc) => {
    try {
      await navigator.clipboard.writeText(doc.content || '');
      toast.success('Copied to clipboard');
      audit('document_copied', doc);
    } catch {
      toast.error('Copy not available in this browser');
    }
  };

  const printDoc = (doc) => {
    try {
      const w = window.open('', '_blank', 'noopener,noreferrer,width=900,height=1000');
      if (!w) {
        toast.error('Print/download not available — pop-up was blocked.');
        return;
      }
      const safe = (s) => String(s || '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
      w.document.write(`
<!doctype html><html><head><meta charset="utf-8"><title>${safe(doc.title)}</title>
<style>
  body { font: 13px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; padding: 32px; }
  .warn { background:#fffbeb; border:1px solid #fde68a; color:#78350f; padding:10px 12px; border-radius:6px; font-size:12px; margin-bottom:18px; }
  pre { white-space: pre-wrap; word-break: break-word; font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; line-height:1.5; }
</style></head><body>
<div class="warn"><b>${safe(AI_WARNING)}</b><br/>${safe(DISCLAIMER)}</div>
<h1 style="font-size:18px; margin:0 0 16px 0;">${safe(doc.title)}</h1>
<pre>${safe(doc.content)}</pre>
<script>window.onload=function(){window.print();};<\/script>
</body></html>`);
      w.document.close();
      audit('document_printed', doc);
    } catch (e) {
      toast.error('Print/download not available');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header card */}
      <Card className="border-slate-200 shadow-none">
        <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-900 flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-slate-500" />
              {docs.length > 0
                ? `${docs.length} document${docs.length === 1 ? '' : 's'} generated`
                : 'No documents generated yet'}
            </div>
            {docs[0]?.updated_at && (
              <div className="text-xs text-slate-500 mt-1">
                Last generated {format(new Date(docs[0].updated_at), 'd MMM yyyy, HH:mm')}
              </div>
            )}
          </div>
          <Button onClick={run} disabled={running} className="bg-slate-900 hover:bg-slate-800">
            {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            {docs.length > 0 ? 'Re-generate documents' : 'Generate documents'}
          </Button>
        </CardContent>
      </Card>

      {unreviewed && (
        <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
          <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-700 shrink-0" />
          <div className="text-sm text-amber-900">{UNREVIEWED_WARNING}</div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 text-red-600 shrink-0" />
          <div className="text-sm text-red-900 break-words">{error}</div>
        </div>
      )}

      {docs.length === 0 && !running && !error && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto h-10 w-10 rounded-md bg-slate-100 flex items-center justify-center text-slate-500">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">No generated documents yet</h3>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            Review your shipment fields, then click <span className="font-medium">Generate documents</span> to draft the Commercial Invoice, Packing List, Buyer Email, CBAM Readiness, and Internal Summary.
          </p>
        </div>
      )}

      {docs.length > 0 && (
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-0">
            <Tabs value={active} onValueChange={setActive}>
              <TabsList className="bg-slate-100 m-3">
                {docs.map((d) => (
                  <TabsTrigger key={d.document_type} value={d.document_type}>
                    {DOC_TYPE_LABELS[d.document_type] || d.document_type}
                  </TabsTrigger>
                ))}
              </TabsList>
              {docs.map((d) => (
                <TabsContent key={d.document_type} value={d.document_type} className="px-6 pb-6">
                  <div className="flex items-center justify-end gap-2 mb-3">
                    <Button size="sm" variant="outline" onClick={() => copyDoc(d)} className="border-slate-300">
                      <Copy className="h-4 w-4 mr-1.5" /> Copy
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => printDoc(d)} className="border-slate-300">
                      <Printer className="h-4 w-4 mr-1.5" /> Print / download
                    </Button>
                  </div>
                  {renderDocument(d)}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
