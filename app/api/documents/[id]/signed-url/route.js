import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { STORAGE_BUCKET } from '@/lib/exportops/document-constants';

export async function GET(_request, { params }) {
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
      .select('storage_path, original_filename')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (selErr || !doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(doc.storage_path, 60);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ url: data.signedUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Unexpected error generating signed URL' },
      { status: 500 }
    );
  }
}
