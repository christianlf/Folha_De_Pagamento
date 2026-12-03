import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import ProdutoDetalhe from './ProdutoDetalhe';
import { getLoja, getProduto, getProdutos, getSlugsProdutos } from '@/lib/catalogo';
import { logoDa } from '@/lib/loja';
import { siteUrl } from '@/lib/site';

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

// Páginas de produto prontas já no deploy (servidas direto da CDN, sem montar
// na hora). Produto novo funciona igual: é montado na primeira visita.
export async function generateStaticParams() {
  return (await getSlugsProdutos()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [produto, loja] = await Promise.all([getProduto(slug), getLoja()]);
  if (!produto) return { title: 'Produto não encontrado' };
  return {
    title: produto.name,
    description: produto.description.slice(0, 160),
    openGraph: { images: produto.images[0] ? [produto.images[0].url] : [logoDa(loja)] },
  };
}

export default async function ProdutoPage({ params }: Props) {
  const { slug } = await params;
  const produto = await getProduto(slug);
  if (!produto) notFound();

  // Dados estruturados: ajudam o Google a mostrar preço e disponibilidade
  const disponivel = !produto.salesPaused && produto.variants.some((v) => v.stock > 0);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: produto.name,
    description: produto.description || undefined,
    image: produto.images.map((i) => i.url),
    category: produto.category.id ? produto.category.name : undefined,
    offers: {
      '@type': 'Offer',
      url: `${siteUrl()}/produto/${produto.slug}`,
      priceCurrency: 'BRL',
      price: produto.price.toFixed(2),
      availability: disponivel ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      ...(produto.promoEndsAt ? { priceValidUntil: produto.promoEndsAt.slice(0, 10) } : {}),
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-sm text-suave" aria-label="Você está em">
        <Link href="/loja" className="hover:text-texto">
          Loja
        </Link>
        <span>/</span>
        {produto.category.id && (
          <>
            <Link href={`/produtos?categoria=${produto.category.slug}`} className="hover:text-texto">
              {produto.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-texto">{produto.name}</span>
      </nav>

      <ProdutoDetalhe produto={produto} />

      {/* Os relacionados chegam depois, sem atrasar o produto principal */}
      {produto.category.id && (
        <Suspense fallback={null}>
          <Relacionados categoria={produto.category.slug} produtoId={produto.id} />
        </Suspense>
      )}
    </div>
  );
}

async function Relacionados({ categoria, produtoId }: { categoria: string; produtoId: string }) {
  const relacionados = (await getProdutos({ categoria, limite: 5 })).filter((p) => p.id !== produtoId).slice(0, 4);
  if (relacionados.length === 0) return null;
  return (
    <section className="mt-20">
      <h2 className="mb-6 font-display text-2xl text-texto">Você também pode gostar</h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        {relacionados.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
