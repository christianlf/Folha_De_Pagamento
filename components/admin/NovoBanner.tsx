'use client';

import { useState } from 'react';
import { estilo } from '@/lib/admin-estilo';
import BannerForm, { type ProdutoParaBanner } from '@/components/admin/BannerForm';

export default function NovoBanner({
  destinos,
  produtos,
}: {
  destinos: { label: string; link: string }[];
  produtos: ProdutoParaBanner[];
}) {
  const [aberto, setAberto] = useState(false);
  if (!aberto) {
    return (
      <button onClick={() => setAberto(true)} className={estilo.botao}>
        + Novo banner
      </button>
    );
  }
  return (
    <div className={estilo.card}>
      <h2 className="mb-4 font-display text-lg text-texto">Novo banner</h2>
      <BannerForm destinos={destinos} produtos={produtos} aoCancelar={() => setAberto(false)} />
    </div>
  );
}
