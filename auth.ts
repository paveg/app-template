import { passkey } from "@better-auth/passkey";
import { defineAuth } from "void/auth";

// Google comes from void.config.ts (AUTH_GOOGLE_CLIENT_ID / AUTH_GOOGLE_CLIENT_SECRET).
// Passkeys are a Better Auth plugin; the relying party is the page's own origin.
export default defineAuth(({ defaults }) => ({
	...defaults,
	plugins: [...(defaults.plugins ?? []), passkey({ rpName: "App Template" })],
}));
