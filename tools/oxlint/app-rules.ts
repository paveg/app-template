/**
 * Project rules oxlint has no built-in rule for. Each message names the fix.
 * Tests: tools/oxlint/app-rules.test.ts (RuleTester).
 */
import { definePlugin, defineRule } from "vite-plus/lint/plugins";

const isUiFile = (filename: string): boolean => /[\\/]src[\\/]ui[\\/]/.test(filename);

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

const baseUiOnlyInUi = defineRule({
	meta: {
		type: "problem",
		messages: {
			wrap: "Import Base UI only in src/ui/. Wrap the part there and import it from src/ui.",
		},
	},
	create: (context) => ({
		ImportDeclaration: (node) => {
			if (node.source.value.startsWith("@base-ui/") && !isUiFile(context.filename)) {
				context.report({ node, messageId: "wrap" });
			}
		},
	}),
});

const arrowComponents = defineRule({
	meta: {
		type: "suggestion",
		messages: {
			arrow:
				"Write the component `{{name}}` as an arrow function: `const {{name}} = (props) => …`.",
		},
	},
	create: (context) => ({
		FunctionDeclaration: (node) => {
			const name = node.id?.name;
			if (name !== undefined && /^[A-Z]/.test(name) && context.filename.endsWith(".tsx")) {
				context.report({ node, messageId: "arrow", data: { name } });
			}
		},
	}),
});

const EFFECT_HOOKS = new Set(["useEffect", "useLayoutEffect", "useInsertionEffect"]);

const noUseEffect = defineRule({
	meta: {
		type: "suggestion",
		messages: {
			effect:
				"Avoid {{name}}: derive the value while rendering, act in the event handler, load data in the page loader, or use a @mantine/hooks hook. If none fits, disable this line with the reason.",
		},
	},
	create: (context) => ({
		CallExpression: (node) => {
			const callee = node.callee;
			const name =
				callee.type === "Identifier"
					? callee.name
					: callee.type === "MemberExpression" && callee.property.type === "Identifier"
						? callee.property.name
						: undefined;
			if (name !== undefined && EFFECT_HOOKS.has(name)) {
				context.report({ node, messageId: "effect", data: { name } });
			}
		},
	}),
});

export default definePlugin({
	meta: { name: "app" },
	rules: {
		"no-class": noClass,
		"base-ui-only-in-ui": baseUiOnlyInUi,
		"arrow-components": arrowComponents,
		"no-use-effect": noUseEffect,
	},
});
