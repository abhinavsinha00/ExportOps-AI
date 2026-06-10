import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DOCUMENT_TYPES, MAX_FILE_SIZE_BYTES } from '@/lib/exportops/document-constants';

/**
 * POST /api/documents
 * Body (JSON): { shipment_id, document_type, original_filename, storage_path, mime_type, file_size }
 *
 * Flow:
 *  - File has already been uploaded by the browser directly to Supabase Storage
 *    (under the bucket 'exportops-documents') using the user's session +
 *    storage RLS. We just persist the metadata here, enforce plan limits,
 *    write usage / audit events, and auto-advance shipment status.
 */
export async function POST(request) {
  try {
    const supabase = createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const {
      shipment_id,
      document_type,
      original_filename,
      storage_path,
      mime_type,
      file_size,
    } = body || {};

    if (!shipment_id || !document_type || !original_filename || !storage_path) {
      return NextResponse.json(
        { error: 'Missing required fields (shipment_id, document_type, original_filename, storage_path)' },
        { status: 400 }
      );
    }
    if (!DOCUMENT_TYPES.includes(document_type)) {
      return NextResponse.json({ error: `Unknown document type: ${document_type}` }, { status: 400 });
    }
    if (typeof file_size === 'number' && file_size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: 'File exceeds the 10 MB limit' }, { status: 400 });
    }

    // 1. Confirm shipment ownership + grab company_id, status
    const { data: shipment, error: shipErr } = await supabase
      .from('shipments')
      .select('id, company_id, status, user_id')
      .eq('id', shipment_id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (shipErr || !shipment) {
      return NextResponse.json({ error: 'Shipment not found or not accessible' }, { status: 404 });
    }
    if (!shipment.company_id) {
      return NextResponse.json(
        { error: 'Complete your company profile before uploading documents.' },
        { status: 400 }
      );
    }

    // 2. Enforce plan limit
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('documents_used, documents_quota')
      .eq('user_id', user.id)
      .maybeSingle();

    const used = sub?.documents_used ?? 0;
    const quota = sub?.documents_quota ?? 0;
    if (quota > 0 && used >= quota) {
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'document_limit_reached',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { document_type, original_filename, used, quota },
      });
      return NextResponse.json(
        { error: `Document upload limit reached (${used}/${quota}). Upgrade your plan to upload more.` },
        { status: 402 }
      );
    }

    // 3. Insert documents row
    const { data: doc, error: insErr } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        company_id: shipment.company_id,
        shipment_id,
        document_type,
        original_filename,
        storage_path,
        mime_type: mime_type || null,
        file_size: typeof file_size === 'number' ? file_size : null,
        upload_status: 'uploaded',
      })
      .select('*')
      .single();

    if (insErr) {
      console.error('[documents POST] insert error:', insErr);
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'document_upload_failed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { reason: insErr.message, document_type, original_filename },
      });
      return NextResponse.json(
        { error: `Could not save document record: ${insErr.message}` },
        { status: 500 }
      );
    }

    // 4. Increment subscription.documents_used (best-effort)
    if (sub) {
      await supabase
        .from('subscriptions')
        .update({ documents_used: used + 1 })
        .eq('user_id', user.id);
    }

    // 5. usage_events
    await supabase.from('usage_events').insert({
      user_id: user.id,
      event_type: 'document_uploaded',
      shipment_id,
      metadata: { document_type, file_size, original_filename },
    });

    // 6. audit_logs
    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'document_uploaded',
      entity_type: 'document',
      entity_id: doc.id,
      metadata: { shipment_id, document_type, original_filename, file_size },
    });

    // 7. Auto-advance shipment status: Draft → Documents Uploaded
    if (shipment.status === 'Draft') {
      await supabase
        .from('shipments')
        .update({ status: 'Documents Uploaded' })
        .eq('id', shipment_id)
        .eq('user_id', user.id);
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'shipment.status_change',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { status: 'Documents Uploaded', auto: true, reason: 'first_document_uploaded' },
      });
    }

    return NextResponse.json({ document: doc });
  } catch (err) {
    console.error('[documents POST] unexpected:', err);
    return NextResponse.json(
      { error: err?.message || 'Unexpected error saving document' },
      { status: 500 }
    );
  }
}
