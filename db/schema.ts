import { maxLength, minLength, pick, pipe, trim } from "valibot";
import { createInsertSchema } from "void/drizzle-valibot";
import { sql } from "void/db";
import { integer, sqliteTable, text } from "void/schema-d1";

export const notes = sqliteTable("notes", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	text: text("text").notNull(),
	createdAt: text("created_at")
		.notNull()
		.default(sql`(datetime('now'))`),
});

/** What a visitor may send to create a note: trimmed text, 1 to 1000 characters. */
export const newNoteSchema = pick(
	createInsertSchema(notes, {
		text: (schema) => pipe(schema, trim(), minLength(1), maxLength(1000)),
	}),
	["text"],
);
