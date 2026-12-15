import { describe, expect, it } from "vite-plus/test";
import { fullClosure, jsCosts, staticClosure } from "./closure";
import type { Manifest } from "./closure";

const manifest: Manifest = {
	entry: {
		file: "entry.js",
		isEntry: true,
		imports: ["runtime"],
		dynamicImports: ["pages/a.tsx", "pages/b.tsx"],
	},
	runtime: { file: "runtime.js" },
	"pages/a.tsx": {
		file: "a.js",
		isDynamicEntry: true,
		imports: ["runtime", "ui", "style"],
		dynamicImports: ["lazy"],
	},
	"pages/b.tsx": { file: "b.js", isDynamicEntry: true, imports: ["ui"] },
	ui: { file: "ui.js", imports: ["runtime", "ui"] },
	lazy: { file: "lazy.js", isDynamicEntry: true, imports: ["runtime", "heavy"] },
	heavy: { file: "heavy.js" },
	style: { file: "style.css" },
};
const sizes = new Map([
	["entry.js", 10],
	["runtime.js", 100],
	["a.js", 1],
	["b.js", 2],
	["ui.js", 30],
	["lazy.js", 4],
	["heavy.js", 50],
	["style.css", 500],
]);

describe("staticClosure", () => {
	it("B1 follows imports transitively, once each, cycles included, not import()", () =>
		expect([...staticClosure(manifest, "pages/a.tsx")].toSorted()).toEqual([
			"pages/a.tsx",
			"runtime",
			"style",
			"ui",
		]));
	it("B2 keeps an unknown key and stops there", () =>
		expect([...staticClosure(manifest, "missing")]).toEqual(["missing"]));
});

describe("fullClosure", () => {
	it("B5 follows import() chunks and their imports too", () =>
		expect([...fullClosure(manifest, "pages/a.tsx")].toSorted()).toEqual([
			"heavy",
			"lazy",
			"pages/a.tsx",
			"runtime",
			"style",
			"ui",
		]));
});

describe("jsCosts", () => {
	it("B3 charges shared chunks once and pages for all they can load, lazy chunks included", () =>
		expect(jsCosts(manifest, (f) => sizes.get(f) ?? 0)).toEqual({
			shared: 110,
			pages: [
				{ page: "pages/a.tsx", bytes: 85 },
				{ page: "pages/b.tsx", bytes: 32 },
			],
		}));
	it("B4 lists only the chunks an entry loads with import() as pages", () => {
		const page = { file: "p.js", isDynamicEntry: true };
		expect(jsCosts({ p: page }, () => 5)).toEqual({ shared: 0, pages: [] });
		expect(jsCosts({ e: { file: "e.js", isEntry: true }, p: page }, () => 5)).toEqual({
			shared: 5,
			pages: [],
		});
	});
	it("B7 stops at shared chunks, so a page that imports the entry is not charged for its siblings", () =>
		expect(
			jsCosts(
				{
					"index.html": { file: "e.js", isEntry: true, dynamicImports: ["a", "b"] },
					a: { file: "a.js", isDynamicEntry: true, imports: ["index.html", "auth"] },
					b: { file: "b.js", isDynamicEntry: true, imports: ["index.html"] },
					auth: { file: "auth.js" },
				},
				(f) => ({ "e.js": 50, "a.js": 1, "b.js": 2, "auth.js": 4 })[f] ?? 0,
			),
		).toEqual({
			shared: 50,
			pages: [
				{ page: "a", bytes: 5 },
				{ page: "b", bytes: 2 },
			],
		}));
	it("B6 skips keys missing from the manifest and lists a page two entries load once", () =>
		expect(
			jsCosts(
				{
					e1: { file: "e1.js", isEntry: true, dynamicImports: ["p"] },
					e2: { file: "e2.js", isEntry: true, dynamicImports: ["p"] },
					p: { file: "p.js", imports: ["gone"] },
				},
				() => 5,
			),
		).toEqual({ shared: 10, pages: [{ page: "p", bytes: 5 }] }));
});
