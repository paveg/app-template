import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { voidReact } from "@void/react/plugin";
import { voidPlugin } from "void";
import { defineConfig } from "vite-plus";

export default defineConfig({
	lint: {
		extends: [cloudflare],
		env: cloudflare.env,
		// Type-aware rules plus TypeScript's own errors, so `vp check` is the whole static check.
		options: { typeAware: true, typeCheck: true },
		jsPlugins: ["./tools/oxlint/app-rules.ts"],
		rules: {
			"app/no-class": "error",
			"app/base-ui-only-in-ui": "error",
			"app/arrow-components": "error",
			"app/no-use-effect": "error",
		},
		overrides: [
			...(cloudflare.overrides ?? []),
			// Command-line scripts report on stdout.
			{ files: ["scripts/**"], rules: { "no-console": "off" } },
		],
		ignorePatterns: [
			...cloudflare.ignorePatterns,
			"**/dist/**",
			"**/.void/**",
			"**/.wrangler/**",
			"**/.cloudflare/**",
			"**/coverage/**",
			"**/.mutator/**",
		],
	},
	fmt: {
		useTabs: true,
		printWidth: 100,
		ignorePatterns: ["db/migrations/**", "bun.lock"],
	},
	test: {
		include: ["tests/**/*.test.ts", "tools/**/*.test.ts"],
		coverage: {
			provider: "v8",
			include: ["src/lib/**", "tools/budget/closure.ts"],
			thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
		},
	},
	plugins: [
		voidPlugin(),
		// React (and its Compiler) only touches .tsx. The Compiler rewrites every module it sees,
		// which moves mutator's coverage marks in plain .ts files ("not reached" mutants).
		voidReact({ react: { compiler: true, include: /\.tsx$/ } }),
	],
});
