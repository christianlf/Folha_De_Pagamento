import type { Metadata } from 'next';
import LinksPage from './links/page';
import { logoDa } from '@/lib/loja';
import { getLoja } from '@/lib/catalogo';

// A primeira tela do site é a página de links (a mesma de /links, usada na
// bio do Instagram). A loja completa fica em /loja.
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const loja = await getLoja();
  return {
    description: `${loja.nome}: ${loja.slogan}. Compre online ou fale com a gente no WhatsApp.`,
    openGraph: { title: loja.nome, description: loja.slogan, type: 'website', locale: 'pt_BR', images: [logoDa(loja)] },
  };
}

export default LinksPage;
