import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// Diz ao Google o que pode aparecer na busca (o painel não)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/carrinho', '/checkout', '/pedido', '/api'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
