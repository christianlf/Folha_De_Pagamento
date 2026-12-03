# Loja virtual (base para vários clientes)

Loja online com painel administrativo para o lojista cuidar de produtos, promoções, categorias, banners, pedidos e dos dados da loja sem precisar de programador.

**Um código, várias lojas:** o mesmo repositório atende todos os clientes. Cada cliente tem o próprio projeto na Vercel e o próprio Supabase; nome, logo, cor, contato e frete ficam no banco de cada um (Admin → Configurações da loja). Corrigiu ou melhorou algo? Um `git push` atualiza todas as lojas. Veja [Nova loja (novo cliente)](#nova-loja-novo-cliente).

Primeiro cliente: Freitas Imports (https://freitas-imports.vercel.app).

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
- **Configurações da loja:** WhatsApp, Instagram, endereço, horário, formas de pagamento e regras de frete por faixa de CEP. A **marca** (nome, slogan, título, logo, cor) e os **dados da empresa** (razão social, CNPJ) ficam travados: só altera o login que tiver a permissão **"Pode editar a marca"**, ligada pelo desenvolvedor no Painel Dev. A trava vale no servidor e dentro do banco (gatilho `proteger_marca`).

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
3. Em Settings → Functions → Function Regions, escolha a região **mais perto do Supabase** daquela loja (o site faz várias consultas ao banco por página). Supabase em São Paulo (`sa-east-1`) → `gru1`; Oregon (`us-west-2`) → `pdx1`; Virgínia (`us-east-1`) → `iad1`.
4. Cada `git push` na branch `main` publica sozinho.

## Onde mudar as coisas

| O quê | Onde |
|---|---|
| Nome, logo, cor, WhatsApp, Instagram, endereço, horário, CNPJ, e-mail, frete | **Admin → Configurações da loja** (tabela `loja_config`; nada disso fica no código) |
| Valores usados antes de configurar | `lib/loja.ts` (`LOJA_PADRAO`) |
| Paleta de fundo e fontes | `app/globals.css` (bloco `@theme`) e `app/layout.tsx` |
| Logo de reserva e ícone da aba | `public/logo.png` e `app/icon.png` / `app/apple-icon.png` |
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


## Nova loja (novo cliente)

Leva uns 30 minutos e não precisa mexer no código.

1. **Supabase:** crie um projeto novo **na conta do cliente** (ou na sua, repassando o custo), de preferência na região **South America (São Paulo)**. Em SQL Editor, rode o `supabase/schema.sql` inteiro. Em Authentication → Sign In / Providers, desligue "Allow new users to sign up" e configure a política de senha (mínimo 10, letras e números).
2. **Administrador:** crie o usuário do lojista e coloque-o na tabela `admins` (veja [Criar um administrador](#criar-um-administrador)). Senha temporária: troque pelo Painel Dev depois.
3. **Vercel:** Add New → Project → importe **este mesmo repositório**. Em Environment Variables, cadastre as chaves do Supabase **do cliente** (`SUPABASE_SECRET_KEY` como *Secret*), `NEXT_PUBLIC_SITE_URL` e, se for usar, Mercado Pago e Resend **do cliente**. Escolha a região das funções perto do banco (passo 3 de [Publicar](#publicar-vercel)) e faça o deploy.
4. **Domínio:** em Settings → Domains, adicione o domínio do cliente e atualize `NEXT_PUBLIC_SITE_URL`.
5. **Configurar a loja:** no Painel Dev, ligue **"Pode editar a marca"** no login do lojista (Logins → Permissões). Entre em `/admin` → **Configurações da loja** e preencha nome, logo, cor, contato, endereço, CNPJ e frete. Depois **desligue** a permissão de novo (o lojista precisa sair e entrar para valer). Cadastre categorias, produtos e banners.
6. **Painel Dev:** cadastre o projeto (URL do site, Supabase e `PAINEL_TOKEN`) para acompanhar saúde, versão do banco e usuários.
7. **Ícone da aba:** se quiser o ícone do cliente na aba do navegador, troque `app/icon.png` (é igual para todas as lojas; para personalizar por cliente fale com o programador).

**Atualizar todas as lojas:** `git push` na `main` publica em todos os projetos da Vercel ligados ao repositório. Quando a atualização mudar o banco (número em `versao_banco()`), rode o `schema.sql` no Supabase **de cada cliente**; o Painel Dev mostra quais estão desatualizados.

**Nunca** coloque dados de um cliente no código: tudo que é da loja vai em Configurações da loja; tudo que é chave vai nas variáveis de ambiente da Vercel.
