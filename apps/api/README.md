# apps/api — Backend (NestJS)

API REST do portfólio: currículo, setup de hardware, "servidores" e autenticação.
Prefixo global `/api`, porta padrão `9101`.

Parte do monorepo `portifolio2`. Para subir tudo com Docker, veja o
[README da raiz](../../README.md). Este documento cobre o dev da API isolada.

## Stack

| Item | Detalhe |
|---|---|
| Framework | NestJS 10 |
| Banco | MongoDB via Mongoose 8 |
| Auth | JWT (`passport-jwt`) + local (`passport-local`), bcrypt custo 10 |
| Validação | `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`) |
| RBAC | `AdminGuard` + `@Admin()` — escrita restrita a administradores |

## Rodar em desenvolvimento

```bash
# a partir da raiz do monorepo
npm install

# 1. Subir só o MongoDB
docker compose --env-file .env -f docker/compose.yml up -d mongodb

# 2. Configurar o ambiente da API
cp apps/api/.env.example apps/api/.env
#   edite apps/api/.env: MONGODB_URI (localhost:9102), JWT_SECRET, SEED_ADMIN_*

# 3. Criar o admin inicial (idempotente)
npm run seed          # = npm run seed -w apps/api

# 4. Subir a API
npm run dev:api       # nest start --watch, em http://localhost:9101/api
```

`.env.local` (se existir) tem precedência sobre `.env` — útil para apontar o
Mongo para `localhost` sem tocar no `.env` consumido pelo Docker.

## Bootstrap do primeiro admin

`POST /api/auth/registrar` exige um admin já autenticado (`AdminGuard` +
checagem no service), então num banco vazio **não há** como criar o primeiro
usuário pela API. Use o seed:

```bash
npm run seed          # lê SEED_ADMIN_EMAIL / SEED_ADMIN_SENHA / SEED_ADMIN_NOME
```

É idempotente: se o usuário já existe, apenas garante `admin: true` e `ativo: true`.
No container: `npm run docker:seed` (na raiz) ou `node dist/seed.js` com as vars no ambiente.

Recuperação/diagnóstico (não são testes — leem `MONGODB_URI` do `.env`):

```bash
node scripts/verificar-usuarios.js
node scripts/resetar-senha-admin.js [email] [novaSenha]
node scripts/criar-usuario.js <email> <senha> [nome] [--admin]
```

## Endpoints

Leitura (`GET`) é pública. Escrita exige JWT **e** papel de admin.

### Autenticação — `/api/auth`
| Método | Rota | Acesso |
|---|---|---|
| POST | `/login` | público |
| POST | `/registrar` | admin |
| GET | `/perfil` | autenticado |
| PUT | `/alterar-senha` | autenticado |
| GET | `/usuarios` | admin |
| PUT | `/usuarios/:id` | admin |
| DELETE | `/usuarios/:id` | admin |

### Currículo — `/api/curriculo`
| GET | `/` | público |
| PUT | `/` | admin |

### Setup — `/api/setup`
| GET | `/` | público |
| PUT | `/` | admin |

### Servidores — `/api/servers`
| GET | `/` e `/:id` | público |
| POST | `/` | admin |
| PUT | `/:id` | admin |
| DELETE | `/:id` | admin |

### Upload — `/api/upload`
| POST | `/` (multipart, campo `file`) | admin — imagens até 5 MB; retorna `{ url: "/uploads/…" }` |

Arquivos enviados são servidos estaticamente em `/uploads/<arquivo>` (fora do
prefixo `/api`). Gravados em `apps/api/uploads/` (git-ignorado; no Docker, volume
`api_uploads`).

## Scripts

| Comando | Efeito |
|---|---|
| `npm run dev:api` (raiz) / `npm run start:dev` | dev com watch |
| `npm run build` | `nest build` (builder tsc, sem webpack) → `dist/` |
| `npm run start:prod` | `node dist/main` |
| `npm run seed` / `seed:prod` | admin inicial (ts-node / dist) |
| `npm run seed:curriculo` | popula/substitui o currículo a partir de `scripts/curriculo.seed.json` |
| `npm run smoke` / `npm test` | smoke tests de integração (API precisa estar no ar) — `smoke/run-all.js`, exit code coerente |
| `npm run smoke:menu` | menu interativo dos mesmos testes |

## Variáveis de ambiente

| Var | Uso |
|---|---|
| `NODE_ENV` | `development` / `production` |
| `PORT` | porta da API (padrão 9101) |
| `MONGODB_URI` | conexão do MongoDB |
| `JWT_SECRET` | segredo do JWT — **use valor aleatório forte** (≥ 32 bytes) |
| `JWT_EXPIRATION` | expiração do token (padrão `7d`) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_SENHA` / `SEED_ADMIN_NOME` | admin inicial (`npm run seed`) |
| `CORS_ORIGIN` | origens permitidas, separadas por vírgula |

> Não há criptografia em repouso no código (só `MONGODB_URI` é usada). Se
> precisar dela, use MongoDB Atlas ou criptografia de volume/filesystem.
