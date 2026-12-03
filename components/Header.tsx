'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useLoja } from '@/components/LojaContext';
import { logoDa } from '@/lib/loja';
import { IconeBusca, IconeFechar, IconeMenu, IconeSacola } from '@/components/icones';

interface Props {
  categorias: { name: string; slug: string }[];
}

export default function Header({ categorias }: Props) {
  const loja = useLoja();
  const { getCartCount } = useCart();
  const [menuAberto, setMenuAberto] = useState(false);
  const [buscaAberta, setBuscaAberta] = useState(false);
  const pathname = usePathname();
  const qtd = getCartCount();

  const links = [
    { href: '/produtos', label: 'Todos' },
    ...categorias.map((c) => ({ href: `/produtos?categoria=${c.slug}`, label: c.name })),
    { href: '/produtos?promocao=1', label: 'Promoções' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-borda bg-fundo/85 backdrop-blur-md">
      <p className="sem-barra overflow-x-auto whitespace-nowrap border-b border-borda/60 bg-superficie px-4 py-1.5 text-center text-[11px] tracking-wide text-suave sm:text-xs">
        Envio para todo o Brasil <span className="mx-2 text-ouro">·</span> Pix ou cartão{' '}
        <span className="mx-2 text-ouro">·</span> Troca em 7 dias
      </p>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:h-20">
        <button
          onClick={() => setMenuAberto((v) => !v)}
          className="-ml-2 p-2 text-texto lg:hidden"
          aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuAberto}
        >
          {menuAberto ? <IconeFechar /> : <IconeMenu />}
        </button>

        <Link href="/loja" className="flex items-center gap-3" onClick={() => setMenuAberto(false)}>
          <Image
            src={logoDa(loja)}
            alt={loja.nome}
            width={44}
            height={44}
            priority
            className="h-10 w-10 object-contain md:h-11 md:w-11"
          />
          <span className="hidden font-display text-lg uppercase tracking-[0.18em] text-ouro sm:block">{loja.nome}</span>
        </Link>

        <nav className="mx-auto hidden items-center gap-7 lg:flex" aria-label="Categorias">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-suave transition-colors hover:text-ouro">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <button
            onClick={() => setBuscaAberta((v) => !v)}
            className="rounded-full p-2.5 text-texto transition-colors hover:bg-superficie hover:text-ouro"
            aria-label="Buscar"
          >
            <IconeBusca />
          </button>
          <Link
            href="/carrinho"
            className="relative rounded-full p-2.5 text-texto transition-colors hover:bg-superficie hover:text-ouro"
            aria-label={`Carrinho, ${qtd} ${qtd === 1 ? 'item' : 'itens'}`}
          >
            <IconeSacola />
            {qtd > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ouro px-1 text-[11px] font-semibold text-fundo">
                {qtd}
              </span>
            )}
          </Link>
        </div>
      </div>

      {buscaAberta && (
        <form action="/produtos" className="mx-auto max-w-7xl px-4 pb-4" onSubmit={() => setBuscaAberta(false)}>
          <label className="relative block">
            <span className="sr-only">Buscar produtos</span>
            <IconeBusca className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-suave" />
            <input
              name="busca"
              type="search"
              autoFocus
              placeholder="Buscar camisas, relógios, perfumes..."
              className="w-full rounded-full border border-borda bg-superficie py-3 pl-12 pr-4 text-base text-texto placeholder:text-suave/70 focus:border-ouro focus:outline-none"
            />
          </label>
        </form>
      )}

      {menuAberto && (
        <nav className="border-t border-borda bg-fundo lg:hidden" aria-label="Menu">
          <ul className="mx-auto max-w-7xl px-4 py-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setMenuAberto(false)}
                  className={`block border-b border-borda/60 py-3.5 text-base ${
                    pathname === l.href ? 'text-ouro' : 'text-texto'
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
