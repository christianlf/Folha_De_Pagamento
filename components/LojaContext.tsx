'use client';

import { createContext, useContext } from 'react';
import { LOJA_PADRAO, type Loja } from '@/lib/loja';

// Leva os dados da loja (lidos no servidor, no layout) para os componentes
// que rodam no navegador: cabeçalho, sacola, página do produto...
const LojaContext = createContext<Loja>(LOJA_PADRAO);

export function LojaProvider({ loja, children }: { loja: Loja; children: React.ReactNode }) {
  return <LojaContext.Provider value={loja}>{children}</LojaContext.Provider>;
}

export const useLoja = (): Loja => useContext(LojaContext);
