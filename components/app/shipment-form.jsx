'use client';

import { useState, useTransition } from 'react';
import { createShipment } from '@/app/(app)/shipments/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { INCOTERMS, CURRENCIES, SHIPMENT_STATUSES } from '@/lib/exportops/constants';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';

function Field({ label, name, required, type = 'text', placeholder }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}{required && <span className="text-red-500 ml-0.5">*</span>}</Label>
      <Input id={name} name={name} type={type} required={required} placeholder={placeholder} />
    </div>
  );
}

export function ShipmentForm({ defaultCurrency = 'USD' }) {
  const [isPending, startTransition] = useTransition();
  const [incoterms, setIncoterms] = useState('FOB');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [status, setStatus] = useState('Draft');

  const onSubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set('incoterms', incoterms);
    fd.set('currency', currency);
    fd.set('status', status);
    startTransition(async () => {
      const res = await createShipment(fd);
      if (res?.error) toast.error(res.error);
    });
  };

  const F = Field;

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <section>
        <h2 className="text-sm font-semibold text-slate-900">Shipment</h2>
        <p className="text-xs text-slate-500 mb-4">Identify this shipment internally.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Shipment name" name="shipment_name" required placeholder="e.g. ACME-EU-2025-001" />
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{SHIPMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-slate-900">Buyer</h2>
        <p className="text-xs text-slate-500 mb-4">Counterparty in destination country.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Buyer name"    name="buyer_name"    placeholder="Müller GmbH" />
          <F label="Buyer country" name="buyer_country" placeholder="Germany" />
          <div className="md:col-span-2 space-y-1.5">
            <Label htmlFor="buyer_address">Buyer address</Label>
            <Textarea id="buyer_address" name="buyer_address" rows={2} placeholder="Street, city, postal code, country" />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-slate-900">Commercials</h2>
        <p className="text-xs text-slate-500 mb-4">Invoice and incoterms.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <F label="Invoice number" name="invoice_number" placeholder="INV-2025-0042" />
          <F label="Invoice date"   name="invoice_date"   type="date" />
          <F label="Shipment date"  name="shipment_date"  type="date" />
          <div className="space-y-1.5">
            <Label>Incoterms</Label>
            <Select value={incoterms} onValueChange={setIncoterms}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{INCOTERMS.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-slate-900">Logistics</h2>
        <p className="text-xs text-slate-500 mb-4">Ports of loading and discharge.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Port of loading"   name="port_of_loading"   placeholder="Nhava Sheva (INNSA)" />
          <F label="Port of discharge" name="port_of_discharge" placeholder="Hamburg (DEHAM)" />
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={isPending} className="bg-slate-900 hover:bg-slate-800">
          {isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin"/> : <Save className="h-4 w-4 mr-2"/>}
          Create shipment
        </Button>
      </div>
    </form>
  );
}
