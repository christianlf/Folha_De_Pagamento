import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

// Roda antes de qualquer página do /admin (no Next.js 16 o antigo
// "middleware" se chama "proxy").
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ['/admin/:path*'],
};
