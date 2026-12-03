// Funções pequenas usadas em várias telas.

const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// 189.9 → "R$ 189,90"
export function formatPrice(valor: number): string {
  return real.format(valor);
}

// Desconto em % entre o preço normal e o promocional (ex.: 249,90 → 189,90 = 24)
export function calculateDiscount(preco: number, precoNormal: number): number {
  if (!precoNormal || precoNormal <= preco) return 0;
  return Math.round(((precoNormal - preco) / precoNormal) * 100);
}

// Hora atual em milissegundos. Fica numa função própria porque as páginas do
// servidor calculam "vencido/agendado" a cada acesso (o lint do React não
// aceita Date.now() direto no corpo de um componente).
export function agoraMs(): number {
  return Date.now();
}
