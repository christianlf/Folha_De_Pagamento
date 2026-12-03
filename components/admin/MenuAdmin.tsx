'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const MENU = [
  { href: '/admin', label: 'Visão geral', pronto: true },
  { href: '/admin/produtos', label: 'Produtos', pronto: true },
  { href: '/admin/categorias', label: 'Categorias', pronto: true },
  { href: '/admin/banners', label: 'Banners (carrossel)', pronto: true },
  { href: '/admin/pedidos', label: 'Pedidos', pronto: true },
  { href: '/admin/cupons', label: 'Cupons', pronto: true },
  { href: '/admin/configuracoes', label: 'Configurações da loja', pronto: true },
  { href: '/admin/conta', label: 'Minha conta', pronto: true },
];

// Menu lateral do painel, com o item da página atual destacado
export default function MenuAdmin() {
  const pathname = usePathname();
  const ativo = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0" aria-label="Menu do painel">
      {MENU.map((item) =>
        item.pronto ? (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo(item.href) ? 'page' : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
              ativo(item.href) ? 'bg-elevado text-ouro' : 'text-texto hover:bg-elevado'
            }`}
          >
            {item.label}
          </Link>
        ) : (
          <span
            key={item.href}
            className="flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-suave/60"
          >
            {item.label}
            <span className="rounded bg-elevado px-1.5 py-0.5 text-[10px]">em breve</span>
          </span>
        ),
      )}
    </nav>
  );
}
