import { STATUS_PEDIDO, type StatusPedido } from '@/lib/pedido/regras';

const COR: Record<StatusPedido, string> = {
  aguardando_pagamento: 'bg-amber-950/60 text-amber-200',
  pago: 'bg-emerald-950/60 text-emerald-200',
  em_analise: 'bg-orange-950/60 text-orange-200',
  enviado: 'bg-sky-950/60 text-sky-200',
  entregue: 'bg-elevado text-suave',
  cancelado: 'bg-red-950/60 text-red-200',
  reembolsado: 'bg-elevado text-suave',
};

export function SeloStatus({ status }: { status: StatusPedido }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs ${COR[status]}`}>{STATUS_PEDIDO[status]}</span>;
}
