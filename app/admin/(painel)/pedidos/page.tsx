import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { estilo } from '@/lib/admin-estilo';
import { createAdminClient, temChaveSecreta } from '@/lib/supabase/admin';
import { STATUS_PEDIDO, type StatusPedido } from '@/lib/pedido/regras';
import { formatPrice } from '@/lib/utils';
import { SeloStatus } from './status';

export const dynamic = 'force-dynamic';

interface Linha {
  id: string;
  numero: number;
  status: StatusPedido;
  metodo: 'mercadopago' | 'whatsapp';
  cliente_nome: string;
  entrega: string;
  total: number;
  created_at: string;
}

const FILTROS: { valor: string; label: string }[] = [
  { valor: 'abertos', label: 'Para resolver' },
  { valor: 'aguardando_pagamento', label: STATUS_PEDIDO.aguardando_pagamento },
  { valor: 'pago', label: 'Pagos (separar e enviar)' },
  { valor: 'enviado', label: STATUS_PEDIDO.enviado },
  { valor: 'todos', label: 'Todos' },
];

export default async function PedidosPage({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { supabase } = await requireAdmin();
  const { filtro = 'abertos' } = await searchParams;

  // Antes de listar, cancela pedidos vencidos (online 24h, WhatsApp 48h) e devolve o estoque
  if (temChaveSecreta()) await createAdminClient().rpc('cancelar_pedidos_vencidos');

  let q = supabase
    .from('orders')
    .select('id, numero, status, metodo, cliente_nome, entrega, total, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (filtro === 'abertos') q = q.in('status', ['aguardando_pagamento', 'pago', 'em_analise']);
  else if (filtro !== 'todos') q = q.eq('status', filtro);
  const { data, error } = await q;
  const pedidos = (data ?? []) as Linha[];

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-3xl text-ouro">Pedidos</h1>
      <p className="mt-1 text-sm text-suave">
        Pedidos online ficam &quot;Pago&quot; sozinhos quando o Mercado Pago confirma. Pedidos pelo WhatsApp você
        marca como pago depois de receber; sem confirmação em 48 h, eles são cancelados e o estoque volta.
      </p>

      {!temChaveSecreta() && (
        <p className="mt-4 rounded-lg border border-amber-900/60 bg-amber-950/40 px-3 py-2 text-sm text-amber-200">
          A loja ainda não registra pedidos: falta a variável SUPABASE_SECRET_KEY no .env.local e na Vercel.
        </p>
      )}
      {error && <p className="mt-4 text-sm text-red-300">Erro ao ler pedidos: {error.message}</p>}

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Filtrar pedidos">
        {FILTROS.map((f) => (
          <Link
            key={f.valor}
            href={`/admin/pedidos?filtro=${f.valor}`}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              filtro === f.valor ? 'border-ouro text-ouro' : 'border-borda text-suave hover:text-texto'
            }`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <div className={`${estilo.card} mt-5 overflow-x-auto p-0`}>
        {pedidos.length === 0 ? (
          <p className="p-5 text-sm text-suave">Nenhum pedido aqui.</p>
        ) : (
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-borda text-left text-suave">
              <tr>
                <th className="px-4 py-3 font-normal">Nº</th>
                <th className="px-4 py-3 font-normal">Data</th>
                <th className="px-4 py-3 font-normal">Cliente</th>
                <th className="px-4 py-3 font-normal">Forma</th>
                <th className="px-4 py-3 text-right font-normal">Total</th>
                <th className="px-4 py-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borda">
              {pedidos.map((p) => (
                <tr key={p.id} className="hover:bg-elevado/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/pedidos/${p.id}`} className="text-ouro hover:underline">
                      #{p.numero}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-suave">
                    {new Date(p.created_at).toLocaleString('pt-BR', {
                      timeZone: 'America/Sao_Paulo',
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </td>
                  <td className="px-4 py-3 text-texto">{p.cliente_nome}</td>
                  <td className="px-4 py-3 text-suave">
                    {p.metodo === 'mercadopago' ? 'Online' : 'WhatsApp'} · {p.entrega === 'envio' ? 'envio' : 'retirada'}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-texto">{formatPrice(Number(p.total))}</td>
                  <td className="px-4 py-3">
                    <SeloStatus status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
