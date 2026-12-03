import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Cliente com a chave SECRETA do Supabase. Ignora as regras de segurança,
// por isso só pode rodar no servidor: criar pedidos e registrar pagamentos.
// A variável NÃO começa com NEXT_PUBLIC_, então o Next nunca a manda ao navegador.
let cliente: SupabaseClient | null = null;

export function temChaveSecreta() {
  return !!process.env.SUPABASE_SECRET_KEY && !!process.env.NEXT_PUBLIC_SUPABASE_URL;
}

export function createAdminClient(): SupabaseClient {
  if (typeof window !== 'undefined') {
    throw new Error('createAdminClient só pode ser usado no servidor.');
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secreta = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secreta) {
    throw new Error(
      'Falta SUPABASE_SECRET_KEY. Pegue em Supabase → Project Settings → API Keys → Secret keys ' +
        'e coloque no .env.local e na Vercel (nunca no código nem no GitHub).',
    );
  }
  cliente ??= createClient(url, secreta, { auth: { persistSession: false, autoRefreshToken: false } });
  return cliente;
}
