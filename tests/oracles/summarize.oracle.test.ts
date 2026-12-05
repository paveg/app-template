import fc from "fast-check";
import { describe } from "vite-plus/test";
import { summarize } from "../../src/lib/summarize";
import { oracle } from "./oracle";

/** Words from a small alphabet with emoji, joined by mixed whitespace runs. */
const text = fc
	.array(
		fc.tuple(
			fc.string({ unit: fc.constantFrom("a", "b", "あ", "😀"), minLength: 1, maxLength: 6 }),
			fc.constantFrom(" ", "  ", "\n", "\t "),
		),
		{ maxLength: 12 },
	)
	.map((parts) => parts.map(([w, s]) => w + s).join(""));

const histories = fc.record({ text, max: fc.integer({ min: 0, max: 30 }) });

/**
 * Naive model: split into words, then add whole words while they fit. Falls back to a
 * character cut only when not even the first word fits.
 */
const model = ({ text, max }: { text: string; max: number }): string => {
	const words = text.split(/\s/).filter((w) => w !== "");
	const full = words.join(" ");
	if (Array.from(full).length <= max) {
		return full;
	}
	if (max < 1) {
		return "";
	}
	let out = "";
	for (const w of words) {
		const next = out === "" ? w : `${out} ${w}`;
		if (Array.from(next).length > max - 1) {
			break;
		}
		out = next;
	}
	if (out === "") {
		out = Array.from(full)
			.slice(0, max - 1)
			.join("");
	}
	return `${out}…`;
};

describe("summarize laws", () => {
	oracle({
		id: "SL1",
		law: "keeps whole words that fit within max - 1 code points, then an ellipsis",
		histories,
		run: (h) => summarize(h.text, h.max),
		model,
		calibrations: [
			{ name: "no ellipsis on a cut", corrupt: (e) => e.replace(/…$/, "") },
			{ name: "the raw input", corrupt: (_e, h) => h.text },
			{ name: "a cut in UTF-16 units", corrupt: (_e, h) => h.text.slice(0, h.max) },
		],
	});

	oracle({
		id: "SL2",
		law: "never returns more than max code points",
		histories,
		run: (h) => Array.from(summarize(h.text, h.max)).length <= h.max,
		model: () => true,
		calibrations: [{ name: "always too long", corrupt: () => false }],
	});
});
