import { query } from "@solidjs/router";
import { redirect } from "@solidjs/web";
import { fetch } from "void/client";

export const getMe = query(() => fetch("/api/me"), "me");

export const getSignedInUser = query(async () => {
	const { user } = await fetch("/api/me");
	if (user === null) {
		return redirect<never>("/login");
	}
	return user;
}, "signed-in-user");

export const getNotes = query(() => fetch("/api/notes"), "notes");
