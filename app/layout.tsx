import type { Metadata, Viewport } from 'next';
import { Inter, Oswald } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SiteChrome from '@/components/SiteChrome';
import { CartProvider } from '@/context/CartContext';
import { LojaProvider } from '@/components/LojaContext';
import { getCategorias, getLoja } from '@/lib/catalogo';
import { logoDa } from '@/lib/loja';
import { siteUrl } from '@/lib/site';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const oswald = Oswald({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-oswald', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const loja = await getLoja();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: loja.slogan ? `${loja.nome} — ${loja.slogan}` : loja.nome, template: `%s | ${loja.nome}` },
    description: loja.slogan ? `${loja.nome}: ${loja.slogan}.` : loja.nome,
    openGraph: {
      title: loja.nome,
      description: loja.slogan,
      type: 'website',
      locale: 'pt_BR',
      images: [logoDa(loja)],
    },
  };
}

export const viewport: Viewport = { themeColor: '#0b0a08' };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [loja, cats] = await Promise.all([getLoja(), getCategorias()]);
  const categorias = cats.map((c) => ({ name: c.name, slug: c.slug }));
  // Cor de destaque da loja (o banco só aceita o formato #rrggbb)
  const cor = /^#[0-9a-fA-F]{6}$/.test(loja.corDestaque)
    ? ({ '--color-ouro': loja.corDestaque } as React.CSSProperties)
    : undefined;

  return (
    <html lang="pt-BR" className={`${inter.variable} ${oswald.variable}`} style={cor}>
      <body>
        <LojaProvider loja={loja}>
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
        </LojaProvider>
      </body>
    </html>
  );
}
