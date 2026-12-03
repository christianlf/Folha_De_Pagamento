'use client';

import { usePathname } from 'next/navigation';

// Esconde cabeçalho/rodapé da loja em páginas que têm visual próprio:
// a primeira tela (/) e /links mostram a página de links; o /admin tem o painel.
const SEM_CHROME = ['/links', '/admin'];

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/' || SEM_CHROME.some((p) => pathname === p || pathname?.startsWith(p + '/'))) return null;
  return <>{children}</>;
}
