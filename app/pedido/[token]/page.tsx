import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createAdminClient, temChaveSecreta } from '@/lib/supabase/admin';
import { mpHabilitado } from '@/lib/pagamento/mercadopago';
import { sincronizarPagamento } from '@/lib/pedido/confirmar';
import { STATUS_PEDIDO, type StatusPedido } from '@/lib/pedido/regras';
import { whatsappLink } from '@/lib/loja';
import { getLoja } from '@/lib/catalogo';
import { formatPrice } from '@/lib/utils';
import { IconeWhatsapp } from '@/components/icones';
import LimparSacola from './LimparSacola';

export const metadata: Metadata = { title: 'Seu pedido', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

interface Pedido {
  id: string;
  numero: number;
  status: StatusPedido;
  metodo: 'mercadopago' | 'whatsapp';
  cliente_nome: string;
  entrega: 'retirada' | 'envio';
  endereco: string | null;
  numero_endereco: string | null;
  cidade: string | null;
  uf: string | null;
  subtotal: number;
  desconto: number;
  frete: number;
  total: number;
  mp_link: string | null;
  rastreio: string | null;
  created_at: string;
  itens: { nome: string; tamanho: string | null; cor: string | null; preco: number; quantidade: number }[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COR_STATUS: Record<StatusPedido, string> = {
  aguardando_pagamento: 'border-amber-800 text-amber-200',
  pago: 'border-emerald-800 text-emerald-200',
  em_analise: 'border-amber-800 text-amber-200',
  enviado: 'border-sky-800 text-sky-200',
  entregue: 'border-emerald-800 text-emerald-200',
  cancelado: 'border-red-900 text-red-200',
  reembolsado: 'border-borda text-suave',
};

async function buscar(token: string) {
  const { data } = await createAdminClient()
    .from('orders')
    .select(
      'id, numero, status, metodo, cliente_nome, entrega, endereco, numero_endereco, cidade, uf, subtotal, desconto, frete, total, mp_link, rastreio, created_at, itens:order_items ( nome, tamanho, cor, preco, quantidade )',
    )
    .eq('token', token)
    .maybeSingle();
  return data as unknown as Pedido | null;
}

// Página que o cliente recebe ao finalizar (e de volta do Mercado Pago).
// O endereço tem um código aleatório impossível de adivinhar.
export default async function PedidoPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ novo?: string; payment_id?: string; collection_id?: string; status?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  if (!UUID.test(token) || !temChaveSecreta()) notFound();

  const [encontrado, loja] = await Promise.all([buscar(token), getLoja()]);
  let pedido = encontrado;
  if (!pedido) notFound();

  // Voltou do Mercado Pago: confirma direto na API dele, sem esperar a notificação.
  const paymentId = sp.payment_id ?? sp.collection_id;
  if (paymentId && /^\d+$/.test(paymentId) && pedido.status === 'aguardando_pagamento' && mpHabilitado()) {
    try {
      await sincronizarPagamento(paymentId);
      pedido = (await buscar(token)) ?? pedido;
    } catch (e) {
      console.error(e);
    }
  }

  const veioDoCheckout = sp.novo === '1' || !!paymentId;
  const status = pedido.status;
  const msgWhats = `Olá! Acabei de fazer o pedido #${pedido.numero} no site (${formatPrice(Number(pedido.total))}).`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      {veioDoCheckout && <LimparSacola />}

      <p className="text-sm text-suave">Pedido #{pedido.numero}</p>
      <h1 className="mt-1 font-display text-3xl text-texto">
        {status === 'pago'
          ? 'Pagamento confirmado!'
          : status === 'aguardando_pagamento' && pedido.metodo === 'whatsapp'
            ? 'Pedido registrado'
            : status === 'aguardando_pagamento'
              ? 'Aguardando o pagamento'
              : STATUS_PEDIDO[status]}
      </h1>
      <span className={`mt-3 inline-block rounded-full border px-3 py-1 text-xs ${COR_STATUS[status]}`}>
        {STATUS_PEDIDO[status]}
      </span>

      <div className="mt-6 space-y-3 text-sm leading-relaxed text-suave">
        {status === 'aguardando_pagamento' && pedido.metodo === 'whatsapp' && (
          <p>
            Envie o número do pedido pelo WhatsApp para a loja confirmar o pagamento e a entrega. Os produtos ficam
            reservados para você por 48 horas.
          </p>
        )}
        {status === 'aguardando_pagamento' && pedido.metodo === 'mercadopago' && (
          <p>
            Assim que o Mercado Pago confirmar o pagamento, esta página muda para &quot;Pago&quot;. No Pix costuma
            levar poucos segundos; atualize a página se precisar. Pedidos sem pagamento em 24h são cancelados.
          </p>
        )}
        {status === 'pago' && (
          <p>Obrigado, {pedido.cliente_nome.split(' ')[0]}! Já estamos separando seu pedido.</p>
        )}
        {status === 'enviado' && pedido.rastreio && (
          <p>
            Código de rastreio: <strong className="text-texto">{pedido.rastreio}</strong>
          </p>
        )}
        <p>Guarde este link para acompanhar o pedido.</p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {status === 'aguardando_pagamento' && pedido.metodo === 'mercadopago' && pedido.mp_link && (
          <a href={pedido.mp_link} className="botao-ouro rounded-full px-7 py-3 text-center font-medium">
            Pagar agora
          </a>
        )}
        <a
          href={whatsappLink(loja.whatsapp, msgWhats)}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 font-medium ${
            pedido.metodo === 'whatsapp' && status === 'aguardando_pagamento'
              ? 'botao-ouro'
              : 'border border-borda text-texto hover:border-ouro hover:text-ouro'
          }`}
        >
          <IconeWhatsapp /> {pedido.metodo === 'whatsapp' ? 'Enviar pedido no WhatsApp' : 'Falar com a loja'}
        </a>
      </div>

      <section className="mt-10 rounded-2xl border border-borda bg-superficie p-6">
        <h2 className="font-display text-lg text-texto">Itens</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {pedido.itens.map((i, n) => (
            <li key={n} className="flex justify-between gap-4">
              <span className="text-texto">
                {i.quantidade}x {i.nome}
                <span className="text-suave">{[i.tamanho, i.cor].filter(Boolean).map((x) => ` · ${x}`).join('')}</span>
              </span>
              <span className="whitespace-nowrap text-texto">{formatPrice(Number(i.preco) * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-1.5 border-t border-borda pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-suave">Subtotal</dt>
            <dd>{formatPrice(Number(pedido.subtotal))}</dd>
          </div>
          {Number(pedido.desconto) > 0 && (
            <div className="flex justify-between">
              <dt className="text-suave">Desconto</dt>
              <dd className="text-emerald-300">− {formatPrice(Number(pedido.desconto))}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-suave">{pedido.entrega === 'retirada' ? 'Retirada na loja' : 'Frete'}</dt>
            <dd>{Number(pedido.frete) === 0 ? 'Grátis' : formatPrice(Number(pedido.frete))}</dd>
          </div>
          <div className="flex justify-between pt-2 text-base">
            <dt className="text-texto">Total</dt>
            <dd className="font-semibold">{formatPrice(Number(pedido.total))}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-suave">
          {pedido.entrega === 'retirada'
            ? `Retirada: ${loja.endereco}`
            : `Entrega: ${pedido.endereco}, ${pedido.numero_endereco} — ${pedido.cidade}/${pedido.uf}`}
        </p>
      </section>

      <Link href="/produtos" className="mt-8 block text-center text-sm text-ouro hover:underline">
        Continuar comprando
      </Link>
    </div>
  );
}
