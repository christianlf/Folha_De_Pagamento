import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Painel — Freitas Imports',
  robots: { index: false, follow: false }, // o Google não deve mostrar o painel
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-fundo text-texto">{children}</div>;
}
