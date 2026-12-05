import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";

const root = join(import.meta.dirname, "..", "..");

/** Modules in src/lib with nothing for a law to compare against a model, and why. */
const NO_LAW = {
	"og.ts": "a lookup table; tests/og.test.ts checks every entry",
	"head.ts": "a fixed tag list; its one computed value is summarize(), which SL1 covers",
} satisfies Record<string, string>;

describe("law tests", () => {
	it("LC1 gives every module in src/lib a law test in tests/oracles (docs/law-tests.md)", () => {
		const modules = readdirSync(join(root, "src/lib")).filter(
			(f) => f.endsWith(".ts") && !f.endsWith(".test.ts"),
		);
		const laws = readdirSync(join(root, "tests/oracles"))
			.filter((f) => f.endsWith(".oracle.test.ts"))
			.map((f) => readFileSync(join(root, "tests/oracles", f), "utf8"))
			.join("\n");
		const missing = modules.filter(
			(m) => !(m in NO_LAW) && !laws.includes(`src/lib/${m.replace(/\.ts$/, "")}"`),
		);
		expect(missing).toEqual([]);
		expect(Object.keys(NO_LAW).filter((m) => !modules.includes(m))).toEqual([]);
	});
});
