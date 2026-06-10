import { NextResponse } from 'next/server';
import { ensureUserSetup } from '@/lib/supabase/ensure-setup';

/**
 * POST /api/auth/setup
 *
 * Idempotent. Creates the missing profile + free-trial subscription for the
 * currently authenticated user (via session cookie). RLS-friendly — does NOT
 * require the service-role key.
 */
export async function POST() {
  try {
    const res = await ensureUserSetup();
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, created: !!res.created });
  } catch (err) {
    console.error('[/api/auth/setup] unexpected:', err);
    return NextResponse.json(
      { error: err?.message || 'Unknown error during setup' },
      { status: 500 }
    );
  }
}
