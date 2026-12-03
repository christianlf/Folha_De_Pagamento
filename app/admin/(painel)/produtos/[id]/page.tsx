import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import ProdutoForm, { type ProdutoInicial } from '@/components/admin/ProdutoForm';

interface Linha {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  price: number | string;
  compare_at_price: number | string | null;
  promo_ends_at: string | null;
  is_featured: boolean;
  is_new: boolean;
  active: boolean;
  sales_paused: boolean | null;
  priority: number;
  images: { url: string; alt: string | null; position: number }[];
  variants: { id: string; size: string; color: string; color_hex: string | null; stock: number }[];
}

export default async function EditarProdutoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data }, { data: categorias }] = await Promise.all([
    supabase
      .from('products')
      .select(
        'id, name, slug, description, category_id, price, compare_at_price, promo_ends_at, is_featured, is_new, active, sales_paused, priority, images:product_images(url, alt, position), variants:product_variants(id, size, color, color_hex, stock)',
      )
      .eq('id', id)
      .maybeSingle(),
    supabase.from('categories').select('id, name').order('position').order('name'),
  ]);
  if (!data) notFound();
  const p = data as unknown as Linha;

  // No banco: price = valor cobrado; compare_at_price = preço normal quando há promoção
  const emPromo = p.compare_at_price !== null;
  const inicial: ProdutoInicial = {
    id: p.id,
    nome: p.name,
    descricao: p.description ?? '',
    categoriaId: p.category_id,
    preco: Number(emPromo ? p.compare_at_price : p.price),
    precoPromocional: emPromo ? Number(p.price) : null,
    promoAte: p.promo_ends_at
      ? new Date(p.promo_ends_at).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) // AAAA-MM-DD
      : null,
    destaque: p.is_featured,
    novo: p.is_new,
    ativo: p.active,
    vendasPausadas: p.sales_paused ?? false,
    prioridade: p.priority ?? 0,
    fotos: [...p.images].sort((a, b) => a.position - b.position).map((f) => ({ url: f.url, alt: f.alt ?? undefined })),
    variacoes: p.variants.map((v) => ({
      id: v.id,
      tamanho: v.size,
      cor: v.color,
      corHex: v.color_hex,
      estoque: v.stock,
    })),
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between">
        <Link href="/admin/produtos" className="text-sm text-suave hover:text-ouro">
          ← Produtos
        </Link>
        <Link href={`/produto/${p.slug}`} target="_blank" className="text-sm text-suave hover:text-ouro">
          Ver na loja ↗
        </Link>
      </div>
      <h1 className="mb-6 mt-2 font-display text-3xl text-ouro">Editar produto</h1>
      <ProdutoForm categorias={categorias ?? []} inicial={inicial} />
    </div>
  );
}
