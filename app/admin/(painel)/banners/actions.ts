'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin';
import { apagarFotos, atualizarLoja, type Resultado } from '@/lib/admin-acoes';

const data = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();

// Só apaga do Storage imagens enviadas como banner. Se o banner usa a foto
// de um produto, ela continua existindo (é do produto).
const soDeBanner = (url: string) => url.includes('/storage/v1/object/public/loja/banners/');

const BannerSchema = z.object({
  id: z.string().optional(),
  titulo: z.string().trim().min(2, 'Digite o título do banner').max(80),
  subtitulo: z.string().trim().max(160).nullable(),
  imagem: z.string().url('Envie a imagem do banner'),
  textoBotao: z.string().trim().max(30).nullable(),
  link: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || v.startsWith('/') || v.startsWith('https://'), 'O link deve começar com / ou https://')
    .nullable(),
  ordem: z.number().int().min(0).max(1000),
  ativo: z.boolean(),
  inicio: data,
  fim: data,
});

export type BannerDados = z.input<typeof BannerSchema>;

export async function salvarBanner(dados: BannerDados): Promise<Resultado> {
  const { supabase } = await requireAdmin();
  const r = BannerSchema.safeParse(dados);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? 'Dados inválidos' };
  const d = r.data;

  const linha = {
    title: d.titulo,
    subtitle: d.subtitulo || null,
    image_url: d.imagem,
    button_text: d.textoBotao || null,
    button_link: d.link || null,
    position: d.ordem,
    active: d.ativo,
    starts_at: d.inicio ? `${d.inicio}T00:00:00-03:00` : null,
    ends_at: d.fim ? `${d.fim}T23:59:59-03:00` : null,
  };

  if (d.id) {
    const { data: antigo } = await supabase.from('banners').select('image_url').eq('id', d.id).maybeSingle();
    const { error } = await supabase.from('banners').update(linha).eq('id', d.id);
    if (error) return { ok: false, erro: `Não foi possível salvar: ${error.message}` };
    if (antigo?.image_url && antigo.image_url !== d.imagem && soDeBanner(antigo.image_url))
      await apagarFotos(supabase, [antigo.image_url]);
  } else {
    const { error } = await supabase.from('banners').insert(linha);
    if (error) return { ok: false, erro: `Não foi possível criar: ${error.message}` };
  }

  atualizarLoja();
  redirect(`/admin/banners?ok=${encodeURIComponent(`Banner "${d.titulo}" salvo.`)}`);
}

export async function excluirBanner(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const { data: banner } = await supabase.from('banners').select('image_url').eq('id', id).maybeSingle();
  const { error } = await supabase.from('banners').delete().eq('id', id);
  if (error) redirect(`/admin/banners?erro=${encodeURIComponent(error.message)}`);
  if (banner?.image_url && soDeBanner(banner.image_url)) await apagarFotos(supabase, [banner.image_url]);
  atualizarLoja();
  redirect(`/admin/banners?ok=${encodeURIComponent('Banner excluído.')}`);
}
