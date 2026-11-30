import type { Metadata, Viewport } from 'next';
import { Inter, Oswald } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SiteChrome from '@/components/SiteChrome';
import { CartProvider } from '@/context/CartContext';
import { getCategorias } from '@/lib/catalogo';
import { LOJA } from '@/lib/loja';
import { siteUrl } from '@/lib/site';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const oswald = Oswald({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-oswald', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${LOJA.nome} — Moda masculina, relógios e perfumes`, template: `%s | ${LOJA.nome}` },
  description: `${LOJA.nome}: ${LOJA.slogan}.`,
  openGraph: {
    title: LOJA.nome,
    description: LOJA.slogan,
    type: 'website',
    locale: 'pt_BR',
    images: ['/logo.png'],
  },
};

export const viewport: Viewport = { themeColor: '#0b0a08' };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const categorias = (await getCategorias()).map((c) => ({ name: c.name, slug: c.slug }));

  return (
    <html lang="pt-BR" className={`${inter.variable} ${oswald.variable}`}>
      <body>
        <CartProvider>
          <div className="flex min-h-screen flex-col">
            <SiteChrome>
              <Header categorias={categorias} />
            </SiteChrome>
            <main className="flex-grow">{children}</main>
            <SiteChrome>
              <Footer categorias={categorias} />
            </SiteChrome>
          </div>
        </CartProvider>
      </body>
    </html>
  );
}
