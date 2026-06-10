import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  generateCommercialInvoice,
  generatePackingList,
  generateBuyerEmail,
  generateCbamReadiness,
  generateInternalSummary,
} from '@/lib/exportops/generation/templates';
import { buildChecklist } from '@/lib/exportops/generation/checklist';
import { DOC_TYPES, DOC_TYPE_LABELS } from '@/lib/exportops/generation/constants';

/**
 * POST /api/generation/run
 * Body: { shipment_id }
 *
 * Deterministic. No AI calls. Builds 5 generated documents + 1 checklist
 * from reviewed_fields (fallback: extracted_fields). Upserts everything.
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

    const { data: shipment } = await supabase
      .from('shipments')
      .select('*')
      .eq('id', shipment_id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!shipment) return NextResponse.json({ error: 'Shipment not found' }, { status: 404 });
    if (!shipment.company_id) {
      return NextResponse.json(
        { error: 'Complete your company profile before generating documents.' },
        { status: 400 }
      );
    }

    // Audit: started
    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'documents_generation_started',
      entity_type: 'shipment',
      entity_id: shipment_id,
      metadata: {},
    });

    // Pick reviewed first, then extracted as fallback
    const [{ data: reviewed }, { data: extracted }] = await Promise.all([
      supabase
        .from('reviewed_fields')
        .select('*')
        .eq('user_id', user.id)
        .eq('shipment_id', shipment_id)
        .maybeSingle(),
      supabase
        .from('extracted_fields')
        .select('*')
        .eq('user_id', user.id)
        .eq('shipment_id', shipment_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    let data = null;
    let source = null;
    if (reviewed?.reviewed_json) {
      data = reviewed.reviewed_json;
      source = 'reviewed_fields';
    } else if (extracted?.extraction_json) {
      data = extracted.extraction_json;
      source = 'extracted_fields';
    } else {
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'document_generation_failed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { reason: 'No reviewed or extracted fields available' },
      });
      return NextResponse.json(
        {
          error:
            'No reviewed fields found. Run extraction and save the Review tab before generating documents.',
        },
        { status: 400 }
      );
    }

    // Build checklist FIRST so the internal summary can include readiness score
    const checklist = buildChecklist(data, { shipment, sourceLabel: source });

    // Generate documents
    let documents;
    try {
      documents = [
        { type: DOC_TYPES.COMMERCIAL_INVOICE, ...generateCommercialInvoice(data) },
        { type: DOC_TYPES.PACKING_LIST, ...generatePackingList(data) },
        { type: DOC_TYPES.BUYER_EMAIL, ...generateBuyerEmail(data) },
        { type: DOC_TYPES.CBAM_READINESS, ...generateCbamReadiness(data) },
        { type: DOC_TYPES.INTERNAL_SUMMARY, ...generateInternalSummary(data, { shipment, checklist }) },
      ];
    } catch (err) {
      console.error('[generation/run] template error:', err);
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'document_generation_failed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { reason: err?.message || 'template error' },
      });
      return NextResponse.json(
        { error: `Could not generate documents: ${err?.message || 'template error'}` },
        { status: 500 }
      );
    }

    // Upsert each generated document
    const rows = documents.map((d) => ({
      user_id: user.id,
      company_id: shipment.company_id,
      shipment_id,
      document_type: d.type,
      title: d.title || DOC_TYPE_LABELS[d.type] || d.type,
      content: d.content || '',
      content_json: d.content_json || {},
      source_data_type: source,
    }));

    const { data: savedDocs, error: docErr } = await supabase
      .from('generated_documents')
      .upsert(rows, { onConflict: 'shipment_id,document_type' })
      .select('*');

    if (docErr) {
      console.error('[generation/run] save docs error:', docErr);
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'document_generation_failed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { reason: 'save error', message: docErr.message },
      });
      return NextResponse.json(
        { error: `Could not save generated document: ${docErr.message}` },
        { status: 500 }
      );
    }

    // Upsert checklist
    const { data: savedChecklist, error: clErr } = await supabase
      .from('compliance_checklists')
      .upsert(
        {
          user_id: user.id,
          company_id: shipment.company_id,
          shipment_id,
          checklist_json: checklist,
          readiness_score: checklist.readiness_score,
          missing_fields: checklist.missing_fields,
          risk_fields: checklist.risk_fields,
          completed_fields: checklist.completed_fields,
        },
        { onConflict: 'shipment_id' }
      )
      .select('*')
      .single();

    if (clErr) {
      console.error('[generation/run] save checklist error:', clErr);
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'checklist_generation_failed',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { reason: clErr.message },
      });
      // Don't fail the whole request — documents are saved.
    } else {
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'checklist_generated',
        entity_type: 'shipment',
        entity_id: shipment_id,
        metadata: { readiness_score: checklist.readiness_score, missing: checklist.missing_fields.length },
      });
    }

    // Audit: completed
    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'documents_generated',
      entity_type: 'shipment',
      entity_id: shipment_id,
      metadata: { source, doc_count: savedDocs?.length || 0 },
    });

    // Status update: only if Review Completed (never downgrade)
    if (shipment.status === 'Review Completed') {
      const { error: stErr } = await supabase
        .from('shipments')
        .update({ status: 'Documents Generated' })
        .eq('id', shipment_id)
        .eq('user_id', user.id);
      if (stErr) {
        await supabase.from('audit_logs').insert({
          user_id: user.id,
          action: 'generation_status_update_failed',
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
          metadata: { status: 'Documents Generated', auto: true, reason: 'documents_generated' },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      source,
      unreviewed: source === 'extracted_fields',
      documents: savedDocs || [],
      checklist: savedChecklist || null,
    });
  } catch (err) {
    console.error('[generation/run] outer:', err);
    return NextResponse.json(
      { error: err?.message || 'Unexpected error during generation' },
      { status: 500 }
    );
  }
}
