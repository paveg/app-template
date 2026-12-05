import { newNoteSchema, notes } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { db, desc } from "void/db";
import { pageMeta } from "../src/lib/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => {
	const rows = await db.select().from(notes).orderBy(desc(notes.id)).limit(50);
	return { notes: rows };
});

export const action = defineHandler.withValidator({ body: newNoteSchema })(async (_c, { body }) => {
	await db.insert(notes).values(body);
});

export const head = defineHead((c) => ({
	title: "Notes",
	meta: pageMeta({
		title: "Notes",
		description: "A starter page: notes stored in D1, added through a validated action.",
		url: c.req.url,
		image: "/og/home",
	}),
}));
