import 'server-only';
import { createSupabaseServerClient } from './server';

/**
 * ensureUserSetup
 *
 * Idempotent server-side recovery. Guarantees the currently authenticated user has:
 *   1. a row in public.profiles
 *   2. a free-trial row in public.subscriptions
 *      (plan_name='free_trial', status='trialing', 7-day period,
 *       3 shipments quota, 10 documents quota, used counters = 0)
 *
 * Uses the user's session (anon key + auth cookie). RLS already permits each
 * user to upsert their own profile and subscription rows, so no service-role
 * key is required for this path.
 *
 * Column names match the updated subscriptions schema:
 *   plan_name, status, current_period_start, current_period_end,
 *   shipments_quota, documents_quota, shipments_used, documents_used
 *
 * Returns: { ok: boolean, error?: string, created?: boolean }
 */
export async function ensureUserSetup() {
  const supabase = createSupabaseServerClient();

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) {
    return { ok: false, error: 'No authenticated user' };
  }

  // 1. Profile upsert
  const { error: profileErr } = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        email: user.email,
        full_name:
          user.user_metadata?.full_name ||
          (user.email ? user.email.split('@')[0] : 'User'),
      },
      { onConflict: 'id' }
    );

  if (profileErr) {
    console.error('[ensureUserSetup] profile upsert failed:', profileErr);
    return {
      ok: false,
      error: `Profile setup failed: ${profileErr.message || profileErr.code || 'unknown'}`,
    };
  }

  // 2. Subscription — read existing row. Repair fields if any are NULL/missing.
  const { data: existing, error: selErr } = await supabase
    .from('subscriptions')
    .select(
      'id, plan_name, status, current_period_start, current_period_end, shipments_quota, documents_quota, shipments_used, documents_used'
    )
    .eq('user_id', user.id)
    .maybeSingle();

  if (selErr) {
    console.error('[ensureUserSetup] subscription select failed:', selErr);
    return {
      ok: false,
      error: `Could not read subscription: ${selErr.message || selErr.code || 'unknown'}`,
    };
  }

  const now = new Date();
  const trialEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  if (!existing) {
    const { error: insErr } = await supabase.from('subscriptions').insert({
      user_id: user.id,
      plan_name: 'free_trial',
      status: 'trialing',
      current_period_start: now.toISOString(),
      current_period_end: trialEnd.toISOString(),
      shipments_quota: 3,
      documents_quota: 10,
      shipments_used: 0,
      documents_used: 0,
    });

    if (insErr) {
      console.error('[ensureUserSetup] subscription insert failed:', insErr);
      return {
        ok: false,
        error: `Trial setup failed: ${insErr.message || insErr.code || 'unknown'}`,
      };
    }
    return { ok: true, created: true };
  }

  // Repair pass: fill any missing values on the existing row without overwriting good data.
  const patch = {};
  if (!existing.plan_name)             patch.plan_name = 'free_trial';
  if (!existing.status)                patch.status = 'trialing';
  if (!existing.current_period_start)  patch.current_period_start = now.toISOString();
  if (!existing.current_period_end)    patch.current_period_end = trialEnd.toISOString();
  if (existing.shipments_quota == null) patch.shipments_quota = 3;
  if (existing.documents_quota == null) patch.documents_quota = 10;
  if (existing.shipments_used == null)  patch.shipments_used = 0;
  if (existing.documents_used == null)  patch.documents_used = 0;

  if (Object.keys(patch).length > 0) {
    const { error: updErr } = await supabase
      .from('subscriptions')
      .update(patch)
      .eq('user_id', user.id);
    if (updErr) {
      console.error('[ensureUserSetup] subscription repair failed:', updErr);
      return {
        ok: false,
        error: `Subscription repair failed: ${updErr.message || updErr.code || 'unknown'}`,
      };
    }
  }

  return { ok: true, created: false };
}
