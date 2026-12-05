const ELLIPSIS = "…";
// Splits text into graphemes (the default granularity); the locale does not change them.
const graphemes = new Intl.Segmenter();

/**
 * Shortens text for a preview (og:description, list rows) to at most `max` characters,
 * counted in graphemes (what a reader sees as one character), so an emoji, a flag or an accented
 * letter is never cut in half. Whitespace
 * runs collapse to one space. A cut text ends at a word boundary when one exists in the
 * kept part, and always ends with an ellipsis.
 */
export const summarize = (text: string, max: number): string => {
	const chars = Array.from(
		graphemes.segment(text.replaceAll(/\s+/g, " ").trim()),
		(part) => part.segment,
	);
	if (chars.length <= max) {
		return chars.join("");
	}
	if (max < 1) {
		return "";
	}
	const kept = chars.slice(0, max - 1).join("");
	// The kept part already ends a word when the next character is a space.
	if (chars[max - 1] === " ") {
		return kept + ELLIPSIS;
	}
	const space = kept.lastIndexOf(" ");
	// The text is trimmed, so a space is never at index 0.
	return (space === -1 ? kept : kept.slice(0, space)) + ELLIPSIS;
};
