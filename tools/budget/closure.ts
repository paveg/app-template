/** One entry of Vite's build manifest (.vite/manifest.json). */
export type ManifestChunk = {
	file: string;
	isEntry?: boolean;
	isDynamicEntry?: boolean;
	imports?: ReadonlyArray<string>;
};

export type Manifest = Readonly<Record<string, ManifestChunk>>;

/** Manifest keys a chunk loads before it runs: itself and its static imports, transitively. */
export const staticClosure = (manifest: Manifest, key: string): Set<string> => {
	const seen = new Set<string>();
	const stack = [key];
	while (stack.length > 0) {
		const next = stack.pop();
		if (next === undefined || seen.has(next)) {
			continue;
		}
		seen.add(next);
		stack.push(...(manifest[next]?.imports ?? []));
	}
	return seen;
};

export type PageCost = { page: string; bytes: number };

export type JsCosts = { shared: number; pages: Array<PageCost> };

/**
 * JS bytes each route costs: `shared` is what every page loads (the entry and its imports);
 * each page costs what it adds on top. `size` gives a file's (gzip) size.
 */
export const jsCosts = (manifest: Manifest, size: (file: string) => number): JsCosts => {
	const keys = Object.keys(manifest);
	// Bytes of the JS files behind these keys; CSS and keys missing from the manifest cost nothing.
	const sum = (set: Iterable<string>) =>
		[...set].reduce((total, k) => {
			const file = manifest[k]?.file;
			return file?.endsWith(".js") === true ? total + size(file) : total;
		}, 0);
	const shared = new Set(
		keys.filter((k) => manifest[k]?.isEntry).flatMap((k) => [...staticClosure(manifest, k)]),
	);
	const pages = keys
		.filter((k) => manifest[k]?.isDynamicEntry)
		.map((page) => ({
			page,
			bytes: sum([...staticClosure(manifest, page)].filter((k) => !shared.has(k))),
		}));
	return { shared: sum(shared), pages };
};
