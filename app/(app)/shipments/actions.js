'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SHIPMENT_STATUSES } from '@/lib/exportops/constants';

function str(formData, key) {
  const v = formData.get(key);
  return v == null || String(v).trim() === '' ? null : String(v).trim();
}

export async function createShipment(formData) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const shipment_name = str(formData, 'shipment_name');
  if (!shipment_name) return { error: 'Shipment name is required.' };

  const { data: company } = await supabase
    .from('companies').select('id').eq('user_id', user.id).maybeSingle();

  const status = str(formData, 'status') || 'Draft';
  if (!SHIPMENT_STATUSES.includes(status)) return { error: 'Invalid status.' };

  const payload = {
    user_id: user.id,
    company_id: company?.id || null,
    shipment_name,
    buyer_name:        str(formData, 'buyer_name'),
    buyer_address:     str(formData, 'buyer_address'),
    buyer_country:     str(formData, 'buyer_country'),
    invoice_number:    str(formData, 'invoice_number'),
    invoice_date:      str(formData, 'invoice_date'),
    shipment_date:     str(formData, 'shipment_date'),
    incoterms:         str(formData, 'incoterms'),
    currency:          str(formData, 'currency') || 'USD',
    port_of_loading:   str(formData, 'port_of_loading'),
    port_of_discharge: str(formData, 'port_of_discharge'),
    status,
  };

  const { data, error } = await supabase
    .from('shipments')
    .insert(payload)
    .select('id')
    .single();

  if (error) return { error: error.message };

  await Promise.all([
    supabase.from('usage_events').insert({
      user_id: user.id, event_type: 'shipment_created', shipment_id: data.id,
    }),
    supabase.from('audit_logs').insert({
      user_id: user.id, action: 'shipment.create', entity_type: 'shipment',
      entity_id: data.id, metadata: { shipment_name, status },
    }),
  ]);

  revalidatePath('/shipments');
  revalidatePath('/dashboard');
  redirect(`/shipments/${data.id}`);
}

export async function updateShipmentStatus(id, status) {
  if (!SHIPMENT_STATUSES.includes(status)) return { error: 'Invalid status.' };
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('shipments')
    .update({ status })
    .eq('id', id)
    .eq('user_id', user.id);
  if (error) return { error: error.message };

  await supabase.from('audit_logs').insert({
    user_id: user.id, action: 'shipment.status_change',
    entity_type: 'shipment', entity_id: id, metadata: { status },
  });

  revalidatePath(`/shipments/${id}`);
  revalidatePath('/shipments');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteShipment(id) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };
  const { error } = await supabase
    .from('shipments').delete().eq('id', id).eq('user_id', user.id);
  if (error) return { error: error.message };

  await supabase.from('audit_logs').insert({
    user_id: user.id, action: 'shipment.delete',
    entity_type: 'shipment', entity_id: id,
  });

  revalidatePath('/shipments');
  revalidatePath('/dashboard');
  redirect('/shipments');
}
