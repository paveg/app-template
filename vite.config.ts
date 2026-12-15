import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import solid from "@solidjs/vite-plugin";
import { voidPlugin } from "void";
import { defineConfig, lazyPlugins } from "vite-plus";
import { pageMeta } from "./src/lib/head";

export default defineConfig({
	lint: {
		extends: [cloudflare],
		env: cloudflare.env,
		options: { typeAware: true, typeCheck: true },
		jsPlugins: ["./tools/oxlint/app-rules.ts"],
		rules: {
			"app/no-class": "error",
			"app/kobalte-only-in-ui": "error",
			"app/arrow-components": "error",
			"app/no-destructured-props": "error",
			"app/no-effect": "error",
			"app/disable-needs-reason": "error",
			"app/no-inline-style": "error",
			"app/validated-body": "error",
			"app/page-default-export-only": "error",
			"app/test-ids": "error",
			"app/no-comments": "error",
			"typescript/consistent-type-definitions": ["error", "type"],
			...Object.fromEntries(
				Object.keys(cloudflare.rules ?? {})
					.filter((name) => name.startsWith("react/"))
					.map((name) => [name, "off"]),
			),
		},
		overrides: [
			...(cloudflare.overrides ?? []),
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
	// Eager plugins run on every `vp check` and `vp fmt`; the Cloudflare one clears the build:
	// https://viteplus.dev/guide/troubleshooting
	plugins: lazyPlugins(() => [
		voidPlugin(),
		solid(),
		{
			name: "app:page-meta",
			transformIndexHtml: () =>
				pageMeta({
					title: "Notes",
					description: "A starter page: notes stored in D1, added through a validated API route.",
					image: "/og/home",
				}).map((attrs) => ({ tag: "meta", attrs, injectTo: "head" as const })),
		},
	]),
});
