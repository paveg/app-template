import { defineHandler } from "void";

export const GET = defineHandler((c) => c.json({ error: "Not found" }, 404));
