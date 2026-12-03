// Regras de preço, frete e cupom do pedido.
// Este arquivo NÃO importa nada de propósito: as mesmas funções rodam no
// servidor (quem decide o valor cobrado), no navegador (só para mostrar a
// estimativa) e nos testes automáticos (tests/regras.test.ts).

export interface PrecoBanco {
  price: number | string;
  compare_at_price: number | string | null;
  promo_ends_at: string | null;
}

// Preço que vale agora. "price" é o preço com desconto e "compare_at_price"
// o preço normal; se a promoção venceu, volta a valer o preço normal.
export function precoAtual(p: PrecoBanco, agora = Date.now()): { preco: number; precoDe?: number } {
  let preco = Number(p.price);
  let precoDe = p.compare_at_price == null ? undefined : Number(p.compare_at_price);
  const venceu = p.promo_ends_at != null && new Date(p.promo_ends_at).getTime() < agora;
  if (precoDe !== undefined && venceu) {
    preco = precoDe;
    precoDe = undefined;
  }
  if (precoDe !== undefined && precoDe <= preco) precoDe = undefined;
  return { preco, precoDe };
}

// Arredonda para centavos sem erro de ponto flutuante (0,1 + 0,2 = 0,30)
export const centavos = (v: number) => Math.round(v * 100) / 100;

export function limparCep(cep: string) {
  return cep.replace(/\D/g, '');
}

// Frete por faixa de CEP, configurado por loja (Admin → Configurações da loja).
// CEPs com 8 dígitos; faixa vazia = não usa aquela faixa.
export interface RegrasFrete {
  regiao: number; // valor para a região da loja (ex.: Campinas e região)
  regiaoCepInicio: string;
  regiaoCepFim: string;
  estado: number; // valor para o resto do estado
  estadoCepInicio: string;
  estadoCepFim: string;
  outros: number; // demais CEPs do Brasil
  gratisAcima: number; // frete grátis a partir deste subtotal (0 = desligado)
}

export type Entrega = 'retirada' | 'envio';

const naFaixa = (n: number, inicio: string, fim: string) => {
  const a = Number(limparCep(inicio));
  const b = Number(limparCep(fim));
  return limparCep(inicio).length === 8 && limparCep(fim).length === 8 && n >= a && n <= b;
};

// Retorna null quando o CEP é inválido.
export function calcularFrete(
  entrega: Entrega,
  cep: string,
  subtotal: number,
  regras: RegrasFrete,
): number | null {
  if (entrega === 'retirada') return 0;
  const numero = limparCep(cep);
  if (numero.length !== 8) return null;
  if (regras.gratisAcima > 0 && subtotal >= regras.gratisAcima) return 0;
  const n = Number(numero);
  if (naFaixa(n, regras.regiaoCepInicio, regras.regiaoCepFim)) return regras.regiao;
  if (naFaixa(n, regras.estadoCepInicio, regras.estadoCepFim)) return regras.estado;
  return regras.outros;
}

export interface Cupom {
  code: string;
  tipo: 'percentual' | 'valor';
  valor: number | string;
  minimo: number | string | null;
  validade: string | null;
  limite_usos: number | null;
  usos: number;
  active: boolean;
}

export type ResultadoCupom = { ok: true; desconto: number } | { ok: false; erro: string };

// Desconto do cupom sobre o subtotal (nunca maior que o subtotal).
export function aplicarCupom(cupom: Cupom | null, subtotal: number, agora = Date.now()): ResultadoCupom {
  if (!cupom || !cupom.active) return { ok: false, erro: 'Cupom inválido.' };
  if (cupom.validade && new Date(cupom.validade).getTime() < agora) return { ok: false, erro: 'Cupom vencido.' };
  if (cupom.limite_usos != null && cupom.usos >= cupom.limite_usos) {
    return { ok: false, erro: 'Este cupom já atingiu o limite de usos.' };
  }
  const minimo = cupom.minimo == null ? 0 : Number(cupom.minimo);
  if (subtotal < minimo) {
    return { ok: false, erro: `Cupom válido para compras a partir de R$ ${minimo.toFixed(2).replace('.', ',')}.` };
  }
  const valor = Number(cupom.valor);
  const bruto = cupom.tipo === 'percentual' ? (subtotal * Math.min(valor, 100)) / 100 : valor;
  return { ok: true, desconto: centavos(Math.max(0, Math.min(bruto, subtotal))) };
}

export interface ItemCalculo {
  preco: number;
  quantidade: number;
}

export function calcularTotais(itens: ItemCalculo[], desconto: number, frete: number) {
  const subtotal = centavos(itens.reduce((t, i) => t + i.preco * i.quantidade, 0));
  const descontoFinal = centavos(Math.min(Math.max(desconto, 0), subtotal));
  const total = centavos(subtotal - descontoFinal + Math.max(frete, 0));
  return { subtotal, desconto: descontoFinal, frete: centavos(Math.max(frete, 0)), total };
}

// Status do pedido e o texto mostrado para cliente e painel
export const STATUS_PEDIDO = {
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  em_analise: 'Em análise',
  enviado: 'Enviado',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
} as const;

export type StatusPedido = keyof typeof STATUS_PEDIDO;
