import { defineHandler } from "void";
import { getUser } from "void/auth";

export const GET = defineHandler(() => {
	const user = getUser();
	return { user: user ? { name: user.name, email: user.email } : null };
});
