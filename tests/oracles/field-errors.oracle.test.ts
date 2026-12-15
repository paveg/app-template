import fc from "fast-check";
import { describe } from "vite-plus/test";
import { fieldErrors } from "../../src/lib/field-errors";
import { oracle } from "./oracle";

type Issue = { path: string; message: string };
type History = { kind: "failure"; slots: Array<Array<Issue>> } | { kind: "other"; body: unknown };

const issue = fc.record({
	path: fc.constantFrom("text", "title", "profile.name", ""),
	message: fc.string({ maxLength: 8 }),
});

const histories: fc.Arbitrary<History> = fc.oneof(
	fc.record({
		kind: fc.constant("failure" as const),
		slots: fc.array(fc.array(issue, { maxLength: 4 }), { maxLength: 3 }),
	}),
	fc.record({
		kind: fc.constant("other" as const),
		body: fc.constantFrom(
			null,
			undefined,
			"Bad Request",
			400,
			[],
			{ error: "Not found" },
			{
				issues: [{ issues: "text" }],
			},
		),
	}),
);

const model = (h: History) => {
	const firsts = new Map<string, string>();
	for (const { path, message } of h.kind === "failure" ? h.slots.flat() : []) {
		if (!firsts.has(path)) {
			firsts.set(path, message);
		}
	}
	return Object.fromEntries(firsts);
};

describe("fieldErrors laws", () => {
	oracle({
		id: "FL1",
		law: "maps each field path to its first message, across slots, and any other body to no errors",
		histories,
		run: (h) =>
			fieldErrors(
				h.kind === "other"
					? h.body
					: {
							error: "Validation failed",
							issues: h.slots.map((issues, i) => ({ slot: i === 0 ? "body" : "query", issues })),
						},
			),
		model,
		calibrations: [
			{
				name: "the last message winning",
				corrupt: (_e, h) =>
					model(h.kind === "failure" ? { ...h, slots: [h.slots.flat().toReversed()] } : h),
			},
			{
				name: "only the first slot read",
				corrupt: (_e, h) => model(h.kind === "failure" ? { ...h, slots: h.slots.slice(0, 1) } : h),
			},
		],
	});
});
