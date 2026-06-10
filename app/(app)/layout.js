import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ensureUserSetup } from '@/lib/supabase/ensure-setup';
import { SidebarNav } from '@/components/app/sidebar-nav';
import { TrialBanner } from '@/components/app/trial-banner';
import { TrialSetupPending } from '@/components/app/trial-setup-pending';
import { PLANS } from '@/lib/exportops/constants';

export default async function AppLayout({ children }) {
  const supabase = createSupabaseServerClient();

  // Step 1: who is logged in?
  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data?.user || null;
  } catch (e) {
    user = null;
  }
  if (!user) redirect('/login');

  // Step 2: fetch subscription. If missing, self-heal server-side. Do not block.
  let subscription = null;
  let setupError = null;
  try {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
    subscription = sub || null;

    if (!subscription) {
      const result = await ensureUserSetup();
      if (result.ok) {
        const { data: sub2 } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
        subscription = sub2 || null;
        if (!subscription) {
          setupError = 'Subscription row not visible after creation. Reload?';
        }
      } else {
        setupError = result.error;
      }
    }
  } catch (e) {
    setupError = e?.message || 'Unable to load subscription';
  }

  const planLabel = PLANS[subscription?.plan_name || 'free_trial']?.label || 'Free Trial';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <SidebarNav planLabel={planLabel} email={user.email} />
      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-6 md:px-10 pt-6 space-y-3 print:hidden">
          {!subscription && <TrialSetupPending error={setupError} />}
          <TrialBanner subscription={subscription} />
        </div>
        <main className="flex-1 px-6 md:px-10 py-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}
