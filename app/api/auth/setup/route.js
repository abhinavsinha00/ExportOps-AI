import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

/**
 * POST /api/auth/setup
 *
 * Idempotent recovery endpoint. Ensures the current authenticated user has:
 *   1. a row in public.profiles
 *   2. an active free-trial row in public.subscriptions (7 days, 3 shipments, 10 docs)
 *
 * Normally these are created by the on_auth_user_created DB trigger.
 * This endpoint is the fallback the UI calls if either is missing
 * (e.g. accounts that existed before the trigger was installed,
 *  or trigger failures).
 *
 * Uses the service-role key on the server only. Never exposes it.
 */
export async function POST() {
  try {
    const supabase = createSupabaseServerClient();
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    let admin;
    try {
      admin = createSupabaseAdminClient();
    } catch (e) {
      return NextResponse.json(
        { error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    // 1. Ensure profile
    const { error: profileErr } = await admin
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
      return NextResponse.json(
        { error: `Profile setup failed: ${profileErr.message}` },
        { status: 500 }
      );
    }

    // 2. Ensure subscription (free trial) — only if missing
    const { data: existing, error: selErr } = await admin
      .from('subscriptions')
      .select('id, plan, status, trial_ends_at')
      .eq('user_id', user.id)
      .maybeSingle();

    if (selErr) {
      return NextResponse.json(
        { error: `Could not read subscription: ${selErr.message}` },
        { status: 500 }
      );
    }

    if (!existing) {
      const trialStart = new Date();
      const trialEnd = new Date(trialStart.getTime() + 7 * 24 * 60 * 60 * 1000);
      const { error: insErr } = await admin.from('subscriptions').insert({
        user_id: user.id,
        plan: 'free_trial',
        status: 'active',
        trial_started_at: trialStart.toISOString(),
        trial_ends_at: trialEnd.toISOString(),
        shipments_quota: 3,
        documents_quota: 10,
      });
      if (insErr) {
        return NextResponse.json(
          { error: `Trial setup failed: ${insErr.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Unknown error during setup' },
      { status: 500 }
    );
  }
}
