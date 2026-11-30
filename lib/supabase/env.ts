// Lê as chaves do Supabase e dá um erro claro se estiverem faltando
// (em vez do erro confuso "supabaseUrl is required").
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      'Faltam as chaves do Supabase. Configure NEXT_PUBLIC_SUPABASE_URL e ' +
        'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no arquivo .env.local (no computador) ' +
        'e em Settings → Environment Variables (na Vercel).',
    );
  }
  return { url, key };
}
