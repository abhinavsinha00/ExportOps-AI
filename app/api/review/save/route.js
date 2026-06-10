import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { validateReviewedFields } from '@/lib/exportops/ai/validation';

/**
 * POST /api/review/save
 * Body: { shipment_id, reviewed_json, force?: boolean }
 *
 * Returns 200 on save, 422 on validation errors.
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
    const { shipment_id, reviewed_json } = body || {};
    if (!shipment_id || !reviewed_json) {
      return NextResponse.json({ error: 'shipment_id and reviewed_json required' }, { status: 400 });
    }

    const { data: shipment } = await supabase
      .from('shipments')
      .select('id, company_id, status')
      .eq('id', shipment_id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!shipment) return NextResponse.json({ error: 'Shipment not found' }, { status: 404 });
    if (!shipment.company_id) {
      return NextResponse.json(
        { error: 'Complete your company profile before saving review.' },
        { status: 400 }
      );
    }

    const { errors, warnings } = validateReviewedFields(reviewed_json);

    if (errors.length > 0) {
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'validation_failed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { error_count: errors.length, errors: errors.slice(0, 10) },
      });
      return NextResponse.json(
        { error: 'Validation failed', errors, warnings },
        { status: 422 }
      );
    }

    const { data: saved, error: upErr } = await supabase
      .from('reviewed_fields')
      .upsert(
        {
          user_id: user.id,
          company_id: shipment.company_id,
          shipment_id,
          reviewed_json,
          validation_errors: [],
          validation_warnings: warnings,
          reviewed_at: new Date().toISOString(),
        },
        { onConflict: 'shipment_id' }
      )
      .select('*')
      .single();

    if (upErr) {
      console.error('[review/save] upsert error:', upErr);
      return NextResponse.json(
        { error: `Could not save reviewed fields: ${upErr.message}` },
        { status: 500 }
      );
    }

    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'review_saved',
      entity_type: 'shipment',
      entity_id: shipment_id,
      metadata: { warning_count: warnings.length, item_count: reviewed_json?.items?.length || 0 },
    });

    // Status update
    if (['Draft', 'Documents Uploaded', 'Extraction Completed'].includes(shipment.status)) {
      const { error: stErr } = await supabase
        .from('shipments')
        .update({ status: 'Review Completed' })
        .eq('id', shipment_id)
        .eq('user_id', user.id);
      if (stErr) {
        await supabase.from('audit_logs').insert({
          user_id: user.id,
          action: 'review_status_update_failed',
          entity_type: 'shipment',
          entity_id: shipment_id,
          metadata: { reason: stErr.message },
        });
      } else {
        await supabase.from('audit_logs').insert({
          user_id: user.id,
          action: 'shipment.status_change',
          entity_type: 'shipment',
          entity_id: shipment_id,
          metadata: { status: 'Review Completed', auto: true, reason: 'review_saved' },
        });
      }
    }

    return NextResponse.json({ ok: true, reviewed: saved, warnings });
  } catch (err) {
    console.error('[review/save] outer:', err);
    return NextResponse.json(
      { error: err?.message || 'Unexpected error saving review' },
      { status: 500 }
    );
  }
}
