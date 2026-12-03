'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { formatPrice, calculateDiscount } from '@/lib/utils';
import { whatsappLink } from '@/lib/loja';
import { useLoja } from '@/components/LojaContext';
import { IconeSacola, IconeWhatsapp } from '@/components/icones';

export default function ProdutoDetalhe({ produto }: { produto: Product }) {
  const { addToCart } = useCart();
  const loja = useLoja();
  const [foto, setFoto] = useState(0);
  const [tamanho, setTamanho] = useState(() => (temUm(produto, 'size') ? (produto.variants[0]?.size ?? '') : ''));
  const [cor, setCor] = useState(() => (temUm(produto, 'color') ? (produto.variants[0]?.color ?? '') : ''));
  const [quantidade, setQuantidade] = useState(1);
  const [adicionado, setAdicionado] = useState(false);

  const tamanhos = useMemo(() => [...new Set(produto.variants.map((v) => v.size))], [produto]);
  const cores = useMemo(() => {
    const m = new Map<string, string | undefined>();
    produto.variants.forEach((v) => m.set(v.color, v.colorHex));
    return [...m.entries()];
  }, [produto]);

  const variante = produto.variants.find((v) => v.size === tamanho && v.color === cor);
  const estoque = variante?.stock ?? 0;
  const pausado = !!produto.salesPaused; // a loja pausou as vendas deste produto
  const esgotadoTotal = produto.variants.length > 0 && produto.variants.every((v) => v.stock <= 0);
  const podeComprar = !pausado && !!variante && estoque > 0;
  const desconto = produto.compareAtPrice ? calculateDiscount(produto.price, produto.compareAtPrice) : 0;
  const imagens = produto.images.length ? produto.images : [];

  const temEstoque = (size: string, color?: string) =>
    produto.variants.some((v) => v.size === size && (color === undefined || v.color === color) && v.stock > 0);

  const adicionar = () => {
    if (!podeComprar || !variante) return;
    addToCart(produto, variante, Math.min(quantidade, estoque));
    setAdicionado(true);
    setTimeout(() => setAdicionado(false), 2500);
  };

  const mensagemWhats =
    pausado || esgotadoTotal
      ? `Olá! O produto "${produto.name}" está indisponível no site. Pode me avisar quando chegar?`
      : `Olá! Tenho interesse no produto "${produto.name}"${tamanho ? `, tamanho ${tamanho}` : ''}${
          cor && cores.length > 1 ? `, cor ${cor}` : ''
        }. Está disponível?`;

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
      {/* Fotos */}
      <div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-borda bg-superficie">
          {imagens[foto] ? (
            <Image
              src={imagens[foto].url}
              alt={imagens[foto].alt || produto.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-suave">Sem foto</div>
          )}
          {desconto > 0 && (
            <span className="absolute left-4 top-4 rounded-md bg-ouro px-2.5 py-1 text-sm font-semibold text-fundo">
              -{desconto}%
            </span>
          )}
        </div>
        {imagens.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-2">
            {imagens.map((img, i) => (
              <button
                key={img.id}
                onClick={() => setFoto(i)}
                className={`relative aspect-square overflow-hidden rounded-lg border ${
                  i === foto ? 'border-ouro' : 'border-borda opacity-70 hover:opacity-100'
                }`}
                aria-label={`Ver foto ${i + 1}`}
              >
                <Image src={img.url} alt="" fill sizes="120px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Informações */}
      <div>
        <p className="text-sm text-ouro">{produto.category.name}</p>
        <h1 className="mt-1 font-display text-3xl leading-tight text-texto md:text-4xl">{produto.name}</h1>

        <div className="mt-4 flex items-baseline gap-3">
          <span className="text-3xl font-semibold text-texto">{formatPrice(produto.price)}</span>
          {produto.compareAtPrice && (
            <span className="text-lg text-suave line-through">{formatPrice(produto.compareAtPrice)}</span>
          )}
        </div>

        {produto.promoEndsAt && (
          <p className="mt-2 inline-block rounded-md border border-ouro/40 bg-ouro/10 px-2.5 py-1 text-sm text-ouro">
            Promoção válida até{' '}
            {new Date(produto.promoEndsAt).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              timeZone: 'America/Sao_Paulo',
            })}
          </p>
        )}

        {produto.description && (
          <p className="mt-6 whitespace-pre-line leading-relaxed text-suave">{produto.description}</p>
        )}

        {tamanhos.length > 0 && !(tamanhos.length === 1 && tamanhos[0] === 'Único') && (
          <fieldset className="mt-8">
            <legend className="mb-3 text-sm text-texto">Tamanho</legend>
            <div className="flex flex-wrap gap-2">
              {tamanhos.map((t) => {
                const ok = temEstoque(t, cores.length > 1 ? cor || undefined : undefined);
                return (
                  <button
                    key={t}
                    onClick={() => setTamanho(t)}
                    disabled={!ok}
                    className={`min-w-12 rounded-lg border px-4 py-2.5 text-sm transition-colors ${
                      tamanho === t
                        ? 'border-ouro bg-ouro text-fundo'
                        : ok
                          ? 'border-borda text-texto hover:border-ouro'
                          : 'cursor-not-allowed border-borda text-suave/40 line-through'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {cores.length > 1 && (
          <fieldset className="mt-6">
            <legend className="mb-3 text-sm text-texto">
              Cor: <span className="text-suave">{cor || 'escolha'}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {cores.map(([nome, hex]) => (
                <button
                  key={nome}
                  onClick={() => setCor(nome)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    cor === nome ? 'border-ouro text-texto' : 'border-borda text-suave hover:border-ouro'
                  }`}
                >
                  {hex && <span className="h-4 w-4 rounded-full border border-white/20" style={{ background: hex }} />}
                  {nome}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="mt-8 flex items-center gap-3">
          <div className="flex items-center rounded-full border border-borda">
            <button
              onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
              className="h-12 w-12 text-lg text-texto"
              aria-label="Diminuir quantidade"
            >
              −
            </button>
            <span className="w-8 text-center tabular-nums" aria-live="polite">
              {quantidade}
            </span>
            <button
              onClick={() => setQuantidade((q) => Math.min(Math.max(estoque, 1), q + 1))}
              className="h-12 w-12 text-lg text-texto"
              aria-label="Aumentar quantidade"
            >
              +
            </button>
          </div>

          <button
            onClick={adicionar}
            disabled={!podeComprar}
            className="botao-ouro flex h-12 flex-1 items-center justify-center gap-2 rounded-full font-medium disabled:cursor-not-allowed disabled:opacity-40"
          >
            <IconeSacola />
            {pausado
              ? 'Indisponível no momento'
              : esgotadoTotal
                ? 'Esgotado'
                : !variante
                  ? 'Escolha as opções'
                  : estoque <= 0
                    ? 'Esgotado neste tamanho'
                    : adicionado
                      ? 'Adicionado!'
                      : 'Adicionar à sacola'}
          </button>
        </div>

        {adicionado && (
          <p className="mt-3 text-sm text-suave" role="status">
            Produto na sacola.{' '}
            <Link href="/carrinho" className="text-ouro hover:underline">
              Ver sacola
            </Link>
          </p>
        )}

        {!pausado && variante && estoque > 0 && estoque <= 3 && (
          <p className="mt-3 text-sm text-ouro">Últimas {estoque} unidades</p>
        )}

        <a
          href={whatsappLink(loja.whatsapp, mensagemWhats)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full border border-borda text-texto transition-colors hover:border-ouro hover:text-ouro"
        >
          <IconeWhatsapp />
          {pausado || esgotadoTotal ? 'Avise-me quando chegar' : 'Comprar pelo WhatsApp'}
        </a>

        <ul className="mt-8 grid gap-2.5 border-t border-borda pt-6 text-sm text-suave sm:grid-cols-2">
          {[
            'Pix ou cartão, com pagamento seguro',
            'Envio para todo o Brasil',
            loja.cidade ? `Retire grátis na loja em ${loja.cidade}` : 'Retire grátis na loja',
            'Troca e devolução em 7 dias',
          ].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 flex-none rounded-full bg-ouro" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-suave">
          Na loja física também aceitamos: {loja.pagamento.toLowerCase()}.{' '}
          <Link href="/trocas" className="text-ouro hover:underline">
            Política de trocas
          </Link>
        </p>
      </div>
    </div>
  );
}

// se o produto só tem uma opção (ex.: tamanho "Único"), já deixa escolhida
function temUm(p: Product, campo: 'size' | 'color') {
  return new Set(p.variants.map((v) => v[campo])).size === 1;
}
