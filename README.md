# app-template

[![CI](https://github.com/paveg/app-template/actions/workflows/ci.yml/badge.svg)](https://github.com/paveg/app-template/actions/workflows/ci.yml)
[![Node 26](https://img.shields.io/badge/node-26-5fa04e?logo=nodedotjs&logoColor=white)](.node-version)
[![Bun](https://img.shields.io/badge/bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> A Cloudflare Workers starter where the quality bar is already in CI.

Write a component the way the rules forbid, and the build says so before review does:

```tsx
import { createEffect } from "solid-js";

const Greeting = ({ name }: { name: string }) => {
	createEffect(
		() => name,
		(value) => console.log(value),
	);
	return <p style={{ color: "red" }}>Hi {name}</p>;
};
```

```console
$ bun run check
  x app(no-destructured-props): Read props as `props.name` instead of destructuring them: Solid tracks a prop where it is read, so a destructured value never updates.
  x app(no-effect): Avoid createEffect: derive the value with createMemo, act in the event handler, load data with a router `query` (src/app/queries.ts), or set up the DOM in `onSettled`. If none fits, disable this line with `-- <reason>`.
  x app(no-inline-style): Put this style in the component's CSS module, using theme.css values.
```

## Quick Start

```sh
bunx degit paveg/app-template my-app
```

Then follow [Setup](#setup).

## Features

- ⚡ **Solid 2 SPA + Void API**: no SSR and no hydration; a client-rendered app over typed `routes/api` on Cloudflare Workers
- 🧰 **One CLI**: [Vite+](https://viteplus.dev) runs Vite, Vitest, oxlint, oxfmt and the type check
- 🗄️ **D1 + Drizzle**: migrations applied on deploy, every request body validated with valibot
- 🔑 **Google and passkeys**: sign-in through Better Auth, ready on day one
- 🎨 **Design system**: [Kobalte](https://kobalte.dev) wrapped in `src/ui`, every value in `theme.css`, dark mode from the device
- 📏 **Rules that fail the build**: no classes, no destructured props, no `createEffect` without a reason, no raw colours or sizes
- 🧪 **Tests that check themselves**: law tests against a naive model, mutation testing with a 95% gate
- 📦 **JS budget**: every page is weighed on each build, lazy chunks included
- 👆 **Every screen**: 48px touch targets, 40px for a mouse, never text under 13px
- 🖼️ **Link previews**: Open Graph tags in `index.html` and `/og/[slug]` images from Browser Run
- 🔒 **Locked until launch**: OpenTofu puts Cloudflare Access in front; CI deploys green `main`
- 🏎️ **Faster private CI**: one variable moves every job to [Blacksmith](https://blacksmith.sh)
- 🤖 **Agent-ready**: rules live in checks, not prose (a comment lint, an AGENTS.md size cap), and a Stop hook runs them before an agent finishes

## Setup

```sh
bunx degit paveg/app-template my-app && cd my-app
mise install   # Node, Bun, OpenTofu, actionlint, similarity-ts
bun install
printf 'BETTER_AUTH_SECRET=%s\nAUTH_GOOGLE_CLIENT_ID=…\nAUTH_GOOGLE_CLIENT_SECRET=…\n' \
  "$(openssl rand -hex 32)" > .env
bunx void db seed
bun run dev
```

Open <http://localhost:5173>, and <http://localhost:5173/dev/gallery> for the design system.
Deploying: [docs/deploy.md](docs/deploy.md).

## Stack

|               |                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Framework** | [Solid 2](https://www.solidjs.com) + [@solidjs/router](https://github.com/solidjs/solid-router), [Void](https://void.cloud) API |
| **Toolchain** | [Vite+](https://viteplus.dev) (`vp`), [oxc](https://oxc.rs), TypeScript 7                                                       |
| **Data**      | Cloudflare D1, [Drizzle](https://orm.drizzle.team), [valibot](https://valibot.dev)                                              |
| **Sign-in**   | [Better Auth](https://www.better-auth.com) (Google, passkeys)                                                                   |
| **UI**        | [Kobalte](https://kobalte.dev)                                                                                                  |
| **Testing**   | Vitest, [fast-check](https://fast-check.dev), [mizchi/mutator](https://github.com/mizchi/mutator)                               |
| **Infra**     | [OpenTofu](https://opentofu.org), Cloudflare Access                                                                             |
| **Runtime**   | Node 26 and Bun, pinned with [mise](https://mise.jdx.dev)                                                                       |

## Commands

| Command              | What it does                                                              |
| -------------------- | ------------------------------------------------------------------------- |
| `bun run dev`        | Dev server with a local D1                                                |
| `bun run check`      | Format, type-aware lint with the `app/*` rules, and the type check        |
| `bun run test`       | Unit, law and lint-rule tests (`bun run coverage`: 100% on pure logic)    |
| `bun run mutation`   | Mutation testing of `src/lib` and `tools/budget`; fails under 95%         |
| `bun run build`      | Production build                                                          |
| `bun run budget`     | Browser JS per page (gzip): 64 KB shared, 60 KB per page with lazy chunks |
| `bun run smoke`      | Runs the built Worker in workerd and checks every route                   |
| `bun run similarity` | Finds near-duplicate code (local only; the agent Stop hook runs it)       |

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
index.html     the SPA shell (Open Graph tags come from src/lib/head.ts at build)
src/app/       router, layout, data queries
src/pages/     one lazily loaded component per route (src/pages/dev/: dev server only)
routes/        API and asset routes: /api/notes, /api/me, /api/health, /og/[slug]
db/            Drizzle schema, seed, migrations
src/ui/        the design system (Kobalte wrappers, CSS modules)
src/styles/    theme.css: every colour, size, radius and duration
src/lib/       pure logic, unit + law + mutation tested
tools/         project lint rules, JS budget logic
tests/         vitest suites; tests/oracles/ holds law tests
infra/         OpenTofu for Cloudflare Access
```

## Guardrails

<details>
<summary><strong>Lint rules</strong> (<code>tools/oxlint/app-rules.ts</code>)</summary>

| Rule                           | Keeps                                                                |
| ------------------------------ | -------------------------------------------------------------------- |
| `app/no-class`                 | functions and `type` only (with `consistent-type-definitions`)       |
| `app/arrow-components`         | components as arrow functions                                        |
| `app/page-default-export-only` | a page file exporting only its component                             |
| `app/no-destructured-props`    | props read as `props.x`, so Solid keeps them reactive                |
| `app/no-effect`                | `createEffect` out, however it is imported, unless a reason says why |
| `app/disable-needs-reason`     | a `-- <reason>` on every `oxlint-disable`                            |
| `app/kobalte-only-in-ui`       | Kobalte behind `src/ui`, never imported or re-exported elsewhere     |
| `app/no-inline-style`          | styles in CSS modules, where the theme rules see them                |
| `app/validated-body`           | request bodies coming through `defineHandler.withValidator`          |
| `app/test-ids`                 | test names starting with an ID such as `S1`                          |

</details>

<details>
<summary><strong>Theme rules</strong> (<code>tests/theme-rules.test.ts</code>)</summary>

- Colours, lengths and durations come only from `theme.css` custom properties, with no fallbacks.
- Font sizes come from the type scale, and no text is under 13px.
- Heights use `--target`: 48px for touch (never under 44px), 40px when only a mouse is attached.
- Pages compose `src/ui` parts and draw no surfaces of their own.

</details>

## Documentation

- [AGENTS.md](AGENTS.md): what the checks cannot hold, for coding agents (the rules themselves live in tools/oxlint and tests/)
- [docs/deploy.md](docs/deploy.md): first deploy, Access, CI deploys, launch
- [docs/law-tests.md](docs/law-tests.md): writing law tests
- [docs/additional.md](docs/additional.md): prerendering a page for crawlers, and what is left out

## License

[MIT](LICENSE) © [@paveg](https://github.com/paveg)
