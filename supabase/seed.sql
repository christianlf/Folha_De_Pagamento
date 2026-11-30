-- =====================================================================
-- Freitas Imports — dados iniciais
--
-- Rode DEPOIS do schema.sql. Cria as categorias da loja e alguns
-- produtos de EXEMPLO (fotos de banco de imagens) só para o site não
-- ficar vazio. Apague ou edite pelo painel quando tiver os produtos reais.
-- =====================================================================

insert into public.categories (name, slug, description, position) values
  ('Camisas',    'camisas',    'Camisas, polos e camisetas', 1),
  ('Calças',     'calcas',     'Calças e bermudas',          2),
  ('Relógios',   'relogios',   'Clássicos e esportivos',     3),
  ('Perfumes',   'perfumes',   'Importados originais',       4),
  ('Acessórios', 'acessorios', 'Cintos, carteiras e bonés',  5)
on conflict (slug) do nothing;

-- Produtos de exemplo
insert into public.products
  (name, slug, description, price, compare_at_price, category_id, is_featured, is_new, is_trending, is_best_seller)
values
  ('Camisa Social Slim Preta', 'camisa-social-slim-preta',
   'Camisa social de algodão com modelagem slim. (produto de exemplo)',
   189.90, 249.90, (select id from public.categories where slug = 'camisas'), true, true, false, false),
  ('Polo Piquet Premium', 'polo-piquet-premium',
   'Polo em malha piquet com acabamento premium. (produto de exemplo)',
   149.90, null, (select id from public.categories where slug = 'camisas'), true, false, true, true),
  ('Calça Chino Bege', 'calca-chino-bege',
   'Calça chino de sarja com elastano, caimento confortável. (produto de exemplo)',
   229.90, null, (select id from public.categories where slug = 'calcas'), false, true, false, false),
  ('Relógio Clássico Dourado', 'relogio-classico-dourado',
   'Relógio analógico com caixa dourada e pulseira de aço. (produto de exemplo)',
   499.90, 649.90, (select id from public.categories where slug = 'relogios'), true, false, true, true),
  ('Perfume Amadeirado 100ml', 'perfume-amadeirado-100ml',
   'Fragrância masculina amadeirada de longa duração. (produto de exemplo)',
   359.90, null, (select id from public.categories where slug = 'perfumes'), true, true, true, false),
  ('Cinto de Couro Preto', 'cinto-de-couro-preto',
   'Cinto em couro legítimo com fivela metálica. (produto de exemplo)',
   119.90, null, (select id from public.categories where slug = 'acessorios'), false, false, false, true)
on conflict (slug) do nothing;

-- Uma foto para cada produto de exemplo
insert into public.product_images (product_id, url, alt, position)
select p.id, v.url, p.name, 0
from (values
  ('camisa-social-slim-preta', 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800'),
  ('polo-piquet-premium',      'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=800'),
  ('calca-chino-bege',         'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800'),
  ('relogio-classico-dourado', 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800'),
  ('perfume-amadeirado-100ml', 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=800'),
  ('cinto-de-couro-preto',     'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=800')
) as v(slug, url)
join public.products p on p.slug = v.slug
where not exists (select 1 from public.product_images i where i.product_id = p.id);

-- Tamanhos e estoque de exemplo
insert into public.product_variants (product_id, size, color, color_hex, stock)
select p.id, v.size, v.color, v.hex, v.stock
from (values
  ('camisa-social-slim-preta', 'P',  'Preto',    '#000000', 5),
  ('camisa-social-slim-preta', 'M',  'Preto',    '#000000', 8),
  ('camisa-social-slim-preta', 'G',  'Preto',    '#000000', 6),
  ('polo-piquet-premium',      'M',  'Azul',     '#1e3a5f', 10),
  ('polo-piquet-premium',      'G',  'Azul',     '#1e3a5f', 7),
  ('calca-chino-bege',         '40', 'Bege',     '#d2b48c', 4),
  ('calca-chino-bege',         '42', 'Bege',     '#d2b48c', 6),
  ('relogio-classico-dourado', 'Único', 'Dourado', '#c9a24a', 3),
  ('perfume-amadeirado-100ml', '100ml', 'Padrão', null,      12),
  ('cinto-de-couro-preto',     'Único', 'Preto',   '#000000', 9)
) as v(slug, size, color, hex, stock)
join public.products p on p.slug = v.slug
where not exists (select 1 from public.product_variants x where x.product_id = p.id);
