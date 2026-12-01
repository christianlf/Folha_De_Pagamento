import { redirect } from 'next/navigation';
import { adminLogado } from '@/lib/admin';
import { estilo } from '@/lib/admin-estilo';
import FormSenha from '../FormSenha';
import { logout } from '../actions';

export const dynamic = 'force-dynamic';

// Tela obrigatória quando o suporte enviou uma senha provisória ou um link de redefinição
export default async function TrocarSenhaPage() {
  const { user } = await adminLogado();
  if (user.app_metadata?.deve_trocar_senha !== true) redirect('/admin');

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className={`${estilo.card} w-full max-w-sm`}>
        <h1 className="text-xl font-semibold text-ouro">Crie sua senha</h1>
        <p className="mb-5 mt-1 text-sm text-suave">
          Para continuar, defina uma senha nova, só sua, para {user.email}.
        </p>
        <FormSenha modo="obrigatoria" />
        <form action={logout} className="mt-4 text-center">
          <button type="submit" className="text-sm text-suave hover:text-texto">
            Sair
          </button>
        </form>
      </div>
    </div>
  );
}
