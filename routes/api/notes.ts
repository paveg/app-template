import { newNoteSchema, notes } from "@schema";
import { defineHandler } from "void";
import { db, desc } from "void/db";

export const GET = defineHandler(() => db.select().from(notes).orderBy(desc(notes.id)).limit(50));

export const POST = defineHandler.withValidator({ body: newNoteSchema })(async (c, { body }) => {
	await db.insert(notes).values(body);
	return c.body(null, 201);
});
