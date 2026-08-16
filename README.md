# Canal de Denúncias

SaaS de canal de denúncias (whistleblowing) para empresas, em conformidade com a
Lei 14.457/2022. Multi-tenant por slug, com sigilo e anonimato garantidos por
criptografia. Todo o app roda localmente, sem serviços externos.

## Stack

- Next.js 14 (App Router) + TypeScript estrito
- Prisma ORM + SQLite (arquivo local `prisma/dev.db`)
- Validação com zod, hashing de senhas com argon2
- Criptografia em repouso AES-256-GCM (campos sensíveis)

## Setup

```bash
npm install          # instala dependências e gera o Prisma Client
npm run seed         # cria o schema no SQLite e popula dados de demonstração
npm run dev          # http://localhost:3000
```

O arquivo `.env` já vem com uma `APP_ENCRYPTION_KEY` de exemplo. Em produção,
gere a sua:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Credenciais de demonstração

- Canal público da empresa demo: <http://localhost:3000/c/demo>
- Painel administrativo: <http://localhost:3000/admin/login>
  - Administrador (gerencia usuários): `admin@demo.com` / `Demo@12345`
  - Gestor (só trata denúncias): `maria@demo.com` / `Demo@12345`
  - Só para desenvolvimento local; em produção a senha da demo deve ser
    trocada em `/admin/senha` (o seed recusa rodar com `NODE_ENV=production`
    ou `DATABASE_URL` de produção, salvo `SEED_FORCE=1`).

O `npm run seed` também imprime no terminal o protocolo e a senha de acesso de
cada denúncia de exemplo, para testar o acompanhamento anônimo em
`/c/demo/acompanhar`.

## Rotas

| Rota                        | Descrição                                                      |
| --------------------------- | ------------------------------------------------------------- |
| `/`                         | Landing page de apresentação                                  |
| `/c/[slug]`                 | Canal público: formulário de envio de denúncia anônima        |
| `/c/[slug]/acompanhar`      | Acompanhamento por protocolo + senha, com chat anônimo        |
| `/admin/login`              | Login do painel (sessão via cookie httpOnly)                  |
| `/admin`                    | Lista de denúncias com filtros por status e categoria         |
| `/admin/denuncias/[id]`     | Detalhe: status, chat, notas internas e trilha de auditoria   |

## Segurança

- Nenhum IP, user-agent ou metadado identificador é registrado.
- Descrição, mensagens e identificação opcional criptografados em repouso
  (AES-256-GCM).
- Senha de acesso do denunciante e senhas de admin armazenadas apenas como hash
  (argon2). O acesso ao caso exige protocolo **e** senha juntos.
- Rate limiting em memória nas rotas de envio, acompanhamento e login.
- Cookies de sessão `httpOnly` + `sameSite=lax`; mutações do admin usam Server
  Actions (proteção CSRF nativa do Next).
- Headers de segurança (CSP, X-Frame-Options, etc.) em `next.config.js`.
- Toda ação de admin é registrada na trilha de auditoria (autor + timestamp).

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — build de produção (`prisma generate && next build`)
- `npm run seed` — sincroniza o schema e popula dados de demonstração
- `npm run db:push` — apenas sincroniza o schema com o SQLite
