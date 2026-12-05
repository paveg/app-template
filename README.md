<div align="center">

# app-template

**A Cloudflare Workers starter where the quality bar is already in CI.**

Server-rendered React on [Void](https://void.cloud), one CLI with [Vite+](https://viteplus.dev),
D1 with Drizzle, Google and passkey sign-in, and a design system whose rules are tests.

[![CI](https://github.com/paveg/app-template/actions/workflows/ci.yml/badge.svg)](https://github.com/paveg/app-template/actions/workflows/ci.yml)
![Node 26](https://img.shields.io/badge/node-26-5fa04e?logo=nodedotjs&logoColor=white)
![Bun](https://img.shields.io/badge/bun-1.4-000000?logo=bun&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?logo=cloudflare&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

</div>

## Why

Most starters give you a stack. This one also gives you the guardrails, so the first feature
you write is held to the same standard as the hundredth:

- **Rules that fail the build, not a style guide.** No classes, no `useEffect` without a reason,
  Base UI only behind `src/ui`, every request body validated, design values only from
  `theme.css`. Each is a lint rule or a test.
- **Tests that check themselves.** Law tests compare the code with a naive model on generated
  inputs, and mutation testing breaks the build when tests stop catching changes.
- **Budgets you can see.** JS per page is measured on every build, lazy chunks included.
- **Comfortable on every screen.** 48px touch targets, 40px for a mouse, 13px minimum text,
  dark mode and reduced motion from the device.

## Stack

|                  |                                                                                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| **Framework**    | [Void](https://void.cloud) pages with React: server loaders, actions, file routes                        |
| **Toolchain**    | [Vite+](https://viteplus.dev) (`vp`): Vite, Vitest, oxlint, oxfmt and the type check                     |
| **Data**         | Cloudflare D1 with Drizzle, request bodies validated with valibot                                        |
| **Sign-in**      | Google and passkeys (Better Auth through Void)                                                           |
| **UI**           | Base UI wrapped in `src/ui`, @mantine/hooks, every value in `src/styles/theme.css`                       |
| **Link preview** | Per-page Open Graph tags and `/og/[slug]` images rendered by Browser Run                                 |
| **Quality**      | Type-aware lint + `app/*` rules, law tests (fast-check), mizchi/mutator, JS budget, smoke                |
| **Infra**        | OpenTofu for Cloudflare Access before launch; CI deploys green `main`                                    |
| **CI runners**   | GitHub-hosted by default; one repository variable moves every job to [Blacksmith](https://blacksmith.sh) |
| **Runtime**      | Node 26 and Bun, pinned with [mise](https://mise.jdx.dev)                                                |

## Quick start

```sh
bunx degit paveg/app-template my-app && cd my-app
mise install   # Node, Bun, OpenTofu, actionlint, similarity-ts
bun install
printf 'BETTER_AUTH_SECRET=%s\nAUTH_GOOGLE_CLIENT_ID=…\nAUTH_GOOGLE_CLIENT_SECRET=…\n' \
  "$(openssl rand -hex 32)" > .env
bunx void db seed
bun run dev
```

Open <http://localhost:5173>. The design system gallery lives at
<http://localhost:5173/dev/gallery> (dev only).

## Commands

| Command              | What it does                                                               |
| -------------------- | -------------------------------------------------------------------------- |
| `bun run dev`        | Dev server with a local D1                                                 |
| `bun run check`      | Format, type-aware lint with the `app/*` rules, and the type check         |
| `bun run test`       | Unit, law and lint-rule tests (`bun run coverage`: 100% on pure logic)     |
| `bun run mutation`   | Mutation testing of `src/lib` and `tools/budget`; fails under 95%          |
| `bun run build`      | Production build                                                           |
| `bun run budget`     | Browser JS per page (gzip): 100 KB shared, 60 KB per page with lazy chunks |
| `bun run smoke`      | Runs the built Worker in workerd and checks every route                    |
| `bun run similarity` | Finds near-duplicate code (local only; the agent Stop hook runs it)        |

CI runs everything except `similarity`; `ci-passed` is the required check.

### Faster CI on private repositories

Every job runs on `${{ vars.CI_RUNNER || 'ubuntu-latest' }}`. Public repositories get
GitHub-hosted minutes for free, so leave it unset there. For a private app, install the
[Blacksmith](https://docs.blacksmith.sh) GitHub App and set the repository variable:

```sh
gh variable set CI_RUNNER --body blacksmith-2vcpu-ubuntu-2404
```

Faster CPUs and caches cut the minutes each run takes, and Blacksmith's free monthly minutes
come on top of GitHub's. Unset the variable to go back. Details: [docs/deploy.md](docs/deploy.md#ci-runners).

## Project layout

```text
pages/         Void pages: component (.tsx) + loader/action/head (.server.ts)
routes/        API and asset routes: /api/health, /og/[slug]
middleware/    shared page data, security headers
db/            Drizzle schema, seed, migrations
src/ui/        the design system (Base UI wrappers, CSS modules)
src/styles/    theme.css: every colour, size, radius and duration
src/lib/       pure logic, unit + law + mutation tested
tools/         project lint rules, JS budget logic
tests/         vitest suites; tests/oracles/ holds law tests
infra/         OpenTofu for Cloudflare Access
```

## Guardrails

<details>
<summary><strong>Lint rules</strong> (<code>tools/oxlint/app-rules.ts</code>)</summary>

| Rule                           | Keeps                                                                 |
| ------------------------------ | --------------------------------------------------------------------- |
| `app/no-class`                 | functions and `type` only (with `consistent-type-definitions`)        |
| `app/arrow-components`         | components as arrow functions                                         |
| `app/page-default-export-only` | a page file exporting only its component                              |
| `app/no-use-effect`            | effect hooks out, however they are imported, unless a reason says why |
| `app/disable-needs-reason`     | a `-- <reason>` on every `oxlint-disable`                             |
| `app/base-ui-only-in-ui`       | Base UI behind `src/ui`, never imported or re-exported elsewhere      |
| `app/no-inline-style`          | styles in CSS modules, where the theme rules see them                 |
| `app/validated-body`           | request bodies coming through `defineHandler.withValidator`           |
| `app/test-ids`                 | test names starting with an ID such as `S1`                           |

</details>

<details>
<summary><strong>Theme rules</strong> (<code>tests/theme-rules.test.ts</code>)</summary>

- Colours, lengths and durations come only from `theme.css` custom properties, with no fallbacks.
- Font sizes come from the type scale, and no text is under 13px.
- Heights use `--target`: 48px for touch (never under 44px), 40px when only a mouse is attached.
- Pages compose `src/ui` parts and draw no surfaces of their own.

</details>

## Docs

- [AGENTS.md](AGENTS.md): layout, commands and rules for people and coding agents
- [docs/deploy.md](docs/deploy.md): first deploy, Access, CI deploys, launch
- [docs/law-tests.md](docs/law-tests.md): writing law tests
- [docs/additional.md](docs/additional.md): adding TanStack Query or TanStack Router

## License

[MIT](LICENSE)
