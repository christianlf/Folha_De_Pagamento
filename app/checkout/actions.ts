'use server';

import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { createAdminClient, temChaveSecreta } from '@/lib/supabase/admin';
import { criarPreferencia, mpHabilitado } from '@/lib/pagamento/mercadopago';
import { getLoja } from '@/lib/catalogo';
import { dentroDoLimite } from '@/lib/limite';
import { avisarDono } from '@/lib/aviso';
import {
  aplicarCupom,
  calcularFrete,
  calcularTotais,
  limparCep,
  precoAtual,
  type Cupom,
} from '@/lib/pedido/regras';

// Finaliza o pedido. TUDO que envolve dinheiro é recalculado aqui no
// servidor, com os preços do banco: o navegador só manda "quais variações
// e quantas". Qualquer preço vindo do navegador é ignorado.

export type EstadoCheckout = { erro?: string };

const texto = (max: number) => z.string().trim().max(max);

const Schema = z
  .object({
    nome: texto(120).min(3, 'Digite seu nome completo.'),
    email: z.string().trim().toLowerCase().email('E-mail inválido.').max(160),
    telefone: z
      .string()
      .transform((v) => v.replace(/\D/g, ''))
      .pipe(z.string().min(10, 'Telefone com DDD, só números.').max(13)),
    entrega: z.enum(['retirada', 'envio']),
    cep: texto(9).optional().default(''),
    endereco: texto(160).optional().default(''),
    numero: texto(20).optional().default(''),
    complemento: texto(80).optional().default(''),
    bairro: texto(80).optional().default(''),
    cidade: texto(80).optional().default(''),
    uf: texto(2).optional().default(''),
    observacao: texto(500).optional().default(''),
    cupom: texto(30).optional().default(''),
    metodo: z.enum(['mercadopago', 'whatsapp']),
    aceite: z.literal('on', { message: 'Aceite a política de trocas e privacidade para continuar.' }),
    itens: z
      .array(z.object({ variantId: z.string().uuid(), quantidade: z.number().int().min(1).max(20) }))
      .min(1, 'Sua sacola está vazia.')
      .max(30),
  })
  .superRefine((d, ctx) => {
    if (d.entrega !== 'envio') return;
    if (limparCep(d.cep).length !== 8) ctx.addIssue({ code: 'custom', message: 'CEP inválido.' });
    if (!d.endereco || !d.numero || !d.bairro || !d.cidade || d.uf.length !== 2) {
      ctx.addIssue({ code: 'custom', message: 'Preencha o endereço completo para entrega.' });
    }
  });

interface VarianteBanco {
  id: string;
  size: string;
  color: string;
  stock: number;
  product: {
    id: string;
    name: string;
    price: number | string;
    compare_at_price: number | string | null;
    promo_ends_at: string | null;
    active: boolean;
    sales_paused: boolean;
  } | null;
}

export async function finalizarPedido(_anterior: EstadoCheckout, formData: FormData): Promise<EstadoCheckout> {
  if (!temChaveSecreta()) {
    return { erro: 'A loja ainda não está recebendo pedidos pelo site. Fale com a gente pelo WhatsApp.' };
  }

  let itensBrutos: unknown = [];
  try {
    itensBrutos = JSON.parse(String(formData.get('itens') ?? '[]'));
  } catch {
    return { erro: 'Sacola inválida. Recarregue a página.' };
  }
  const entrada = Object.fromEntries(
    [...formData.entries()].filter(([k]) => k !== 'itens').map(([k, v]) => [k, String(v)]),
  );
  const lido = Schema.safeParse({ ...entrada, itens: itensBrutos });
  if (!lido.success) return { erro: lido.error.issues[0]?.message ?? 'Confira os dados do pedido.' };
  const d = lido.data;

  if (d.metodo === 'mercadopago' && !mpHabilitado()) {
    return { erro: 'Pagamento online indisponível no momento. Escolha finalizar pelo WhatsApp.' };
  }

  // Contra robôs: no máximo 5 tentativas de pedido a cada 10 minutos por IP
  if (!(await dentroDoLimite('checkout', 5, 600))) {
    return { erro: 'Muitas tentativas seguidas. Aguarde alguns minutos ou fale com a gente pelo WhatsApp.' };
  }

  const supabase = createAdminClient();

  // Junta quantidades da mesma variação
  const qtdPorVariante = new Map<string, number>();
  for (const i of d.itens) qtdPorVariante.set(i.variantId, (qtdPorVariante.get(i.variantId) ?? 0) + i.quantidade);
  const codigoCupom = d.cupom ? d.cupom.toUpperCase() : '';
  const buscarVariantes = () =>
    supabase
      .from('product_variants')
      .select(
        'id, size, color, stock, product:products ( id, name, price, compare_at_price, promo_ends_at, active, sales_paused )',
      )
      .in('id', [...qtdPorVariante.keys()]);

  // As consultas não dependem uma da outra: vão ao banco AO MESMO TEMPO
  // (como as threads com start()/join() do trabalho de PPeD). Antes eram em
  // fila, uma esperando a outra. A conferência final de estoque continua
  // sendo feita dentro do banco, de forma atômica, pelo criar_pedido.
  const [abertos, , resVariantes, resCupom, loja] = await Promise.all([
    // Pedido pelo WhatsApp reserva estoque sem pagar: no máximo 2 em aberto por telefone
    d.metodo === 'whatsapp'
      ? supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('cliente_telefone', d.telefone)
          .eq('metodo', 'whatsapp')
          .eq('status', 'aguardando_pagamento')
      : null,
    // Libera o estoque de pedidos online abandonados antes de reservar de novo
    supabase.rpc('cancelar_pedidos_vencidos'),
    buscarVariantes(),
    codigoCupom
      ? supabase
          .from('coupons')
          .select('code, tipo, valor, minimo, validade, limite_usos, usos, active')
          .eq('code', codigoCupom)
          .maybeSingle()
      : null,
    getLoja(), // regras de frete desta loja
  ]);

  if (abertos && (abertos.count ?? 0) >= 2) {
    return {
      erro: 'Você já tem pedidos aguardando confirmação no WhatsApp. Fale com a loja para concluir ou cancelar antes de fazer outro.',
    };
  }
  const { data: variantes, error: erroVar } = resVariantes;
  if (erroVar) return { erro: 'Não foi possível conferir os produtos. Tente de novo.' };

  let linhas = (variantes ?? []) as unknown as VarianteBanco[];
  // Caso raro: o estoque foi lido no mesmo instante em que pedidos vencidos
  // eram cancelados. Se faltar algo, lê de novo (agora o cancelamento já terminou).
  const faltaEstoque = [...qtdPorVariante].some(([id, qtd]) => (linhas.find((l) => l.id === id)?.stock ?? 0) < qtd);
  if (faltaEstoque) {
    const { data: deNovo } = await buscarVariantes();
    if (deNovo) linhas = deNovo as unknown as VarianteBanco[];
  }
  const itens: {
    variant_id: string;
    product_id: string;
    nome: string;
    tamanho: string | null;
    cor: string | null;
    preco: number;
    quantidade: number;
  }[] = [];
  for (const [variantId, quantidade] of qtdPorVariante) {
    const v = linhas.find((l) => l.id === variantId);
    if (!v?.product || !v.product.active) return { erro: 'Um produto da sacola não está mais disponível.' };
    if (v.product.sales_paused) return { erro: `"${v.product.name}" está com as vendas pausadas.` };
    if (v.stock < quantidade) {
      return {
        erro:
          v.stock > 0
            ? `Só restam ${v.stock} unidade(s) de "${v.product.name}". Ajuste a sacola.`
            : `"${v.product.name}" esgotou.`,
      };
    }
    itens.push({
      variant_id: v.id,
      product_id: v.product.id,
      nome: v.product.name,
      tamanho: v.size === 'Único' ? null : v.size,
      cor: v.color === 'Padrão' ? null : v.color,
      preco: precoAtual(v.product).preco,
      quantidade,
    });
  }

  const { subtotal } = calcularTotais(itens, 0, 0);

  let desconto = 0;
  if (codigoCupom) {
    const r = aplicarCupom((resCupom?.data ?? null) as Cupom | null, subtotal);
    if (!r.ok) return { erro: r.erro };
    desconto = r.desconto;
  }

  const frete = calcularFrete(d.entrega, d.cep, subtotal - desconto, loja.frete);
  if (frete === null) return { erro: 'CEP inválido.' };

  const totais = calcularTotais(itens, desconto, frete);
  if (totais.total <= 0 && d.metodo === 'mercadopago') {
    return { erro: 'Total inválido para pagamento online.' };
  }

  const envio = d.entrega === 'envio';
  const { data: criado, error: erroPedido } = await supabase.rpc('criar_pedido', {
    p_pedido: {
      metodo: d.metodo,
      cliente_nome: d.nome,
      cliente_email: d.email,
      cliente_telefone: d.telefone,
      entrega: d.entrega,
      cep: envio ? limparCep(d.cep) : null,
      endereco: envio ? d.endereco : null,
      numero_endereco: envio ? d.numero : null,
      complemento: envio ? d.complemento || null : null,
      bairro: envio ? d.bairro : null,
      cidade: envio ? d.cidade : null,
      uf: envio ? d.uf.toUpperCase() : null,
      observacao: d.observacao || null,
      subtotal: totais.subtotal,
      desconto: totais.desconto,
      frete: totais.frete,
      total: totais.total,
      cupom: codigoCupom || null,
    },
    p_itens: itens,
  });
  if (erroPedido) {
    const msg = erroPedido.message.startsWith('ESTOQUE:') ? erroPedido.message.replace('ESTOQUE: ', '') : null;
    console.error('Erro ao criar pedido:', erroPedido.message);
    return { erro: msg ?? 'Não foi possível registrar o pedido. Tente de novo em instantes.' };
  }
  const pedido = (criado as { id: string; numero: number; token: string }[])[0];

  if (d.metodo === 'whatsapp') {
    // O e-mail para o dono sai DEPOIS da resposta: o cliente não espera por ele
    after(() =>
      avisarDono({
        id: pedido.id,
        numero: pedido.numero,
        motivo: 'whatsapp',
        cliente: d.nome,
        total: totais.total,
        itens: itens.map((i) => ({ nome: i.nome, quantidade: i.quantidade })),
      }),
    );
    redirect(`/pedido/${pedido.token}?novo=1`);
  }

  let link: string;
  try {
    const pref = await criarPreferencia({
      orderId: pedido.id,
      numero: pedido.numero,
      token: pedido.token,
      total: totais.total,
      nome: d.nome,
      email: d.email,
    });
    link = pref.link;
    await supabase.from('orders').update({ mp_preference_id: pref.id, mp_link: pref.link }).eq('id', pedido.id);
  } catch (e) {
    console.error(e);
    // Sem link de pagamento o pedido não serve: cancela e devolve o estoque
    await supabase
      .from('orders')
      .update({ status: 'cancelado', nota_interna: 'Falha ao gerar o pagamento no Mercado Pago.' })
      .eq('id', pedido.id);
    await supabase.rpc('devolver_estoque', { p_order: pedido.id });
    return { erro: 'Não foi possível abrir o pagamento agora. Tente de novo ou finalize pelo WhatsApp.' };
  }

  redirect(link);
}

// Confere um cupom para mostrar o desconto antes de finalizar.
// (Na finalização ele é conferido de novo; isto aqui é só a prévia.)
export async function conferirCupom(codigo: string, subtotal: number): Promise<{ desconto?: number; erro?: string }> {
  if (!temChaveSecreta()) return { erro: 'Cupons indisponíveis no momento.' };
  const code = String(codigo ?? '')
    .trim()
    .toUpperCase()
    .slice(0, 30);
  if (code.length < 3) return { erro: 'Digite o código do cupom.' };
  // Contra quem tenta adivinhar códigos: 10 consultas a cada 10 minutos por IP.
  // A contagem e a busca do cupom saem juntas; se passou do limite, a resposta
  // do cupom é descartada sem ser usada.
  const [permitido, { data }] = await Promise.all([
    dentroDoLimite('cupom', 10, 600),
    createAdminClient()
      .from('coupons')
      .select('code, tipo, valor, minimo, validade, limite_usos, usos, active')
      .eq('code', code)
      .maybeSingle(),
  ]);
  if (!permitido) return { erro: 'Muitas tentativas. Aguarde alguns minutos para testar outro cupom.' };
  const r = aplicarCupom(data as Cupom | null, Number(subtotal) || 0);
  return r.ok ? { desconto: r.desconto } : { erro: r.erro };
}
