import { podeEditarMarca, requireAdmin } from '@/lib/admin';
import { paraLoja } from '@/lib/catalogo';
import { LOJA_PADRAO, type Loja } from '@/lib/loja';
import ConfigForm from '@/components/admin/ConfigForm';

export const metadata = { title: 'Configurações da loja' };
export const dynamic = 'force-dynamic';

export default async function ConfiguracoesPage() {
  const { supabase, user } = await requireAdmin();
  // Lê direto do banco (sem cache) para o formulário mostrar sempre o valor atual
  const { data } = await supabase.from('loja_config').select('*').eq('id', 1).maybeSingle();
  const loja: Loja = data ? paraLoja(data as Parameters<typeof paraLoja>[0]) : LOJA_PADRAO;

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl text-ouro">Configurações da loja</h1>
      <p className="mt-1 text-sm text-suave">
        Nome, logo, contato, endereço e frete. O que você salvar aqui aparece no site na hora.
      </p>
      {!data && (
        <p className="mt-4 rounded-lg border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-sm text-amber-100">
          O banco ainda não tem a tabela de configurações. Rode o arquivo supabase/schema.sql no Supabase (SQL Editor)
          antes de salvar.
        </p>
      )}
      <ConfigForm inicial={loja} podeMarca={podeEditarMarca(user)} />
    </div>
  );
}
