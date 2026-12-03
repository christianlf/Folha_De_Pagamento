import { siteUrl } from '@/lib/site';
import { formatPrice } from '@/lib/utils';
import { getLoja } from '@/lib/catalogo';

// Avisa o dono por e-mail quando entra um pedido para ele resolver.
// Usa o Resend (resend.com, plano grátis). Precisa de RESEND_API_KEY e
// AVISO_EMAIL; sem elas, não envia nada e o pedido segue normal (aparece no painel).
// Um erro aqui nunca atrapalha a venda.
export async function avisarDono(pedido: {
  id: string;
  numero: number;
  motivo: 'whatsapp' | 'pago' | 'analise';
  cliente: string;
  total: number;
  itens?: { nome: string; quantidade: number }[];
}) {
  const chave = process.env.RESEND_API_KEY;
  const para = process.env.AVISO_EMAIL;
  if (!chave || !para) return;
  const { nome: nomeLoja } = await getLoja();

  const titulo = {
    whatsapp: `Novo pedido #${pedido.numero} pelo WhatsApp: aguardando o cliente chamar`,
    pago: `Pedido #${pedido.numero} pago: separar e enviar`,
    analise: `Pedido #${pedido.numero} em análise: conferir no painel`,
  }[pedido.motivo];

  const linhas = [
    titulo,
    '',
    `Cliente: ${pedido.cliente}`,
    `Total: ${formatPrice(pedido.total)}`,
    ...(pedido.itens?.length ? ['', 'Itens:', ...pedido.itens.map((i) => `- ${i.quantidade}x ${i.nome}`)] : []),
    '',
    `Abrir no painel: ${siteUrl()}/admin/pedidos/${pedido.id}`,
  ];

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.AVISO_REMETENTE || `${nomeLoja.replace(/[<>"]/g, '')} <onboarding@resend.dev>`,
        to: [para],
        subject: titulo,
        text: linhas.join('\n'),
      }),
      cache: 'no-store',
    });
    if (!resp.ok) console.error('Aviso por e-mail falhou:', resp.status, await resp.text().catch(() => ''));
  } catch (e) {
    console.error('Aviso por e-mail falhou:', e);
  }
}
