import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "void/client";

/** The browser's auth client: Google sign-in and passkeys. */
export const authClient = createAuthClient({ basePath: "/api/auth", plugins: [passkeyClient()] });
