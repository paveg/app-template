import { passkey } from "@better-auth/passkey";
import { defineAuth } from "void/auth";

export default defineAuth(({ defaults }) => ({
	...defaults,
	plugins: [...(defaults.plugins ?? []), passkey({ rpName: "App Template" })],
}));
