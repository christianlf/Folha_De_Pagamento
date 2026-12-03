import type { Metadata } from 'next';
import { getLoja } from '@/lib/catalogo';

export async function generateMetadata(): Promise<Metadata> {
  const loja = await getLoja();
  return {
    title: `Painel — ${loja.nome}`,
    robots: { index: false, follow: false }, // o Google não deve mostrar o painel
  };
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-fundo text-texto">{children}</div>;
}
