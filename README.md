# Certora

Certificate builder: design templates, issue certificates and verify them publicly.

| Path | What it is |
|---|---|
| `apps/web` | React app (Vite), served by a Cloudflare Worker |
| `apps/api` | Node.js API (Hono, Drizzle, PostgreSQL, R2); contract in `apps/api/API.md` |
| `packages/shared` | Zod schemas and helpers used by both |

## Run locally

Needs Node 22+, pnpm, Docker and Chrome.

```bash
pnpm install
pnpm services:up                                   # Postgres and an S3-compatible store
cp apps/web/.env.example apps/web/.env             # VITE_API_URL=http://localhost:1338
cp apps/api/.env.example apps/api/.env.development # then set BETTER_AUTH_SECRET
pnpm --filter @certora/api run db:migrate
pnpm --filter @certora/api run seed:gallery
pnpm dev                                           # web on :5173, API on :1338
```

## Commands

```bash
pnpm build       # build everything
pnpm typecheck
pnpm check       # Biome: format and lint
pnpm lint        # ESLint for apps/web/src
pnpm test        # API tests; need Bun, the local services, and Redis for the cache tests
```

Run one package with `--filter`, e.g. `pnpm turbo run build --filter=@certora/web`.

See [docs/deployment.md](docs/deployment.md) to deploy.
