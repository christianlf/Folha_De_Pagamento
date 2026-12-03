import Image from 'next/image';
import { login } from '../actions';
import { getLoja } from '@/lib/catalogo';
import { logoDa } from '@/lib/loja';

const MENSAGENS: Record<string, string> = {
  campos: 'Preencha o e-mail e a senha.',
  credenciais: 'E-mail ou senha incorretos.',
  'sem-permissao': 'Esta conta não tem acesso ao painel.',
  link: 'Este link de redefinição expirou ou já foi usado. Peça um novo ao suporte.',
  configuracao: 'O site ainda não está configurado para redefinir senhas. Avise o suporte.',
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const [{ erro }, loja] = await Promise.all([searchParams, getLoja()]);
  const mensagem = erro ? (MENSAGENS[erro] ?? 'Não foi possível entrar. Tente de novo.') : null;

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Image
            src={logoDa(loja)}
            alt={loja.nome}
            width={96}
            height={96}
            priority
            className="mx-auto mb-4 h-24 w-24 object-contain"
          />
          <h1 className="text-2xl font-semibold text-ouro">{loja.nome}</h1>
          <p className="mt-1 text-sm text-suave">Painel administrativo</p>
        </div>

        <form action={login} className="space-y-4 rounded-2xl border border-borda bg-superficie p-6">
          {mensagem && (
            <p
              role="alert"
              className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200"
            >
              {mensagem}
            </p>
          )}

          <label className="block">
            <span className="mb-1 block text-sm text-suave">E-mail</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full rounded-lg border border-borda bg-fundo px-3 py-2.5 text-base outline-none focus:border-ouro"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm text-suave">Senha</span>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-borda bg-fundo px-3 py-2.5 text-base outline-none focus:border-ouro"
            />
          </label>

          <button type="submit" className="botao-ouro w-full rounded-lg py-3 font-medium">
            Entrar
          </button>
        </form>
      </div>
    </div>
  );
}
