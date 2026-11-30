import Link from 'next/link';
import Image from 'next/image';
import { requireAdmin } from '@/lib/admin';
import { estilo } from '@/lib/admin-estilo';
import { formatPrice, agoraMs } from '@/lib/utils';
import { Aviso, BotaoExcluir } from '@/components/admin/ui';
import { alternarProduto, excluirProduto } from './actions';

interface Linha {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  promo_ends_at: string | null;
  is_featured: boolean;
  active: boolean;
  sales_paused: boolean | null;
  priority: number;
  category: { name: string } | null;
  images: { url: string; position: number }[];
  variants: { stock: number }[];
}

export default async function ProdutosAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; q?: string; filtro?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { ok, erro, q, filtro } = await searchParams;

  let consulta = supabase
    .from('products')
    .select(
      'id, name, slug, price, compare_at_price, promo_ends_at, is_featured, active, sales_paused, priority, category:categories(name), images:product_images(url, position), variants:product_variants(stock)',
    )
    .order('priority', { ascending: false })
    .order('created_at', { ascending: false });
  if (q) consulta = consulta.ilike('name', `%${q.replace(/[%_,()]/g, ' ').trim()}%`);
  if (filtro === 'promocao') consulta = consulta.not('compare_at_price', 'is', null);
  if (filtro === 'destaque') consulta = consulta.eq('is_featured', true);
  if (filtro === 'ocultos') consulta = consulta.eq('active', false);

  const { data } = await consulta;
  const produtos = (data ?? []) as unknown as Linha[];
  const volta = `/admin/produtos?${new URLSearchParams({ ...(filtro ? { filtro } : {}), ...(q ? { q } : {}) })}`;
  const agora = agoraMs();

  const filtros = [
    { valor: '', label: 'Todos' },
    { valor: 'destaque', label: 'Em destaque' },
    { valor: 'promocao', label: 'Em promoção' },
    { valor: 'ocultos', label: 'Ocultos' },
  ];

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ouro">Produtos</h1>
          <p className="mt-1 text-sm text-suave">A ordem desta lista é a mesma da loja: maior prioridade primeiro.</p>
        </div>
        <Link href="/admin/produtos/novo" className={estilo.botao}>
          + Novo produto
        </Link>
      </div>

      <div className="mt-5 space-y-2">
        {ok && <Aviso tipo="ok">{ok}</Aviso>}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {filtros.map((f) => (
            <Link
              key={f.valor}
              href={f.valor ? `/admin/produtos?filtro=${f.valor}` : '/admin/produtos'}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${
                (filtro ?? '') === f.valor
                  ? 'border-ouro bg-ouro text-fundo'
                  : 'border-borda text-texto hover:border-ouro'
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
        <form className="md:w-72">
          <input name="q" defaultValue={q ?? ''} placeholder="Buscar pelo nome" className={estilo.input} />
        </form>
      </div>

      <div className="mt-6 space-y-3">
        {produtos.length === 0 && (
          <div className={`${estilo.card} text-center text-suave`}>
            Nenhum produto encontrado.{' '}
            <Link href="/admin/produtos/novo" className="text-ouro hover:underline">
              Cadastrar o primeiro
            </Link>
          </div>
        )}

        {produtos.map((p) => {
          const foto = [...p.images].sort((a, b) => a.position - b.position)[0]?.url;
          const estoque = p.variants.reduce((s, v) => s + v.stock, 0);
          const promoVencida = p.promo_ends_at && new Date(p.promo_ends_at).getTime() < agora;
          const emPromo = p.compare_at_price !== null && !promoVencida;

          return (
            <div key={p.id} className={`${estilo.card} flex flex-col gap-4 p-4 sm:flex-row sm:items-center`}>
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <div className="relative h-20 w-16 flex-none overflow-hidden rounded-lg bg-elevado">
                  {foto && <Image src={foto} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="min-w-0">
                  <Link href={`/admin/produtos/${p.id}`} className="font-medium text-texto hover:text-ouro">
                    {p.name}
                  </Link>
                  <p className="text-sm text-suave">{p.category?.name ?? 'Sem categoria'}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-texto">
                      {formatPrice(emPromo ? Number(p.price) : Number(p.compare_at_price ?? p.price))}
                    </span>
                    {emPromo && (
                      <span className="text-suave line-through">{formatPrice(Number(p.compare_at_price))}</span>
                    )}
                    {emPromo && (
                      <span className="rounded bg-ouro px-1.5 py-0.5 text-xs font-semibold text-fundo">Promoção</span>
                    )}
                    {promoVencida && (
                      <span className="rounded bg-elevado px-1.5 py-0.5 text-xs text-suave">Promoção encerrada</span>
                    )}
                    {p.sales_paused && (
                      <span className="rounded bg-red-950/60 px-1.5 py-0.5 text-xs text-red-300">Vendas pausadas</span>
                    )}
                    {p.priority > 0 && (
                      <span className="rounded bg-elevado px-1.5 py-0.5 text-xs text-ouro">
                        Prioridade {p.priority}
                      </span>
                    )}
                    <span
                      className={`text-xs ${estoque === 0 ? 'text-red-400' : estoque <= 3 ? 'text-ouro' : 'text-suave'}`}
                    >
                      {estoque === 0 ? 'Esgotado' : `${estoque} em estoque`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <form action={alternarProduto}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="volta" value={volta} />
                  <input type="hidden" name="campo" value="is_featured" />
                  <input type="hidden" name="valor" value={String(!p.is_featured)} />
                  <button
                    className={`rounded-lg border px-3 py-2 text-sm ${p.is_featured ? 'border-ouro text-ouro' : 'border-borda text-suave hover:text-texto'}`}
                    title="Destaque na página inicial"
                  >
                    {p.is_featured ? '★ Destaque' : '☆ Destacar'}
                  </button>
                </form>
                <form action={alternarProduto}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="volta" value={volta} />
                  <input type="hidden" name="campo" value="active" />
                  <input type="hidden" name="valor" value={String(!p.active)} />
                  <button
                    className={`rounded-lg border px-3 py-2 text-sm ${p.active ? 'border-borda text-texto' : 'border-red-900 text-red-300'}`}
                  >
                    {p.active ? 'Visível' : 'Oculto'}
                  </button>
                </form>
                <form action={alternarProduto}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="volta" value={volta} />
                  <input type="hidden" name="campo" value="sales_paused" />
                  <input type="hidden" name="valor" value={String(!p.sales_paused)} />
                  <button
                    className={`rounded-lg border px-3 py-2 text-sm ${p.sales_paused ? 'border-red-900 text-red-300' : 'border-borda text-texto'}`}
                    title="Bloquear ou liberar a compra deste produto"
                  >
                    {p.sales_paused ? 'Liberar vendas' : 'Pausar vendas'}
                  </button>
                </form>
                <Link href={`/admin/produtos/${p.id}`} className={estilo.botaoSecundario}>
                  Editar
                </Link>
                <Link
                  href={`/produto/${p.slug}`}
                  target="_blank"
                  className="px-2 py-2 text-sm text-suave hover:text-ouro"
                >
                  Ver ↗
                </Link>
                <form action={excluirProduto}>
                  <input type="hidden" name="id" value={p.id} />
                  <BotaoExcluir mensagem={`Excluir "${p.name}" de vez? As fotos também serão apagadas.`} />
                </form>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
