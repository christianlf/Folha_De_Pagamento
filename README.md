# Freitas Imports — Loja virtual

Loja online da Freitas Imports (moda masculina, relógios e perfumes), com painel administrativo para o lojista cuidar de produtos, promoções, categorias e banners sem precisar de programador.

**Tecnologias:** Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (banco, login e fotos) · Vercel (hospedagem)

## Páginas

| Endereço | O que é |
|---|---|
| `/` | Primeira tela: página de links (loja online, WhatsApp, promoções, Instagram, endereço). A mesma página fica em `/links` |
| `/loja` | Loja: carrossel de banners, destaques, promoções e novidades |
| `/produtos` | Catálogo com categorias, busca, promoções e ordenação |
| `/produto/[nome]` | Página do produto: fotos, tamanhos, cores, estoque, sacola e WhatsApp |
| `/carrinho` | Sacola |
| `/checkout` | Dados do cliente, entrega (frete por CEP ou retirada), cupom e forma de pagamento |
| `/pedido/[código]` | Acompanhamento do pedido pelo cliente (link único e secreto) |
| `/trocas`, `/privacidade`, `/sobre` | Política de trocas (CDC), privacidade (LGPD) e contato |
| `/admin` | Painel administrativo (exige login) |

## Painel administrativo (`/admin`)

- **Visão geral:** números da loja e lista do que precisa de atenção (esgotados, estoque baixo, promoções acabando)
- **Produtos:** cadastro com fotos (diminuídas automaticamente), preço, promoção com data de fim, tamanhos/cores/estoque, destaque, prioridade, pausar vendas
- **Categorias:** criar, renomear, ordenar, esconder, excluir
- **Banners:** carrossel da página inicial, com agendamento e banner de produto (some sozinho se o produto esgotar)
- **Pedidos:** lista por status, detalhe, marcar como pago (só pedidos do WhatsApp), enviado com rastreio, entregue e cancelar (devolve o estoque)
- **Cupons:** desconto em % ou R$, compra mínima, limite de usos e validade

## Rodar no computador

Precisa do Node.js 22.6 ou mais novo (os testes usam o executor nativo do Node).

```bash
npm install
cp .env.example .env.local   # e preencha as chaves do Supabase
npm run dev
```

Abra http://localhost:3000.

Antes de publicar, rode `npm run verificar` (tipos, lint, testes e build). Só os testes: `npm test`.

## Banco de dados (Supabase)

**Existe um único arquivo do banco: `supabase/schema.sql`.**

- Para criar ou **atualizar** o banco: Supabase → SQL Editor → New query → cole o arquivo **inteiro** → Run.
- Pode rodar quantas vezes quiser. Ele só cria o que falta e **nunca apaga dados**.
- Se o painel mostrar **"Banco de dados desatualizado"**, é só rodar esse arquivo de novo.
- `supabase/seed.sql` cria categorias e produtos de exemplo (use só num banco novo, para testes).

Para programadores: toda mudança de banco entra no `schema.sql` (nunca em arquivo separado). Ao mudar, aumente o número em `versao_banco()` no fim do arquivo e o `VERSAO_BANCO` em `lib/versao-banco.ts`.

### Criar um administrador

1. Supabase → Authentication → Users → Add user → Create new user (marque "Auto Confirm User").
2. SQL Editor, trocando o e-mail:

```sql
insert into public.admins (user_id, email)
select id, email from auth.users where email = 'email-do-admin@exemplo.com';
```

Deixe desligado em Authentication → Sign In / Providers → "Allow new users to sign up".

## Publicar (Vercel)

1. Em Settings → Environment Variables, cadastre as variáveis do `.env.example`: as duas públicas do Supabase, `SUPABASE_SECRET_KEY`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` e `NEXT_PUBLIC_SITE_URL`. As secretas ficam **só** ali e no `.env.local`.
2. **Plano:** o Hobby (grátis) da Vercel não permite uso comercial. Antes da primeira venda, passe para o Pro.
3. Em Settings → Functions, escolha a região **São Paulo (gru1)**, perto do banco, para o site responder mais rápido.
4. Cada `git push` na branch `main` publica sozinho.

## Onde mudar as coisas

| O quê | Onde |
|---|---|
| WhatsApp, Instagram, endereço, horário, CNPJ, e-mail | `lib/loja.ts` (`LOJA`) |
| Valores de frete e frete grátis | `lib/loja.ts` (`FRETE`) |
| Cores e fontes | `app/globals.css` (bloco `@theme`) e `app/layout.tsx` |
| Logo | `public/logo.png` e `app/icon.png` |
| Estrutura do banco | `supabase/schema.sql` |

## Organização do código

```
app/                 páginas (cada pasta é um endereço do site)
  admin/             painel administrativo
  links/             página da bio do Instagram
components/          partes reaproveitadas (cabeçalho, cartão de produto, carrossel...)
  admin/             formulários do painel
context/             sacola de compras
lib/                 acesso ao banco, regras e configurações da loja
  catalogo.ts        leitura pública de produtos, categorias e banners
  admin.ts           checagem de administrador e da versão do banco
  pedido/regras.ts   preço, frete, cupom e totais (com testes)
  pagamento/         Mercado Pago e validação da assinatura do webhook
  supabase/          conexão com o Supabase (admin.ts = chave secreta, só servidor)
tests/               testes automáticos (npm test) e testes do banco (tests/banco)
supabase/            estrutura do banco (schema.sql) e dados de exemplo
proxy.ts             protege o /admin (só entra quem está logado)
```

## Segurança

- Regras de segurança (RLS) no banco: qualquer visitante só **lê** o que está ativo; só administradores alteram.
- Toda ação do painel confere no servidor se quem pediu é administrador.
- Os dados de cartão nunca passam pelo site: o pagamento acontece no Checkout Pro do Mercado Pago.
- O navegador só envia "quais produtos e quantos". Preço, frete, cupom e total são recalculados no servidor com os dados do banco.
- Pedidos só são criados pelo servidor (chave secreta); visitantes não leem nem gravam pedidos.
- Pedido online só vira **pago** pela notificação do Mercado Pago com assinatura válida, depois de consultar o pagamento na API dele. Notificações repetidas são ignoradas (`payment_events`) e a função do banco é idempotente.
- Estoque é reservado numa transação com trava de linha (duas pessoas não levam a última peça). Pedidos online sem pagamento em 24h e pedidos do WhatsApp sem confirmação em 48h são cancelados, e o estoque e o uso do cupom voltam.
- Limite de tentativas por IP, guardado no banco: 5 pedidos e 10 consultas de cupom a cada 10 minutos. Máximo de 2 pedidos do WhatsApp em aberto por telefone.
- Cabeçalhos de segurança com CSP e HSTS. `.env.local` não vai para o GitHub.

## Pagamento online (Mercado Pago)

1. Crie a conta do lojista e uma aplicação em mercadopago.com.br/developers → Suas integrações (produto: Checkout Pro).
2. Copie o **Access Token** (primeiro o de teste) para `MP_ACCESS_TOKEN`.
3. Em Webhooks, cadastre `https://SEU-DOMINIO/api/webhooks/mercadopago`, marque o evento **Pagamentos** e copie a **assinatura secreta** para `MP_WEBHOOK_SECRET`.
4. Teste com usuários e cartões de teste do Mercado Pago (aprovado, recusado e Pix). Depois troque para as credenciais de produção.

## Aviso de pedido novo (e-mail)

O dono recebe um e-mail quando entra um pedido pelo WhatsApp e quando um pedido online é pago (ou fica em análise). Crie uma conta grátis em resend.com, gere uma API Key e cadastre `RESEND_API_KEY` e `AVISO_EMAIL` (e-mail do dono). Sem domínio verificado no Resend, o envio só funciona para o e-mail da própria conta Resend; depois de verificar o domínio, preencha `AVISO_REMETENTE`.
