# Additional: prerendering, and what is left out

The app is a client-rendered SPA: the Worker serves `index.html` for every page path
(`routing.fallbacks` in `void.config.ts`) and answers `routes/api`. Nothing is rendered on the
server, so there is no hydration to keep in step.

## A page crawlers must read

`index.html` carries one set of Open Graph tags (from `src/lib/head.ts`, injected at build by
the `app:page-meta` plugin in `vite.config.ts`). When a page needs its own title, description
or preview image in search results or link cards, give it its own HTML file: add a second
entry to `build.rollupOptions.input`, with its tags, and a `routing.rewrites` rule pointing the
path at it. Keep its content in the HTML only if crawlers must read the body text too.

## Data

Read data through a router `query` (`src/app/queries.ts`) and change it with typed `fetch`
from `void/client`, then `revalidate(query.key)`. That covers caching, deduplication and
back/forward reuse. TanStack Query for Solid supports Solid 2 only in its 6.0 beta (December
2026); add it when that is stable and an app polls or paginates heavily.

## UI parts

`src/ui` wraps [Kobalte](https://kobalte.dev) for parts with behaviour (focus, keyboard,
dismissal) and uses plain elements for the rest (`Card`, `Stack`). Add a Kobalte part the same
way: wrap it in `src/ui`, add it to `src/ui/index.ts` and the dev gallery.
