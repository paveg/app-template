# app-template

Starter for Cloudflare Workers apps with the checks already wired in.

| Area         | What you get                                                                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Framework    | [Void](https://void.cloud) pages with React: server loaders, actions, file routes, typed fetch                                     |
| Toolchain    | [Vite+](https://viteplus.dev) (`vp`): Vite, Vitest, oxlint, oxfmt and the type check in one CLI                                    |
| Data         | D1 with Drizzle, migrations applied by `void deploy`, request bodies validated with valibot                                        |
| Sign-in      | Google and passkeys (Better Auth through Void)                                                                                     |
| UI           | A design system on Base UI and @mantine/hooks, values in `src/styles/theme.css`, `/dev/gallery` (dev only)                         |
| Link preview | Per-page Open Graph tags and `/og/[slug]` images rendered by Browser Run                                                           |
| Quality      | Project lint rules, law tests (fast-check), mutation testing (mizchi/mutator, 95% gate), JS budget, smoke test of the built Worker |
| Infra        | OpenTofu for Cloudflare Access before launch (secrets in 1Password or a local file); deploy from CI after green main               |

## Start

```sh
mise install          # Node, Bun, OpenTofu, actionlint
bun install
printf 'BETTER_AUTH_SECRET=%s\nAUTH_GOOGLE_CLIENT_ID=…\nAUTH_GOOGLE_CLIENT_SECRET=…\n' "$(openssl rand -hex 32)" > .env
bunx void db seed
bun run dev
```

Open http://localhost:5173, and http://localhost:5173/dev/gallery for the design system.

## Checks

| Command            | What it does                                                                         |
| ------------------ | ------------------------------------------------------------------------------------ |
| `bun run check`    | Format, lint (type-aware, plus the `app/*` rules) and type check                     |
| `bun run test`     | Unit, law and lint-rule tests (`bun run coverage`: 100% on pure logic)               |
| `bun run mutation` | Mutation testing of `src/lib` and `tools/budget`; fails under 95%                    |
| `bun run build`    | Production build                                                                     |
| `bun run budget`   | Browser JS per page (gzip): 100 KB shared, 60 KB per page with its `import()` chunks |
| `bun run smoke`    | Runs the built Worker in workerd, checks every route, then stops it                  |

CI runs all of them; `ci-passed` is the required check.

### Project lint rules (`tools/oxlint/app-rules.ts`)

- `app/no-class`: functions and `type` only (with `typescript/consistent-type-definitions`)
- `app/arrow-components`: components are arrow functions
- `app/page-default-export-only`: a page file exports only its component
- `app/no-use-effect`: no effect hook, however it is imported or named, without a written reason
- `app/disable-needs-reason`: every `oxlint-disable` says why (`-- <reason>`)
- `app/base-ui-only-in-ui`: Base UI is wrapped in `src/ui`, never imported or re-exported elsewhere
- `app/no-inline-style`: styles live in CSS modules, where the theme rules see them
- `app/validated-body`: request bodies come through `defineHandler.withValidator` (valibot)
- `app/test-ids`: test names start with an ID such as `S1`

Theme rules (`tests/theme-rules.test.ts`): colours, lengths and durations come only from
`theme.css` custom properties (no fallbacks), font sizes from the type scale, heights from
`--target`, the scale keeps text at 13px or more and touch targets at 48px (40px for a mouse only), and pages draw no surfaces
of their own.

## Docs

- [AGENTS.md](AGENTS.md): layout, commands and rules (CLAUDE.md imports it)
- [docs/deploy.md](docs/deploy.md): first deploy, Access, CI deploys, launch
- [docs/law-tests.md](docs/law-tests.md): how to write law tests
- [docs/additional.md](docs/additional.md): adding TanStack Query or TanStack Router

## License

MIT
