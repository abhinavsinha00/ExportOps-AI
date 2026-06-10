import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const ALLOWED_ACTIONS = new Set([
  'document_copied',
  'document_printed',
  'document_downloaded',
]);

/**
 * POST /api/generation/audit
 * Body: { action, shipment_id, document_id?, document_type? }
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
    const { action, shipment_id, document_id, document_type } = body || {};
    if (!action || !ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
    if (!shipment_id) {
      return NextResponse.json({ error: 'shipment_id required' }, { status: 400 });
    }

    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action,
      entity_type: document_id ? 'document' : 'shipment',
      entity_id: document_id || shipment_id,
      metadata: { shipment_id, document_type },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Audit failed' },
      { status: 500 }
    );
  }
}
