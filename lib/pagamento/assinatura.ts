import { createHmac, timingSafeEqual } from 'node:crypto';

// Confere se a notificação veio mesmo do Mercado Pago.
// O Mercado Pago manda o cabeçalho  x-signature: ts=<tempo>,v1=<hash>
// e o hash é um HMAC-SHA256, com a "assinatura secreta" do painel, de:
//   id:<data.id>;request-id:<x-request-id>;ts:<ts>;
// (data.id em minúsculas quando for alfanumérico). Partes ausentes saem do texto.
// Documentação: Mercado Pago → Notificações → Webhooks → "Validar origem".
export function validarAssinaturaMP(params: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  segredo: string;
}): boolean {
  const { xSignature, xRequestId, dataId, segredo } = params;
  if (!xSignature || !segredo) return false;

  let ts = '';
  let v1 = '';
  for (const parte of xSignature.split(',')) {
    const [chave, ...resto] = parte.split('=');
    const valor = resto.join('=').trim();
    if (chave?.trim() === 'ts') ts = valor;
    if (chave?.trim() === 'v1') v1 = valor;
  }
  if (!ts || !/^[0-9a-f]{64}$/i.test(v1)) return false;

  const id = dataId && /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let manifesto = '';
  if (id) manifesto += `id:${id};`;
  if (xRequestId) manifesto += `request-id:${xRequestId};`;
  manifesto += `ts:${ts};`;

  const esperado = createHmac('sha256', segredo).update(manifesto).digest();
  const recebido = Buffer.from(v1, 'hex');
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
}
