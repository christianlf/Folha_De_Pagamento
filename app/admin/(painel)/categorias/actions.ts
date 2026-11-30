'use server';

import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { atualizarLoja, criarSlug, slugUnico } from '@/lib/admin-acoes';

const voltar = (msg: string, tipo: 'ok' | 'erro' = 'ok') =>
  redirect(`/admin/categorias?${tipo}=${encodeURIComponent(msg)}`);

export async function criarCategoria(formData: FormData) {
  const { supabase } = await requireAdmin();
  const nome = String(formData.get('nome') ?? '').trim();
  if (!nome) voltar('Digite o nome da categoria.', 'erro');

  const { data: ultima } = await supabase
    .from('categories')
    .select('position')
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();

  const slug = await slugUnico(supabase, 'categories', criarSlug(nome));
  const { error } = await supabase
    .from('categories')
    .insert({ name: nome, slug, position: (ultima?.position ?? 0) + 1 });
  if (error) voltar(`Não foi possível criar: ${error.message}`, 'erro');

  atualizarLoja();
  voltar(`Categoria "${nome}" criada.`);
}

export async function salvarCategoria(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const nome = String(formData.get('nome') ?? '').trim();
  const descricao = String(formData.get('descricao') ?? '')
    .trim()
    .slice(0, 80);
  const posicao = Number(formData.get('posicao') ?? 0);
  const ativa = formData.get('ativa') === 'on';
  if (!id || !nome) voltar('O nome não pode ficar vazio.', 'erro');

  const { error } = await supabase
    .from('categories')
    .update({
      name: nome,
      description: descricao || null,
      position: Number.isFinite(posicao) ? posicao : 0,
      active: ativa,
    })
    .eq('id', id);
  if (error) voltar(`Não foi possível salvar: ${error.message}`, 'erro');

  atualizarLoja();
  voltar(`Categoria "${nome}" salva.`);
}

export async function excluirCategoria(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  // Os produtos dessa categoria NÃO são apagados: ficam "sem categoria".
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) voltar(`Não foi possível excluir: ${error.message}`, 'erro');

  atualizarLoja();
  voltar('Categoria excluída.');
}
