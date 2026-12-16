# Deployment

Set up to run at no cost for a small demo.

| Part | Runs on | Free allowance |
|---|---|---|
| `apps/web` | Cloudflare Workers | 100,000 API requests a day |
| `apps/api` | Render, Docker (`render.yaml`) | 512 MB, 0.1 CPU, 750 hours a month |
| Database | Neon Postgres | 1 GB, 100 compute-hours a month |
| Files | Cloudflare R2 | 10 GB |
| PDF / PNG rendering | Cloudflare Browser Run | 10 browser minutes a day |

The browser only talks to the web app's URL. Its Worker forwards `/v1/*` to the API, so the session cookie is first-party and the API needs no domain of its own.

## Limits to expect

- The API sleeps after 15 minutes without traffic. The next visitor waits about a minute.
- A certificate preview or download uses browser time; the browser stays open for 20 seconds after the last render. Renders are cached for 10 minutes in memory. Once the 10 minutes are used up, previews and downloads fail until 00:00 UTC. Issuing certificates does not render them.
- There is no Redis, so there is no shared cache and the API's rate limits are off.

## First deployment

1. **Neon**: create a project and copy the connection string (`DATABASE_URL`).
2. **R2**: create a bucket named `paperstamp` and keep it private. Create an R2 API token with *Object Read & Write* on that bucket (`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`). Add a lifecycle rule that deletes objects under `exports/` after 14 days.
3. **Browser Run**: create a Cloudflare API token with *Browser Rendering: Edit* (`CLOUDFLARE_BROWSER_API_TOKEN`). Copy your account ID (`CLOUDFLARE_ACCOUNT_ID`).
4. **Web, first pass**: this gives you the web app's URL.

   ```bash
   pnpm --filter @paperstamp/web exec wrangler login
   pnpm deploy:web
   ```

5. **API**: in Render choose *New > Blueprint* and select this repository. Set `BETTER_AUTH_URL`, `CORS_ALLOWED_ORIGINS` and `PUBLIC_APP_URL` to the web app's URL (no trailing slash), and fill in the values from steps 1–3. Migrations run each time the container starts.
6. **Web, second pass**: set `API_ORIGIN` in `apps/web/wrangler.jsonc` to the Render URL, commit it, and deploy again.
7. **Gallery**: create `apps/api/.env.production` (gitignored) from `.env.example` with the production values, `R2_ENDPOINT` empty and `ASSETS_CDN_URL=<web URL>/v1/public/assets`. Then:

   ```bash
   pnpm --filter @paperstamp/api run seed:gallery:dry-run:prod
   pnpm --filter @paperstamp/api run seed:gallery:prod
   ```

Check `<web URL>/v1/auth/me`: a `401` JSON response means the Worker reaches the API.

## Later deployments

- **API**: Render redeploys when a push changes the API or shared packages.
- **Web**: run `pnpm deploy:web` again, or connect the repository in Cloudflare (*Workers & Pages > paperstamp > Settings > Builds*) with build command `pnpm turbo run build --filter=@paperstamp/web` and deploy command `pnpm --filter @paperstamp/web exec wrangler deploy`.

## Moving off the free plans

The API is a plain Docker image, so it runs on any container host; only `API_ORIGIN` changes. To render with a local Chrome instead of Browser Run, install Chromium in the image and set `CHROME_EXECUTABLE_PATH`.
