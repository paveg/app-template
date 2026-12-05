import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vite-plus/test";

const root = join(import.meta.dirname, "..");

const cssFiles = (dir: string): Array<string> =>
	readdirSync(join(root, dir), { recursive: true, encoding: "utf8" })
		.filter((file) => file.endsWith(".css"))
		.map((file) => join(dir, file));

const withoutComments = (css: string) => css.replaceAll(/\/\*[\s\S]*?\*\//g, "");

/** Lines of `file` that match `pattern`, as "file:line: text". */
const offending = (file: string, pattern: RegExp): Array<string> =>
	withoutComments(readFileSync(join(root, file), "utf8"))
		.split("\n")
		.flatMap((line, index) => (pattern.test(line) ? [`${file}:${index + 1}: ${line.trim()}`] : []));

const styled = [...cssFiles("src"), ...cssFiles("pages")].filter(
	(file) => relative("src/styles", file) !== "theme.css",
);

describe("theme rules", () => {
	it("T1 keeps raw colours in theme.css only", () =>
		expect(
			styled.flatMap((f) => offending(f, /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i)),
		).toEqual([]));

	it("T2 sets font sizes only from the type scale", () =>
		expect(styled.flatMap((f) => offending(f, /font-size:(?!\s*var\(--text-)/))).toEqual([]));

	it("T3 leaves surfaces to src/ui: pages draw no background, border, shadow or radius", () =>
		expect(
			cssFiles("pages").flatMap((f) =>
				offending(f, /^\s*(?:background|border|box-shadow|border-radius|outline)\b/),
			),
		).toEqual([]));

	it("T4 finds the stylesheets it checks", () => {
		expect(styled).toContain(join("src", "ui", "Button.module.css"));
		expect(cssFiles("pages")).toContain(join("pages", "layout.module.css"));
	});

	it("T5 calibration: the colour rule catches a raw colour", () =>
		expect(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i.test("color: #fff;")).toBe(true));
});
