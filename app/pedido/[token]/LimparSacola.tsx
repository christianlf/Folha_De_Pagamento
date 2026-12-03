'use client';

import { useEffect } from 'react';
import { useCart } from '@/context/CartContext';

// O pedido foi registrado: esvazia a sacola guardada no navegador.
export default function LimparSacola() {
  const { carregado, clearCart } = useCart();
  useEffect(() => {
    if (carregado) clearCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregado]);
  return null;
}
