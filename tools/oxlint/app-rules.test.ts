import { join } from "node:path";
import { describe, it } from "vite-plus/test";
import { RuleTester } from "vite-plus/lint/plugins-dev";
import plugin from "./app-rules";

RuleTester.describe = describe;
RuleTester.it = it;

const repo = (file: string) => join(import.meta.dirname, "..", "..", file);

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } });
const rule = (name: string) => {
	const found = plugin.rules[name];
	if (found === undefined) {
		throw new Error(`no rule ${name}`);
	}
	return found;
};

tester.run("L1 no-class", rule("no-class"), {
	valid: ["const make = () => ({ a: 1 });", "type Point = { x: number };"],
	invalid: [
		{ code: "class A {}", errors: [{ messageId: "noClass" }] },
		{ code: "const B = class {};", errors: [{ messageId: "noClass" }] },
	],
});

tester.run("L2 kobalte-only-in-ui", rule("kobalte-only-in-ui"), {
	valid: [
		{
			code: 'import { Dialog } from "@kobalte/core/dialog";',
			filename: repo("src/ui/Dialog.tsx"),
		},
		{ code: 'export { Dialog } from "@kobalte/core/dialog";', filename: repo("src/ui/index.ts") },
		{ code: 'import { Button } from "../ui";', filename: repo("src/pages/Home.tsx") },
		{ code: "export const a = 1;", filename: repo("src/pages/Home.tsx") },
		{ code: "const m = import(name);", filename: repo("src/pages/Home.tsx") },
	],
	invalid: [
		...[
			'import { Dialog } from "@kobalte/core/dialog";',
			'export { Dialog as Raw } from "@kobalte/core/dialog";',
			'export * from "@kobalte/core/dialog";',
			'const m = import("@kobalte/core/dialog");',
		].map((code) => ({
			code,
			filename: repo("src/pages/Home.tsx"),
			errors: [{ messageId: "wrap" }],
		})),
		{
			code: 'import { Popover } from "@kobalte/core/popover";',
			filename: repo("src/pages/src/ui/raw.ts"),
			errors: [{ messageId: "wrap" }],
		},
	],
});

tester.run("L3 arrow-components", rule("arrow-components"), {
	valid: [
		{ code: "const Page = () => null;", filename: repo("src/pages/A.tsx") },
		{ code: "function helper() { return 1; }", filename: repo("src/pages/A.tsx") },
		{ code: "const helper = function () { return 1; };", filename: repo("src/pages/A.tsx") },
		{ code: "const [A] = [function () {}];", filename: repo("src/pages/A.tsx") },
		{ code: "function Upper() { return 1; }", filename: repo("src/lib/a.ts") },
	],
	invalid: [
		{
			code: "export default function Page() { return null; }",
			filename: repo("src/pages/A.tsx"),
			errors: [{ messageId: "arrow", data: { name: "Page" } }],
		},
		{
			code: "export default function () { return null; }",
			filename: repo("src/pages/A.tsx"),
			errors: [{ messageId: "arrow", data: { name: "Page" } }],
		},
		{
			code: "const Legacy = function () { return null; };",
			filename: repo("src/pages/A.tsx"),
			errors: [{ messageId: "arrow", data: { name: "Legacy" } }],
		},
		{
			code: "const x = function Named() { return null; };",
			filename: repo("src/pages/A.tsx"),
			errors: [{ messageId: "arrow", data: { name: "Named" } }],
		},
	],
});

tester.run("L13 no-destructured-props", rule("no-destructured-props"), {
	valid: [
		{ code: "const Card = (props: P) => props.title;", filename: repo("src/ui/Card.tsx") },
		{ code: "const pick = ({ a }: P) => a;", filename: repo("src/ui/Card.tsx") },
		{ code: "const Card = ({ title }: P) => title;", filename: repo("src/lib/card.ts") },
		{ code: "f(({ a }) => a);", filename: repo("src/ui/Card.tsx") },
		{ code: "const Card = () => null;", filename: repo("src/ui/Card.tsx") },
	],
	invalid: [
		{
			code: "const Card = ({ title, children }: P) => title;",
			errors: [{ messageId: "props", data: { name: "title" } }],
		},
		{
			code: "const Card = ({ ...rest }: P) => rest;",
			errors: [{ messageId: "props", data: { name: "…" } }],
		},
		{
			code: 'const Card = ({ "aria-label": label }: P) => label;',
			errors: [{ messageId: "props", data: { name: "aria-label" } }],
		},
	].map((c) => ({ ...c, filename: repo("src/ui/Card.tsx") })),
});

tester.run("L4 no-effect", rule("no-effect"), {
	valid: [
		"createMemo(() => 1);",
		"onSettled(() => {});",
		"obj.run();",
		"fns[0]();",
		'import { createEffect } from "solid-js";',
		'import { createMemo as memo } from "solid-js";',
		"const { createMemo } = Solid;",
		"const o = { createEffect: 1 };",
		"export { createMemo };",
		"a[b]();",
	],
	invalid: [
		{
			code: "createEffect(() => x(), (v) => {});",
			errors: [{ messageId: "effect", data: { name: "createEffect" } }],
		},
		{
			code: "Solid.createRenderEffect(() => x(), (v) => {});",
			errors: [{ messageId: "effect", data: { name: "createRenderEffect" } }],
		},
		{ code: "createTrackedEffect(() => {});", errors: [{ messageId: "effect" }] },
		{
			code: 'import { createEffect as onChange } from "solid-js";',
			errors: [{ messageId: "effect", data: { name: "createEffect" } }],
		},
		{ code: "const effect = Solid.createEffect;", errors: [{ messageId: "effect" }] },
		{ code: 'Solid["createTrackedEffect"](() => {});', errors: [{ messageId: "effect" }] },
		{ code: "const { createRenderEffect: render } = Solid;", errors: [{ messageId: "effect" }] },
		{ code: 'export { createEffect } from "solid-js";', errors: [{ messageId: "effect" }] },
	],
});

tester.run("L5 disable-needs-reason", rule("disable-needs-reason"), {
	valid: [
		"// oxlint-disable-next-line app/no-effect -- syncs the document title\nf();",
		"/* eslint-disable no-console -- CLI output */",
		"// a comment that mentions oxlint-disable later",
	],
	invalid: [
		{
			code: "// oxlint-disable-next-line app/no-effect\nf();",
			errors: [{ messageId: "reason" }],
		},
		{ code: "/* eslint-disable no-console */", errors: [{ messageId: "reason" }] },
		{ code: "// oxlint-disable-line foo --\nf();", errors: [{ messageId: "reason" }] },
	],
});

tester.run("L6 no-inline-style", rule("no-inline-style"), {
	valid: ['<p class="a" />;', "<p {...props} />;"],
	invalid: [{ code: "<p style={{ color: 'red' }} />;", errors: [{ messageId: "module" }] }],
});

tester.run("L7 validated-body", rule("validated-body"), {
	valid: ["c.req.param();", "c.json({});", "res.json();", "c.req[name]();", "json();"],
	invalid: [
		...["json", "text", "formData", "parseBody", "arrayBuffer", "blob"].map((name) => ({
			code: `await c.req.${name}();`,
			errors: [{ messageId: "validator", data: { name } }],
		})),
		{ code: 'await c.req["json"]();', errors: [{ messageId: "validator" }] },
	],
});

tester.run("L8 page-default-export-only", rule("page-default-export-only"), {
	valid: [
		{ code: "const P = () => null;\nexport default P;", filename: repo("src/pages/A.tsx") },
		{ code: "export type Props = { a: 1 };", filename: repo("src/pages/A.tsx") },
		{ code: 'export type { Props } from "./props";', filename: repo("src/pages/B.tsx") },
		{ code: 'export type * from "./props";', filename: repo("src/pages/B.tsx") },
		{ code: "export const a = 1;", filename: repo("pages/A.tsx") },
		{ code: "export const a = 1;", filename: repo("src/app/router.ts") },
		{ code: "export const a = 1;", filename: repo("src/ui/a.tsx") },
	],
	invalid: [
		{ code: "export const Second = () => null;", filename: repo("src/pages/A.tsx") },
		{ code: 'export { x } from "./x";', filename: repo("src/pages/A.tsx") },
		{ code: 'export * from "./x";', filename: repo("src/pages/dev/A.tsx") },
	].map((c) => ({ ...c, errors: [{ messageId: "only" }] })),
});

tester.run("L9 test-ids", rule("test-ids"), {
	valid: [
		{ code: 'it("S1 keeps text", f);', filename: repo("tests/a.test.ts") },
		{ code: 'test("SL12b holds", f);', filename: repo("tests/a.test.ts") },
		{ code: "it(`${id} law`, f);", filename: repo("tests/a.test.ts") },
		{ code: 'describe("summarize", f);', filename: repo("tests/a.test.ts") },
		{ code: 'it("no id", f);', filename: repo("tests/oracle.ts") },
		{ code: 'run("no id", f);', filename: repo("tests/a.test.ts") },
	],
	invalid: [
		{ code: 'it("has no prefix id", f);', filename: repo("tests/a.test.ts") },
		{ code: 'it.only("s1 lower", f);', filename: repo("tests/a.test.ts") },
		{ code: 'test("S1", f);', filename: repo("tools/a.test.tsx") },
	].map((c) => ({ ...c, errors: [{ messageId: "id" }] })),
});

tester.run("L10 disable-needs-reason: mutation directives", rule("disable-needs-reason"), {
	valid: [
		"// mutator-disable-next-line: both branches return the same empty list\nf();",
		"// mutator-disable-next-line StringLiteral: the label is never compared\nf();",
		"// Stryker disable next-line all: equivalent, the loop bound is never reached\nf();",
		"// mentions mutator-disable in passing",
	],
	invalid: [
		"// mutator-disable-next-line\nf();",
		"f(); // mutator-disable-line",
		"// mutator-disable ArithmeticOperator\nf();\n// mutator-enable",
		"// Stryker disable next-line all\nf();",
		"// mutator-disable-next-line:\nf();",
	].map((code) => ({ code, errors: [{ messageId: "equivalent" }] })),
});

tester.run("L12 no-comments", rule("no-comments"), {
	valid: [
		"// oxlint-disable-next-line no-console -- CLI output\nf();",
		"/* eslint-enable no-console */",
		"// mutator-disable-next-line: both branches return []\nf();",
		"// Stryker restore all",
		"// @ts-expect-error the fixture is malformed on purpose\nf();",
		"// prettier-ignore\nconst m = [1,0];",
		"const a = /* @__PURE__ */ f();",
		"import(/* @vite-ignore */ url);",
		'/// <reference types="vite/client" />',
		"// Eager plugins clear the build: https://viteplus.dev/guide/troubleshooting\nf();",
		"/**\n * WCAG 1.4.11: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast\n */\nf();",
	],
	invalid: [
		"// Shortens text for a preview.\nf();",
		"/** The only button. */\nconst Button = () => null;",
		"f(); // the text is trimmed",
		"/*\n * Design values.\n */",
		"// const old = f();",
		"// see http://example.com\nf();",
		"// https:// is a scheme\nf();",
		"// TODO: remove after launch",
	].map((code) => ({ code, errors: [{ messageId: "say" }] })),
});

tester.run("L12 no-comments: adjacent line comments are one comment", rule("no-comments"), {
	valid: ["// Eager plugins clear the build:\n// https://viteplus.dev/guide/troubleshooting\nf();"],
	invalid: [
		{
			code: "// https://viteplus.dev/guide/troubleshooting\n\n// unrelated narration\nf();",
			errors: [{ messageId: "say" }],
		},
		{
			code: "/* https://viteplus.dev/guide/troubleshooting */\n// narration\nf();",
			errors: [{ messageId: "say" }],
		},
		{
			code: "// oxlint-disable-next-line no-console -- why\n// narration\nf();",
			errors: [{ messageId: "say" }],
		},
		{
			code: "// narration\n// oxlint-disable-next-line no-console -- https://x.dev\nf();",
			errors: [{ messageId: "say" }],
		},
	],
});
