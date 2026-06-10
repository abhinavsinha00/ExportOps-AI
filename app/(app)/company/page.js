import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CompanyForm } from '@/components/app/company-form';

export const dynamic = 'force-dynamic';

export default async function CompanyPage({ searchParams }) {
  const onboarding = searchParams?.onboarding === '1';
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: company } = await supabase
    .from('companies')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {onboarding ? 'Set up your exporter profile' : 'Company profile'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {onboarding
            ? 'This information appears on every export document you generate. You can edit it any time.'
            : 'Your legal exporter details used across all shipments and generated documents.'}
        </p>
      </div>

      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-900">Exporter details</CardTitle>
        </CardHeader>
        <CardContent>
          <CompanyForm initial={company} onboarding={onboarding} />
        </CardContent>
      </Card>
    </div>
  );
}
