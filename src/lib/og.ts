/** Title and subtitle of each page's preview image, by the slug in /og/[slug]. */
export const OG_PAGES = {
	home: { title: "Notes", subtitle: "App Template" },
	login: { title: "Sign in", subtitle: "App Template" },
} as const satisfies Record<string, { title: string; subtitle: string }>;

const bySlug: ReadonlyMap<string, { title: string; subtitle: string }> = new Map(
	Object.entries(OG_PAGES),
);

export const ogPage = (slug: string | undefined) =>
	slug === undefined ? undefined : bySlug.get(slug);
