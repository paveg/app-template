# Additional: TanStack Query and TanStack Router

The template stays thin: Void pages load data on the server (`loader`), change it with
actions (`useForm`, `action()`), and route by file. Add these only when an app needs them.

## TanStack Query: client-side cache over Void's typed fetch

Use it for screens that refetch, poll, paginate or share server data between components
after the first render (dashboards, infinite lists). The page loader still renders the first
view; Query takes over in the browser.

```sh
bun add @tanstack/react-query
```

```tsx
// src/query.tsx: one client per browser tab
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

export const QueryProvider = ({ children }: { children: ReactNode }) => {
	const [client] = useState(() => new QueryClient());
	return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
```

Wrap the root layout's children in `QueryProvider`, then call a typed API route with
`fetch` from `void/client`. Seed the cache with the loader's data so the first render
does not fetch again:

```tsx
import { useQuery } from "@tanstack/react-query";
import { fetch } from "void/client";

const useNotes = (initial: Note[]) =>
	useQuery({
		queryKey: ["notes"],
		queryFn: () => fetch("/api/notes"), // typed from routes/api/notes.ts
		initialData: initial,
	});
```

Mutations stay valibot-validated on the server (`defineHandler.withValidator`); invalidate
`["notes"]` in `onSuccess` instead of reloading the page.

Cost: about 13 KB gzip on the pages that use it. `bun run budget` shows the change.

## TanStack Router: typed client routing

Prefer Void pages. Reach for TanStack Router only when most of the app is a client-side
SPA (typed search params, nested client layouts, route-level code splitting without server
rendering). Two ways:

1. **SPA + Void API.** Keep `routes/` for the API, delete `pages/`, and mount a TanStack
   Router app from `src/main.tsx` (Void's "SPA + API" app type). Call the API with typed
   `fetch` from `void/client/react`. Void auth still works through the `auth` client.
2. **TanStack Start.** Replace Void pages with TanStack Start and keep `voidPlugin()` for
   D1, migrations and deploys (`node_modules/void/docs/integrations/frameworks/tanstack-start.md`).
   Void-managed auth is not available there: wire Better Auth directly.

Either way, keep the rules: arrow components, no useEffect, Base UI only in src/ui, and the
JS budget (`scripts/check-budget.ts`) — raise it in the same pull request if the router needs
more, with the reason.
