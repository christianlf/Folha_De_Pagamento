import { revalidatePath, updateTag } from 'next/cache';
import { TAG_CATALOGO } from '@/lib/catalogo';
import type { SupabaseClient } from '@supabase/supabase-js';

// Depois de qualquer alteração no painel: atualiza a loja na hora
// (sem esperar o cache de 60 segundos).
export function atualizarLoja() {
  updateTag(TAG_CATALOGO); // apaga o cache das consultas do catálogo
  revalidatePath('/', 'layout'); // e o das páginas já montadas
}

// Transforma "Camisa Social Slim" em "camisa-social-slim" (endereço da página)
export function criarSlug(texto: string) {
  return (
    texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 80) || 'item'
  );
}

// Garante que o slug não se repete na tabela (acrescenta -2, -3...)
export async function slugUnico(
  supabase: SupabaseClient,
  tabela: 'products' | 'categories',
  base: string,
  ignorarId?: string,
) {
  let slug = base;
  for (let n = 2; n < 50; n++) {
    let q = supabase.from(tabela).select('id').eq('slug', slug);
    if (ignorarId) q = q.neq('id', ignorarId);
    const { data } = await q.maybeSingle();
    if (!data) return slug;
    slug = `${base}-${n}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

// Apaga do Storage as fotos que eram do site (ignora links externos)
export async function apagarFotos(supabase: SupabaseClient, urls: string[]) {
  const marcador = '/storage/v1/object/public/loja/';
  const caminhos = urls
    .map((u) => (u.includes(marcador) ? decodeURIComponent(u.split(marcador)[1]) : null))
    .filter((c): c is string => !!c);
  if (caminhos.length) await supabase.storage.from('loja').remove(caminhos);
}

export type Resultado = { ok: true; mensagem?: string } | { ok: false; erro: string };
