import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { VERSAO_BANCO } from '@/lib/versao-banco';

// Garante que quem está acessando é um administrador.
// Use no topo de toda página e de toda ação (Server Action) do painel.
// O "cache" faz a checagem rodar uma vez só por acesso, mesmo se o layout
// e a página chamarem os dois.
export const requireAdmin = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/admin/login');

  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();

  if (!admin) redirect('/admin/login?erro=sem-permissao');

  return { supabase, user };
});

// Confere se o banco está na versão que o código espera.
// Se não estiver, o painel mostra um aviso para rodar o supabase/schema.sql.
export const checarBanco = cache(async (): Promise<{ ok: true } | { ok: false; versao: number | null }> => {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc('versao_banco');
  const versao = error ? null : Number(data);
  return versao !== null && versao >= VERSAO_BANCO ? { ok: true } : { ok: false, versao };
});
