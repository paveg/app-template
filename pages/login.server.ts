import { defineHandler, defineHead } from "void";
import { getUser } from "void/auth";
import { pageMeta } from "../src/lib/head";

export const loader = defineHandler((c) => (getUser() ? c.redirect("/account") : {}));

export const head = defineHead((c) => ({
	title: "Sign in",
	meta: pageMeta({
		title: "Sign in",
		description: "Sign in with Google or a passkey.",
		url: c.req.url,
		image: "/og/login",
	}),
}));
