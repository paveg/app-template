import { describe, expect, it } from "vite-plus/test";
import { jsCosts, staticClosure } from "./closure";
import type { Manifest } from "./closure";

const manifest: Manifest = {
	entry: { file: "entry.js", isEntry: true, imports: ["react"] },
	react: { file: "react.js" },
	"pages/a.tsx": { file: "a.js", isDynamicEntry: true, imports: ["react", "ui", "style"] },
	"pages/b.tsx": { file: "b.js", isDynamicEntry: true, imports: ["ui"] },
	ui: { file: "ui.js", imports: ["react", "ui"] },
	style: { file: "style.css" },
};
const sizes = new Map([
	["entry.js", 10],
	["react.js", 100],
	["a.js", 1],
	["b.js", 2],
	["ui.js", 30],
	["style.css", 500],
]);

describe("staticClosure", () => {
	it("B1 follows imports transitively, once each, cycles included", () =>
		expect([...staticClosure(manifest, "pages/a.tsx")].toSorted()).toEqual([
			"pages/a.tsx",
			"react",
			"style",
			"ui",
		]));
	it("B2 keeps an unknown key and stops there", () =>
		expect([...staticClosure(manifest, "missing")]).toEqual(["missing"]));
});

describe("jsCosts", () => {
	it("B3 charges shared chunks once and pages only for what they add, JS only", () =>
		expect(jsCosts(manifest, (f) => sizes.get(f) ?? 0)).toEqual({
			shared: 110,
			pages: [
				{ page: "pages/a.tsx", bytes: 31 },
				{ page: "pages/b.tsx", bytes: 32 },
			],
		}));
	it("B4 has no shared cost without an entry and skips keys missing from the manifest", () =>
		expect(
			jsCosts({ p: { file: "p.js", isDynamicEntry: true, imports: ["gone"] } }, () => 5),
		).toEqual({
			shared: 0,
			pages: [{ page: "p", bytes: 5 }],
		}));
});
