import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SidebarNav } from '@/components/app/sidebar-nav';
import { TrialBanner } from '@/components/app/trial-banner';
import { TrialSetupPending } from '@/components/app/trial-setup-pending';
import { PLANS } from '@/lib/exportops/constants';

export default async function AppLayout({ children }) {
  let user = null;
  let subscription = null;

  try {
    const supabase = createSupabaseServerClient();
    const { data: userData } = await supabase.auth.getUser();
    user = userData?.user || null;
    if (user) {
      const { data: sub } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      subscription = sub || null;
    }
  } catch (e) {
    // Supabase env not configured or unreachable.
    // Send to login; login page can still render without DB.
    redirect('/login');
  }

  if (!user) redirect('/login');

  const planLabel = PLANS[subscription?.plan || 'free_trial']?.label || 'Free Trial';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <SidebarNav planLabel={planLabel} email={user.email} />
      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-6 md:px-10 pt-6 space-y-3">
          {!subscription && <TrialSetupPending />}
          <TrialBanner subscription={subscription} />
        </div>
        <main className="flex-1 px-6 md:px-10 py-6">{children}</main>
      </div>
    </div>
  );
}
