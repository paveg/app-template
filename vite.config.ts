import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { voidReact } from "@void/react/plugin";
import { voidPlugin } from "void";
import { defineConfig, lazyPlugins } from "vite-plus";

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
			"app/disable-needs-reason": "error",
			"app/no-inline-style": "error",
			"app/validated-body": "error",
			"app/page-default-export-only": "error",
			"app/test-ids": "error",
			"app/action-checks-method": "error",
			// Functions and `type` only, no `interface`.
			"typescript/consistent-type-definitions": ["error", "type"],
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
			include: ["src/lib/**", "tools/budget/**"],
			thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
		},
	},
	// Lazy: `vp check` / `vp fmt` read this config without the plugins. Loaded eagerly, the
	// Cloudflare plugin clears .cloudflare/output (the build) every time the config is read.
	plugins: lazyPlugins(() => [
		voidPlugin(),
		// React (and its Compiler) only touches .tsx. The Compiler rewrites every module it sees,
		// which moves mutator's coverage marks in plain .ts files ("not reached" mutants).
		voidReact({ react: { compiler: true, include: /\.tsx$/ } }),
	]),
});
