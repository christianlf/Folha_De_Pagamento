import { createBrowserClient } from '@supabase/ssr';
import { supabaseEnv } from './env';

// Cliente do Supabase para o navegador. Usado no painel para enviar fotos
// direto para o Storage (usa o login do admin que já está nos cookies).
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
