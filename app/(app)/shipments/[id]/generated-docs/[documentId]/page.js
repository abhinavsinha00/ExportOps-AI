import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { GeneratedDocPreview } from '@/components/app/generated-doc-preview';

export const dynamic = 'force-dynamic';

export default async function GeneratedDocPreviewPage({ params }) {
  const { id: shipmentId, documentId } = params;
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: doc } = await supabase
    .from('generated_documents')
    .select('*')
    .eq('id', documentId)
    .eq('shipment_id', shipmentId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!doc) return notFound();

  return <GeneratedDocPreview document={doc} shipmentId={shipmentId} />;
}
