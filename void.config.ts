import { defineConfig } from "void/config";

export default defineConfig({
	routing: { typedRoutes: true },
	// infra/ (OpenTofu) reads the same name from var.worker_name.
	cloudflare: { name: "app-template" },
	worker: { compatibility_date: "2026-03-24" },
	auth: { providers: ["google"] },
	head: {
		titleTemplate: "%s | App Template",
		htmlAttrs: { lang: "en" },
		meta: [
			{ charset: "utf8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
		],
	},
});
