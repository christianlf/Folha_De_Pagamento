import type { MetadataRoute } from 'next';
import { getCategorias, getProdutos } from '@/lib/catalogo';
import { siteUrl } from '@/lib/site';

export const revalidate = 3600; // atualiza a cada hora

// Mapa do site para o Google encontrar todos os produtos
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [categorias, produtos] = await Promise.all([getCategorias(), getProdutos()]);
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/produtos`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/links`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/sobre`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/trocas`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/privacidade`, changeFrequency: 'yearly', priority: 0.3 },
    ...categorias.map((c) => ({
      url: `${base}/produtos?categoria=${c.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...produtos.map((p) => ({
      url: `${base}/produto/${p.slug}`,
      lastModified: new Date(p.createdAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
