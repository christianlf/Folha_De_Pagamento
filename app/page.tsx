import type { Metadata } from 'next';
import LinksPage from './links/page';
import { LOJA } from '@/lib/loja';

// A primeira tela do site é a página de links (a mesma de /links, usada na
// bio do Instagram). A loja completa fica em /loja.
export const revalidate = 60;

export const metadata: Metadata = {
  description: `${LOJA.nome}: ${LOJA.slogan}. Compre online ou fale com a gente no WhatsApp.`,
  openGraph: { title: LOJA.nome, description: LOJA.slogan, type: 'website', locale: 'pt_BR', images: ['/logo.png'] },
};

export default LinksPage;
