'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  Sparkles,
  Loader2,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { format } from 'date-fns';

function Section({ title, children, subtitle }) {
  return (
    <Card className="border-slate-200 shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-base text-slate-900">{title}</CardTitle>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Field({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-2 border-b border-slate-100 last:border-0">
      <div className="text-xs uppercase tracking-wider text-slate-500 font-medium">{label}</div>
      <div className="col-span-2 text-sm text-slate-900 break-words">
        {value || <span className="text-slate-400">—</span>}
      </div>
    </div>
  );
}

function ModeBadge({ mode, modelName }) {
  const isGlm = mode === 'glm';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${
        isGlm
          ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
          : 'border-amber-200 bg-amber-50 text-amber-800'
      }`}
    >
      <Sparkles className="h-3 w-3" />
      {isGlm ? `GLM · ${modelName || 'glm-5.1'}` : 'Mock extraction used'}
    </span>
  );
}

export function ExtractionTab({ shipment, documents, initialExtraction, onGoToReview }) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [latest, setLatest] = useState(initialExtraction || null);
  const [error, setError] = useState(null);
  const [fallbackReason, setFallbackReason] = useState(null);
  const [, startTransition] = useTransition();

  const data = latest?.extraction_json || null;

  const noDocs = !documents || documents.length === 0;

  const run = async () => {
    setError(null);
    setFallbackReason(null);
    if (noDocs) {
      setError('Upload at least one document before extraction.');
      return;
    }
    setRunning(true);
    try {
      const res = await fetch('/api/extraction/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shipment_id: shipment.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        const msg = json.error || `Extraction failed (${res.status})`;
        setError(msg);
        toast.error(msg);
        return;
      }
      setLatest(json.extracted);
      setFallbackReason(json.fallback_reason || null);
      toast.success(
        json.mode === 'glm' ? 'Extraction completed with GLM' : 'Extraction completed (mock)'
      );
      startTransition(() => router.refresh());
    } catch (e) {
      const msg = e?.message || 'Extraction failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Uploaded documents summary + Run */}
      <Card className="border-slate-200 shadow-none">
        <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-900 flex items-center gap-2">
              <FileText className="h-4 w-4 text-slate-500" />
              {documents?.length || 0} document{documents?.length === 1 ? '' : 's'} uploaded for this shipment
            </div>
            <div className="text-xs text-slate-500 mt-1 line-clamp-1">
              {documents?.length
                ? documents
                    .slice(0, 4)
                    .map((d) => `${d.document_type}: ${d.original_filename}`)
                    .join(' · ') + (documents.length > 4 ? ` · +${documents.length - 4} more` : '')
                : 'Upload documents in the Documents tab to enable extraction.'}
            </div>
          </div>
          <Button onClick={run} disabled={running || noDocs} className="bg-slate-900 hover:bg-slate-800 shrink-0">
            {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            {latest ? 'Re-run extraction' : 'Run extraction'}
          </Button>
        </CardContent>
      </Card>

      {/* Empty / first-run state */}
      {!latest && !running && !error && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto h-10 w-10 rounded-md bg-slate-100 flex items-center justify-center text-slate-500">
            <Sparkles className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">No extraction yet</h3>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            {noDocs
              ? 'Upload at least one document, then run extraction to draft the export fields.'
              : 'Run extraction to draft the export fields. You can edit everything in the Review tab.'}
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 text-red-600 shrink-0" />
          <div className="text-sm text-red-900 break-words">{error}</div>
        </div>
      )}

      {/* Latest extraction result */}
      {latest && data && (
        <div className="space-y-4">
          {/* Mode banner */}
          <Card className="border-slate-200 shadow-none">
            <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <div className="text-sm text-slate-900">
                  Extraction completed.{' '}
                  <span className="text-slate-500">
                    {latest.created_at
                      ? format(new Date(latest.created_at), 'd MMM yyyy, HH:mm')
                      : ''}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <ModeBadge mode={latest.extraction_mode} modelName={latest.model_name} />
                {onGoToReview && (
                  <Button size="sm" onClick={onGoToReview} className="bg-slate-900 hover:bg-slate-800">
                    Go to Review <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {fallbackReason && (
            <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
              <Info className="h-4 w-4 mt-0.5 text-amber-700 shrink-0" />
              <div className="text-sm text-amber-900 break-words">
                GLM call failed, mock extraction used. <span className="text-amber-700">Reason: {fallbackReason}</span>
              </div>
            </div>
          )}

          {/* Missing / Risk / Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="border-amber-200 shadow-none bg-amber-50/40">
              <CardHeader className="pb-2 flex flex-row items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                <CardTitle className="text-sm text-amber-900">Missing fields</CardTitle>
              </CardHeader>
              <CardContent>
                {(data.missing_fields || []).length === 0 ? (
                  <p className="text-sm text-slate-600">None.</p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-amber-900">
                    {data.missing_fields.map((m, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                        <span className="break-words">{m}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="border-red-200 shadow-none bg-red-50/40">
              <CardHeader className="pb-2 flex flex-row items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-700" />
                <CardTitle className="text-sm text-red-900">Risk fields — require human verification</CardTitle>
              </CardHeader>
              <CardContent>
                {(data.risk_fields || []).length === 0 ? (
                  <p className="text-sm text-slate-600">None.</p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-red-900">
                    {data.risk_fields.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
                        <span className="break-words">{r}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-none">
              <CardHeader className="pb-2 flex flex-row items-center gap-2">
                <Info className="h-4 w-4 text-slate-500" />
                <CardTitle className="text-sm text-slate-900">Confidence notes</CardTitle>
              </CardHeader>
              <CardContent>
                {(data.confidence_notes || []).length === 0 ? (
                  <p className="text-sm text-slate-600">None.</p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {data.confidence_notes.map((c, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                        <span className="break-words">{c}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Field preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Section title="Seller" subtitle="From your company profile">
              <Field label="Seller name" value={data.seller_name} />
              <Field label="Seller address" value={data.seller_address} />
              <Field label="IEC number" value={data.iec_number} />
              <Field label="GSTIN" value={data.gstin} />
            </Section>
            <Section title="Buyer">
              <Field label="Buyer name" value={data.buyer_name} />
              <Field label="Buyer country" value={data.buyer_country} />
              <Field label="Buyer address" value={data.buyer_address} />
            </Section>
            <Section title="Invoice & shipment">
              <Field label="Invoice no." value={data.invoice_number} />
              <Field label="Invoice date" value={data.invoice_date} />
              <Field label="Shipment date" value={data.shipment_date} />
              <Field label="Incoterms" value={data.incoterms} />
              <Field label="Currency" value={data.currency} />
              <Field label="Port of loading" value={data.port_of_loading} />
              <Field label="Port of discharge" value={data.port_of_discharge} />
              <Field label="Country of origin" value={data.country_of_origin} />
            </Section>
            <Section title="Package totals">
              <Field label="Package count" value={data.package_count} />
              <Field label="Total gross weight (kg)" value={data.total_gross_weight_kg} />
              <Field label="Total net weight (kg)" value={data.total_net_weight_kg} />
            </Section>
          </div>

          <Section
            title={`Items (${(data.items || []).length})`}
            subtitle="Edit these in the Review tab"
          >
            {(data.items || []).length === 0 ? (
              <p className="text-sm text-slate-600">No items extracted yet. Add them in the Review tab.</p>
            ) : (
              <div className="overflow-x-auto -mx-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-slate-500">
                      <th className="text-left font-medium px-4 py-2">Product</th>
                      <th className="text-left font-medium py-2 pr-3">HS code</th>
                      <th className="text-left font-medium py-2 pr-3">Qty</th>
                      <th className="text-left font-medium py-2 pr-3">Unit price</th>
                      <th className="text-left font-medium py-2 pr-3">Total</th>
                      <th className="text-left font-medium py-2 pr-4">Material</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((it, i) => (
                      <tr key={i} className="border-t border-slate-100">
                        <td className="px-4 py-2 text-slate-900">{it.product_name || <span className="text-slate-400">—</span>}</td>
                        <td className="py-2 pr-3 text-slate-700">{it.hs_code || '—'}</td>
                        <td className="py-2 pr-3 text-slate-700">{it.quantity || '—'} {it.unit || ''}</td>
                        <td className="py-2 pr-3 text-slate-700">{it.unit_price || '—'}</td>
                        <td className="py-2 pr-3 text-slate-700">{it.total_price || '—'}</td>
                        <td className="py-2 pr-4 text-slate-700">{it.material || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
      )}
    </div>
  );
}
