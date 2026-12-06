# App Template

Cloudflare Workers app on Void (React pages), D1 + Drizzle, valibot, Base UI. `bun run check` and
`bun run test` hold the project rules (tools/oxlint, tests/); their messages name the fix. A new
rule becomes a check (add-a-check skill), not prose here or in a code comment.

<!--injected-by-void-v1.13.1-->

## Void

- This project uses [Void](https://void.cloud), a full-stack Vite framework for Cloudflare Workers with file-based API routing, server-rendered pages, and typed backend services.
- Use Void's CLI and typed APIs. Before working with Void, read the relevant Markdown docs in `node_modules/void/docs/`; start with `guide/quickstart.md` for setup and `reference/cli.md` for commands.

<!--/injected-by-void-->

## Notes the checks cannot hold

- Pages named `*.dev.tsx` (pages/dev/) exist only in `vp dev`; use them for dev-only tools.
- Local D1: `bunx void db seed` resets and seeds it. `bun run budget` and `bun run smoke` need
  `bun run build` first.
- Before writing a small helper, look for an existing one: similarity-ts (Stop hook) misses
  copies under about 18 lines.
- infra/ holds Cloudflare Access and CI's token. Run tofu only through infra/scripts/tofu.sh
  (secrets from 1Password or git-ignored infra/.env.local); the app never uses them.
- Optional additions (TanStack Query, TanStack Router): docs/additional.md.
