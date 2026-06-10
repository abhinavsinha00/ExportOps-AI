import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SidebarNav } from '@/components/app/sidebar-nav';
import { TrialBanner } from '@/components/app/trial-banner';
import { PLANS } from '@/lib/exportops/constants';

export default async function AppLayout({ children }) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  const planLabel = PLANS[subscription?.plan || 'free_trial']?.label || 'Free Trial';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <SidebarNav planLabel={planLabel} email={user.email} />
      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-6 md:px-10 pt-6">
          <TrialBanner subscription={subscription} />
        </div>
        <main className="flex-1 px-6 md:px-10 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
