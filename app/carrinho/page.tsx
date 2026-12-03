'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/utils';
import { whatsappLink } from '@/lib/loja';
import { useLoja } from '@/components/LojaContext';
import { IconeSacola, IconeSeta, IconeWhatsapp } from '@/components/icones';

export default function CarrinhoPage() {
  const { cart, carregado, removeFromCart, updateQuantity, getCartSubtotal, getCartCount } = useCart();
  const loja = useLoja();

  // a sacola é lida do navegador; até lá, mostra um espaço vazio
  if (!carregado) return <div className="min-h-[60vh]" />;

  const subtotal = getCartSubtotal();

  if (cart.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-center">
        <div>
          <IconeSacola className="mx-auto h-14 w-14 text-ouro" />
          <h1 className="mt-6 font-display text-3xl text-texto">Sua sacola está vazia</h1>
          <p className="mt-2 text-suave">Escolha seus produtos e volte aqui para finalizar.</p>
          <Link
            href="/produtos"
            className="botao-ouro mt-8 inline-flex items-center gap-2 rounded-full px-8 py-3.5 font-medium"
          >
            Ver produtos <IconeSeta />
          </Link>
        </div>
      </div>
    );
  }

  // Pedido pelo WhatsApp: monta a mensagem com os itens da sacola
  const linhas = cart.map((i) => {
    const opcoes = [
      i.variant.size !== 'Único' ? `tam. ${i.variant.size}` : '',
      i.variant.color !== 'Padrão' ? i.variant.color : '',
    ]
      .filter(Boolean)
      .join(', ');
    return `• ${i.quantity}x ${i.product.name}${opcoes ? ` (${opcoes})` : ''} — ${formatPrice(i.product.price * i.quantity)}`;
  });
  const mensagem = `Olá! Tenho uma dúvida sobre estes produtos:\n\n${linhas.join('\n')}\n\nSubtotal: ${formatPrice(subtotal)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl text-texto md:text-4xl">Sacola</h1>
      <p className="mt-1 text-sm text-suave">
        {getCartCount()} {getCartCount() === 1 ? 'item' : 'itens'}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {cart.map((item) => (
            <li key={item.id} className="flex gap-4 rounded-2xl border border-borda bg-superficie p-4">
              <Link
                href={`/produto/${item.product.slug}`}
                className="relative h-28 w-24 flex-none overflow-hidden rounded-lg bg-elevado"
              >
                {item.product.images[0] && (
                  <Image
                    src={item.product.images[0].url}
                    alt={item.product.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/produto/${item.product.slug}`} className="line-clamp-2 text-texto hover:text-ouro">
                      {item.product.name}
                    </Link>
                    <p className="mt-1 text-sm text-suave">
                      {[
                        item.variant.size !== 'Único' && `Tamanho ${item.variant.size}`,
                        item.variant.color !== 'Padrão' && item.variant.color,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <p className="whitespace-nowrap font-semibold text-texto">
                    {formatPrice(item.product.price * item.quantity)}
                  </p>
                </div>

                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex items-center rounded-full border border-borda">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="h-10 w-10 text-texto"
                      aria-label="Diminuir quantidade"
                    >
                      −
                    </button>
                    <span className="w-7 text-center text-sm tabular-nums">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="h-10 w-10 text-texto"
                      aria-label="Aumentar quantidade"
                    >
                      +
                    </button>
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="text-sm text-suave hover:text-red-400">
                    Remover
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-2xl border border-borda bg-superficie p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-xl text-texto">Resumo</h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-suave">Subtotal</span>
              <span className="text-texto">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-suave">Frete</span>
              <span className="text-suave">calculado no próximo passo</span>
            </div>
          </div>
          <div className="mt-5 flex justify-between border-t border-borda pt-5">
            <span className="text-texto">Total</span>
            <span className="text-xl font-semibold text-texto">{formatPrice(subtotal)}</span>
          </div>

          <Link
            href="/checkout"
            className="botao-ouro mt-6 flex h-12 items-center justify-center gap-2 rounded-full font-medium"
          >
            Finalizar compra <IconeSeta />
          </Link>
          <a
            href={whatsappLink(loja.whatsapp, mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex h-11 items-center justify-center gap-2 rounded-full border border-borda text-sm text-texto hover:border-ouro hover:text-ouro"
          >
            <IconeWhatsapp className="h-4 w-4" />
            Tirar dúvidas pelo WhatsApp
          </a>
          <p className="mt-3 text-center text-xs text-suave">Pix ou cartão · Envio para todo o Brasil · Troca em 7 dias</p>

          <Link href="/produtos" className="mt-5 block text-center text-sm text-ouro hover:underline">
            Continuar comprando
          </Link>
        </aside>
      </div>
    </div>
  );
}
