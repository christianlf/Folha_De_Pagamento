import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, temChaveSecreta } from '@/lib/supabase/admin';

// Link de redefinição gerado pelo Painel Dev:
//   /admin/redefinir-senha?token_hash=...&type=recovery
// Confere o código com o Supabase (vale 1 hora, uso único), cria a sessão e
// manda para a tela de nova senha.
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get('token_hash');
  const tipo = request.nextUrl.searchParams.get('type');
  const erro = (codigo: string) => NextResponse.redirect(new URL(`/admin/login?erro=${codigo}`, request.url));

  if (!tokenHash || tipo !== 'recovery') return erro('link');

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash });
  if (error || !data.user) return erro('link');

  // Marca a troca como obrigatória: a pessoa só usa o painel depois de criar a senha
  if (!temChaveSecreta()) return erro('configuracao');
  const { error: erroFlag } = await createAdminClient().auth.admin.updateUserById(data.user.id, {
    app_metadata: { deve_trocar_senha: true },
  });
  if (erroFlag) return erro('configuracao');
  await supabase.auth.refreshSession();

  return NextResponse.redirect(new URL('/admin/trocar-senha', request.url));
}
