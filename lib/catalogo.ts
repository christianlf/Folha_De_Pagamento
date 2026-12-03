import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { Category, Product } from '@/types';
import { supabaseEnv } from '@/lib/supabase/env';
import { precoAtual } from '@/lib/pedido/regras';
import { LOJA_PADRAO, type Loja } from '@/lib/loja';

// Leitura PÚBLICA do catálogo (vitrine). Não usa login nem cookies, por isso
// as páginas podem ficar em cache e abrir rápido. Quem decide o que aparece
// são as regras de segurança do banco: só produtos/categorias/banners ativos.
//
// Cache de dados: cada consulta ao Supabase fica guardada na Vercel por até
// 60 s (etiqueta "catalogo"). Assim o cabeçalho (categorias), a busca e as
// páginas de produto não vão ao banco a cada visita. Quando o dono altera algo
// no painel, atualizarLoja() apaga essa etiqueta e a loja mostra na hora.
export const TAG_CATALOGO = 'catalogo';
const fetchComCache: typeof fetch = (input, init) =>
  fetch(input, { ...init, next: { revalidate: 60, tags: [TAG_CATALOGO] } });

const { url, key } = supabaseEnv();
const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: fetchComCache },
});

export interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  buttonText: string | null;
  buttonLink: string | null;
}

/* ---------- formato das linhas que vêm do banco ---------- */

interface CategoriaRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  position: number;
}

interface ProdutoRow {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number | string;
  compare_at_price: number | string | null;
  promo_ends_at: string | null;
  is_featured: boolean;
  is_new: boolean;
  priority?: number | null;
  sales_paused?: boolean | null;
  created_at: string;
  category: CategoriaRow | null;
  images: { id: string; url: string; alt: string | null; position: number }[];
  variants: { id: string; size: string; color: string; color_hex: string | null; stock: number; sku: string | null }[];
}

// Colunas que entraram depois. Se o banco ainda não tiver rodado o
// schema.sql atualizado, a loja busca sem elas em vez de sumir com tudo.
const CAMPOS_NOVOS = 'priority, sales_paused,';

// Listas (cards) não usam a descrição: buscar sem ela deixa a resposta menor.
const camposProduto = (comNovos: boolean, comDescricao = true) => `
  id, name, slug, ${comDescricao ? 'description,' : ''} price, compare_at_price, promo_ends_at,
  is_featured, is_new, ${comNovos ? CAMPOS_NOVOS : ''} created_at,
  category:categories ( id, name, slug, description, image_url, position ),
  images:product_images ( id, url, alt, position ),
  variants:product_variants ( id, size, color, color_hex, stock, sku )
`;

// 42703 = coluna não existe no banco; PGRST204 = coluna não está no cache da API
const faltaColuna = (e: { code?: string } | null) => e?.code === '42703' || e?.code === 'PGRST204';

const SEM_CATEGORIA: Category = { id: '', name: 'Geral', slug: '', order: 0 };

function paraCategoria(c: CategoriaRow): Category {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? undefined,
    image: c.image_url ?? undefined,
    order: c.position,
  };
}

// Preço e promoção seguem as mesmas regras do pedido (lib/pedido/regras.ts)
function paraProduto(p: ProdutoRow): Product {
  const { preco: price, precoDe: compareAt } = precoAtual(p);

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description ?? '',
    price,
    compareAtPrice: compareAt,
    promoEndsAt: compareAt !== undefined && p.promo_ends_at ? p.promo_ends_at : undefined,
    priority: p.priority ?? 0,
    salesPaused: p.sales_paused ?? false,
    category: p.category ? paraCategoria(p.category) : SEM_CATEGORIA,
    images: [...(p.images ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ id: i.id, url: i.url, alt: i.alt ?? undefined, order: i.position })),
    variants: (p.variants ?? []).map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      colorHex: v.color_hex ?? undefined,
      stock: v.stock,
      sku: v.sku ?? v.id,
    })),
    isFeatured: p.is_featured,
    isNew: p.is_new,
    createdAt: p.created_at,
  };
}

/* ---------- consultas usadas pelas páginas ---------- */

export const getCategorias = cache(async (): Promise<Category[]> => {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, image_url, position')
    .order('position')
    .order('name');
  if (error) {
    console.error('Erro ao buscar categorias:', error.message);
    return [];
  }
  return (data as CategoriaRow[]).map(paraCategoria);
});

// relevancia = primeiro os de maior prioridade (definida no painel), depois os mais novos
export type Ordem = 'relevancia' | 'recentes' | 'menor-preco' | 'maior-preco';

export interface FiltroProdutos {
  categoria?: string; // slug
  busca?: string;
  promocao?: boolean;
  destaques?: boolean;
  ordem?: Ordem;
  limite?: number;
}

export const getProdutos = cache(async (f: FiltroProdutos = {}): Promise<Product[]> => {
  let categoriaId: string | undefined;
  if (f.categoria) {
    categoriaId = (await getCategorias()).find((c) => c.slug === f.categoria)?.id;
    if (!categoriaId) return [];
  }
  const termo = f.busca
    ?.replace(/[%_,()*]/g, ' ')
    .trim()
    .slice(0, 60);

  const consultar = (comNovos: boolean) => {
    let q = supabase.from('products').select(camposProduto(comNovos, false));
    if (categoriaId) q = q.eq('category_id', categoriaId);
    if (termo) q = q.ilike('name', `%${termo}%`);
    if (f.promocao) q = q.not('compare_at_price', 'is', null);
    if (f.destaques) q = q.eq('is_featured', true);

    if (f.ordem === 'menor-preco') q = q.order('price', { ascending: true });
    else if (f.ordem === 'maior-preco') q = q.order('price', { ascending: false });
    else if (f.ordem === 'recentes' || !comNovos) q = q.order('created_at', { ascending: false });
    else q = q.order('priority', { ascending: false }).order('created_at', { ascending: false });

    // promoções: o limite é aplicado depois de tirar as vencidas
    if (f.limite && !f.promocao) q = q.limit(f.limite);
    return q;
  };

  let { data, error } = await consultar(true);
  if (faltaColuna(error)) {
    console.warn('Banco desatualizado: rode o supabase/schema.sql. Mostrando produtos sem prioridade.');
    ({ data, error } = await consultar(false));
  }
  if (error) {
    console.error('Erro ao buscar produtos:', error.message);
    return [];
  }

  let produtos = (data as unknown as ProdutoRow[]).map(paraProduto);
  if (f.promocao) produtos = produtos.filter((p) => p.compareAtPrice !== undefined);
  if (f.limite) produtos = produtos.slice(0, f.limite);
  return produtos;
});

export const getProduto = cache(async (slug: string): Promise<Product | null> => {
  const consultar = (comNovos: boolean) =>
    supabase.from('products').select(camposProduto(comNovos)).eq('slug', slug).maybeSingle();

  let { data, error } = await consultar(true);
  if (faltaColuna(error)) ({ data, error } = await consultar(false));
  if (error) {
    console.error('Erro ao buscar produto:', error.message);
    return null;
  }
  return data ? paraProduto(data as unknown as ProdutoRow) : null;
});

// Endereços dos produtos mais importantes, para a Vercel já montar essas
// páginas no deploy (os demais são montados na primeira visita e guardados).
export async function getSlugsProdutos(limite = 100): Promise<string[]> {
  const { data, error } = await supabase
    .from('products')
    .select('slug')
    .order('created_at', { ascending: false })
    .limit(limite);
  if (error) return [];
  return (data as { slug: string }[]).map((p) => p.slug);
}

const slugDoLink = (link: string | null) => link?.match(/^\/produto\/([^/?#]+)/)?.[1];

export const getBanners = cache(async (): Promise<Banner[]> => {
  const { data, error } = await supabase
    .from('banners')
    .select('id, title, subtitle, image_url, button_text, button_link')
    .order('position');
  if (error) {
    console.error('Erro ao buscar banners:', error.message);
    return [];
  }
  const banners = (
    data as {
      id: string;
      title: string;
      subtitle: string | null;
      image_url: string;
      button_text: string | null;
      button_link: string | null;
    }[]
  ).map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    imageUrl: b.image_url,
    buttonText: b.button_text,
    buttonLink: b.button_link,
  }));

  // Banner que leva para um produto some sozinho se o produto acabar,
  // estiver com vendas pausadas ou for escondido.
  const slugs = banners.map((b) => slugDoLink(b.buttonLink)).filter((s): s is string => !!s);
  if (slugs.length === 0) return banners;

  const consultar = (comNovos: boolean) =>
    supabase
      .from('products')
      .select(`slug, ${comNovos ? 'sales_paused,' : ''} variants:product_variants(stock)`)
      .in('slug', slugs);
  let { data: prods, error: erroProd } = await consultar(true);
  if (faltaColuna(erroProd)) ({ data: prods, error: erroProd } = await consultar(false));
  if (erroProd) return banners; // na dúvida, mostra os banners

  const disponivel = new Set(
    ((prods ?? []) as unknown as { slug: string; sales_paused?: boolean | null; variants: { stock: number }[] }[])
      .filter((p) => !p.sales_paused && (p.variants.length === 0 || p.variants.some((v) => v.stock > 0)))
      .map((p) => p.slug),
  );
  return banners.filter((b) => {
    const slug = slugDoLink(b.buttonLink);
    return !slug || disponivel.has(slug);
  });
});

/* ---------- configurações da loja (nome, contato, frete, logo) ---------- */

interface ConfigRow {
  nome: string;
  slogan: string;
  chamada: string;
  chamada_destaque: string;
  cidade: string;
  whatsapp: string;
  instagram: string;
  email: string;
  endereco: string;
  maps: string;
  horario: string;
  pagamento: string;
  mensagem: string;
  razao_social: string;
  cnpj: string;
  logo_url: string;
  cor_destaque: string;
  frete_regiao: number | string;
  frete_regiao_cep_inicio: string;
  frete_regiao_cep_fim: string;
  frete_estado: number | string;
  frete_estado_cep_inicio: string;
  frete_estado_cep_fim: string;
  frete_outros: number | string;
  frete_gratis_acima: number | string;
}

export function paraLoja(c: ConfigRow): Loja {
  return {
    nome: c.nome,
    slogan: c.slogan,
    chamada: c.chamada ?? '',
    chamadaDestaque: c.chamada_destaque ?? '',
    cidade: c.cidade,
    whatsapp: c.whatsapp,
    instagram: c.instagram,
    email: c.email,
    endereco: c.endereco,
    maps: c.maps,
    horario: c.horario,
    pagamento: c.pagamento,
    mensagem: c.mensagem || LOJA_PADRAO.mensagem,
    razaoSocial: c.razao_social,
    cnpj: c.cnpj,
    logoUrl: c.logo_url,
    corDestaque: c.cor_destaque,
    frete: {
      regiao: Number(c.frete_regiao),
      regiaoCepInicio: c.frete_regiao_cep_inicio,
      regiaoCepFim: c.frete_regiao_cep_fim,
      estado: Number(c.frete_estado),
      estadoCepInicio: c.frete_estado_cep_inicio,
      estadoCepFim: c.frete_estado_cep_fim,
      outros: Number(c.frete_outros),
      gratisAcima: Number(c.frete_gratis_acima),
    },
  };
}

// Lida uma vez por requisição (cache do React) e guardada 60 s (cache de dados).
// Se o banco ainda não tiver a tabela, usa os valores padrão em vez de quebrar.
export const getLoja = cache(async (): Promise<Loja> => {
  const { data, error } = await supabase.from('loja_config').select('*').eq('id', 1).maybeSingle();
  if (error || !data) {
    if (error) console.error('Erro ao ler as configurações da loja:', error.message);
    return LOJA_PADRAO;
  }
  return paraLoja(data as ConfigRow);
});
