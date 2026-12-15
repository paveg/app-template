import { array, object, safeParse, string } from "valibot";

const ValidationFailure = object({
	issues: array(object({ issues: array(object({ message: string(), path: string() })) })),
});

export const fieldErrors = (body: unknown) => {
	const parsed = safeParse(ValidationFailure, body);
	const issues = parsed.success ? parsed.output.issues.flatMap((slot) => slot.issues) : [];
	return Object.fromEntries(issues.toReversed().map(({ path, message }) => [path, message]));
};

export type FieldErrors = ReturnType<typeof fieldErrors>;
