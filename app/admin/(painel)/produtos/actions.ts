'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin';
import { apagarFotos, atualizarLoja, criarSlug, slugUnico, type Resultado } from '@/lib/admin-acoes';

const dinheiro = z.number({ message: 'Preço inválido' }).min(0, 'O preço não pode ser negativo').max(1_000_000);

const ProdutoSchema = z
  .object({
    id: z.string().optional(),
    nome: z.string().trim().min(2, 'Digite o nome do produto').max(120),
    descricao: z.string().trim().max(4000).default(''),
    categoriaId: z.string().nullable(),
    preco: dinheiro,
    precoPromocional: dinheiro.nullable(),
    promoAte: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    destaque: z.boolean(),
    novo: z.boolean(),
    ativo: z.boolean(),
    vendasPausadas: z.boolean(),
    prioridade: z.number().int().min(0).max(1000),
    fotos: z.array(z.object({ url: z.string().url(), alt: z.string().max(200).optional() })).max(10),
    variacoes: z
      .array(
        z.object({
          id: z.string().optional(),
          tamanho: z.string().trim().min(1).max(30),
          cor: z.string().trim().min(1).max(40),
          corHex: z.string().max(9).nullable().optional(),
          estoque: z.number().int().min(0).max(100000),
        }),
      )
      .min(1, 'Adicione pelo menos um tamanho/estoque'),
  })
  .refine((d) => d.precoPromocional === null || d.precoPromocional < d.preco, {
    message: 'O preço promocional precisa ser menor que o preço normal',
  });

export type ProdutoDados = z.input<typeof ProdutoSchema>;

export async function salvarProduto(dados: ProdutoDados): Promise<Resultado> {
  const { supabase } = await requireAdmin();

  const r = ProdutoSchema.safeParse(dados);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? 'Dados inválidos' };
  const d = r.data;

  // Na loja: price = o que o cliente paga; compare_at_price = preço "de" riscado
  const emPromocao = d.precoPromocional !== null;
  const linha = {
    name: d.nome,
    description: d.descricao,
    category_id: d.categoriaId || null,
    price: emPromocao ? d.precoPromocional : d.preco,
    compare_at_price: emPromocao ? d.preco : null,
    promo_ends_at: emPromocao && d.promoAte ? `${d.promoAte}T23:59:59-03:00` : null,
    is_featured: d.destaque,
    is_new: d.novo,
    active: d.ativo,
    sales_paused: d.vendasPausadas,
    priority: d.prioridade,
  };

  let produtoId = d.id;
  let fotosAntigas: string[] = [];

  if (produtoId) {
    const { data: antigas } = await supabase.from('product_images').select('url').eq('product_id', produtoId);
    fotosAntigas = (antigas ?? []).map((f: { url: string }) => f.url);
    const { error } = await supabase.from('products').update(linha).eq('id', produtoId);
    if (error) return { ok: false, erro: `Não foi possível salvar: ${error.message}` };
  } else {
    const slug = await slugUnico(supabase, 'products', criarSlug(d.nome));
    const { data, error } = await supabase
      .from('products')
      .insert({ ...linha, slug })
      .select('id')
      .single();
    if (error || !data) return { ok: false, erro: `Não foi possível criar: ${error?.message}` };
    produtoId = data.id as string;
  }

  // Fotos: substitui a lista inteira, na ordem escolhida
  await supabase.from('product_images').delete().eq('product_id', produtoId);
  if (d.fotos.length) {
    const { error } = await supabase
      .from('product_images')
      .insert(d.fotos.map((f, i) => ({ product_id: produtoId, url: f.url, alt: f.alt || d.nome, position: i })));
    if (error) return { ok: false, erro: `Produto salvo, mas houve erro nas fotos: ${error.message}` };
  }
  const removidas = fotosAntigas.filter((u) => !d.fotos.some((f) => f.url === u));
  if (removidas.length) await apagarFotos(supabase, removidas);

  // Tamanhos/cores: atualiza os que já existiam, cria os novos, apaga os removidos
  const { data: existentes } = await supabase.from('product_variants').select('id').eq('product_id', produtoId);
  const manter = new Set(d.variacoes.filter((v) => v.id).map((v) => v.id as string));
  const apagar = (existentes ?? []).map((v: { id: string }) => v.id).filter((id) => !manter.has(id));
  if (apagar.length) await supabase.from('product_variants').delete().in('id', apagar);

  for (const v of d.variacoes) {
    const valores = { size: v.tamanho, color: v.cor, color_hex: v.corHex || null, stock: v.estoque };
    const { error } = v.id
      ? await supabase.from('product_variants').update(valores).eq('id', v.id).eq('product_id', produtoId)
      : await supabase.from('product_variants').insert({ ...valores, product_id: produtoId });
    if (error) return { ok: false, erro: `Produto salvo, mas houve erro nos tamanhos: ${error.message}` };
  }

  atualizarLoja();
  redirect(`/admin/produtos?ok=${encodeURIComponent(`"${d.nome}" salvo.`)}`);
}

export async function alternarProduto(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const campo = String(formData.get('campo') ?? '');
  const valor = formData.get('valor') === 'true';
  if (!id || !['active', 'is_featured', 'sales_paused'].includes(campo)) return;

  const { error } = await supabase
    .from('products')
    .update({ [campo]: valor })
    .eq('id', id);
  atualizarLoja();
  // volta para a mesma lista (com o mesmo filtro/busca)
  const volta = String(formData.get('volta') ?? '');
  const destino = volta.startsWith('/admin/produtos') ? volta : '/admin/produtos';
  redirect(error ? `/admin/produtos?erro=${encodeURIComponent(error.message)}` : destino);
}

export async function excluirProduto(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  if (!id) return;

  const { data: fotos } = await supabase.from('product_images').select('url').eq('product_id', id);
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) redirect(`/admin/produtos?erro=${encodeURIComponent(`Não foi possível excluir: ${error.message}`)}`);

  await apagarFotos(
    supabase,
    (fotos ?? []).map((f: { url: string }) => f.url),
  );
  atualizarLoja();
  redirect(`/admin/produtos?ok=${encodeURIComponent('Produto excluído.')}`);
}
