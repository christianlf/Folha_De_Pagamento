import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseEnv } from './env';

// Cliente do Supabase para usar no servidor (páginas, Server Actions).
// Usa a chave PÚBLICA: o que cada pessoa pode fazer é decidido pelas
// regras de segurança (RLS) do banco, não por esta chave.
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Chamado durante a renderização de uma página: lá não dá para
          // gravar cookies. O proxy.ts já renova a sessão, então pode ignorar.
        }
      },
    },
  });
}
