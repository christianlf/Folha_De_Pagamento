'use server';

import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';

const STATUS_PERMITIDOS = ['pago', 'enviado', 'entregue', 'cancelado'] as const;

// Muda o status do pedido. As regras (ex.: pedido online só fica "pago"
// pelo Mercado Pago, cancelar devolve o estoque) ficam no banco, na função
// admin_atualizar_pedido, para valerem mesmo se alguém tentar por fora.
export async function atualizarPedido(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? '');
  const rastreio = String(formData.get('rastreio') ?? '').trim().slice(0, 60);
  const voltar = (q: string) => redirect(`/admin/pedidos/${id}?${q}`);

  if (!/^[0-9a-f-]{36}$/i.test(id) || !(STATUS_PERMITIDOS as readonly string[]).includes(status)) {
    voltar(`erro=${encodeURIComponent('Ação inválida.')}`);
  }

  const { error } = await supabase.rpc('admin_atualizar_pedido', {
    p_order: id,
    p_status: status,
    p_rastreio: rastreio || null,
  });
  if (error) voltar(`erro=${encodeURIComponent(error.message)}`);
  voltar(`ok=${encodeURIComponent('Pedido atualizado.')}`);
}
