import { createClient } from '@/lib/supabase/browser';

const BUCKET = 'loja';

// Diminui a foto no próprio navegador antes de enviar: no máximo 1600px no
// lado maior, em WEBP. Uma foto de celular de 4 MB vira uns 200–400 KB,
// o que economiza espaço no Supabase e deixa a loja rápida.
export async function comprimirImagem(arquivo: File, ladoMaximo = 1600, qualidade = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height));
  const largura = Math.round(bitmap.width * escala);
  const altura = Math.round(bitmap.height * escala);

  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível processar a imagem.');
  ctx.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', qualidade));
  if (!blob) throw new Error('Não foi possível converter a imagem.');
  return blob;
}

// Envia a foto para o Storage e devolve o endereço público dela.
export async function enviarFoto(
  arquivo: File,
  pasta: 'produtos' | 'banners' | 'categorias' | 'marca',
  ladoMaximo?: number,
) {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem (JPG, PNG ou WEBP).');
  const blob = await comprimirImagem(arquivo, ladoMaximo);
  const caminho = `${pasta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;

  const supabase = createClient();
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, blob, {
    contentType: 'image/webp',
    cacheControl: '31536000',
  });
  if (error) throw new Error(`Falha ao enviar a foto: ${error.message}`);

  return supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
}
