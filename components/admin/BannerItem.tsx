'use client';

import { useState } from 'react';
import Image from 'next/image';
import { estilo } from '@/lib/admin-estilo';
import BannerForm, { type BannerInicial, type ProdutoParaBanner } from '@/components/admin/BannerForm';
import { BotaoExcluir } from '@/components/admin/ui';
import { excluirBanner } from '@/app/admin/(painel)/banners/actions';

// Um banner na lista: mostra a prévia e abre o formulário ao clicar em Editar
export default function BannerItem({
  banner,
  situacao,
  destinos,
  produtos,
}: {
  banner: BannerInicial;
  situacao: string;
  destinos: { label: string; link: string }[];
  produtos: ProdutoParaBanner[];
}) {
  const [editando, setEditando] = useState(false);

  if (editando) {
    return (
      <div className={estilo.card}>
        <BannerForm inicial={banner} destinos={destinos} produtos={produtos} aoCancelar={() => setEditando(false)} />
      </div>
    );
  }

  return (
    <div className={`${estilo.card} flex flex-col gap-4 p-4 sm:flex-row sm:items-center`}>
      <div className="relative aspect-[21/9] w-full flex-none overflow-hidden rounded-lg bg-elevado sm:w-56">
        <Image src={banner.imagem} alt="" fill sizes="224px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-texto">{banner.titulo}</p>
        {banner.subtitulo && <p className="truncate text-sm text-suave">{banner.subtitulo}</p>}
        <p className="mt-1 text-xs text-suave">
          Ordem {banner.ordem} ·{' '}
          <span className={situacao === 'No ar' ? 'text-emerald-400' : 'text-ouro'}>{situacao}</span>
          {banner.link ? ` · leva para ${banner.link}` : ''}
        </p>
      </div>
      <div className="flex gap-2">
        <button onClick={() => setEditando(true)} className={estilo.botaoSecundario}>
          Editar
        </button>
        <form action={excluirBanner}>
          <input type="hidden" name="id" value={banner.id} />
          <BotaoExcluir mensagem={`Excluir o banner "${banner.titulo}"?`} />
        </form>
      </div>
    </div>
  );
}
