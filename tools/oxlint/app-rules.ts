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
		messages: { noClass: "No classes here: use functions and `type`." },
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

/** A mutator (or Stryker) directive that turns mutants off. */
const MUTATION_DISABLE = /^(?:mutator-disable|Stryker\s+disable)\b/;

/**
 * Lint directives (`oxlint-disable…`, `eslint-disable…`) must say why: `-- <reason>`.
 * Mutation directives (`mutator-disable…`, `Stryker disable…`) are for equivalent mutants only
 * and must say why the mutant is equivalent: `: <reason>`.
 */
const disableNeedsReason = defineRule({
	meta: {
		type: "problem",
		messages: {
			reason: "Say why this rule is off: add `-- <reason>` after the rule names.",
			equivalent:
				"Disable a mutant only when no test can kill it (an equivalent mutant), and say why after `: `. A killable mutant needs a test or simpler code instead.",
		},
	},
	create: (context) => ({
		Program: () => {
			for (const comment of context.sourceCode.getAllComments()) {
				const text = comment.value.trim();
				if (/^(?:oxlint|eslint)-disable\b/.test(text) && !/\s--\s*\S/.test(text)) {
					context.report({ loc: comment.loc, messageId: "reason" });
				}
				if (MUTATION_DISABLE.test(text) && !/:\s*\S/.test(text)) {
					context.report({ loc: comment.loc, messageId: "equivalent" });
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
				"Do not read the body with `{{name}}()`: attach a valibot schema with `defineHandler.withValidator({ body })`, derived from the table with `void/drizzle-valibot` (db/schema.ts).",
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

/**
 * Void sends POST, PUT, PATCH and DELETE to a page's one `action`, so the action reads
 * `c.req.method` and turns away the methods it does not handle.
 */
const actionChecksMethod = defineRule({
	meta: {
		type: "problem",
		messages: {
			method:
				"Void sends POST, PUT, PATCH and DELETE to `action`: read `c.req.method` and answer 405 to the methods this page does not handle (see pages/index.server.ts).",
		},
	},
	create: (context) => {
		const file = fromRoot(context.filename);
		if (!file.startsWith("pages/") || !file.endsWith(".server.ts")) {
			return {};
		}
		/** Reports the exported `action`, once the whole file shows it never reads the method. */
		let reportAction: (() => void) | undefined;
		let readsMethod = false;
		return {
			VariableDeclarator: (node) => {
				if (
					node.id.type === "Identifier" &&
					node.id.name === "action" &&
					node.parent.parent?.type === "ExportNamedDeclaration"
				) {
					reportAction = () => context.report({ node, messageId: "method" });
				}
			},
			FunctionDeclaration: (node) => {
				if (node.id?.name === "action" && node.parent.type === "ExportNamedDeclaration") {
					reportAction = () => context.report({ node, messageId: "method" });
				}
			},
			MemberExpression: (node) => {
				// `c.req.method`, or `req.method` after destructuring `{ req }`.
				const target = node.object;
				const owner =
					target.type === "MemberExpression" ? keyName(target.property) : keyName(target);
				readsMethod ||= keyName(node.property) === "method" && owner === "req";
			},
			"Program:exit": () => {
				if (!readsMethod) {
					reportAction?.();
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
		"action-checks-method": actionChecksMethod,
	},
});
