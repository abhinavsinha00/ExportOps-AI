'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Save,
  Loader2,
  Plus,
  Trash2,
  AlertCircle,
  AlertTriangle,
  Info,
  Sparkles,
} from 'lucide-react';
import { INCOTERMS, CURRENCIES } from '@/lib/exportops/constants';
import { validateReviewedFields } from '@/lib/exportops/ai/validation';

const EMPTY_ITEM = {
  product_name: '',
  product_description: '',
  hs_code: '',
  quantity: '',
  unit: '',
  unit_price: '',
  total_price: '',
  material: '',
  gross_weight_kg: '',
  net_weight_kg: '',
};

const EMPTY = {
  seller_name: '',
  seller_address: '',
  iec_number: '',
  gstin: '',
  buyer_name: '',
  buyer_address: '',
  buyer_country: '',
  invoice_number: '',
  invoice_date: '',
  shipment_date: '',
  incoterms: '',
  currency: '',
  port_of_loading: '',
  port_of_discharge: '',
  country_of_origin: '',
  items: [{ ...EMPTY_ITEM }],
  package_count: '',
  total_gross_weight_kg: '',
  total_net_weight_kg: '',
};

function mergeInitial(reviewed, extracted) {
  const base = reviewed?.reviewed_json || extracted?.extraction_json || null;
  if (!base) return JSON.parse(JSON.stringify(EMPTY));
  const merged = { ...EMPTY, ...base };
  if (!Array.isArray(merged.items) || merged.items.length === 0) {
    merged.items = [{ ...EMPTY_ITEM }];
  } else {
    merged.items = merged.items.map((it) => ({ ...EMPTY_ITEM, ...it }));
  }
  return merged;
}

function F({ label, name, value, onChange, type = 'text', required, placeholder, hint }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </Label>
      <Input
        id={name}
        name={name}
        type={type}
        value={value || ''}
        onChange={(e) => onChange(name, e.target.value)}
        placeholder={placeholder}
      />
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function ReviewTab({ shipment, initialReviewed, initialExtraction }) {
  const router = useRouter();
  const [data, setData] = useState(() => mergeInitial(initialReviewed, initialExtraction));
  const [saving, setSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const [serverWarnings, setServerWarnings] = useState(
    initialReviewed?.validation_warnings || []
  );
  const [savedOk, setSavedOk] = useState(false);

  const liveValidation = useMemo(() => validateReviewedFields(data), [data]);

  const setField = (k, v) =>
    setData((prev) => ({ ...prev, [k]: v }));

  const setItem = (idx, k, v) =>
    setData((prev) => {
      const items = prev.items.map((it, i) => (i === idx ? { ...it, [k]: v } : it));
      return { ...prev, items };
    });

  const addItem = () =>
    setData((prev) => ({ ...prev, items: [...prev.items, { ...EMPTY_ITEM }] }));

  const removeItem = (idx) =>
    setData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));

  const onSave = async () => {
    setServerErrors([]);
    setSavedOk(false);
    setSaving(true);
    try {
      const res = await fetch('/api/review/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shipment_id: shipment.id, reviewed_json: data }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 422) {
        setServerErrors(json.errors || []);
        setServerWarnings(json.warnings || []);
        toast.error(
          `Validation failed (${json.errors?.length || 0} error${
            json.errors?.length === 1 ? '' : 's'
          }). Fix them to save.`
        );
        return;
      }
      if (!res.ok || json.error) {
        toast.error(json.error || `Save failed (${res.status})`);
        return;
      }
      setServerWarnings(json.warnings || []);
      setSavedOk(true);
      toast.success('Review saved');
      router.refresh();
    } catch (e) {
      toast.error(e?.message || 'Could not save reviewed fields');
    } finally {
      setSaving(false);
    }
  };

  const errorsToShow = serverErrors.length > 0 ? serverErrors : liveValidation.errors;
  const hasErrors = errorsToShow.length > 0;

  return (
    <div className="space-y-4">
      {/* Banners */}
      {hasErrors && (
        <Card className="border-red-200 shadow-none bg-red-50/40">
          <CardHeader className="pb-2 flex flex-row items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-700" />
            <CardTitle className="text-sm text-red-900">
              {errorsToShow.length} validation error{errorsToShow.length === 1 ? '' : 's'} — fix to save
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5 text-sm text-red-900">
              {errorsToShow.slice(0, 12).map((e, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
                  <span className="break-words">{e}</span>
                </li>
              ))}
              {errorsToShow.length > 12 && (
                <li className="text-xs text-red-700">…and {errorsToShow.length - 12} more</li>
              )}
            </ul>
          </CardContent>
        </Card>
      )}

      {(liveValidation.warnings.length > 0 || serverWarnings.length > 0) && (
        <Card className="border-amber-200 shadow-none bg-amber-50/40">
          <CardHeader className="pb-2 flex flex-row items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            <CardTitle className="text-sm text-amber-900">
              Warnings — review carefully (saving still allowed)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5 text-sm text-amber-900">
              {(serverWarnings.length > 0 ? serverWarnings : liveValidation.warnings)
                .slice(0, 10)
                .map((w, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="break-words">{w}</span>
                  </li>
                ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {savedOk && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-900">
          <Info className="h-4 w-4 text-emerald-700" /> Review saved. Shipment status updated to &ldquo;Review Completed&rdquo;.
        </div>
      )}

      {/* Seller */}
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-900">Seller</CardTitle>
          <p className="text-xs text-slate-500">From your company profile. Verify before generating documents.</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <F label="Seller name" name="seller_name" required value={data.seller_name} onChange={setField} />
            <F label="IEC number" name="iec_number" required value={data.iec_number} onChange={setField} />
            <F label="GSTIN" name="gstin" value={data.gstin} onChange={setField} />
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="seller_address">Seller address</Label>
              <Textarea
                id="seller_address"
                value={data.seller_address || ''}
                onChange={(e) => setField('seller_address', e.target.value)}
                rows={2}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Buyer */}
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900">Buyer</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <F label="Buyer name" name="buyer_name" required value={data.buyer_name} onChange={setField} />
            <F label="Buyer country" name="buyer_country" required value={data.buyer_country} onChange={setField} placeholder="Germany" />
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="buyer_address">Buyer address</Label>
              <Textarea
                id="buyer_address"
                value={data.buyer_address || ''}
                onChange={(e) => setField('buyer_address', e.target.value)}
                rows={2}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoice & shipment */}
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900">Invoice & shipment</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <F label="Invoice number" name="invoice_number" required value={data.invoice_number} onChange={setField} />
            <F label="Invoice date" name="invoice_date" type="date" value={data.invoice_date} onChange={setField} />
            <F label="Shipment date" name="shipment_date" type="date" value={data.shipment_date} onChange={setField} />
            <div className="space-y-1.5">
              <Label>Incoterms <span className="text-red-500">*</span></Label>
              <Select value={data.incoterms || ''} onValueChange={(v) => setField('incoterms', v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{INCOTERMS.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Currency <span className="text-red-500">*</span></Label>
              <Select value={data.currency || ''} onValueChange={(v) => setField('currency', v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <F label="Country of origin" name="country_of_origin" required value={data.country_of_origin} onChange={setField} />
            <F label="Port of loading" name="port_of_loading" value={data.port_of_loading} onChange={setField} placeholder="Nhava Sheva (INNSA)" />
            <F label="Port of discharge" name="port_of_discharge" value={data.port_of_discharge} onChange={setField} placeholder="Hamburg (DEHAM)" />
          </div>
        </CardContent>
      </Card>

      {/* Items */}
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base text-slate-900">Product items</CardTitle>
            <p className="text-xs text-slate-500">HS code requires human verification before customs filing.</p>
          </div>
          <Button size="sm" variant="outline" onClick={addItem} className="border-slate-300">
            <Plus className="h-4 w-4 mr-1" /> Add item
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-5">
            {data.items.map((it, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs uppercase tracking-wider text-slate-500 font-medium">Item {idx + 1}</div>
                  <Button size="sm" variant="ghost" onClick={() => removeItem(idx)} className="text-slate-500 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label>Product name <span className="text-red-500">*</span></Label>
                    <Input value={it.product_name || ''} onChange={(e) => setItem(idx, 'product_name', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>HS code <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 font-medium uppercase tracking-wider"><Sparkles className="h-3 w-3" />Verify</span></Label>
                    <Input value={it.hs_code || ''} onChange={(e) => setItem(idx, 'hs_code', e.target.value)} />
                  </div>
                  <div className="space-y-1.5 md:col-span-3">
                    <Label>Description</Label>
                    <Textarea value={it.product_description || ''} onChange={(e) => setItem(idx, 'product_description', e.target.value)} rows={2} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Quantity</Label>
                    <Input value={it.quantity || ''} onChange={(e) => setItem(idx, 'quantity', e.target.value)} inputMode="decimal" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Unit</Label>
                    <Input value={it.unit || ''} onChange={(e) => setItem(idx, 'unit', e.target.value)} placeholder="pcs / kg / set" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Material</Label>
                    <Input value={it.material || ''} onChange={(e) => setItem(idx, 'material', e.target.value)} placeholder="Steel, Al, Cu, …" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Unit price</Label>
                    <Input value={it.unit_price || ''} onChange={(e) => setItem(idx, 'unit_price', e.target.value)} inputMode="decimal" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Total price</Label>
                    <Input value={it.total_price || ''} onChange={(e) => setItem(idx, 'total_price', e.target.value)} inputMode="decimal" />
                  </div>
                  <div className="space-y-1.5" />
                  <div className="space-y-1.5">
                    <Label>Gross weight (kg)</Label>
                    <Input value={it.gross_weight_kg || ''} onChange={(e) => setItem(idx, 'gross_weight_kg', e.target.value)} inputMode="decimal" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Net weight (kg)</Label>
                    <Input value={it.net_weight_kg || ''} onChange={(e) => setItem(idx, 'net_weight_kg', e.target.value)} inputMode="decimal" />
                  </div>
                </div>
              </div>
            ))}
            {data.items.length === 0 && (
              <p className="text-sm text-slate-600">No items yet. Click &ldquo;Add item&rdquo; to add one.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Package totals */}
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900">Package totals</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <F label="Package count" name="package_count" value={data.package_count} onChange={setField} inputMode="decimal" />
            <F label="Total gross weight (kg)" name="total_gross_weight_kg" value={data.total_gross_weight_kg} onChange={setField} inputMode="decimal" />
            <F label="Total net weight (kg)" name="total_net_weight_kg" value={data.total_net_weight_kg} onChange={setField} inputMode="decimal" />
          </div>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end gap-2">
        <Button onClick={onSave} disabled={saving} className="bg-slate-900 hover:bg-slate-800">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save review
        </Button>
      </div>
    </div>
  );
}
