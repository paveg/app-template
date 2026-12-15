import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import type { JSX } from "@solidjs/web";
// oxlint-disable-next-line import/no-namespace -- types only: every part, so a new part is checked without editing this file
import type * as Ui from "../src/ui";

const root = join(import.meta.dirname, "..");
const read = (file: string) => readFileSync(join(root, file), "utf8");

const parts = (index: string): Array<string> =>
	[...index.matchAll(/export\s*\{([^}]*)\}/g)].flatMap(([, names = ""]) =>
		names
			.split(",")
			.map((n) => n.trim())
			.filter((n) => n !== "" && !n.startsWith("type ")),
	);

type PropsOf<F> = F extends (props: infer P) => JSX.Element ? P : never;
type PartTakingClassOrStyle = {
	[K in keyof typeof Ui]: [Extract<keyof PropsOf<(typeof Ui)[K]>, "class" | "style">] extends [
		never,
	]
		? never
		: K;
}[keyof typeof Ui];
const noPartTakesClassOrStyle: [PartTakingClassOrStyle] extends [never]
	? "none"
	: PartTakingClassOrStyle = "none";

describe("design-system parts", () => {
	const index = read("src/ui/index.ts");
	const gallery = read("src/pages/dev/Gallery.tsx");

	it("U1 exports every part file from src/ui/index.ts", () => {
		const files = readdirSync(join(root, "src/ui")).filter((f) => f.endsWith(".tsx"));
		expect(files.length).toBeGreaterThan(0);
		expect(files.filter((f) => !index.includes(`"./${f.replace(/\.tsx$/, "")}"`))).toEqual([]);
	});

	it("U2 shows every part in the dev gallery (src/pages/dev/Gallery.tsx)", () => {
		expect(parts(index).length).toBeGreaterThan(0);
		expect(parts(index).filter((name) => !new RegExp(`<${name}[\\s>/]`).test(gallery))).toEqual([]);
	});

	it("U3 calibration: reads value exports and skips type exports", () =>
		expect(parts('export { A, type AProps } from "./A";\nexport { B } from "./B";')).toEqual([
			"A",
			"B",
		]));

	it("U4 gives no part a class or style prop", () => expect(noPartTakesClassOrStyle).toBe("none"));
});
