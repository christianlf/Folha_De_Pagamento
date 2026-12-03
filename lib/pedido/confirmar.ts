import { after } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { consultarPagamento } from '@/lib/pagamento/mercadopago';
import { avisarDono } from '@/lib/aviso';

// Busca o pagamento NA API do Mercado Pago e registra o resultado no pedido.
// Usado pelo webhook e pela página de retorno do cliente. Pode ser chamado
// várias vezes para o mesmo pagamento sem problema (a função do banco é idempotente).
export async function sincronizarPagamento(paymentId: string): Promise<string> {
  const pagamento = await consultarPagamento(paymentId);
  if (!pagamento) return 'pagamento-nao-encontrado';
  if (!pagamento.external_reference) return 'sem-pedido';

  const { data, error } = await createAdminClient().rpc('registrar_pagamento', {
    p_order: pagamento.external_reference,
    p_id_externo: String(pagamento.id),
    p_status: pagamento.status,
    p_status_detalhe: pagamento.status_detail,
    p_metodo: pagamento.payment_type_id,
    p_valor: pagamento.transaction_amount,
    p_aprovado_em: pagamento.date_approved,
  });
  if (error) throw new Error(`Erro ao registrar pagamento ${paymentId}: ${error.message}`);
  const resultado = String(data);

  // Avisa o dono só na mudança (a função do banco responde "ja-pago" nas repetições).
  // Roda DEPOIS da resposta (after): o Mercado Pago e o cliente não esperam o e-mail.
  if (resultado === 'pago' || resultado === 'valor-divergente' || resultado === 'pago-apos-cancelamento') {
    const orderId = pagamento.external_reference;
    after(() => avisarSobrePagamento(orderId, resultado === 'pago' ? 'pago' : 'analise'));
  }
  return resultado;
}

async function avisarSobrePagamento(orderId: string, motivo: 'pago' | 'analise') {
  const { data: pedido } = await createAdminClient()
    .from('orders')
    .select('id, numero, cliente_nome, total, itens:order_items ( nome, quantidade )')
    .eq('id', orderId)
    .maybeSingle();
  if (!pedido) return;
  const p = pedido as unknown as {
    id: string;
    numero: number;
    cliente_nome: string;
    total: number;
    itens: { nome: string; quantidade: number }[];
  };
  await avisarDono({
    id: p.id,
    numero: p.numero,
    motivo,
    cliente: p.cliente_nome,
    total: Number(p.total),
    itens: p.itens,
  });
}
