# App Template

Starter for Cloudflare Workers apps: [Void](https://void.cloud) pages (React) on Vite+,
D1 with Drizzle, valibot validation, Google and passkey sign-in, a small design system on
Base UI, and quality gates (type-aware lint, law tests, mutation testing, JS budget, smoke).

<!--injected-by-void-v1.13.1-->

## Void

- This project uses [Void](https://void.cloud), a full-stack Vite framework for Cloudflare Workers with file-based API routing, server-rendered pages, and typed backend services.
- Use Void's CLI and typed APIs. Before working with Void, read the relevant Markdown docs in `node_modules/void/docs/`; start with `guide/quickstart.md` for setup and `reference/cli.md` for commands.

<!--/injected-by-void-->

## Layout

- pages/ — Void pages: `*.tsx` (component) + `*.server.ts` (loader, action, head). layout.tsx wraps
  them; `_not-found` / `_error` show failures. `*.dev.tsx` pages (pages/dev/) exist only in `vp dev`
- routes/ — API and asset routes: routes/api/*, routes/og/[slug].ts (Open Graph images)
- middleware/ — runs on every request; 01.shared.ts fills `useShared()`, 02.security-headers.ts
  sets anti-framing and other security headers
- db/ — Drizzle schema (with valibot insert schemas), seed, generated migrations
- auth.ts — Better Auth via Void: Google (void.config.ts) + the passkey plugin
- src/ui/ — the design system: wrappers around Base UI plus layout parts. Each has a CSS module
- src/styles/theme.css — every design value (colours, type scale, spacing, radii, motion)
- src/lib/ — pure logic, unit + law tested, mutation tested
- src/auth/client.ts — the browser auth client (Google, passkeys)
- tests/ — vitest; tests/oracles/ holds law tests (see docs/law-tests.md)
- tools/oxlint/ — project lint rules (app/*); tools/budget/ — JS budget logic
- scripts/ — check-budget.ts and smoke.ts (Node runs them as TypeScript)
- infra/ — OpenTofu: Cloudflare Access before launch, CI's readiness token (docs/deploy.md).
  Run tofu through infra/scripts/tofu.sh: secrets from 1Password (infra/op.env) or, without
  it, from git-ignored infra/.env.local. The app never uses them

## Commands

- bun install — also runs `void prepare` (generated types in .void/)
- bun run dev — `vp dev` with local D1; `bunx void db seed` resets and seeds it
- bun run check — `vp check`: oxfmt, oxlint (type-aware, app/* rules) and the type check
- bun run fix — the same with fixes applied
- bun run test / bun run coverage — vitest; coverage is 100% on src/lib and tools/budget
- bun run mutation — mizchi/mutator over src/lib and tools/budget; breaks under 95%
- bun run build, then bun run budget (JS per page, `import()` chunks included) and bun run smoke
  (the built Worker; it fails when something else already answers on its port 4173)
- bun run similarity — similarity-ts finds near-duplicate functions and types (local; `mise install`
  provides it, and the Stop hook runs it). Merge what it reports instead of copying. It misses
  copies shorter than about 18 lines, so look for an existing helper before writing a small one
- bunx void db generate — after changing db/schema.ts or auth.ts; commit the migration

## Rules

- Functions and `type` only; no classes (app/no-class, consistent-type-definitions). Components
  are arrow functions (app/arrow-components), one default export per page file
  (app/page-default-export-only).
- Avoid useEffect (app/no-use-effect): derive values while rendering, act in event handlers,
  load data in the page loader, or use a @mantine/hooks hook. If none fits, disable the line
  with `// oxlint-disable-next-line app/no-use-effect -- <reason>`. Every disable comment needs
  the reason (app/disable-needs-reason).
- Base UI is imported only in src/ui/ (app/base-ui-only-in-ui). Pages compose src/ui parts and
  never restyle them: add a variant to the part instead. Add each new part to
  pages/dev/gallery.dev.tsx.
- Design values come only from src/styles/theme.css custom properties, in CSS modules (no inline
  `style`, app/no-inline-style). Tap targets use `--target`: 48px for touch, never under 44px; 40px when
  only a mouse or trackpad is attached (never under 24px, WCAG 2.5.8). No text under
  `--text-caption` (13px). Hover styles go inside `@media (hover: hover)`. tests/theme-rules.test.ts checks them: add a value to theme.css
  instead of writing a raw one.
- Page actions receive POST, PUT, PATCH and DELETE: check `c.req.method` (pages/index.server.ts).
- Validate every request body with valibot (app/validated-body). Derive schemas from the table with
  `void/drizzle-valibot` (db/schema.ts) and attach them with `defineHandler.withValidator`.
- New pure logic goes in src/lib with unit tests and a law test with at least one calibration;
  keep the model naive and written differently from the code (docs/law-tests.md).
- Never add mutator disable comments for killable mutants; rewrite the code instead.
- Keep `cloudflare.name` in void.config.ts and `worker_name` in infra/ equal.
- Test names carry prefix IDs (S1, H1, O1, B1, L1, SL1, ...; app/test-ids).
- Optional additions (TanStack Query, TanStack Router): docs/additional.md.
