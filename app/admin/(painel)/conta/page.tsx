import { requireAdmin, podeTrocarSenha } from '@/lib/admin';
import { estilo } from '@/lib/admin-estilo';
import FormSenha from '../../FormSenha';

export const metadata = { title: 'Minha conta' };

export default async function ContaPage() {
  const { user } = await requireAdmin();
  const pode = podeTrocarSenha(user);

  return (
    <div className="max-w-md">
      <h1 className="font-display text-3xl text-ouro">Minha conta</h1>
      <p className="mt-1 text-sm text-suave">{user.email}</p>

      <section className={`${estilo.card} mt-6`}>
        <h2 className="mb-4 font-display text-lg text-texto">Trocar senha</h2>
        {pode ? (
          <FormSenha modo="conta" />
        ) : (
          <p className="text-sm text-suave">
            A troca de senha pelo painel está desativada para esta conta. Se precisar de uma senha nova, fale com o
            suporte do site.
          </p>
        )}
      </section>
    </div>
  );
}
