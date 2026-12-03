import Link from 'next/link';
import Image from 'next/image';
import { checarBanco, requireAdmin } from '@/lib/admin';
import MenuAdmin from '@/components/admin/MenuAdmin';
import { temChaveSecreta } from '@/lib/supabase/admin';
import { mpHabilitado } from '@/lib/pagamento/mercadopago';
import { logout } from '../actions';
import { getLoja } from '@/lib/catalogo';
import { logoDa } from '@/lib/loja';

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  const [banco, loja] = await Promise.all([checarBanco(), getLoja()]);

  // Configurações que faltam para a loja vender online (só os nomes, nunca os valores)
  const faltando = [
    !temChaveSecreta() && 'SUPABASE_SECRET_KEY (registrar pedidos)',
    !mpHabilitado() && 'MP_ACCESS_TOKEN (pagamento online)',
    !process.env.MP_WEBHOOK_SECRET && 'MP_WEBHOOK_SECRET (confirmação automática do pagamento)',
    (!process.env.RESEND_API_KEY || !process.env.AVISO_EMAIL) && 'RESEND_API_KEY e AVISO_EMAIL (aviso de pedido novo por e-mail)',
  ].filter(Boolean) as string[];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-borda bg-superficie md:sticky md:top-0 md:h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-5 md:block">
          <Link href="/admin" className="flex items-center gap-2 text-lg font-semibold text-ouro">
            <Image src={logoDa(loja)} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
            {loja.nome}
          </Link>
          <p className="hidden text-xs text-suave md:mt-1 md:block">Painel administrativo</p>
        </div>

        <MenuAdmin />

        <div className="hidden border-t border-borda px-5 py-4 md:mt-6 md:block">
          <p className="truncate text-xs text-suave" title={user.email ?? ''}>
            {user.email}
          </p>
          <div className="mt-3 flex gap-3 text-sm">
            <Link href="/loja" target="_blank" className="text-ouro hover:underline">
              Ver loja ↗
            </Link>
            <form action={logout}>
              <button type="submit" className="text-suave hover:text-texto">
                Sair
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-8 md:px-10">
        {!banco.ok && (
          <div role="alert" className="mb-6 rounded-xl border border-red-900/60 bg-red-950/40 p-4 text-sm text-red-100">
            <p className="font-medium">Banco de dados desatualizado</p>
            <p className="mt-1 text-red-200/90">
              O site foi atualizado e o banco precisa acompanhar. Até lá, salvar produtos pode dar erro. Para resolver:
              no Supabase, abra <b>SQL Editor → New query</b>, cole o arquivo <b>supabase/schema.sql</b> inteiro e
              clique em <b>Run</b>. É seguro: não apaga nenhum dado.
            </p>
          </div>
        )}
        {faltando.length > 0 && (
          <div className="mb-6 rounded-xl border border-amber-900/60 bg-amber-950/30 p-4 text-sm text-amber-100">
            <p className="font-medium">Configuração da loja online incompleta</p>
            <p className="mt-1 text-amber-200/90">
              Falta cadastrar na Vercel (Settings → Environment Variables) e no .env.local: {faltando.join(' · ')}.
              Enquanto isso, a loja funciona como vitrine e os pedidos seguem pelo WhatsApp.
            </p>
          </div>
        )}
        {children}
      </main>

      <form action={logout} className="border-t border-borda px-5 py-4 md:hidden">
        <button type="submit" className="text-sm text-suave">
          Sair ({user.email})
        </button>
      </form>
    </div>
  );
}
