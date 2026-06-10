'use client';

import { useState, useTransition } from 'react';
import { saveCompany } from '@/app/(app)/company/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CURRENCIES, PRODUCT_CATEGORIES } from '@/lib/exportops/constants';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';

function Field({ label, name, required, defaultValue, type = 'text', placeholder }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}{required && <span className="text-red-500 ml-0.5">*</span>}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue || ''} required={required} placeholder={placeholder} />
    </div>
  );
}

export function CompanyForm({ initial, onboarding = false }) {
  const [isPending, startTransition] = useTransition();
  const [currency, setCurrency] = useState(initial?.default_currency || 'USD');
  const [category, setCategory] = useState(initial?.export_product_category || '');

  const onSubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set('default_currency', currency);
    fd.set('export_product_category', category);
    if (onboarding) fd.set('_onboarding', '1');
    startTransition(async () => {
      const res = await saveCompany(fd);
      if (res?.error) toast.error(res.error);
      else if (res?.ok) toast.success('Company profile saved');
    });
  };

  const F = Field;

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <section>
        <h2 className="text-sm font-semibold text-slate-900">Company</h2>
        <p className="text-xs text-slate-500 mb-4">Legal and registration details.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Company name" name="company_name" required defaultValue={initial?.company_name} placeholder="Acme Engineering Pvt Ltd" />
          <F label="IEC number"   name="iec_number"   required defaultValue={initial?.iec_number}   placeholder="10-digit IEC" />
          <F label="GSTIN"        name="gstin"        defaultValue={initial?.gstin} placeholder="15-character GSTIN" />
          <div className="space-y-1.5">
            <Label>Export product category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>{PRODUCT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-slate-900">Address</h2>
        <p className="text-xs text-slate-500 mb-4">Registered office.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <Label htmlFor="address">Address</Label>
            <Textarea id="address" name="address" defaultValue={initial?.address || ''} rows={2} placeholder="Plot no., street, area" />
          </div>
          <F label="City"  name="city"  defaultValue={initial?.city}  placeholder="Pune" />
          <F label="State" name="state" defaultValue={initial?.state} placeholder="Maharashtra" />
          <F label="Country"           name="country"           defaultValue={initial?.country || 'India'} />
          <F label="Country of origin" name="country_of_origin" defaultValue={initial?.country_of_origin || 'India'} />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-slate-900">Contact &amp; preferences</h2>
        <p className="text-xs text-slate-500 mb-4">Where customs and buyers can reach you.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Contact person" name="contact_person" defaultValue={initial?.contact_person} placeholder="Rohit Patel" />
          <F label="Email"          name="email" required type="email" defaultValue={initial?.email} placeholder="exports@company.com" />
          <F label="Phone"          name="phone" required defaultValue={initial?.phone} placeholder="+91 9000000000" />
          <div className="space-y-1.5">
            <Label>Default currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="bg-slate-900 hover:bg-slate-800">
          {isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin"/> : <Save className="h-4 w-4 mr-2"/>}
          {onboarding ? 'Save and continue' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
