import { defineSeed } from "void/seed";
import type { notes } from "./schema";

export default defineSeed<{ notes: typeof notes }>(async ({ db, schema }) => {
	await db.insert(schema.notes).values([{ text: "Hello from the app template" }]);
});
