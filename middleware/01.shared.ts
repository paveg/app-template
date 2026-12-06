import { defineMiddleware } from "void";
import { getUser } from "void/auth";

export type Shared = { user: { name: string } | null };

declare module "void" {
	// oxlint-disable-next-line typescript/consistent-type-definitions -- augmenting needs an interface
	interface CloudContextVariables {
		shared: Shared;
	}
}

export default defineMiddleware(async (c, next) => {
	const user = getUser();
	c.set("shared", { user: user ? { name: user.name } : null });
	await next();
});
