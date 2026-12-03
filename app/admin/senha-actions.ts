'use server';

import { redirect } from 'next/navigation';
import { adminLogado, podeTrocarSenha } from '@/lib/admin';
import { createAdminClient, temChaveSecreta } from '@/lib/supabase/admin';
import { senhaForte } from '@/lib/senha';

export type EstadoSenha = { erro?: string; ok?: string };

// Troca de senha do administrador da loja.
//  • modo "obrigatoria": exigida pelo Painel Dev ou vinda do link de redefinição
//  • modo "conta": troca voluntária em Minha conta (pede a senha atual)
export async function trocarSenha(_: EstadoSenha, formData: FormData): Promise<EstadoSenha> {
  const { supabase, user } = await adminLogado();
  const modo = formData.get('modo') === 'conta' ? 'conta' : 'obrigatoria';
  const nova = String(formData.get('nova') ?? '');
  const confirmacao = String(formData.get('confirmacao') ?? '');
  const obrigatoria = user.app_metadata?.deve_trocar_senha === true;

  if (modo === 'obrigatoria' && !obrigatoria) redirect('/admin');
  if (modo === 'conta' && !podeTrocarSenha(user)) {
    return { erro: 'A troca de senha está desativada para esta conta. Fale com o suporte do site.' };
  }
  const fraca = senhaForte(nova);
  if (fraca) return { erro: fraca };
  if (nova !== confirmacao) return { erro: 'A confirmação não é igual à nova senha.' };

  if (modo === 'conta') {
    const atual = String(formData.get('atual') ?? '');
    const { error } = await supabase.auth.signInWithPassword({ email: user.email ?? '', password: atual });
    if (error) return { erro: 'Senha atual incorreta.' };
    if (atual === nova) return { erro: 'A nova senha precisa ser diferente da atual.' };
  }

  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) {
    return {
      erro: error.message.toLowerCase().includes('different')
        ? 'A nova senha precisa ser diferente da anterior.'
        : 'Não foi possível trocar a senha. Tente de novo.',
    };
  }

  // Tira a marca de "troca obrigatória" (só a chave secreta altera o app_metadata)
  if (obrigatoria) {
    if (!temChaveSecreta()) {
      return { erro: 'Senha trocada, mas falta SUPABASE_SECRET_KEY no site para liberar o painel. Avise o suporte.' };
    }
    const { error: erroFlag } = await createAdminClient().auth.admin.updateUserById(user.id, {
      app_metadata: { deve_trocar_senha: false },
    });
    if (erroFlag) return { erro: 'Senha trocada, mas não foi possível liberar o painel. Tente entrar de novo.' };
    // A sessão atual ainda tem a marca antiga: renova para o painel abrir
    await supabase.auth.refreshSession();
    redirect('/admin?ok=senha');
  }

  return { ok: 'Senha alterada.' };
}
