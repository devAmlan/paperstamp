# Paperstamp — Certificate Builder

Monorepo for a certificate builder (design templates, fill in recipient data, preview, export/issue certificates): the web app, the API and the code they share.

## Hard rules (never break)

1. **No `any`.** Use `unknown` + narrowing or a proper type. No `@ts-ignore`, no `!` non-null assertions.
2. **kebab-case for all file and folder names** (`certificate-card.tsx`, `use-editor.ts`). Components are PascalCase inside the file.
3. **No default exports** (except where a framework requires one). Use named exports.
4. **No raw colors** (hex/rgb) in components — use Tailwind semantic tokens.
5. **No `useEffect` for data fetching or derived state** — use TanStack Query / derive in render.
6. **No `console.log`**, no commented-out code, no unused exports.
7. **Use `@/` imports**, never `../../..`.
8. **Biome only** — no ESLint/Prettier. `pnpm typecheck && pnpm check` must pass before finishing.
9. **pnpm only** — no npm/yarn.
10. **Never import `apps/api` from client code**, and never put secrets in client code.
11. **Validate external data with zod** at every boundary (API, URL params, env, uploads).
12. **Don't hand-edit** `routeTree.gen.ts` or shadcn-generated files in `components/ui`.
13. **shadcn components only for UI controls** — never native date/time/color pickers or `<select>` (see shadcn/ui section).

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · shadcn/ui · Biome · TanStack Router · TanStack Query · Motion · pnpm

## Commands

```bash
pnpm services:up  # local Postgres and S3-compatible storage (Docker)
pnpm dev          # web and API dev servers
pnpm build        # build every package
pnpm check        # biome check --write .   (lint + format + import sort)
pnpm typecheck    # every package
pnpm test         # API tests (bun)
```

Before declaring work done: `pnpm typecheck && pnpm check` must pass with zero errors.
Use **pnpm only**. Never npm/yarn, never commit other lockfiles.

> Migration note: Biome covers everything except `apps/web/src`, which still uses ESLint (`pnpm lint`) until it is migrated. Never run both on the same files.

## Project structure

Turborepo monorepo with pnpm workspaces:

```
apps/web/          # @paperstamp/web: this React app; worker/ forwards /v1/* to the API
apps/api/          # @paperstamp/api: Hono + Node + PostgreSQL + R2. Follow apps/api/CLAUDE.md there
packages/shared/   # @paperstamp/shared: zod schemas and helpers used by both (no React, no Node)
```

Paths below such as `src/` and `@/` are relative to `apps/web` unless they say otherwise.

```
apps/web/src/
  main.tsx                 # entry: providers + router mount
  routes/                  # TanStack Router file-based routes (thin: wiring only)
    __root.tsx
    index.tsx
    templates/…
  features/                # one folder per domain feature
    editor/                # certificate canvas, elements, toolbar
    templates/
    certificates/
    recipients/
      components/          # feature-only components
      api/                 # query options, mutations, fetchers
      hooks/
      schemas.ts           # zod schemas + inferred types
      types.ts
  components/
    ui/                    # shadcn primitives (generated; see rules)
    shared/                # app-wide reusable components
  lib/                     # utils.ts (cn), api client, formatters, constants
  hooks/                   # app-wide hooks
  styles/ index.css        # Tailwind entry + theme tokens
  routeTree.gen.ts         # GENERATED — never edit, never lint
```

- Routes are thin: they load data and compose feature components. Logic lives in `features/*`.
- A feature may import from `components/`, `lib/`, `hooks/`. Features must **not** import from each other's internals; share through `components/shared` or `lib`.
- `apps/api` must never be imported by client code. Client ↔ server communication goes through the API layer only (typed fetchers in `features/*/api`). Shared types/zod schemas go in `packages/shared`, imported as `@paperstamp/shared/<file>`.
- Use the `@/` alias for `src/` imports. No deep relative paths (`../../..`).

## TypeScript

- `strict: true`. No `any` (use `unknown` + narrowing). No `@ts-ignore`; `@ts-expect-error` only with a reason comment.
- No non-null assertions (`!`) and no `as` casts to silence errors. Casting is allowed only at validated boundaries.
- `import type` for type-only imports (`verbatimModuleSyntax` is on).
- Prefer `type` for unions/props, `interface` only when extension/merging is needed.
- No enums — use `as const` objects or string unions.
- Derive types from zod schemas (`z.infer`) — one source of truth.
- Exhaustive `switch` on unions with a `never` check.
- Explicit return types on exported non-component functions; let inference handle locals.
- Validate all external data (API responses, URL search params, env, localStorage, file uploads) with zod at the boundary. Internal code then trusts the types.

## React

- Function components only. Named exports (default exports only where a framework requires them).
- One component per file, file name = kebab-case (`certificate-card.tsx`), component = PascalCase.
- Props typed with a local `type XProps`. Destructure in the signature. Accept `className` and spread remaining props on UI wrappers.
- Keep components small and presentational; extract logic into hooks (`useX`).
- No `useEffect` for derived state or data fetching. Derive during render; fetch with TanStack Query; use event handlers for user actions. `useEffect` is for syncing with external systems only (canvas, DOM listeners, subscriptions).
- Don't add `useMemo`/`useCallback`/`memo` by default. Add only for a measured problem or when identity matters (deps of an effect, canvas/editor internals).
- Stable, meaningful `key`s — never array index for reorderable lists (certificate elements are reorderable).
- Colocate state with the component that uses it. Lift only when needed. Prefer URL state (search params) for shareable state (filters, selected template, tab).
- Editor/canvas state (elements, selection, undo/redo, zoom): one dedicated store (e.g. zustand or `useReducer` + context) inside `features/editor`. Server data stays in TanStack Query — never copy query data into local state except when it becomes an editable draft.
- Every async UI has loading, error, and empty states.
- Accessibility: semantic HTML, labelled inputs, keyboard operable controls, visible focus, `alt` text, aria on icon-only buttons. Editor toolbar and element manipulation must be keyboard reachable.

## Animation (Motion)

- Library: `motion` — import from `"motion/react"` (never `framer-motion`, even though the `motion-framer` skill's examples use that path).
- For any animation work, use the `motion-framer` skill (`.claude/skills/motion-framer`).
- Keep it **subtle**: 150–300ms, small distances (≤ 8–16px), opacity/transform only (`x`, `y`, `scale`, `opacity`). Prefer springs with low bounce for interactions.
- Use CSS/Tailwind transitions (`transition`, `tw-animate-css`) for simple hover/focus states; use Motion for enter/exit (`AnimatePresence`), layout changes, staggers, and gestures.
- Always respect reduced motion: wrap the app in `<MotionConfig reducedMotion="user">` or use `useReducedMotion`.
- Don't animate `width/height/top/left`; use transforms or `layout`. Use `layout`/`layoutId` sparingly.
- Don't animate every element — animate only to communicate state change (entering, leaving, success, reordering).

## TanStack Router

- File-based routing under `src/routes`; `routeTree.gen.ts` is generated — don't hand-edit, exclude from Biome.
- Define per-route: `loader` (prefetch via `queryClient.ensureQueryData`), `pendingComponent`, `errorComponent`, `notFoundComponent`.
- Search params: always declare `validateSearch` with zod; read with `Route.useSearch()`. No manual `URLSearchParams` parsing.
- Navigate with `<Link>` / `useNavigate` using typed `to` + `params`. Never hardcode path strings in `href`.
- Auth/guards in `beforeLoad` (redirect), not inside components.
- Pass the `queryClient` via router `context`.
- Code-splitting: rely on router auto code-splitting; lazy-load the heavy editor and PDF/export libs.

## TanStack Query

- Query keys come from a per-feature key factory — no inline string arrays:
  ```ts
  export const templateKeys = {
    all: ["templates"] as const,
    list: (filters: Filters) => [...templateKeys.all, "list", filters] as const,
    detail: (id: string) => [...templateKeys.all, "detail", id] as const,
  };
  ```
- Use `queryOptions()` helpers in `features/*/api` and reuse them in loaders, `useQuery`, and `prefetch`.
- Fetchers return parsed (zod-validated) data. Throw typed errors on non-2xx.
- Mutations: invalidate by key factory on success; use optimistic updates only where UX demands it (rename, reorder), with rollback in `onError`.
- Prefer `useSuspenseQuery` with route-level boundaries when using loaders; otherwise handle `isPending`/`isError` explicitly.
- Never put server state in React state/context. Never `useEffect` + `fetch`.
- Set sensible `staleTime` (don't leave everything at 0); no global `retry` on 4xx.

## Tailwind CSS (v4) & styling

- Tailwind v4 CSS-first: theme tokens live in `@theme` in `src/index.css`. No `tailwind.config.js`.
- Use semantic tokens (`bg-background`, `text-muted-foreground`, `border-border`) — **never raw hex/arbitrary colors** in components.
- Use `cn()` from `@/lib/utils` for conditional/merged classes. No string concatenation of class names. Use `cva` for variants.
- No inline `style` except for truly dynamic values (certificate element position/size/rotation, user-picked colors/fonts).
- No custom CSS files per component. Global CSS only for theme tokens, base layer, and print rules.
- Mobile-first responsive (`sm:`, `md:`, `lg:`). Dark mode via the `dark` class + token variables.
- Biome sorts classes via `useSortedClasses` (nursery) — let it; don't hand-order.

## shadcn/ui

- Add components with the CLI: `pnpm dlx shadcn@latest add <component>`. Don't hand-write copies of primitives.
- `components/ui/*` is vendored code: **don't restyle ad hoc**. Customize via variants/tokens; wrap in `components/shared` when app behavior is needed.
- Check `components/ui` before building any new primitive (button, dialog, select, tabs, tooltip, popover, form, sonner toast, etc.).
- **Never use native browser pickers/controls** whose UI the browser draws: no `<input type="date" | "time" | "datetime-local" | "month" | "color">`, no native `<select>`. Use shadcn equivalents — dates via `DatePicker` (`@/components/shared/date-picker`, built on `Calendar` + `Popover`), choices via `Select`/`DropdownMenu`. Plain text inputs use shadcn `Input`.
- Use icons from `lucide-react` only.
- Forms: shadcn `Form` / field components + `react-hook-form` + zod resolver. One zod schema shared by client validation and server handler.
- `components/ui` is excluded from stricter Biome rules if it fights generated code (configure via overrides, not inline ignores).

## Biome

- Biome is the single tool for linting, formatting, and import sorting. No ESLint, no Prettier.
- Config in `biome.json`: tabs, double quotes, semicolons, line width 100 (match existing repo style: tabs + double quotes).
- Enable at minimum: recommended rules, `noExplicitAny`, `noNonNullAssertion`, `useImportType`, `noUnusedImports`, `noUnusedVariables`, `useExhaustiveDependencies`, `useHookAtTopLevel`, `noConsole` (allow `warn`/`error`), `useSortedClasses`.
- Exclude: `routeTree.gen.ts`, `dist`, `node_modules`; override for `src/components/ui/**`.
- Never disable a rule with `biome-ignore` without a one-line reason.
- Run `pnpm check` after edits; commit formatted code only.

## Server code (`apps/api`)

- Server code lives only in `apps/api`; its own `CLAUDE.md` has the detailed conventions. Never bring its code, `process.env`, or secrets into client bundles.
- Env: validate once with zod; fail fast at startup. Client-exposed vars must be prefixed `VITE_` and contain **no secrets**.
- Every handler: parse + validate input (zod) → authorize → call a service → return a typed response. No business logic in handlers.
- Consistent error shape: `{ error: { code, message } }` with correct HTTP status. Never leak stack traces or internals.
- Authenticate every non-public endpoint; authorize on resource ownership (a user can only touch their own templates/certificates).
- Sanitize anything rendered into certificates (names, free text) — treat all user input as untrusted. Never `dangerouslySetInnerHTML` with user data.
- Uploads (logos, signatures, fonts): validate MIME + magic bytes, enforce size limits, generate server-side file names, never trust the client file name.
- Certificate issuance: IDs are unguessable (UUIDv7/nanoid), issuance is idempotent, and issued certificates are immutable (re-issue instead of edit). Verification endpoint exposes only the minimum fields.
- PDF/image export: render from the same template JSON on client and server so output matches; heavy export runs server-side or in a worker, never blocking the main thread.

## Certificate builder domain rules

- A template is **serializable JSON** (versioned: `schemaVersion`). Elements: text, image, shape, QR, signature, placeholder (`{{recipient.name}}`). The renderer is a pure function of `(template, data)`.
- Keep a zod schema for the template; migrate older `schemaVersion`s on load.
- Coordinates in a fixed logical unit space (e.g. page size in px at 96 DPI or mm) independent of zoom; zoom/scale is a view concern only.
- Support print correctness: page size (A4/Letter, landscape/portrait), bleed/margins, embedded fonts, 300 DPI export.
- Editor needs: undo/redo, snapping/guides, keyboard nudging, multi-select, layer order. Implement via command/patch history, not full-state snapshots per keystroke (debounce/coalesce).
- Placeholders must degrade safely: missing data → visible warning in editor, hard validation error at issue time. Long text must have a fit strategy (shrink/wrap/truncate), never overflow silently.
- Bulk generation (CSV of recipients): validate rows with zod, report per-row errors, process in batches/streams.
- Fonts: self-host, load before measuring/rendering text (`document.fonts.ready`), or layout will differ in export.

## Error handling, logging, security

- Use error boundaries (route-level `errorComponent` + a root boundary). User-facing errors: toast (sonner) for recoverable, inline for form fields.
- No `console.log` in committed code. Use a small logger wrapper if logging is needed.
- No secrets in the repo, `.env` is gitignored; commit `.env.example`.
- Never store tokens in `localStorage`; prefer httpOnly cookies.
- Don't add a dependency for something a few lines or the platform can do. Check size and maintenance before adding; justify new deps in the PR.

## Testing

- Vitest + React Testing Library for unit/component; Playwright for critical flows (create template → fill → export).
- Test behavior, not implementation: query by role/label, not class names/test ids (use `data-testid` last).
- The template renderer, placeholder resolution, and zod schemas are pure — cover them thoroughly.
- Mock the network at the boundary (MSW), not TanStack Query internals.

## Git & workflow

- Branch off `main`; small focused commits; Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`).
- Don't commit generated files except `routeTree.gen.ts` (keep it committed so CI typechecks).
- Don't leave dead code, commented-out code, or unused exports. Delete, don't comment out.
- Do not make unrequested refactors or add speculative abstractions. Match surrounding patterns first; reuse existing helpers before writing new ones.
- When unsure about a product decision (template schema, export format, auth model), ask rather than guess.

## Naming

- Files/folders: `kebab-case`. Components/types: `PascalCase`. Functions/variables: `camelCase`. Constants: `SCREAMING_SNAKE_CASE` only for true module-level constants.
- Hooks: `useX`. Query option factories: `xQueryOptions`. Mutation hooks: `useCreateX`. Booleans: `isX`/`hasX`/`canX`.
- Event props: `onX`; handlers: `handleX`.
