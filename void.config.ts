import { defineConfig } from "void/config";

export default defineConfig({
	routing: {
		typedRoutes: true,
		fallbacks: { "/*": "/" },
		headers: {
			"/*": [
				"Content-Security-Policy: frame-ancestors 'none'",
				"X-Frame-Options: DENY",
				"X-Content-Type-Options: nosniff",
				"Referrer-Policy: strict-origin-when-cross-origin",
			],
		},
	},
	cloudflare: { name: "app-template" },
	worker: { compatibility_date: "2026-03-24" },
	auth: { providers: ["google"] },
});
