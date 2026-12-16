<p align="center">
  <img src="apps/web/public/favicon.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Paperstamp</h1>

<p align="center">
  Design certificates once, issue them to everyone, and make every one of them verifiable.
</p>

Paperstamp is a web app for organizations that hand out certificates. Draw a design, add recipients by hand or from a spreadsheet, and issue. Each certificate gets its own public page where anyone can check that it's real.

## Features

- **Design editor**: text, shapes, images, backgrounds and placeholders such as `[recipient.name]`, with undo/redo, snapping, layers, autosave and a gallery of ready-made templates. A4 and US Letter.
- **Issuing**: add recipients by hand or upload a `.csv` or `.xlsx` file. Every row is checked, and problems are shown before anything is issued.
- **Approval**: certificates issued by admins and members wait for an owner to approve them.
- **Public verification**: each certificate has a 16-character code and a page with the issuer's logo and brand color, plus PDF and PNG downloads.
- **Export**: CSV or JSON data, or a ZIP of up to 100 PDFs or PNGs, kept in Export History.
- **Workspaces and roles**: owner, admin, member and designer, with permissions the owner can adjust.
- **Dashboard, analytics and activity**: updated live as certificates change.

**Not built yet:** emailing certificates to recipients, scheduled issuing, and adding QR codes in the editor. Share certificates by link or file for now.

## How it fits together

```
Browser ──> Cloudflare Worker (apps/web) ──/v1/*──> API (apps/api) ──> PostgreSQL
             serves the React app                        ├──> Cloudflare R2 (uploads, artwork, exports)
                                                         └──> Chrome (renders PDF and PNG)
```

In production the browser only talks to the web app's URL, which keeps the session cookie first-party. In development the app calls the API directly.

| Path | What it is | Main tools |
|---|---|---|
| `apps/web` | The web app, and the Worker that serves it | React 19, Vite, Tailwind CSS v4, shadcn/ui, TanStack Router and Query |
| `apps/api` | The HTTP API | Hono, Drizzle, PostgreSQL, better-auth, Puppeteer |
| `packages/shared` | Zod schemas and helpers used by both | Zod |

It's a pnpm workspace run with Turborepo, written in TypeScript throughout.

## Run it locally

You need **Node.js 22+**, **pnpm**, **Docker** and **Google Chrome** (it renders the PDFs and images).

1. Install the packages and start PostgreSQL and file storage:

   ```bash
   pnpm install
   pnpm services:up
   ```

2. Create the two env files:

   ```bash
   cp apps/web/.env.example apps/web/.env
   cp apps/api/.env.example apps/api/.env.development
   ```

   - In `apps/web/.env`, set `VITE_API_URL=http://localhost:1338`.
   - In `apps/api/.env.development`, set `BETTER_AUTH_SECRET` to the output of `openssl rand -base64 32`.
   - If Chrome isn't at `/usr/bin/google-chrome`, change `CHROME_EXECUTABLE_PATH` too.

3. Create the tables and load the template gallery:

   ```bash
   pnpm --filter @paperstamp/api run db:migrate
   pnpm --filter @paperstamp/api run seed:gallery
   ```

4. Start everything:

   ```bash
   pnpm dev
   ```

| Open | For |
|---|---|
| <http://localhost:5173> | The app. Create an account to begin. |
| <http://localhost:1338/v1/docs> | Interactive API reference |
| <http://localhost:1338/health> | API health check |

### If something doesn't work

- **The app can't reach the API:** check the port Vite printed. If 5173 was taken it uses the next one, such as 5174. Set `CORS_ALLOWED_ORIGINS` and `PUBLIC_APP_URL` in `apps/api/.env.development` to that address and restart.
- **Previews or downloads fail:** check that `CHROME_EXECUTABLE_PATH` points to a real Chrome.
- **`services:up` fails:** ports 5432 and 9000 must be free.

## Configuration

The example files list every setting, with comments: [`apps/api/.env.example`](apps/api/.env.example) and [`apps/web/.env.example`](apps/web/.env.example). Two are worth knowing about:

- **Redis is optional.** Without `REDIS_HOST` the API runs with no shared cache and no rate limits.
- **`VITE_` variables are public.** They end up in the browser bundle, so never put a secret in one.

## Commands

Run these from the repository root.

| Command | What it does |
|---|---|
| `pnpm dev` | Start the web app and API, reloading on changes |
| `pnpm build` | Build every package |
| `pnpm typecheck` | Type-check every package |
| `pnpm check` | Format and lint with Biome, **fixing files in place** |
| `pnpm lint` | ESLint for `apps/web/src`, until it moves to Biome |
| `pnpm test` | API tests. Needs [Bun](https://bun.sh) and the local services; the cache tests also need Redis |
| `pnpm services:up` / `services:down` | Start or stop PostgreSQL and file storage |
| `pnpm preview:web` | Build the web app and run it in the Worker locally |
| `pnpm deploy:web` | Build and deploy the web app to Cloudflare |

After changing the database schema in `apps/api/src/drizzle`, create a migration and apply it:

```bash
pnpm --filter @paperstamp/api run db:generate
pnpm --filter @paperstamp/api run db:migrate
```

`pnpm --filter @paperstamp/api run db:studio` opens a browser view of the database.

## Deploy

The web app runs on Cloudflare Workers and the API on Render as a Docker container, with Neon for PostgreSQL and Cloudflare R2 for files. A small demo fits in the free plans. [docs/deployment.md](docs/deployment.md) has the full steps and the limits to expect.

## Contributing

- Read [CLAUDE.md](CLAUDE.md) first, and [apps/api/CLAUDE.md](apps/api/CLAUDE.md) for API work. They hold the code conventions, for people as well as AI agents.
- Use pnpm only, and [Conventional Commits](https://www.conventionalcommits.org) such as `feat:` and `fix:`.
- `pnpm typecheck && pnpm check` must pass before you push.

## More documentation

- [API contract](apps/api/API.md)
- [Deployment](docs/deployment.md)
- [Design editor: what's left to do](docs/design-editor-todo.md)
