-- =====================================================================
-- Loja virtual — estrutura do banco de dados (Supabase / PostgreSQL)
--
-- ESTE É O ÚNICO ARQUIVO DO BANCO. Sempre que o site for atualizado e o
-- painel mostrar "Banco desatualizado", rode este arquivo INTEIRO de novo:
--   Supabase → SQL Editor → New query → cole o arquivo todo → Run.
-- É seguro rodar quantas vezes quiser: ele só cria o que falta e
-- NUNCA apaga produtos, fotos, pedidos ou qualquer dado.
--
-- Quem programa: toda mudança de banco entra AQUI (nunca em arquivo
-- separado). Ao mudar, aumente o número em versao_banco() lá embaixo e o
-- VERSAO_BANCO em lib/versao-banco.ts.
--
-- Regra de segurança (RLS) em todas as tabelas:
--   • Qualquer visitante pode VER o que está ativo (produtos, categorias, banners).
--   • Só quem está na tabela "admins" pode CRIAR, EDITAR ou APAGAR.
--   • Pedidos e pagamentos: ninguém de fora lê; só o servidor do site grava.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Administradores: quem pode mexer no painel
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

-- Função usada pelas regras de segurança: "o usuário logado é admin?"
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Atualiza a coluna updated_at sozinha a cada alteração
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Categorias (Camisas, Relógios, Perfumes...)
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  image_url   text,
  position    integer not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Produtos
--   price             = preço atual (o que o cliente paga)
--   compare_at_price  = preço "de" riscado, quando está em promoção
--   promo_ends_at     = até quando a promoção vale (vazio = sem prazo).
--                       Depois dessa data o site volta a cobrar o compare_at_price.
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  slug             text not null unique,
  description      text not null default '',
  price            numeric(10,2) not null check (price >= 0),
  compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price >= 0),
  promo_ends_at    timestamptz,
  category_id      uuid references public.categories (id) on delete set null,
  is_featured      boolean not null default false,
  is_new           boolean not null default false,
  is_trending      boolean not null default false,
  is_best_seller   boolean not null default false,
  priority         integer not null default 0,  -- maior = aparece primeiro
  sales_paused     boolean not null default false, -- true = aparece, mas não vende
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
-- Colunas que entraram depois: em banco novo não fazem nada, em banco
-- antigo criam o que falta. (Precisam vir antes de qualquer uso delas.)
alter table public.products add column if not exists priority integer not null default 0;
alter table public.products add column if not exists sales_paused boolean not null default false;

create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_priority_idx on public.products (priority desc, created_at desc);

-- Fotos de cada produto (várias por produto, em ordem)
create table if not exists public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url        text not null,
  alt        text,
  position   integer not null default 0
);
create index if not exists product_images_product_idx on public.product_images (product_id);

-- Variações: tamanho + cor + estoque
create table if not exists public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  size       text not null default 'Único',
  color      text not null default 'Padrão',
  color_hex  text,
  stock      integer not null default 0 check (stock >= 0),
  sku        text unique
);
create index if not exists product_variants_product_idx on public.product_variants (product_id);

-- ---------------------------------------------------------------------
-- Banners / panfletos da página inicial
-- ---------------------------------------------------------------------
create table if not exists public.banners (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  subtitle    text,
  image_url   text not null,
  button_text text,
  button_link text,
  position    integer not null default 0,
  active      boolean not null default true,
  starts_at   timestamptz,
  ends_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Gatilhos de updated_at
drop trigger if exists categories_updated_at on public.categories;
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();
drop trigger if exists banners_updated_at on public.banners;
create trigger banners_updated_at before update on public.banners
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Segurança (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.admins           enable row level security;
alter table public.categories       enable row level security;
alter table public.products         enable row level security;
alter table public.product_images   enable row level security;
alter table public.product_variants enable row level security;
alter table public.banners          enable row level security;

-- admins: cada admin só consegue ver a própria linha; ninguém cria admin pelo site
drop policy if exists "admin ve a si mesmo" on public.admins;
create policy "admin ve a si mesmo" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- categorias
drop policy if exists "publico ve categorias ativas" on public.categories;
create policy "publico ve categorias ativas" on public.categories
  for select using (active or public.is_admin());
drop policy if exists "admin gerencia categorias" on public.categories;
create policy "admin gerencia categorias" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- produtos
drop policy if exists "publico ve produtos ativos" on public.products;
create policy "publico ve produtos ativos" on public.products
  for select using (active or public.is_admin());
drop policy if exists "admin gerencia produtos" on public.products;
create policy "admin gerencia produtos" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- fotos e variações seguem o produto
drop policy if exists "publico ve fotos" on public.product_images;
create policy "publico ve fotos" on public.product_images
  for select using (
    exists (select 1 from public.products p where p.id = product_id and (p.active or public.is_admin()))
  );
drop policy if exists "admin gerencia fotos" on public.product_images;
create policy "admin gerencia fotos" on public.product_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "publico ve variacoes" on public.product_variants;
create policy "publico ve variacoes" on public.product_variants
  for select using (
    exists (select 1 from public.products p where p.id = product_id and (p.active or public.is_admin()))
  );
drop policy if exists "admin gerencia variacoes" on public.product_variants;
create policy "admin gerencia variacoes" on public.product_variants
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- banners: público vê os ativos dentro do período
drop policy if exists "publico ve banners ativos" on public.banners;
create policy "publico ve banners ativos" on public.banners
  for select using (
    public.is_admin()
    or (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
  );
drop policy if exists "admin gerencia banners" on public.banners;
create policy "admin gerencia banners" on public.banners
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Fotos: pasta "loja" no Storage (leitura pública, envio só admin)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('loja', 'loja', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "admin envia fotos" on storage.objects;
create policy "admin envia fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'loja' and public.is_admin());
drop policy if exists "admin altera fotos" on storage.objects;
create policy "admin altera fotos" on storage.objects
  for update to authenticated using (bucket_id = 'loja' and public.is_admin());
drop policy if exists "admin apaga fotos" on storage.objects;
create policy "admin apaga fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'loja' and public.is_admin());

-- =====================================================================
-- PEDIDOS E PAGAMENTOS (versão 4; expiração do WhatsApp e limite de tentativas na 5)
--
-- Regra principal: o navegador NUNCA define preço nem marca pedido como
-- pago. Pedidos são criados só pelo servidor do site (com a chave secreta),
-- e só a notificação do Mercado Pago, conferida na API dele, marca "pago".
-- Nenhum dado de cartão é guardado aqui.
-- =====================================================================

-- Cupons de desconto (criados no painel)
create table if not exists public.coupons (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code = upper(code) and length(code) between 3 and 30),
  tipo        text not null check (tipo in ('percentual', 'valor')),
  valor       numeric(10,2) not null check (valor > 0),
  minimo      numeric(10,2) check (minimo is null or minimo >= 0),
  validade    timestamptz,
  limite_usos integer check (limite_usos is null or limite_usos > 0),
  usos        integer not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  numero           bigint generated always as identity (start with 1001) unique,
  token            uuid not null unique default gen_random_uuid(), -- link do cliente acompanhar o pedido
  status           text not null default 'aguardando_pagamento'
                   check (status in ('aguardando_pagamento', 'pago', 'em_analise', 'enviado', 'entregue', 'cancelado', 'reembolsado')),
  metodo           text not null check (metodo in ('mercadopago', 'whatsapp')),
  cliente_nome     text not null,
  cliente_email    text not null,
  cliente_telefone text not null,
  entrega          text not null check (entrega in ('retirada', 'envio')),
  cep              text,
  endereco         text,
  numero_endereco  text,
  complemento      text,
  bairro           text,
  cidade           text,
  uf               text,
  observacao       text,
  subtotal         numeric(10,2) not null check (subtotal >= 0),
  desconto         numeric(10,2) not null default 0 check (desconto >= 0),
  frete            numeric(10,2) not null default 0 check (frete >= 0),
  total            numeric(10,2) not null check (total >= 0),
  cupom            text,
  mp_preference_id text,
  mp_link          text,
  rastreio         text,
  nota_interna     text,
  pago_em          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- Itens: nome, tamanho e preço são copiados no momento da compra
create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  product_id  uuid references public.products (id) on delete set null,
  variant_id  uuid references public.product_variants (id) on delete set null,
  nome        text not null,
  tamanho     text,
  cor         text,
  preco       numeric(10,2) not null check (preco >= 0),
  quantidade  integer not null check (quantidade between 1 and 20)
);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- Pagamentos confirmados na API do provedor (sem dados de cartão)
create table if not exists public.payments (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid references public.orders (id) on delete set null,
  provedor      text not null default 'mercadopago',
  id_externo    text not null unique,
  status        text not null,
  status_detalhe text,
  metodo        text,
  valor         numeric(10,2),
  aprovado_em   timestamptz,
  atualizado_em timestamptz not null default now()
);

-- Notificações já recebidas (protege contra processamento duplicado)
create table if not exists public.payment_events (
  id_evento   text primary key,
  tipo        text,
  recebido_em timestamptz not null default now()
);

-- Tentativas recentes por IP (limite contra robôs; apagadas depois de 1 dia)
create table if not exists public.limites (
  id        bigint generated always as identity primary key,
  chave     text not null,
  criado_em timestamptz not null default now()
);
create index if not exists limites_chave_idx on public.limites (chave, criado_em desc);

alter table public.limites        enable row level security;
alter table public.coupons        enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.payments       enable row level security;
alter table public.payment_events enable row level security;

-- Visitantes não leem nem escrevem nada disso direto. Admin só LÊ;
-- mudanças de status passam pelas funções abaixo, que conferem as regras.
drop policy if exists "admin gerencia cupons" on public.coupons;
create policy "admin gerencia cupons" on public.coupons
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin ve pedidos" on public.orders;
create policy "admin ve pedidos" on public.orders
  for select to authenticated using (public.is_admin());
drop policy if exists "admin ve itens" on public.order_items;
create policy "admin ve itens" on public.order_items
  for select to authenticated using (public.is_admin());
drop policy if exists "admin ve pagamentos" on public.payments;
create policy "admin ve pagamentos" on public.payments
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- criar_pedido: grava o pedido e reserva o estoque numa transação só.
-- Os preços chegam calculados pelo servidor do site; esta função trava as
-- variações (for update) para duas pessoas não levarem a última peça.
-- Só o servidor (chave secreta / service_role) pode chamar.
-- ---------------------------------------------------------------------
create or replace function public.criar_pedido(p_pedido jsonb, p_itens jsonb)
returns table (id uuid, numero bigint, token uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_item  jsonb;
  v_estoque integer;
begin
  if jsonb_array_length(p_itens) = 0 then
    raise exception 'Pedido sem itens';
  end if;

  insert into public.orders (
    metodo, cliente_nome, cliente_email, cliente_telefone, entrega, cep, endereco,
    numero_endereco, complemento, bairro, cidade, uf, observacao,
    subtotal, desconto, frete, total, cupom
  ) values (
    p_pedido->>'metodo', p_pedido->>'cliente_nome', p_pedido->>'cliente_email', p_pedido->>'cliente_telefone',
    p_pedido->>'entrega', p_pedido->>'cep', p_pedido->>'endereco', p_pedido->>'numero_endereco',
    p_pedido->>'complemento', p_pedido->>'bairro', p_pedido->>'cidade', p_pedido->>'uf', p_pedido->>'observacao',
    (p_pedido->>'subtotal')::numeric, (p_pedido->>'desconto')::numeric, (p_pedido->>'frete')::numeric,
    (p_pedido->>'total')::numeric, nullif(p_pedido->>'cupom', '')
  ) returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    select v.stock into v_estoque from public.product_variants v
      where v.id = (v_item->>'variant_id')::uuid for update;
    if v_estoque is null then
      raise exception 'ESTOQUE: produto indisponível (%).', v_item->>'nome';
    end if;
    if v_estoque < (v_item->>'quantidade')::integer then
      raise exception 'ESTOQUE: só restam % unidade(s) de %.', v_estoque, v_item->>'nome';
    end if;
    update public.product_variants set stock = stock - (v_item->>'quantidade')::integer
      where product_variants.id = (v_item->>'variant_id')::uuid;
    insert into public.order_items (order_id, product_id, variant_id, nome, tamanho, cor, preco, quantidade)
    values (v_order.id, (v_item->>'product_id')::uuid, (v_item->>'variant_id')::uuid, v_item->>'nome',
            v_item->>'tamanho', v_item->>'cor', (v_item->>'preco')::numeric, (v_item->>'quantidade')::integer);
  end loop;

  if v_order.cupom is not null then
    update public.coupons set usos = usos + 1 where code = v_order.cupom;
  end if;

  return query select v_order.id, v_order.numero, v_order.token;
end;
$$;

-- Desfaz a reserva de um pedido cancelado: devolve o estoque e o uso do
-- cupom (uso interno das outras funções)
create or replace function public.devolver_estoque(p_order uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.product_variants v set stock = v.stock + i.quantidade
  from public.order_items i
  where i.order_id = p_order and i.variant_id = v.id;

  update public.coupons c set usos = greatest(c.usos - 1, 0)
  from public.orders o
  where o.id = p_order and o.cupom is not null and c.code = o.cupom;
end;
$$;

-- Cancela pedidos que ficaram sem pagamento e devolve o estoque:
--   • online (Mercado Pago): depois de 24h (o link de pagamento expira em 24h)
--   • combinados pelo WhatsApp: depois de 48h sem o dono confirmar
-- Também apaga os registros antigos do limite de tentativas.
create or replace function public.cancelar_pedidos_vencidos()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido record;
  v_total integer := 0;
begin
  for v_pedido in
    select o.id, o.metodo from public.orders o
    where o.status = 'aguardando_pagamento'
      and (
        (o.metodo = 'mercadopago' and o.created_at < now() - interval '25 hours')
        or (o.metodo = 'whatsapp' and o.created_at < now() - interval '48 hours')
      )
    for update skip locked
  loop
    update public.orders set status = 'cancelado',
      nota_interna = coalesce(nota_interna || E'\n', '') || case v_pedido.metodo
        when 'whatsapp' then 'Cancelado automaticamente: pedido do WhatsApp sem confirmação em 48h.'
        else 'Cancelado automaticamente: sem pagamento em 24h.' end
      where orders.id = v_pedido.id;
    perform public.devolver_estoque(v_pedido.id);
    v_total := v_total + 1;
  end loop;

  delete from public.limites where criado_em < now() - interval '1 day';
  return v_total;
end;
$$;

-- ---------------------------------------------------------------------
-- Limite de tentativas (contra robôs): cada chamada registra uma tentativa
-- da chave (ex.: "checkout:<ip>") e responde false se já passou do máximo
-- dentro da janela. Só o servidor do site chama.
-- ---------------------------------------------------------------------
create or replace function public.consumir_limite(p_chave text, p_maximo integer, p_janela_segundos integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usadas integer;
begin
  select count(*) into v_usadas from public.limites
    where chave = p_chave and criado_em > now() - make_interval(secs => p_janela_segundos);
  if v_usadas >= p_maximo then
    return false;
  end if;
  insert into public.limites (chave) values (p_chave);
  return true;
end;
$$;

-- ---------------------------------------------------------------------
-- registrar_pagamento: chamada SÓ pelo webhook do servidor, depois de
-- consultar o pagamento na API do Mercado Pago. Pode ser repetida sem
-- problema (idempotente): pedido pago continua pago.
-- ---------------------------------------------------------------------
create or replace function public.registrar_pagamento(
  p_order uuid, p_id_externo text, p_status text, p_status_detalhe text,
  p_metodo text, p_valor numeric, p_aprovado_em timestamptz
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where orders.id = p_order for update;
  if not found then
    return 'pedido-nao-encontrado';
  end if;

  insert into public.payments (order_id, id_externo, status, status_detalhe, metodo, valor, aprovado_em)
  values (p_order, p_id_externo, p_status, p_status_detalhe, p_metodo, p_valor, p_aprovado_em)
  on conflict (id_externo) do update set
    status = excluded.status, status_detalhe = excluded.status_detalhe, metodo = excluded.metodo,
    valor = excluded.valor, aprovado_em = excluded.aprovado_em, atualizado_em = now();

  if p_status = 'approved' then
    if v_order.status in ('pago', 'enviado', 'entregue') then
      return 'ja-pago';
    end if;
    if p_valor is null or p_valor < v_order.total - 0.01 then
      update public.orders set status = 'em_analise',
        nota_interna = coalesce(nota_interna || E'\n', '') || format('Pagamento %s aprovado com valor %s, diferente do total %s.', p_id_externo, p_valor, v_order.total)
        where orders.id = p_order;
      return 'valor-divergente';
    end if;
    if v_order.status = 'cancelado' then
      update public.orders set status = 'em_analise', pago_em = coalesce(p_aprovado_em, now()),
        nota_interna = coalesce(nota_interna || E'\n', '') || 'Pagamento aprovado depois do cancelamento: conferir estoque antes de enviar.'
        where orders.id = p_order;
      return 'pago-apos-cancelamento';
    end if;
    update public.orders set status = 'pago', pago_em = coalesce(p_aprovado_em, now()) where orders.id = p_order;
    return 'pago';
  end if;

  if p_status in ('refunded', 'charged_back') and v_order.status in ('pago', 'enviado', 'entregue', 'em_analise') then
    update public.orders set status = 'reembolsado',
      nota_interna = coalesce(nota_interna || E'\n', '') || format('Pagamento %s: %s.', p_id_externo, p_status)
      where orders.id = p_order;
    return 'reembolsado';
  end if;

  return 'registrado';
end;
$$;

-- ---------------------------------------------------------------------
-- admin_atualizar_pedido: mudanças feitas pelo dono no painel.
-- "pago" manual só vale para pedidos combinados pelo WhatsApp (o dono
-- recebeu pessoalmente); pedido online só fica pago pelo Mercado Pago.
-- ---------------------------------------------------------------------
create or replace function public.admin_atualizar_pedido(p_order uuid, p_status text, p_rastreio text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception 'Sem permissão';
  end if;
  select * into v_order from public.orders where orders.id = p_order for update;
  if not found then
    raise exception 'Pedido não encontrado';
  end if;

  if p_status = 'pago' then
    if v_order.metodo <> 'whatsapp' then
      raise exception 'Pedido online só é marcado como pago pela confirmação do Mercado Pago.';
    end if;
    if v_order.status <> 'aguardando_pagamento' then
      raise exception 'Só pedidos aguardando pagamento podem ser marcados como pagos.';
    end if;
    update public.orders set status = 'pago', pago_em = now() where orders.id = p_order;
  elsif p_status = 'enviado' then
    if v_order.status not in ('pago', 'em_analise') then
      raise exception 'Só pedidos pagos podem ser enviados.';
    end if;
    update public.orders set status = 'enviado', rastreio = nullif(trim(p_rastreio), '') where orders.id = p_order;
  elsif p_status = 'entregue' then
    if v_order.status <> 'enviado' and not (v_order.status = 'pago' and v_order.entrega = 'retirada') then
      raise exception 'Só pedidos enviados (ou pagos para retirada) podem ser marcados como entregues.';
    end if;
    update public.orders set status = 'entregue' where orders.id = p_order;
  elsif p_status = 'cancelado' then
    if v_order.status not in ('aguardando_pagamento', 'em_analise') then
      raise exception 'Pedido pago não é cancelado aqui: faça o reembolso no Mercado Pago.';
    end if;
    update public.orders set status = 'cancelado' where orders.id = p_order;
    perform public.devolver_estoque(p_order);
  else
    raise exception 'Status inválido';
  end if;
  return p_status;
end;
$$;

-- Quem pode chamar cada função
revoke all on function public.criar_pedido(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.devolver_estoque(uuid) from public, anon, authenticated;
revoke all on function public.cancelar_pedidos_vencidos() from public, anon, authenticated;
revoke all on function public.consumir_limite(text, integer, integer) from public, anon, authenticated;
revoke all on function public.registrar_pagamento(uuid, text, text, text, text, numeric, timestamptz) from public, anon, authenticated;
revoke all on function public.admin_atualizar_pedido(uuid, text, text) from public, anon;
grant execute on function public.criar_pedido(jsonb, jsonb) to service_role;
grant execute on function public.devolver_estoque(uuid) to service_role;
grant execute on function public.cancelar_pedidos_vencidos() to service_role;
grant execute on function public.consumir_limite(text, integer, integer) to service_role;
grant execute on function public.registrar_pagamento(uuid, text, text, text, text, numeric, timestamptz) to service_role;
grant execute on function public.admin_atualizar_pedido(uuid, text, text) to authenticated;

-- =====================================================================
-- CONFIGURAÇÕES DA LOJA (versão 6; trava da marca na 7)
--
-- Nome, contato, endereço, logo, cor e frete de CADA loja. Ficam aqui (e
-- não no código) para o mesmo site servir para vários clientes: cada um
-- tem o seu Supabase com a sua linha. O dono edita em
-- Admin → Configurações da loja.
-- NUNCA guarde chaves ou senhas nesta tabela: ela é pública (leitura).
-- =====================================================================
create table if not exists public.loja_config (
  id                  integer primary key default 1 check (id = 1), -- sempre uma linha só
  nome                text not null default 'Minha Loja' check (char_length(nome) between 2 and 60),
  slogan              text not null default '' check (char_length(slogan) <= 120),
  chamada             text not null default '' check (char_length(chamada) <= 80),
  chamada_destaque    text not null default '' check (char_length(chamada_destaque) <= 60),
  cidade              text not null default '' check (char_length(cidade) <= 60),
  whatsapp            text not null default '' check (whatsapp ~ '^[0-9]{0,15}$'),
  instagram           text not null default '' check (instagram ~ '^[A-Za-z0-9._]{0,30}$'),
  email               text not null default '' check (char_length(email) <= 160),
  endereco            text not null default '' check (char_length(endereco) <= 200),
  maps                text not null default '' check (maps = '' or maps like 'https://%'),
  horario             text not null default '' check (char_length(horario) <= 120),
  pagamento           text not null default '' check (char_length(pagamento) <= 160),
  mensagem            text not null default '' check (char_length(mensagem) <= 300),
  razao_social        text not null default '' check (char_length(razao_social) <= 160),
  cnpj                text not null default '' check (char_length(cnpj) <= 20),
  logo_url            text not null default '' check (logo_url = '' or logo_url like 'https://%'),
  cor_destaque        text not null default '' check (cor_destaque = '' or cor_destaque ~ '^#[0-9a-fA-F]{6}$'),
  frete_regiao        numeric(10,2) not null default 15 check (frete_regiao >= 0),
  frete_regiao_cep_inicio text not null default '' check (frete_regiao_cep_inicio ~ '^([0-9]{8})?$'),
  frete_regiao_cep_fim    text not null default '' check (frete_regiao_cep_fim ~ '^([0-9]{8})?$'),
  frete_estado        numeric(10,2) not null default 25 check (frete_estado >= 0),
  frete_estado_cep_inicio text not null default '' check (frete_estado_cep_inicio ~ '^([0-9]{8})?$'),
  frete_estado_cep_fim    text not null default '' check (frete_estado_cep_fim ~ '^([0-9]{8})?$'),
  frete_outros        numeric(10,2) not null default 40 check (frete_outros >= 0),
  frete_gratis_acima  numeric(10,2) not null default 0 check (frete_gratis_acima >= 0),
  updated_at          timestamptz not null default now()
);

insert into public.loja_config (id) values (1) on conflict (id) do nothing;

drop trigger if exists loja_config_updated_at on public.loja_config;
create trigger loja_config_updated_at before update on public.loja_config
  for each row execute function public.set_updated_at();

-- Marca (nome, logo, cor, título e dados da empresa) travada por padrão.
-- Só altera quem tem app_metadata.pode_editar_marca = true (ligado pelo
-- desenvolvedor no Painel Dev). Sem usuário logado (SQL Editor, chave
-- secreta do servidor) também pode. Assim a trava vale mesmo para quem
-- tentar mudar a tabela direto pela API, sem passar pelo painel da loja.
create or replace function public.proteger_marca()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null
     or coalesce((auth.jwt() -> 'app_metadata' ->> 'pode_editar_marca')::boolean, false) then
    return new;
  end if;
  if (new.nome, new.slogan, new.chamada, new.chamada_destaque, new.logo_url, new.cor_destaque, new.razao_social, new.cnpj)
     is distinct from
     (old.nome, old.slogan, old.chamada, old.chamada_destaque, old.logo_url, old.cor_destaque, old.razao_social, old.cnpj) then
    raise exception 'MARCA: sem permissão para alterar a marca da loja';
  end if;
  return new;
end;
$$;

drop trigger if exists loja_config_proteger_marca on public.loja_config;
create trigger loja_config_proteger_marca before update on public.loja_config
  for each row execute function public.proteger_marca();

alter table public.loja_config enable row level security;

drop policy if exists "publico ve config" on public.loja_config;
create policy "publico ve config" on public.loja_config
  for select to anon, authenticated using (true);
drop policy if exists "admin altera config" on public.loja_config;
create policy "admin altera config" on public.loja_config
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Versão do banco: o painel compara com a versão que o site espera e
-- avisa se faltar rodar este arquivo.
-- ---------------------------------------------------------------------
create or replace function public.versao_banco()
returns integer
language sql
immutable
as $$ select 7 $$;

grant execute on function public.versao_banco() to anon, authenticated;

-- Avisa a API do Supabase que a estrutura mudou (evita o erro
-- "Could not find the column ... in the schema cache")
notify pgrst, 'reload schema';
