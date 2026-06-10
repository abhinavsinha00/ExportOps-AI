import { NextResponse } from 'next/server';

/**
 * GET /api/health/supabase
 *
 * Safe diagnostic endpoint. Returns booleans only —
 * does NOT expose any key values.
 */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  const isPlaceholder = (v) =>
    !v || v.includes('YOUR_') || v.includes('your_') || v.length < 20;

  let urlHost = null;
  let urlValid = false;
  try {
    if (url && !isPlaceholder(url)) {
      urlHost = new URL(url).host;
      urlValid = urlHost.endsWith('.supabase.co');
    }
  } catch (_) {}

  return NextResponse.json({
    supabase_url_loaded: !isPlaceholder(url),
    supabase_url_valid: urlValid,
    supabase_url_host: urlHost,
    anon_key_loaded: !isPlaceholder(anon),
    service_key_loaded_server_side: !isPlaceholder(service),
  });
}
