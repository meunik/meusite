# portifolio2

Portfólio pessoal do Marcos Paulo que replica a interface do VS Code no navegador.
Monorepo com dois apps + MongoDB.

```
portifolio2/
├── apps/
│   ├── api/      NestJS + Mongoose  (REST /api, porta 9101)   — ex-vscodeServer
│   └── web/      Vue 3 + Vite        (SPA, porta 5173 em dev)  — ex-vscode2
├── docker/       Dockerfiles, composes e nginx (única fonte de config Docker)
│   ├── api.Dockerfile  web.Dockerfile  nginx.conf
│   ├── compose.yml  compose.prod.yml  compose.override.yml
│   └── mongo/     geradores de certificado
├── scripts/
│   ├── deploy.mjs        deploy por SSH (build → save → scp → up)
│   └── legacy/           scripts de deploy antigos, um por app (referência)
├── .ai/          documentação de estado e issues
├── .env.example  modelo único (copie para .env)
└── package.json  workspaces npm (apps/*)
```

Os repositórios antigos foram arquivados como `vscode2.bak/` e `vscodeServer.bak/`
(git-ignorados) na migração para monorepo.

## Rodar com Docker (tudo)

```bash
cp .env.example .env      # preencha os valores
npm run docker:up         # docker compose --env-file .env -f docker/compose.yml up --build
npm run docker:seed       # cria o admin inicial dentro do container
```

Sobe `mongo + api + web`. Web em `http://localhost:9001`, API em `http://localhost:9101/api`.
O `--env-file .env` é necessário porque o compose vive em `docker/`.

## Rodar local (sem Docker)

```bash
npm install                                    # instala os dois workspaces
docker compose -f docker/compose.yml up -d mongodb   # só o banco
cp apps/api/.env.example apps/api/.env          # preencha
cp apps/web/.env.example apps/web/.env
npm run seed                                    # cria o admin inicial (idempotente)
npm run dev:api                                 # NestJS em :9101
npm run dev:web                                 # Vite em :5173
```

## Scripts (raiz)

| Comando | Efeito |
|---|---|
| `npm run dev:api` / `npm run dev:web` | dev de cada app |
| `npm run build` | build dos dois |
| `npm run seed` | admin inicial na API (`SEED_ADMIN_*` do `.env`) |
| `npm test` | suíte da API |
| `npm run docker:up` / `docker:down` | compose de dev |
| `npm run deploy` | `scripts/deploy.mjs` (SSH) |

Detalhes de cada app em [`apps/api/README.md`](apps/api/README.md) e
[`apps/web/README.md`](apps/web/README.md).

## Ambiente

Nenhum `.env*` é versionado (só `.env.example`). O `.env` da raiz alimenta o
`docker/compose*.yml`; para dev fora do container cada app lê seu `apps/<app>/.env`.

## Segurança (pendências para o dono)

O monorepo começou com `git init` novo — **não há segredo no histórico**. Os
`.env*` reais (não versionados) ainda carregam valores fracos herdados do projeto
antigo. Antes de produção:

- [ ] **`JWT_SECRET`**: trocar o valor fraco por um aleatório forte (invalida os
  tokens atuais, que é o desejado):
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
  ```
- [ ] **Senha do MongoDB** (`MONGO_ROOT_PASSWORD` + `MONGODB_URI`): rotacionar; a
  atual já esteve em texto plano em scripts.
- [ ] **Deploy SSH**: migrar de `SSH_PASSWORD` para `SSH_PRIVATE_KEY_PATH`.
- [ ] Conferir que todo `*.env.example` só tem placeholders (hoje: OK).
- `MONGODB_ENCRYPTION_KEY` foi removida — não era usada pelo código.
