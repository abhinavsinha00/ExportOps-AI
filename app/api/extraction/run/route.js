import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { extractExportFields } from '@/lib/exportops/ai/extract';

/**
 * POST /api/extraction/run
 * Body: { shipment_id }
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
    const shipment_id = body?.shipment_id;
    if (!shipment_id) return NextResponse.json({ error: 'shipment_id required' }, { status: 400 });

    // Load shipment, company, documents (RLS-scoped to user)
    const { data: shipment } = await supabase
      .from('shipments')
      .select('*')
      .eq('id', shipment_id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!shipment) return NextResponse.json({ error: 'Shipment not found' }, { status: 404 });
    if (!shipment.company_id) {
      return NextResponse.json(
        { error: 'Complete your company profile before running extraction.' },
        { status: 400 }
      );
    }

    const [{ data: company }, { data: documents }] = await Promise.all([
      supabase.from('companies').select('*').eq('id', shipment.company_id).maybeSingle(),
      supabase
        .from('documents')
        .select('id, document_type, original_filename, mime_type, extracted_text')
        .eq('user_id', user.id)
        .eq('shipment_id', shipment_id)
        .order('uploaded_at', { ascending: false }),
    ]);

    if (!documents || documents.length === 0) {
      return NextResponse.json(
        { error: 'Upload at least one document before extraction.' },
        { status: 400 }
      );
    }

    // Audit: started
    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'extraction_started',
      entity_type: 'shipment',
      entity_id: shipment_id,
      metadata: { document_count: documents.length },
    });

    let result;
    try {
      result = await extractExportFields({ company, shipment, documents });
    } catch (err) {
      console.error('[extraction] unexpected:', err);
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'extraction_failed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { reason: err?.message || 'unknown' },
      });
      await supabase.from('ai_logs').insert({
        user_id: user.id,
        company_id: shipment.company_id,
        shipment_id,
        task_type: 'extract_export_fields',
        model_name: process.env.GLM_MODEL || 'glm-5.1',
        success: false,
        error_message: err?.message || 'unknown',
      });
      return NextResponse.json({ error: 'Extraction failed. Please try again.' }, { status: 500 });
    }

    const { json, mode, model_name, glm_attempted, fallback_reason } = result;

    // Persist extracted_fields
    const { data: ef, error: efErr } = await supabase
      .from('extracted_fields')
      .insert({
        user_id: user.id,
        company_id: shipment.company_id,
        shipment_id,
        extraction_json: json,
        missing_fields: json.missing_fields || [],
        risk_fields: json.risk_fields || [],
        confidence_notes: json.confidence_notes || [],
        extraction_mode: mode,
        model_name: model_name || null,
        human_review_required: true,
      })
      .select('*')
      .single();

    if (efErr) {
      console.error('[extraction] save error:', efErr);
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'extraction_failed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { reason: 'Could not save extracted fields: ' + efErr.message },
      });
      return NextResponse.json(
        { error: `Could not save extracted fields: ${efErr.message}` },
        { status: 500 }
      );
    }

    // ai_logs success
    await supabase.from('ai_logs').insert({
      user_id: user.id,
      company_id: shipment.company_id,
      shipment_id,
      task_type: 'extract_export_fields',
      model_name: model_name || (mode === 'glm' ? process.env.GLM_MODEL || 'glm-5.1' : 'mock'),
      success: true,
      input_summary: `docs=${documents.length}, glm_attempted=${glm_attempted}`,
      output_summary: `mode=${mode}, items=${json.items?.length || 0}, missing=${(json.missing_fields || []).length}`,
    });

    // audit_logs: completed + mode
    await supabase.from('audit_logs').insert([
      {
        user_id: user.id,
        action: 'extraction_completed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { mode, model_name, fallback_reason: fallback_reason || null },
      },
      {
        user_id: user.id,
        action: mode === 'glm' ? 'glm_extraction_used' : 'mock_extraction_used',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { model_name, fallback_reason: fallback_reason || null },
      },
    ]);

    // Status update: only if Draft or Documents Uploaded
    if (['Draft', 'Documents Uploaded'].includes(shipment.status)) {
      const { error: stErr } = await supabase
        .from('shipments')
        .update({ status: 'Extraction Completed' })
        .eq('id', shipment_id)
        .eq('user_id', user.id);
      if (stErr) {
        await supabase.from('audit_logs').insert({
          user_id: user.id,
          action: 'extraction_status_update_failed',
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
          metadata: { status: 'Extraction Completed', auto: true, reason: 'extraction_completed' },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      mode,
      model_name,
      fallback_reason: fallback_reason || null,
      extracted: ef,
    });
  } catch (err) {
    console.error('[extraction] outer error:', err);
    return NextResponse.json(
      { error: err?.message || 'Unexpected error during extraction' },
      { status: 500 }
    );
  }
}
