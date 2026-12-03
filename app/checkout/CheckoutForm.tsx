'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useActionState, useState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/utils';
import { calcularFrete, limparCep, type Entrega, type RegrasFrete } from '@/lib/pedido/regras';
import { IconeSacola, IconeSeta } from '@/components/icones';
import { conferirCupom, finalizarPedido, type EstadoCheckout } from './actions';

const campo =
  'w-full rounded-xl border border-borda bg-fundo px-4 py-3 text-base text-texto placeholder:text-suave/60 focus:border-ouro focus:outline-none';
const rotulo = 'mb-1.5 block text-sm text-suave';

function BotaoFinalizar({ online }: { online: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="botao-ouro mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full font-medium disabled:opacity-60"
    >
      {pending ? 'Processando...' : online ? 'Ir para o pagamento seguro' : 'Registrar pedido'}
      {!pending && <IconeSeta />}
    </button>
  );
}

interface Props {
  pagamentoOnline: boolean;
  pedidosAtivos: boolean;
  frete: RegrasFrete;
  cidade: string;
}

export default function CheckoutForm({ pagamentoOnline, pedidosAtivos, frete: regrasFrete, cidade }: Props) {
  const { cart, carregado, getCartSubtotal } = useCart();
  const [estado, enviar] = useActionState<EstadoCheckout, FormData>(finalizarPedido, {});
  const [entrega, setEntrega] = useState<Entrega>('envio');
  const [metodo, setMetodo] = useState<'mercadopago' | 'whatsapp'>(pagamentoOnline ? 'mercadopago' : 'whatsapp');
  const [cep, setCep] = useState('');
  const [endereco, setEndereco] = useState({ endereco: '', bairro: '', cidade: '', uf: '' });
  const [cupom, setCupom] = useState('');
  const [cupomInfo, setCupomInfo] = useState<{ desconto?: number; erro?: string }>({});
  const [conferindo, iniciarConferencia] = useTransition();

  if (!carregado) return <div className="min-h-[60vh]" />;

  if (cart.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-center">
        <div>
          <IconeSacola className="mx-auto h-14 w-14 text-ouro" />
          <h1 className="mt-6 font-display text-3xl text-texto">Sua sacola está vazia</h1>
          <Link href="/produtos" className="botao-ouro mt-8 inline-flex rounded-full px-8 py-3.5 font-medium">
            Ver produtos
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = getCartSubtotal();
  const desconto = cupomInfo.desconto ?? 0;
  const valorFrete = calcularFrete(entrega, cep, subtotal - desconto, regrasFrete);
  const total = Math.max(subtotal - desconto, 0) + (valorFrete ?? 0);
  const itens = JSON.stringify(cart.map((i) => ({ variantId: i.variant.id, quantidade: i.quantity })));

  // Preenche o endereço pelo CEP (ViaCEP, serviço público dos Correios)
  async function buscarCep(valor: string) {
    const numero = limparCep(valor);
    if (numero.length !== 8) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${numero}/json/`);
      const j = await r.json();
      if (!j.erro) setEndereco({ endereco: j.logradouro ?? '', bairro: j.bairro ?? '', cidade: j.localidade ?? '', uf: j.uf ?? '' });
    } catch {
      // sem internet ou serviço fora: o cliente digita o endereço
    }
  }

  function aplicar() {
    iniciarConferencia(async () => setCupomInfo(await conferirCupom(cupom, subtotal)));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl text-texto md:text-4xl">Finalizar compra</h1>

      {!pedidosAtivos && (
        <p className="mt-4 rounded-xl border border-amber-900/60 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
          O site ainda não está registrando pedidos. Volte à sacola e finalize pelo WhatsApp.
        </p>
      )}

      <form action={enviar} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <input type="hidden" name="itens" value={itens} />
        <input type="hidden" name="metodo" value={metodo} />
        <input type="hidden" name="entrega" value={entrega} />
        <input type="hidden" name="cupom" value={cupomInfo.desconto !== undefined ? cupom : ''} />

        <div className="space-y-8">
          <section className="rounded-2xl border border-borda bg-superficie p-6">
            <h2 className="font-display text-xl text-texto">1. Seus dados</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className={rotulo}>Nome completo</span>
                <input name="nome" required minLength={3} autoComplete="name" className={campo} />
              </label>
              <label>
                <span className={rotulo}>E-mail</span>
                <input name="email" type="email" required autoComplete="email" className={campo} />
              </label>
              <label>
                <span className={rotulo}>WhatsApp com DDD</span>
                <input name="telefone" type="tel" required autoComplete="tel" placeholder="(19) 99999-9999" className={campo} />
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-borda bg-superficie p-6">
            <h2 className="font-display text-xl text-texto">2. Entrega</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['envio', 'Receber em casa', 'Enviamos para todo o Brasil'],
                  ['retirada', 'Retirar na loja', cidade ? `Grátis · ${cidade}` : 'Grátis'],
                ] as const
              ).map(([valor, titulo, sub]) => (
                <button
                  key={valor}
                  type="button"
                  onClick={() => setEntrega(valor)}
                  aria-pressed={entrega === valor}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    entrega === valor ? 'border-ouro bg-elevado' : 'border-borda hover:border-ouro/60'
                  }`}
                >
                  <span className="block text-texto">{titulo}</span>
                  <span className="mt-0.5 block text-sm text-suave">{sub}</span>
                </button>
              ))}
            </div>

            {entrega === 'envio' && (
              <div className="mt-5 grid gap-4 sm:grid-cols-6">
                <label className="sm:col-span-2">
                  <span className={rotulo}>CEP</span>
                  <input
                    name="cep"
                    required
                    inputMode="numeric"
                    autoComplete="postal-code"
                    value={cep}
                    onChange={(e) => setCep(e.target.value)}
                    onBlur={(e) => buscarCep(e.target.value)}
                    placeholder="00000-000"
                    className={campo}
                  />
                </label>
                <label className="sm:col-span-4">
                  <span className={rotulo}>Rua</span>
                  <input
                    name="endereco"
                    required
                    value={endereco.endereco}
                    onChange={(e) => setEndereco({ ...endereco, endereco: e.target.value })}
                    autoComplete="address-line1"
                    className={campo}
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className={rotulo}>Número</span>
                  <input name="numero" required className={campo} />
                </label>
                <label className="sm:col-span-4">
                  <span className={rotulo}>Complemento (opcional)</span>
                  <input name="complemento" autoComplete="address-line2" className={campo} />
                </label>
                <label className="sm:col-span-2">
                  <span className={rotulo}>Bairro</span>
                  <input
                    name="bairro"
                    required
                    value={endereco.bairro}
                    onChange={(e) => setEndereco({ ...endereco, bairro: e.target.value })}
                    className={campo}
                  />
                </label>
                <label className="sm:col-span-3">
                  <span className={rotulo}>Cidade</span>
                  <input
                    name="cidade"
                    required
                    value={endereco.cidade}
                    onChange={(e) => setEndereco({ ...endereco, cidade: e.target.value })}
                    autoComplete="address-level2"
                    className={campo}
                  />
                </label>
                <label className="sm:col-span-1">
                  <span className={rotulo}>UF</span>
                  <input
                    name="uf"
                    required
                    maxLength={2}
                    value={endereco.uf}
                    onChange={(e) => setEndereco({ ...endereco, uf: e.target.value.toUpperCase() })}
                    className={campo}
                  />
                </label>
              </div>
            )}

            <label className="mt-5 block">
              <span className={rotulo}>Observação (opcional)</span>
              <textarea name="observacao" rows={2} maxLength={500} className={campo} />
            </label>
          </section>

          <section className="rounded-2xl border border-borda bg-superficie p-6">
            <h2 className="font-display text-xl text-texto">3. Pagamento</h2>
            <div className="mt-5 grid gap-3">
              {pagamentoOnline && (
                <button
                  type="button"
                  onClick={() => setMetodo('mercadopago')}
                  aria-pressed={metodo === 'mercadopago'}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    metodo === 'mercadopago' ? 'border-ouro bg-elevado' : 'border-borda hover:border-ouro/60'
                  }`}
                >
                  <span className="block text-texto">Pix ou cartão em até 12x</span>
                  <span className="mt-0.5 block text-sm text-suave">
                    Pagamento seguro na página do Mercado Pago. Seus dados de cartão não passam pela loja.
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMetodo('whatsapp')}
                aria-pressed={metodo === 'whatsapp'}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  metodo === 'whatsapp' ? 'border-ouro bg-elevado' : 'border-borda hover:border-ouro/60'
                }`}
              >
                <span className="block text-texto">Combinar pelo WhatsApp</span>
                <span className="mt-0.5 block text-sm text-suave">
                  O pedido fica registrado e a loja confirma pagamento e entrega com você.
                </span>
              </button>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-borda bg-superficie p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-xl text-texto">Resumo</h2>
          <ul className="mt-5 space-y-3">
            {cart.map((i) => (
              <li key={i.id} className="flex gap-3">
                <div className="relative h-16 w-14 flex-none overflow-hidden rounded-lg bg-elevado">
                  {i.product.images[0] && (
                    <Image src={i.product.images[0].url} alt="" fill sizes="56px" className="object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-2 text-texto">{i.product.name}</p>
                  <p className="text-suave">
                    {i.quantity}x {i.variant.size !== 'Único' ? `· ${i.variant.size}` : ''}
                  </p>
                </div>
                <p className="whitespace-nowrap text-sm text-texto">{formatPrice(i.product.price * i.quantity)}</p>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex gap-2">
            <input
              value={cupom}
              onChange={(e) => {
                setCupom(e.target.value.toUpperCase());
                setCupomInfo({});
              }}
              placeholder="Cupom de desconto"
              aria-label="Cupom de desconto"
              className={`${campo} py-2.5 text-sm`}
            />
            <button
              type="button"
              onClick={aplicar}
              disabled={conferindo || !cupom}
              className="rounded-xl border border-borda px-4 text-sm text-texto hover:border-ouro hover:text-ouro disabled:opacity-50"
            >
              {conferindo ? '...' : 'Aplicar'}
            </button>
          </div>
          {cupomInfo.erro && <p className="mt-2 text-sm text-red-300">{cupomInfo.erro}</p>}

          <div className="mt-5 space-y-2.5 border-t border-borda pt-5 text-sm">
            <div className="flex justify-between">
              <span className="text-suave">Subtotal</span>
              <span className="text-texto">{formatPrice(subtotal)}</span>
            </div>
            {desconto > 0 && (
              <div className="flex justify-between">
                <span className="text-suave">Cupom {cupom}</span>
                <span className="text-emerald-300">− {formatPrice(desconto)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-suave">Frete</span>
              <span className="text-texto">
                {valorFrete === null ? 'informe o CEP' : valorFrete === 0 ? 'Grátis' : formatPrice(valorFrete)}
              </span>
            </div>
          </div>
          <div className="mt-4 flex justify-between border-t border-borda pt-4">
            <span className="text-texto">Total</span>
            <span className="text-xl font-semibold text-texto">{formatPrice(total)}</span>
          </div>
          {regrasFrete.gratisAcima > 0 && entrega === 'envio' && subtotal - desconto < regrasFrete.gratisAcima && (
            <p className="mt-2 text-xs text-suave">
              Faltam {formatPrice(regrasFrete.gratisAcima - (subtotal - desconto))} para o frete grátis.
            </p>
          )}

          <label className="mt-5 flex gap-2.5 text-xs leading-relaxed text-suave">
            <input name="aceite" type="checkbox" required className="mt-0.5 h-4 w-4 flex-none accent-[#d4af5a]" />
            <span>
              Li e aceito a{' '}
              <Link href="/trocas" target="_blank" className="text-ouro hover:underline">
                política de trocas
              </Link>{' '}
              e a{' '}
              <Link href="/privacidade" target="_blank" className="text-ouro hover:underline">
                política de privacidade
              </Link>
              .
            </span>
          </label>

          {estado.erro && (
            <p role="alert" className="mt-4 rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200">
              {estado.erro}
            </p>
          )}

          <BotaoFinalizar online={metodo === 'mercadopago'} />
          <p className="mt-3 text-center text-xs text-suave">
            Os valores são conferidos com o estoque e os preços atuais ao finalizar.
          </p>
        </aside>
      </form>
    </div>
  );
}
