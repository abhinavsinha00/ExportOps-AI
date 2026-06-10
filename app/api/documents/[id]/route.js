import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { STORAGE_BUCKET } from '@/lib/exportops/document-constants';

export async function DELETE(_request, { params }) {
  try {
    const supabase = createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    const id = params?.id;
    if (!id) return NextResponse.json({ error: 'Missing document id' }, { status: 400 });

    const { data: doc, error: selErr } = await supabase
      .from('documents')
      .select('id, storage_path, document_type, original_filename, shipment_id')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (selErr) {
      return NextResponse.json(
        { error: `Could not load document: ${selErr.message}` },
        { status: 500 }
      );
    }
    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // 1. Delete file from storage FIRST.
    //    Per spec: if storage delete fails, do NOT delete DB row.
    const { error: storageErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([doc.storage_path]);

    if (storageErr) {
      console.error('[documents DELETE] storage error:', storageErr);
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'document_delete_failed',
        entity_type: 'document',
        entity_id: doc.id,
        metadata: {
          reason: storageErr.message,
          stage: 'storage',
          original_filename: doc.original_filename,
        },
      });
      return NextResponse.json(
        { error: `Could not delete file from storage: ${storageErr.message}` },
        { status: 500 }
      );
    }

    // 2. Delete DB row.
    const { error: delErr } = await supabase
      .from('documents')
      .delete()
      .eq('id', doc.id)
      .eq('user_id', user.id);

    if (delErr) {
      // Storage file is already gone — surface a clear warning so the UI can show it.
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'document_delete_failed',
        entity_type: 'document',
        entity_id: doc.id,
        metadata: {
          reason: delErr.message,
          stage: 'database',
          storage_already_deleted: true,
        },
      });
      return NextResponse.json(
        {
          error: `Could not delete document record: ${delErr.message}`,
          storage_already_deleted: true,
        },
        { status: 500 }
      );
    }

    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'document_deleted',
      entity_type: 'document',
      entity_id: doc.id,
      metadata: {
        document_type: doc.document_type,
        original_filename: doc.original_filename,
        shipment_id: doc.shipment_id,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[documents DELETE] unexpected:', err);
    return NextResponse.json(
      { error: err?.message || 'Unexpected error deleting document' },
      { status: 500 }
    );
  }
}
