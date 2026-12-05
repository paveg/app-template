/**
 * Project rules oxlint has no built-in rule for. Each message names the fix.
 * Tests: tools/oxlint/app-rules.test.ts (RuleTester).
 */
import { join, relative, sep } from "node:path";
import { definePlugin, defineRule } from "vite-plus/lint/plugins";

/** The repository root: this file is tools/oxlint/app-rules.ts. */
const ROOT = join(import.meta.dirname, "..", "..");

/** The file's path from the repository root, with forward slashes. */
const fromRoot = (filename: string): string => relative(ROOT, filename).split(sep).join("/");

const isUiFile = (filename: string): boolean => fromRoot(filename).startsWith("src/ui/");

type AnyNode = { type: string } | null | undefined;

/** A string literal's value, or undefined for anything else (template literals included). */
const stringValue = (node: AnyNode): string | undefined =>
	node?.type === "Literal" && "value" in node && typeof node.value === "string"
		? node.value
		: undefined;

/** The name of an identifier or a string-literal key, as in `a.useEffect` or `a["useEffect"]`. */
const keyName = (node: AnyNode): string | undefined =>
	node?.type === "Identifier" && "name" in node && typeof node.name === "string"
		? node.name
		: stringValue(node);

const noClass = defineRule({
	meta: {
		type: "problem",
		messages: { noClass: "No classes here: use functions and `type` (AGENTS.md Rules)." },
	},
	create: (context) => ({
		ClassDeclaration: (node) => context.report({ node, messageId: "noClass" }),
		ClassExpression: (node) => context.report({ node, messageId: "noClass" }),
	}),
});

const isBaseUi = (source: AnyNode) => stringValue(source)?.startsWith("@base-ui/") === true;

const baseUiOnlyInUi = defineRule({
	meta: {
		type: "problem",
		messages: {
			wrap: "Import Base UI only in src/ui/. Wrap the part there and import it from src/ui.",
		},
	},
	create: (context) => {
		if (isUiFile(context.filename)) {
			return {};
		}
		return {
			ImportDeclaration: (node) => {
				if (isBaseUi(node.source)) {
					context.report({ node, messageId: "wrap" });
				}
			},
			ExportNamedDeclaration: (node) => {
				if (isBaseUi(node.source)) {
					context.report({ node, messageId: "wrap" });
				}
			},
			ExportAllDeclaration: (node) => {
				if (isBaseUi(node.source)) {
					context.report({ node, messageId: "wrap" });
				}
			},
			ImportExpression: (node) => {
				if (isBaseUi(node.source)) {
					context.report({ node, messageId: "wrap" });
				}
			},
		};
	},
});

const isComponentName = (name: string | undefined): name is string =>
	name !== undefined && /^[A-Z]/.test(name);

const arrowComponents = defineRule({
	meta: {
		type: "suggestion",
		messages: {
			arrow:
				"Write the component `{{name}}` as an arrow function: `const {{name}} = (props) => …`.",
		},
	},
	create: (context) => {
		if (!context.filename.endsWith(".tsx")) {
			return {};
		}
		return {
			FunctionDeclaration: (node) => {
				const name = node.id?.name;
				// `export default function () {}` has no name: it is a component in a .tsx file.
				if (name === undefined || isComponentName(name)) {
					context.report({ node, messageId: "arrow", data: { name: name ?? "Page" } });
				}
			},
			FunctionExpression: (node) => {
				const parent = node.parent;
				const name =
					node.id?.name ??
					(parent.type === "VariableDeclarator" && parent.id.type === "Identifier"
						? parent.id.name
						: undefined);
				if (isComponentName(name)) {
					context.report({ node, messageId: "arrow", data: { name } });
				}
			},
		};
	},
});

const EFFECT_HOOKS = new Set(["useEffect", "useLayoutEffect", "useInsertionEffect"]);
const isEffectHook = (name: string | undefined): name is string =>
	name !== undefined && EFFECT_HOOKS.has(name);

/**
 * Reports every way to reach an effect hook: a call by its name, an import (renamed or
 * not) or re-export, `React.useEffect` / `React["useEffect"]`, and `const { useEffect } = React`.
 */
const noUseEffect = defineRule({
	meta: {
		type: "suggestion",
		messages: {
			effect:
				"Avoid {{name}}: derive the value while rendering, act in the event handler, load data in the page loader, or use a @mantine/hooks hook. If none fits, disable this line with `-- <reason>`.",
		},
	},
	create: (context) => ({
		ImportSpecifier: (node) => {
			const name = keyName(node.imported);
			if (isEffectHook(name) && keyName(node.local) !== name) {
				context.report({ node, messageId: "effect", data: { name } });
			}
		},
		ExportSpecifier: (node) => {
			const name = keyName(node.local);
			if (isEffectHook(name)) {
				context.report({ node, messageId: "effect", data: { name } });
			}
		},
		CallExpression: (node) => {
			const name = keyName(node.callee);
			if (isEffectHook(name)) {
				context.report({ node, messageId: "effect", data: { name } });
			}
		},
		MemberExpression: (node) => {
			const name = keyName(node.property);
			if (isEffectHook(name)) {
				context.report({ node, messageId: "effect", data: { name } });
			}
		},
		Property: (node) => {
			const name = keyName(node.key);
			if (node.parent.type === "ObjectPattern" && isEffectHook(name)) {
				context.report({ node, messageId: "effect", data: { name } });
			}
		},
	}),
});

/** `oxlint-disable…` / `eslint-disable…` directives must say why: `-- <reason>`. */
const disableNeedsReason = defineRule({
	meta: {
		type: "problem",
		messages: {
			reason: "Say why this rule is off: add `-- <reason>` after the rule names.",
		},
	},
	create: (context) => ({
		Program: () => {
			for (const comment of context.sourceCode.getAllComments()) {
				const text = comment.value.trim();
				if (/^(?:oxlint|eslint)-disable\b/.test(text) && !/\s--\s*\S/.test(text)) {
					context.report({ loc: comment.loc, messageId: "reason" });
				}
			}
		},
	}),
});

/** Styles live in CSS modules, where tests/theme-rules.test.ts checks them. */
const noInlineStyle = defineRule({
	meta: {
		type: "problem",
		messages: {
			module: "Put this style in the component's CSS module, using theme.css values.",
		},
	},
	create: (context) => ({
		JSXAttribute: (node) => {
			if (node.name.type === "JSXIdentifier" && node.name.name === "style") {
				context.report({ node, messageId: "module" });
			}
		},
	}),
});

const BODY_READERS = new Set(["json", "text", "formData", "parseBody", "arrayBuffer", "blob"]);

/** Request bodies arrive through `defineHandler.withValidator` (valibot), never read raw. */
const validatedBody = defineRule({
	meta: {
		type: "problem",
		messages: {
			validator:
				"Do not read the body with `{{name}}()`: attach a valibot schema with `defineHandler.withValidator({ body })`.",
		},
	},
	create: (context) => ({
		CallExpression: (node) => {
			const callee = node.callee;
			if (callee.type !== "MemberExpression") {
				return;
			}
			const name = keyName(callee.property);
			const target = callee.object;
			if (
				name !== undefined &&
				BODY_READERS.has(name) &&
				target.type === "MemberExpression" &&
				keyName(target.property) === "req"
			) {
				context.report({ node, messageId: "validator", data: { name } });
			}
		},
	}),
});

const pageDefaultExportOnly = defineRule({
	meta: {
		type: "problem",
		messages: {
			only: "A page file exports only its default component. Move this to src/ or a .server.ts file.",
		},
	},
	create: (context) => {
		const file = fromRoot(context.filename);
		if (!file.startsWith("pages/") || !file.endsWith(".tsx")) {
			return {};
		}
		return {
			ExportNamedDeclaration: (node) => {
				if (node.exportKind !== "type") {
					context.report({ node, messageId: "only" });
				}
			},
			ExportAllDeclaration: (node) => {
				if (node.exportKind !== "type") {
					context.report({ node, messageId: "only" });
				}
			},
		};
	},
});

const TEST_ID = /^[A-Z]+\d+[a-z]?\s/;

/** `it("S1 …")`: each test name starts with its ID, so failures and requirements cross-reference. */
const testIds = defineRule({
	meta: {
		type: "suggestion",
		messages: { id: 'Start the test name with its ID, such as "S10 keeps …".' },
	},
	create: (context) => {
		if (!/\.test\.tsx?$/.test(context.filename)) {
			return {};
		}
		return {
			CallExpression: (node) => {
				const callee = node.callee;
				const base =
					callee.type === "MemberExpression" && callee.object.type === "Identifier"
						? callee.object.name
						: callee.type === "Identifier"
							? callee.name
							: undefined;
				const name = stringValue(node.arguments[0]);
				if ((base === "it" || base === "test") && name !== undefined && !TEST_ID.test(name)) {
					context.report({ node, messageId: "id" });
				}
			},
		};
	},
});

export default definePlugin({
	meta: { name: "app" },
	rules: {
		"no-class": noClass,
		"base-ui-only-in-ui": baseUiOnlyInUi,
		"arrow-components": arrowComponents,
		"no-use-effect": noUseEffect,
		"disable-needs-reason": disableNeedsReason,
		"no-inline-style": noInlineStyle,
		"validated-body": validatedBody,
		"page-default-export-only": pageDefaultExportOnly,
		"test-ids": testIds,
	},
});
