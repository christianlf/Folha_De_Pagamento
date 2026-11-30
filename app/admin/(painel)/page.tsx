import Link from 'next/link';
import { agoraMs } from '@/lib/utils';
import { requireAdmin } from '@/lib/admin';
import { estilo } from '@/lib/admin-estilo';

interface ProdutoResumo {
  id: string;
  name: string;
  active: boolean;
  compare_at_price: number | null;
  promo_ends_at: string | null;
  variants: { size: string; stock: number }[];
}

export default async function PainelPage() {
  const { supabase } = await requireAdmin();

  const [{ data, error }, { data: banners }, { count: aPreparar }, { count: aguardando }] = await Promise.all([
    supabase
      .from('products')
      .select('id, name, active, compare_at_price, promo_ends_at, variants:product_variants(size, stock)')
      .order('name'),
    supabase.from('banners').select('active, starts_at, ends_at'),
    supabase.from('orders').select('id', { count: 'exact', head: true }).in('status', ['pago', 'em_analise']),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'aguardando_pagamento'),
  ]);

  const produtos = (data ?? []) as unknown as ProdutoResumo[];
  const agora = agoraMs();
  const tresDias = 3 * 24 * 60 * 60 * 1000;

  const visiveis = produtos.filter((p) => p.active);
  const emPromo = visiveis.filter(
    (p) => p.compare_at_price !== null && (!p.promo_ends_at || new Date(p.promo_ends_at).getTime() > agora),
  );
  const esgotados = visiveis.filter((p) => p.variants.length > 0 && p.variants.every((v) => v.stock <= 0));
  const estoqueBaixo = visiveis.filter(
    (p) => !esgotados.includes(p) && p.variants.some((v) => v.stock > 0 && v.stock <= 3),
  );
  const promoAcabando = emPromo.filter(
    (p) => p.promo_ends_at && new Date(p.promo_ends_at).getTime() - agora < tresDias,
  );
  const bannersNoAr = (banners ?? []).filter(
    (b: { active: boolean; starts_at: string | null; ends_at: string | null }) =>
      b.active &&
      (!b.starts_at || new Date(b.starts_at).getTime() <= agora) &&
      (!b.ends_at || new Date(b.ends_at).getTime() > agora),
  ).length;

  const cards = [
    {
      label: 'Pedidos para enviar',
      valor: aPreparar ?? 0,
      link: '/admin/pedidos?filtro=pago',
      alerta: (aPreparar ?? 0) > 0,
    },
    { label: 'Aguardando pagamento', valor: aguardando ?? 0, link: '/admin/pedidos?filtro=aguardando_pagamento' },
    { label: 'Produtos na loja', valor: visiveis.length, link: '/admin/produtos' },
    { label: 'Em promoção', valor: emPromo.length, link: '/admin/produtos?filtro=promocao' },
    { label: 'Esgotados', valor: esgotados.length, link: '/admin/produtos', alerta: esgotados.length > 0 },
    { label: 'Banners no ar', valor: bannersNoAr, link: '/admin/banners' },
  ];

  const atencao = [
    ...esgotados.map((p) => ({ id: p.id, nome: p.name, motivo: 'Esgotado em todos os tamanhos' })),
    ...estoqueBaixo.map((p) => ({
      id: p.id,
      nome: p.name,
      motivo: `Estoque baixo: ${p.variants
        .filter((v) => v.stock > 0 && v.stock <= 3)
        .map((v) => `${v.size} (${v.stock})`)
        .join(', ')}`,
    })),
    ...promoAcabando.map((p) => ({
      id: p.id,
      nome: p.name,
      motivo: `Promoção termina em ${new Date(p.promo_ends_at!).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`,
    })),
  ];

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl text-ouro">Visão geral</h1>

      {error && (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-red-950/50 px-3 py-1 text-sm text-red-300">
          <span className="h-2 w-2 rounded-full bg-red-400" />
          Não foi possível ler o banco de dados
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.link}
            className={`rounded-xl border bg-superficie p-5 transition-colors hover:border-ouro ${
              c.alerta ? 'border-red-900/70' : 'border-borda'
            }`}
          >
            <p className="text-sm text-suave">{c.label}</p>
            <p className={`mt-2 text-3xl font-semibold tabular-nums ${c.alerta ? 'text-red-300' : 'text-texto'}`}>
              {c.valor}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin/produtos/novo" className={estilo.botao}>
          + Novo produto
        </Link>
        <Link href="/admin/pedidos" className={estilo.botaoSecundario}>
          Pedidos
        </Link>
        <Link href="/admin/banners" className={estilo.botaoSecundario}>
          Banners do carrossel
        </Link>
        <Link href="/admin/categorias" className={estilo.botaoSecundario}>
          Categorias
        </Link>
        <Link href="/loja" target="_blank" className={estilo.botaoSecundario}>
          Ver loja ↗
        </Link>
      </div>

      <section className={`${estilo.card} mt-8`}>
        <h2 className="font-display text-lg text-texto">Precisa de atenção</h2>
        {atencao.length === 0 ? (
          <p className="mt-2 text-sm text-suave">
            Tudo certo: nenhum produto esgotado, com estoque baixo ou com promoção acabando.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-borda">
            {atencao.map((a, i) => (
              <li key={`${a.id}-${i}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span>
                  <span className="text-texto">{a.nome}</span> <span className="text-suave">— {a.motivo}</span>
                </span>
                <Link href={`/admin/produtos/${a.id}`} className="text-ouro hover:underline">
                  Editar
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${estilo.card} mt-6 text-sm leading-relaxed text-suave`}>
        <h2 className="font-display text-lg text-texto">Como usar</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li>
            <b className="text-texto">Lançamento:</b> cadastre o produto com prioridade alta (ex.: 10), marque Destaque
            e crie um banner de produto apontando para ele.
          </li>
          <li>
            <b className="text-texto">Promoção:</b> no produto, marque &quot;Colocar em promoção&quot;, informe o preço
            promocional e a data final. O selo de desconto aparece sozinho e some quando a data passa.
          </li>
          <li>
            <b className="text-texto">Data especial</b> (Dia dos Pais, Black Friday): crie o banner com data de início e
            de fim. Ele entra e sai do ar sozinho.
          </li>
          <li>
            <b className="text-texto">Acabou o produto:</b> zere o estoque ou use &quot;Pausar vendas&quot;. Para
            esconder sem apagar, desmarque &quot;Visível&quot;.
          </li>
        </ul>
      </section>
    </div>
  );
}
