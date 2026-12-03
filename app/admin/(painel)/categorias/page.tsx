import { requireAdmin } from '@/lib/admin';
import { estilo } from '@/lib/admin-estilo';
import { Aviso, BotaoExcluir, BotaoSalvar } from '@/components/admin/ui';
import { criarCategoria, excluirCategoria, salvarCategoria } from './actions';

export default async function CategoriasPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { ok, erro } = await searchParams;

  const [{ data: categorias }, { data: produtos }] = await Promise.all([
    supabase.from('categories').select('id, name, slug, description, position, active').order('position').order('name'),
    supabase.from('products').select('category_id'),
  ]);

  const qtd = new Map<string, number>();
  (produtos ?? []).forEach((p: { category_id: string | null }) => {
    if (p.category_id) qtd.set(p.category_id, (qtd.get(p.category_id) ?? 0) + 1);
  });

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl text-ouro">Categorias</h1>
      <p className="mt-1 text-sm text-suave">
        Aparecem no menu da loja na ordem do número &quot;Ordem&quot; (menor primeiro).
      </p>

      <div className="mt-5 space-y-2">
        {ok && <Aviso tipo="ok">{ok}</Aviso>}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
      </div>

      <form action={criarCategoria} className={`${estilo.card} mt-6 flex flex-col gap-3 sm:flex-row sm:items-end`}>
        <label className="flex-1">
          <span className={estilo.label}>Nova categoria</span>
          <input name="nome" required placeholder="Ex.: Conjuntos, Bonés, Tênis" className={estilo.input} />
        </label>
        <BotaoSalvar>Adicionar</BotaoSalvar>
      </form>

      <div className="mt-6 space-y-3">
        {(categorias ?? []).length === 0 && <p className="text-suave">Nenhuma categoria ainda.</p>}
        {(categorias ?? []).map((c) => {
          const n = qtd.get(c.id) ?? 0;
          return (
            <div key={c.id} className={`${estilo.card} flex flex-col gap-3 md:flex-row md:items-end`}>
              <form
                action={salvarCategoria}
                className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
              >
                <input type="hidden" name="id" value={c.id} />
                <label className="flex-1">
                  <span className={estilo.label}>
                    Nome · {n} {n === 1 ? 'produto' : 'produtos'}
                  </span>
                  <input name="nome" defaultValue={c.name} required className={estilo.input} />
                </label>
                <label className="flex-1">
                  <span className={estilo.label}>Descrição curta (aparece no link da bio)</span>
                  <input
                    name="descricao"
                    defaultValue={c.description ?? ''}
                    maxLength={80}
                    placeholder="Ex.: Clássicos e esportivos"
                    className={estilo.input}
                  />
                </label>
                <label className="w-24">
                  <span className={estilo.label}>Ordem</span>
                  <input name="posicao" type="number" defaultValue={c.position} className={estilo.input} />
                </label>
                <label className="flex h-11 items-center gap-2 text-sm text-texto">
                  <input name="ativa" type="checkbox" defaultChecked={c.active} className="h-4 w-4 accent-[#d4af5a]" />
                  Visível
                </label>
                <BotaoSalvar className={estilo.botaoSecundario} />
              </form>
              <form action={excluirCategoria}>
                <input type="hidden" name="id" value={c.id} />
                <BotaoExcluir
                  mensagem={
                    n > 0
                      ? `Excluir "${c.name}"? Os ${n} produtos dela NÃO serão apagados, mas ficarão sem categoria.`
                      : `Excluir a categoria "${c.name}"?`
                  }
                />
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
