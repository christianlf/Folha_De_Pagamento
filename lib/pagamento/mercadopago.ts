import { siteUrl } from '@/lib/site';
import { getLoja } from '@/lib/catalogo';

// Integração com o Mercado Pago (Checkout Pro).
// O cliente paga numa página do próprio Mercado Pago: a loja nunca vê nem
// guarda número de cartão. O Access Token fica só no servidor
// (MP_ACCESS_TOKEN no .env.local e na Vercel).
const API = 'https://api.mercadopago.com';

export function mpHabilitado() {
  return !!process.env.MP_ACCESS_TOKEN;
}

function token() {
  const t = process.env.MP_ACCESS_TOKEN;
  if (!t) throw new Error('MP_ACCESS_TOKEN não configurado.');
  return t;
}

export interface DadosPreferencia {
  orderId: string;
  numero: number;
  token: string; // link do cliente acompanhar o pedido
  total: number;
  nome: string;
  email: string;
}

// Cria a "preferência" (o carrinho dentro do Mercado Pago) e devolve o link de pagamento.
export async function criarPreferencia(d: DadosPreferencia): Promise<{ id: string; link: string }> {
  const base = siteUrl();
  const publico = base.startsWith('https://'); // o Mercado Pago só aceita endereços públicos
  const voltar = `${base}/pedido/${d.token}`;
  const expira = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const corpo = {
    items: [
      {
        id: String(d.numero),
        title: `Pedido #${d.numero} — ${(await getLoja()).nome}`,
        quantity: 1,
        unit_price: d.total,
        currency_id: 'BRL',
      },
    ],
    payer: { name: d.nome, email: d.email },
    external_reference: d.orderId,
    back_urls: { success: voltar, pending: voltar, failure: voltar },
    ...(publico ? { auto_return: 'approved', notification_url: `${base}/api/webhooks/mercadopago` } : {}),
    // Pix e cartão. Boleto fica de fora: leva dias para compensar e prenderia o estoque.
    payment_methods: { excluded_payment_types: [{ id: 'ticket' }], installments: 12 },
    expires: true,
    expiration_date_to: expira,
    statement_descriptor: 'FREITASIMPORTS',
  };

  const resp = await fetch(`${API}/checkout/preferences`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token()}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': `pref-${d.orderId}`,
    },
    body: JSON.stringify(corpo),
    cache: 'no-store',
  });
  if (!resp.ok) {
    const texto = await resp.text().catch(() => '');
    throw new Error(`Mercado Pago recusou a preferência (${resp.status}): ${texto.slice(0, 300)}`);
  }
  const json = (await resp.json()) as { id: string; init_point: string };
  return { id: json.id, link: json.init_point };
}

export interface PagamentoMP {
  id: number;
  status: string; // approved, pending, in_process, rejected, cancelled, refunded, charged_back
  status_detail: string | null;
  external_reference: string | null;
  transaction_amount: number | null;
  payment_type_id: string | null; // pix → bank_transfer, credit_card, debit_card...
  date_approved: string | null;
}

// Consulta o pagamento direto na API: é isto que vale, nunca o que veio na notificação.
export async function consultarPagamento(id: string): Promise<PagamentoMP | null> {
  const resp = await fetch(`${API}/v1/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token()}` },
    cache: 'no-store',
  });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error(`Erro ao consultar pagamento ${id} no Mercado Pago (${resp.status}).`);
  return (await resp.json()) as PagamentoMP;
}
