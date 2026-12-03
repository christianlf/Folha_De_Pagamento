import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { VERSAO_BANCO } from '@/lib/versao-banco';

// Confere o login e a tabela admins. Usado pelo requireAdmin e pela tela de
// troca de senha (que não pode mandar para ela mesma).
export const adminLogado = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/admin/login');

  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();

  if (!admin) redirect('/admin/login?erro=sem-permissao');

  return { supabase, user };
});

// Garante que quem está acessando é um administrador.
// Use no topo de toda página e de toda ação (Server Action) do painel.
// Se o Painel Dev marcou "exigir troca de senha", manda primeiro para a troca.
export const requireAdmin = cache(async () => {
  const ctx = await adminLogado();
  if (ctx.user.app_metadata?.deve_trocar_senha === true) redirect('/admin/trocar-senha');
  return ctx;
});

// O Painel Dev pode impedir que o cliente troque a senha pelo painel da loja
export function podeTrocarSenha(user: { app_metadata?: Record<string, unknown> }) {
  return user.app_metadata?.pode_trocar_senha !== false;
}

// Nome, logo, cor, título e dados da empresa ficam travados por padrão: quem
// libera é o desenvolvedor, pelo Painel Dev (app_metadata.pode_editar_marca).
// O cliente não consegue mudar o app_metadata sozinho.
export function podeEditarMarca(user: { app_metadata?: Record<string, unknown> }) {
  return user.app_metadata?.pode_editar_marca === true;
}

// Confere se o banco está na versão que o código espera.
// Se não estiver, o painel mostra um aviso para rodar o supabase/schema.sql.
export const checarBanco = cache(async (): Promise<{ ok: true } | { ok: false; versao: number | null }> => {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc('versao_banco');
  const versao = error ? null : Number(data);
  return versao !== null && versao >= VERSAO_BANCO ? { ok: true } : { ok: false, versao };
});
