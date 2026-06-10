'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

function str(formData, key) {
  const v = formData.get(key);
  return v == null ? '' : String(v).trim();
}

export async function saveCompany(formData) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const company_name = str(formData, 'company_name');
  const iec_number   = str(formData, 'iec_number');
  const email        = str(formData, 'email');
  const phone        = str(formData, 'phone');

  if (!company_name || !iec_number || !email || !phone) {
    return { error: 'Company name, IEC number, email and phone are required.' };
  }

  const payload = {
    user_id: user.id,
    company_name,
    iec_number,
    gstin: str(formData, 'gstin') || null,
    address: str(formData, 'address') || null,
    city: str(formData, 'city') || null,
    state: str(formData, 'state') || null,
    country: str(formData, 'country') || 'India',
    contact_person: str(formData, 'contact_person') || null,
    email,
    phone,
    default_currency: str(formData, 'default_currency') || 'USD',
    country_of_origin: str(formData, 'country_of_origin') || 'India',
    export_product_category: str(formData, 'export_product_category') || null,
  };

  const { error } = await supabase
    .from('companies')
    .upsert(payload, { onConflict: 'user_id' });

  if (error) return { error: error.message };

  await supabase.from('audit_logs').insert({
    user_id: user.id,
    action: 'company.upsert',
    entity_type: 'company',
    metadata: { company_name },
  });

  revalidatePath('/company');
  revalidatePath('/dashboard');

  const onboarding = str(formData, '_onboarding') === '1';
  if (onboarding) redirect('/dashboard');
  return { ok: true };
}
