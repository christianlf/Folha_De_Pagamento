'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { CartItem, Product, ProductVariant } from '@/types';

// Sacola de compras. Fica guardada no navegador do cliente (localStorage),
// então continua lá se ele fechar e abrir o site de novo.

interface CartContextType {
  cart: CartItem[];
  carregado: boolean; // false até ler a sacola guardada no navegador
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getCartCount: () => number;
  getCartSubtotal: () => number;
}

const CHAVE = 'freitas-sacola';
const CartContext = createContext<CartContextType | undefined>(undefined);

// nunca deixa passar do estoque (quando o estoque é conhecido)
const limitar = (qtd: number, variante: ProductVariant) => Math.max(1, Math.min(qtd, Math.max(variante.stock, 1)));

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [carregado, setCarregado] = useState(false);

  // Lê a sacola guardada no navegador depois da primeira renderização
  // (no servidor não existe localStorage). Por isso o setState aqui é intencional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE);
      if (salvo) {
        const itens = JSON.parse(salvo);
        if (Array.isArray(itens)) setCart(itens);
      }
    } catch {
      // armazenamento indisponível ou corrompido: começa com a sacola vazia
    }
    setCarregado(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!carregado) return;
    try {
      localStorage.setItem(CHAVE, JSON.stringify(cart));
    } catch {
      // sem armazenamento (ex.: navegação anônima): a sacola vale só nesta visita
    }
  }, [cart, carregado]);

  const addToCart = (product: Product, variant: ProductVariant, quantity = 1) => {
    setCart((atual) => {
      const existente = atual.find((i) => i.variant.id === variant.id);
      if (existente) {
        return atual.map((i) =>
          i.variant.id === variant.id ? { ...i, quantity: limitar(i.quantity + quantity, variant) } : i,
        );
      }
      return [...atual, { id: `${product.id}-${variant.id}`, product, variant, quantity: limitar(quantity, variant) }];
    });
  };

  const removeFromCart = (itemId: string) => setCart((atual) => atual.filter((i) => i.id !== itemId));

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) return removeFromCart(itemId);
    setCart((atual) => atual.map((i) => (i.id === itemId ? { ...i, quantity: limitar(quantity, i.variant) } : i)));
  };

  const clearCart = () => setCart([]);
  const getCartCount = () => cart.reduce((t, i) => t + i.quantity, 0);
  const getCartSubtotal = () => cart.reduce((t, i) => t + i.product.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ cart, carregado, addToCart, removeFromCart, updateQuantity, clearCart, getCartCount, getCartSubtotal }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart precisa estar dentro do CartProvider');
  return context;
}
