import { defineMiddleware } from "void";
import { getUser } from "void/auth";

/** What every page can read with useShared(): the signed-in user's display fields. */
export type Shared = { user: { name: string } | null };

declare module "void" {
	interface CloudContextVariables {
		shared: Shared;
	}
}

export default defineMiddleware(async (c, next) => {
	const user = getUser();
	c.set("shared", { user: user ? { name: user.name } : null });
	await next();
});
