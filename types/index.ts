// Formatos dos dados usados na loja (vitrine e sacola).

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number; // o que o cliente paga
  compareAtPrice?: number; // preço "de" riscado, quando está em promoção
  promoEndsAt?: string; // fim da promoção, se tiver prazo
  priority: number; // maior = aparece primeiro na loja
  salesPaused: boolean; // vendas pausadas pela loja
  images: ProductImage[];
  category: Category;
  variants: ProductVariant[];
  isFeatured: boolean;
  isNew: boolean;
  createdAt: string;
}

export interface ProductImage {
  id: string;
  url: string;
  alt?: string;
  order: number;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  colorHex?: string;
  stock: number;
  sku: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  order: number;
}

export interface CartItem {
  id: string;
  product: Product;
  variant: ProductVariant;
  quantity: number;
}
