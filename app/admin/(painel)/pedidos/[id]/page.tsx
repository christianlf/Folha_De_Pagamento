import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { estilo } from '@/lib/admin-estilo';
import { Aviso, BotaoExcluir, BotaoSalvar } from '@/components/admin/ui';
import { type StatusPedido } from '@/lib/pedido/regras';
import { whatsappLink } from '@/lib/loja';
import { getLoja } from '@/lib/catalogo';
import { formatPrice } from '@/lib/utils';
import { SeloStatus } from '../status';
import { atualizarPedido } from '../actions';

export const dynamic = 'force-dynamic';

interface Pedido {
  id: string;
  numero: number;
  token: string;
  status: StatusPedido;
  metodo: 'mercadopago' | 'whatsapp';
  cliente_nome: string;
  cliente_email: string;
  cliente_telefone: string;
  entrega: 'retirada' | 'envio';
  cep: string | null;
  endereco: string | null;
  numero_endereco: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  observacao: string | null;
  subtotal: number;
  desconto: number;
  frete: number;
  total: number;
  cupom: string | null;
  rastreio: string | null;
  nota_interna: string | null;
  pago_em: string | null;
  created_at: string;
  itens: { id: string; nome: string; tamanho: string | null; cor: string | null; preco: number; quantidade: number }[];
  pagamentos: {
    id_externo: string;
    status: string;
    metodo: string | null;
    valor: number | null;
    aprovado_em: string | null;
  }[];
}

const data = (d: string | null) =>
  d
    ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
    : '—';

export default async function PedidoAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const { ok, erro } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { data: bruto } = await supabase
    .from('orders')
    .select(
      '*, itens:order_items ( id, nome, tamanho, cor, preco, quantidade ), pagamentos:payments ( id_externo, status, metodo, valor, aprovado_em )',
    )
    .eq('id', id)
    .maybeSingle();
  if (!bruto) notFound();
  const p = bruto as unknown as Pedido;

  const telefone = p.cliente_telefone.startsWith('55') ? p.cliente_telefone : `55${p.cliente_telefone}`;
  const { nome: nomeLoja } = await getLoja();
  const msgCliente = `Olá, ${p.cliente_nome.split(' ')[0]}! Aqui é da ${nomeLoja}, sobre o seu pedido #${p.numero}.`;
  const linkCliente = whatsappLink(telefone, msgCliente);

  return (
    <div className="max-w-4xl">
      <Link href="/admin/pedidos" className="text-sm text-suave hover:text-texto">
        ← Pedidos
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl text-ouro">Pedido #{p.numero}</h1>
        <SeloStatus status={p.status} />
      </div>
      <p className="mt-1 text-sm text-suave">
        {data(p.created_at)} · {p.metodo === 'mercadopago' ? 'Pagamento online (Mercado Pago)' : 'Combinado pelo WhatsApp'}
        {p.pago_em && ` · pago em ${data(p.pago_em)}`}
      </p>

      <div className="mt-5 space-y-2">
        {ok && <Aviso tipo="ok">{ok}</Aviso>}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        {p.nota_interna && (
          <Aviso tipo="erro">
            <span className="whitespace-pre-line">{p.nota_interna}</span>
          </Aviso>
        )}
      </div>

      {/* Ações possíveis para o status atual */}
      <section className={`${estilo.card} mt-6 flex flex-wrap items-end gap-3`}>
        {p.status === 'aguardando_pagamento' && p.metodo === 'whatsapp' && (
          <form action={atualizarPedido}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="status" value="pago" />
            <BotaoSalvar>Recebi o pagamento</BotaoSalvar>
          </form>
        )}
        {(p.status === 'pago' || p.status === 'em_analise') && p.entrega === 'envio' && (
          <form action={atualizarPedido} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="status" value="enviado" />
            <label>
              <span className={estilo.label}>Código de rastreio (opcional)</span>
              <input name="rastreio" maxLength={60} className={estilo.input} />
            </label>
            <BotaoSalvar>Marcar como enviado</BotaoSalvar>
          </form>
        )}
        {(p.status === 'enviado' || (p.status === 'pago' && p.entrega === 'retirada')) && (
          <form action={atualizarPedido}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="status" value="entregue" />
            <BotaoSalvar>{p.entrega === 'retirada' ? 'Cliente retirou' : 'Marcar como entregue'}</BotaoSalvar>
          </form>
        )}
        {(p.status === 'aguardando_pagamento' || p.status === 'em_analise') && (
          <form action={atualizarPedido}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="status" value="cancelado" />
            <BotaoExcluir mensagem={`Cancelar o pedido #${p.numero}? O estoque dos itens volta para a loja.`}>
              Cancelar pedido
            </BotaoExcluir>
          </form>
        )}
        <a href={linkCliente} target="_blank" rel="noopener noreferrer" className={estilo.botaoSecundario}>
          Chamar cliente no WhatsApp
        </a>
        <Link href={`/pedido/${p.token}`} target="_blank" className={estilo.botaoSecundario}>
          Página do cliente ↗
        </Link>
        {p.metodo === 'mercadopago' && (p.status === 'pago' || p.status === 'enviado' || p.status === 'entregue') && (
          <p className="w-full text-xs text-suave">
            Para devolver o dinheiro, faça o reembolso no painel do Mercado Pago: o pedido muda para
            &quot;Reembolsado&quot; sozinho.
          </p>
        )}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className={estilo.card}>
          <h2 className="font-display text-lg text-texto">Cliente</h2>
          <div className="mt-3 space-y-1 text-sm">
            <p className="text-texto">{p.cliente_nome}</p>
            <p className="text-suave">{p.cliente_email}</p>
            <p className="text-suave">{p.cliente_telefone}</p>
          </div>
          <h2 className="mt-5 font-display text-lg text-texto">Entrega</h2>
          <p className="mt-2 text-sm text-suave">
            {p.entrega === 'retirada' ? (
              'Retirada na loja'
            ) : (
              <>
                {p.endereco}, {p.numero_endereco}
                {p.complemento ? ` — ${p.complemento}` : ''}
                <br />
                {p.bairro} · {p.cidade}/{p.uf} · CEP {p.cep}
              </>
            )}
          </p>
          {p.rastreio && <p className="mt-2 text-sm text-texto">Rastreio: {p.rastreio}</p>}
          {p.observacao && <p className="mt-3 text-sm text-texto">Obs.: {p.observacao}</p>}
        </section>

        <section className={estilo.card}>
          <h2 className="font-display text-lg text-texto">Itens</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {p.itens.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span className="text-texto">
                  {i.quantidade}x {i.nome}
                  <span className="text-suave">{[i.tamanho, i.cor].filter(Boolean).map((x) => ` · ${x}`).join('')}</span>
                </span>
                <span className="whitespace-nowrap">{formatPrice(Number(i.preco) * i.quantidade)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-borda pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-suave">Subtotal</dt>
              <dd>{formatPrice(Number(p.subtotal))}</dd>
            </div>
            {Number(p.desconto) > 0 && (
              <div className="flex justify-between">
                <dt className="text-suave">Cupom {p.cupom}</dt>
                <dd>− {formatPrice(Number(p.desconto))}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-suave">Frete</dt>
              <dd>{formatPrice(Number(p.frete))}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Total</dt>
              <dd>{formatPrice(Number(p.total))}</dd>
            </div>
          </dl>
        </section>
      </div>

      {p.pagamentos.length > 0 && (
        <section className={`${estilo.card} mt-6`}>
          <h2 className="font-display text-lg text-texto">Pagamentos no Mercado Pago</h2>
          <ul className="mt-3 divide-y divide-borda text-sm">
            {p.pagamentos.map((pg) => (
              <li key={pg.id_externo} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="text-texto">
                  #{pg.id_externo} · {pg.metodo ?? '—'}
                </span>
                <span className="text-suave">
                  {pg.status} · {pg.valor != null ? formatPrice(Number(pg.valor)) : '—'} · {data(pg.aprovado_em)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
