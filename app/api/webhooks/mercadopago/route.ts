import { NextResponse, type NextRequest } from 'next/server';
import { validarAssinaturaMP } from '@/lib/pagamento/assinatura';
import { mpHabilitado } from '@/lib/pagamento/mercadopago';
import { sincronizarPagamento } from '@/lib/pedido/confirmar';
import { createAdminClient, temChaveSecreta } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// Notificações do Mercado Pago (Webhooks).
// 1. Confere a assinatura secreta (recusa notificação falsa).
// 2. Anota o id da notificação: se ela chegar de novo, é ignorada.
// 3. Consulta o pagamento NA API do Mercado Pago e só então atualiza o pedido.
// O conteúdo da notificação nunca é usado como prova de pagamento.
export async function POST(request: NextRequest) {
  const segredo = process.env.MP_WEBHOOK_SECRET;
  if (!segredo || !mpHabilitado() || !temChaveSecreta()) {
    console.error('Webhook Mercado Pago: faltam MP_WEBHOOK_SECRET, MP_ACCESS_TOKEN ou SUPABASE_SECRET_KEY.');
    return NextResponse.json({ erro: 'não configurado' }, { status: 503 });
  }

  const url = request.nextUrl;
  let corpo: { id?: string | number; type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    corpo = await request.json();
  } catch {
    // corpo vazio ou inválido: usa só a URL
  }

  const tipo = url.searchParams.get('type') ?? url.searchParams.get('topic') ?? corpo.type ?? '';
  const dataId = url.searchParams.get('data.id') ?? (corpo.data?.id != null ? String(corpo.data.id) : null);

  const valida = validarAssinaturaMP({
    xSignature: request.headers.get('x-signature'),
    xRequestId: request.headers.get('x-request-id'),
    dataId,
    segredo,
  });
  if (!valida) return NextResponse.json({ erro: 'assinatura inválida' }, { status: 401 });

  // Só interessam pagamentos; outros avisos recebem "ok" para não serem reenviados.
  if (tipo !== 'payment' || !dataId || !/^\d+$/.test(dataId)) {
    return NextResponse.json({ ok: true, ignorado: true });
  }

  const supabase = createAdminClient();
  const idEvento = `${corpo.id ?? request.headers.get('x-request-id') ?? ''}:${dataId}:${corpo.action ?? tipo}`;
  const { error: duplicado } = await supabase.from('payment_events').insert({ id_evento: idEvento, tipo });
  if (duplicado) {
    // 23505 = já processada antes
    if (duplicado.code === '23505') return NextResponse.json({ ok: true, duplicado: true });
    console.error('Webhook: erro ao registrar evento', duplicado.message);
    return NextResponse.json({ erro: 'banco' }, { status: 500 });
  }

  try {
    const resultado = await sincronizarPagamento(dataId);
    return NextResponse.json({ ok: true, resultado });
  } catch (e) {
    console.error(e);
    // Apaga o registro para o Mercado Pago tentar de novo mais tarde
    await supabase.from('payment_events').delete().eq('id_evento', idEvento);
    return NextResponse.json({ erro: 'falha ao processar' }, { status: 500 });
  }
}
