import Link from 'next/link';
import Image from 'next/image';
import type { Product } from '@/types';
import { formatPrice, calculateDiscount } from '@/lib/utils';

// Cartão de produto da vitrine. Sem JavaScript no navegador: só imagem,
// nome e preço, para a lista abrir rápido.
export default function ProductCard({ product, prioridade = false }: { product: Product; prioridade?: boolean }) {
  const foto = product.images[0];
  const desconto = product.compareAtPrice ? calculateDiscount(product.price, product.compareAtPrice) : 0;
  const esgotado = product.variants.length > 0 && product.variants.every((v) => v.stock <= 0);
  const pausado = !!product.salesPaused;

  return (
    <Link href={`/produto/${product.slug}`} className="group block">
      <div className="relative mb-3 aspect-[4/5] overflow-hidden rounded-xl border border-borda bg-superficie">
        {foto ? (
          <Image
            src={foto.url}
            alt={foto.alt || product.name}
            fill
            priority={prioridade}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover transition-transform duration-500 group-hover:scale-105 ${esgotado || pausado ? 'opacity-50' : ''}`}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-suave">Sem foto</div>
        )}

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {desconto > 0 && (
            <span className="rounded-md bg-ouro px-2 py-1 text-xs font-semibold text-fundo">-{desconto}%</span>
          )}
          {product.isNew && (
            <span className="rounded-md border border-ouro/60 bg-fundo/80 px-2 py-1 text-xs text-ouro backdrop-blur">
              Novo
            </span>
          )}
          {(esgotado || pausado) && (
            <span className="rounded-md bg-fundo/80 px-2 py-1 text-xs text-suave backdrop-blur">
              {pausado ? 'Indisponível' : 'Esgotado'}
            </span>
          )}
        </div>
      </div>

      <p className="text-xs text-suave">{product.category.name}</p>
      <h3 className="mt-0.5 line-clamp-2 text-sm text-texto transition-colors group-hover:text-ouro">{product.name}</h3>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="font-semibold text-texto">{formatPrice(product.price)}</span>
        {product.compareAtPrice && (
          <span className="text-xs text-suave line-through">{formatPrice(product.compareAtPrice)}</span>
        )}
      </div>
    </Link>
  );
}
