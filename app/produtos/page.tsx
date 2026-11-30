import type { Metadata } from 'next';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import { IconeBusca } from '@/components/icones';
import { getCategorias, getProdutos, type Ordem } from '@/lib/catalogo';

export const metadata: Metadata = { title: 'Produtos' };

type Params = { categoria?: string; busca?: string; promocao?: string; ordem?: string };

const ORDENS: { valor: Ordem; label: string }[] = [
  { valor: 'relevancia', label: 'Destaques' },
  { valor: 'recentes', label: 'Mais recentes' },
  { valor: 'menor-preco', label: 'Menor preço' },
  { valor: 'maior-preco', label: 'Maior preço' },
];

// monta o link mantendo os filtros atuais e trocando só o que mudou
function url(atual: Params, muda: Partial<Params>) {
  const p = new URLSearchParams();
  const tudo = { ...atual, ...muda };
  for (const [k, v] of Object.entries(tudo)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `/produtos?${s}` : '/produtos';
}

export default async function ProdutosPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const ordem = (ORDENS.find((o) => o.valor === sp.ordem)?.valor ?? 'relevancia') as Ordem;
  const promocao = sp.promocao === '1';

  const [categorias, produtos] = await Promise.all([
    getCategorias(),
    getProdutos({ categoria: sp.categoria, busca: sp.busca, promocao, ordem }),
  ]);

  const categoriaAtual = categorias.find((c) => c.slug === sp.categoria);
  const titulo = promocao
    ? 'Promoções'
    : (categoriaAtual?.name ?? (sp.busca ? `Busca: “${sp.busca}”` : 'Todos os produtos'));

  const chip = (ativo: boolean) =>
    `flex-none rounded-full border px-4 py-2 text-sm transition-colors ${
      ativo
        ? 'border-ouro bg-ouro text-fundo'
        : 'border-borda bg-superficie text-texto hover:border-ouro hover:text-ouro'
    }`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl text-texto md:text-4xl">{titulo}</h1>
          <p className="mt-1 text-sm text-suave">
            {produtos.length} {produtos.length === 1 ? 'produto' : 'produtos'}
          </p>
        </div>

        <form action="/produtos" className="relative w-full md:w-80">
          {sp.categoria && <input type="hidden" name="categoria" value={sp.categoria} />}
          <IconeBusca className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-suave" />
          <input
            name="busca"
            type="search"
            defaultValue={sp.busca ?? ''}
            placeholder="Buscar produto"
            aria-label="Buscar produto"
            className="w-full rounded-full border border-borda bg-superficie py-2.5 pl-10 pr-4 text-base text-texto placeholder:text-suave/70 focus:border-ouro focus:outline-none md:text-sm"
          />
        </form>
      </div>

      <div className="sem-barra -mx-4 mt-7 flex gap-2 overflow-x-auto px-4">
        <Link
          href={url(sp, { categoria: undefined, promocao: undefined })}
          className={chip(!sp.categoria && !promocao)}
        >
          Todos
        </Link>
        {categorias.map((c) => (
          <Link
            key={c.id}
            href={url(sp, { categoria: c.slug, promocao: undefined })}
            className={chip(sp.categoria === c.slug)}
          >
            {c.name}
          </Link>
        ))}
        <Link href={url(sp, { categoria: undefined, promocao: promocao ? undefined : '1' })} className={chip(promocao)}>
          Promoções
        </Link>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="text-suave">Ordenar:</span>
        {ORDENS.map((o) => (
          <Link
            key={o.valor}
            href={url(sp, { ordem: o.valor === 'relevancia' ? undefined : o.valor })}
            className={o.valor === ordem ? 'text-ouro' : 'text-suave hover:text-texto'}
            aria-current={o.valor === ordem ? 'true' : undefined}
          >
            {o.label}
          </Link>
        ))}
      </div>

      {produtos.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-display text-xl text-texto">Nenhum produto encontrado</p>
          <Link href="/produtos" className="mt-3 inline-block text-sm text-ouro hover:underline">
            Ver todos os produtos
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {produtos.map((p, i) => (
            <ProductCard key={p.id} product={p} prioridade={i < 4} />
          ))}
        </div>
      )}
    </div>
  );
}
