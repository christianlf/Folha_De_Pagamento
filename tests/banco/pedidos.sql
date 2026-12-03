-- Testes das funções de pedido e das permissões. Rodar depois de
-- supabase-stub.sql, supabase/schema.sql e supabase/seed.sql.
-- Qualquer falha interrompe com erro (o CI fica vermelho).
\set ON_ERROR_STOP on

create or replace function pg_temp.checar(cond boolean, msg text) returns void language plpgsql as $$
begin
  if not cond then raise exception 'FALHOU: %', msg; end if;
end $$;

insert into auth.users values ('00000000-0000-0000-0000-000000000001', 'dono@teste') on conflict do nothing;
insert into admins values ('00000000-0000-0000-0000-000000000001', 'dono@teste') on conflict do nothing;
insert into coupons (code, tipo, valor) values ('TESTE10', 'percentual', 10) on conflict do nothing;

select v.id as vid, v.product_id as pid, v.stock as estoque from product_variants v
  where v.stock >= 2 order by v.id limit 1 \gset

-- 1. Servidor cria pedido e reserva estoque
set role service_role;
select id as oid from criar_pedido(
  jsonb_build_object('metodo','mercadopago','cliente_nome','Ana','cliente_email','a@a.com','cliente_telefone','19999999999',
                     'entrega','retirada','subtotal',200,'desconto',20,'frete',0,'total',180,'cupom','TESTE10'),
  jsonb_build_array(jsonb_build_object('variant_id',:'vid','product_id',:'pid','nome','X','preco',100,'quantidade',2))) \gset
reset role;
select pg_temp.checar((select stock from product_variants where id = :'vid') = :estoque - 2, 'estoque reservado');
select pg_temp.checar((select usos from coupons where code = 'TESTE10') = 1, 'uso do cupom contado');

-- 2. Pagamento com valor menor não marca pago
set role service_role;
select pg_temp.checar(registrar_pagamento(:'oid','111','approved',null,'pix',100,now()) = 'valor-divergente', 'valor divergente');
reset role;
select pg_temp.checar((select status from orders where id = :'oid') = 'em_analise', 'pedido em análise');
update orders set status = 'aguardando_pagamento', nota_interna = null where id = :'oid';

-- 3. Pagamento correto marca pago; repetir não muda nada
set role service_role;
select pg_temp.checar(registrar_pagamento(:'oid','222','approved',null,'pix',180,now()) = 'pago', 'pago');
select pg_temp.checar(registrar_pagamento(:'oid','222','approved',null,'pix',180,now()) = 'ja-pago', 'idempotente');
reset role;
select pg_temp.checar((select count(*) from payments where id_externo = '222') = 1, 'um registro por pagamento');

-- 4. Visitante e cliente logado não fazem nada disso
set role anon;
select pg_temp.checar((select count(*) from orders) = 0, 'visitante não lê pedidos');
reset role;
do $$ begin
  set local role anon;
  perform * from criar_pedido('{}'::jsonb, '[]'::jsonb);
  raise exception 'FALHOU: visitante criou pedido';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  set local role authenticated;
  perform registrar_pagamento(gen_random_uuid(),'x','approved',null,null,1,now());
  raise exception 'FALHOU: usuário marcou pagamento';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  set local role authenticated;
  perform admin_atualizar_pedido((select id from orders limit 1), 'pago');
  raise exception 'FALHOU: não-admin alterou pedido';
exception when raise_exception then
  if sqlerrm like 'FALHOU%' then raise; end if;
end $$;

-- 5. Não vende mais que o estoque
do $$ begin
  set local role service_role;
  perform * from criar_pedido(
    jsonb_build_object('metodo','whatsapp','cliente_nome','B','cliente_email','b@b','cliente_telefone','1','entrega','retirada',
                       'subtotal',1,'desconto',0,'frete',0,'total',1),
    jsonb_build_array(jsonb_build_object('variant_id',(select id from product_variants order by id limit 1),'nome','Y','preco',1,'quantidade',20)));
  raise exception 'FALHOU: vendeu sem estoque';
exception when raise_exception then
  if sqlerrm not like 'ESTOQUE:%' then raise; end if;
end $$;

-- 6. Admin: pedido online não vira "pago" na mão; cancelar devolve estoque
set test.uid = '00000000-0000-0000-0000-000000000001';
select v.id as vid2, v.stock as est2 from product_variants v where v.stock >= 1 order by v.id desc limit 1 \gset
set role service_role;
select id as wid from criar_pedido(
  jsonb_build_object('metodo','mercadopago','cliente_nome','C','cliente_email','c@c','cliente_telefone','1','entrega','retirada',
                     'subtotal',1,'desconto',0,'frete',0,'total',1),
  jsonb_build_array(jsonb_build_object('variant_id',:'vid2','nome','Z','preco',1,'quantidade',1))) \gset
reset role;
do $$ begin
  set local role authenticated;
  perform admin_atualizar_pedido((select id from orders where cliente_nome = 'C'), 'pago');
  raise exception 'FALHOU: admin marcou pedido online como pago';
exception when raise_exception then
  if sqlerrm like 'FALHOU%' then raise; end if;
end $$;
set role authenticated;
select admin_atualizar_pedido(:'wid', 'cancelado');
reset role;
select pg_temp.checar((select stock from product_variants where id = :'vid2') = :est2, 'estoque devolvido ao cancelar');

-- 7. Pedido do WhatsApp sem confirmação expira em 48h e devolve estoque e cupom
select v.id as vid3, v.stock as est3 from product_variants v where v.stock >= 1 order by v.id limit 1 offset 1 \gset
select usos as usos_antes from coupons where code = 'TESTE10' \gset
set role service_role;
select id as zid from criar_pedido(
  jsonb_build_object('metodo','whatsapp','cliente_nome','D','cliente_email','d@d','cliente_telefone','1','entrega','retirada',
                     'subtotal',10,'desconto',1,'frete',0,'total',9,'cupom','TESTE10'),
  jsonb_build_array(jsonb_build_object('variant_id',:'vid3','nome','W','preco',10,'quantidade',1))) \gset
reset role;
select pg_temp.checar((select usos from coupons where code = 'TESTE10') = :usos_antes + 1, 'cupom contado no pedido do WhatsApp');
set role service_role;
select pg_temp.checar(cancelar_pedidos_vencidos() = 0, 'pedido novo do WhatsApp não expira antes de 48h');
reset role;
update orders set created_at = now() - interval '49 hours' where id = :'zid';
set role service_role;
select pg_temp.checar(cancelar_pedidos_vencidos() >= 1, 'pedido do WhatsApp expira depois de 48h');
reset role;
select pg_temp.checar((select status from orders where id = :'zid') = 'cancelado', 'status cancelado');
select pg_temp.checar((select stock from product_variants where id = :'vid3') = :est3, 'estoque devolvido na expiração');
select pg_temp.checar((select usos from coupons where code = 'TESTE10') = :usos_antes, 'uso do cupom devolvido');

-- 8. Limite de tentativas: 3 permitidas, a 4ª recusada; outra chave não é afetada
set role service_role;
select pg_temp.checar(consumir_limite('teste:1.2.3.4', 3, 600), 'tentativa 1');
select pg_temp.checar(consumir_limite('teste:1.2.3.4', 3, 600), 'tentativa 2');
select pg_temp.checar(consumir_limite('teste:1.2.3.4', 3, 600), 'tentativa 3');
select pg_temp.checar(not consumir_limite('teste:1.2.3.4', 3, 600), 'tentativa 4 recusada');
select pg_temp.checar(consumir_limite('teste:5.6.7.8', 3, 600), 'outro IP liberado');
reset role;
do $$ begin
  set local role anon;
  perform consumir_limite('x', 1, 1);
  raise exception 'FALHOU: visitante chamou o limite';
exception when insufficient_privilege then null;
end $$;

-- 9. Configurações da loja: visitante lê mas não altera; admin altera contato;
--    a marca só muda com a permissão do Painel Dev (pode_editar_marca)
set role anon;
select pg_temp.checar((select count(*) from loja_config) = 1, 'visitante lê as configurações');
update loja_config set nome = 'Invasor' where id = 1;
reset role;
select pg_temp.checar((select nome from loja_config) <> 'Invasor', 'visitante não altera as configurações');

set test.uid = '00000000-0000-0000-0000-000000000001';
set test.jwt = '{"app_metadata": {}}';
set role authenticated;
update loja_config set horario = 'Seg a Sex 9h–18h' where id = 1;
reset role;
select pg_temp.checar((select horario from loja_config) = 'Seg a Sex 9h–18h', 'admin altera o contato');
do $$ begin
  set local role authenticated;
  update loja_config set nome = 'Outra Marca' where id = 1;
  raise exception 'FALHOU: admin sem permissão trocou a marca';
exception when raise_exception then
  if sqlerrm not like 'MARCA:%' then raise; end if;
end $$;
set test.jwt = '{"app_metadata": {"pode_editar_marca": true}}';
set role authenticated;
update loja_config set nome = 'Marca Liberada' where id = 1;
reset role;
select pg_temp.checar((select nome from loja_config) = 'Marca Liberada', 'admin com permissão troca a marca');
reset test.uid;
reset test.jwt;

select 'TODOS OS TESTES DO BANCO PASSARAM' as resultado;
