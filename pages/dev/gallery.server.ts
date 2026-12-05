import { defineHandler } from "void";

// The design-system gallery exists only in `vp dev`; production answers 404.
export const loader = defineHandler((c) => (import.meta.env.DEV ? {} : c.notFound()));
