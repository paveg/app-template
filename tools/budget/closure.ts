/** One entry of Vite's build manifest (.vite/manifest.json). */
export type ManifestChunk = {
	file: string;
	isEntry?: boolean;
	isDynamicEntry?: boolean;
	imports?: ReadonlyArray<string>;
	dynamicImports?: ReadonlyArray<string>;
};

export type Manifest = Readonly<Record<string, ManifestChunk>>;

const closure =
	(follow: (chunk: ManifestChunk) => ReadonlyArray<string>) =>
	(manifest: Manifest, key: string): Set<string> => {
		const seen = new Set<string>();
		const stack = [key];
		while (stack.length > 0) {
			const next = stack.pop();
			if (next === undefined || seen.has(next)) {
				continue;
			}
			seen.add(next);
			const chunk = manifest[next];
			stack.push(...(chunk === undefined ? [] : follow(chunk)));
		}
		return seen;
	};

/** Manifest keys a chunk loads before it runs: itself and its static imports, transitively. */
export const staticClosure = closure((chunk) => chunk.imports ?? []);

/**
 * Everything a chunk can load: its static and its dynamic (`import()`) imports, transitively.
 * A page pays for its lazy chunks too, so splitting a page into `import()` parts never hides
 * its weight from the budget.
 */
export const fullClosure = closure((chunk) => [
	...(chunk.imports ?? []),
	...(chunk.dynamicImports ?? []),
]);

export type PageCost = { page: string; bytes: number };

export type JsCosts = { shared: number; pages: Array<PageCost> };

/**
 * JS bytes each route costs: `shared` is what every page loads (the entry and its static
 * imports); each page (a chunk the entry loads with `import()`) costs everything it can load
 * on top, lazy chunks included. `size` gives a file's (gzip) size.
 */
export const jsCosts = (manifest: Manifest, size: (file: string) => number): JsCosts => {
	const keys = Object.keys(manifest);
	// Bytes of the JS files behind these keys; CSS and keys missing from the manifest cost nothing.
	const sum = (set: Iterable<string>) =>
		[...set].reduce((total, k) => {
			const file = manifest[k]?.file;
			return file?.endsWith(".js") === true ? total + size(file) : total;
		}, 0);
	const entries = keys.filter((k) => manifest[k]?.isEntry);
	const shared = new Set(entries.flatMap((k) => [...staticClosure(manifest, k)]));
	const pages = [...new Set(entries.flatMap((k) => manifest[k]?.dynamicImports ?? []))].map(
		(page) => ({
			page,
			bytes: sum([...fullClosure(manifest, page)].filter((k) => !shared.has(k))),
		}),
	);
	return { shared: sum(shared), pages };
};
