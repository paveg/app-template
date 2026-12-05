import { defineHandler } from "void";
import { html } from "void/html";
import { OgImageResponse } from "void/image";
import { ogPage } from "../../src/lib/og";

// 1200 × 630 preview, rendered by Browser Run in production and local Chromium in dev.
// Inline styles only: the renderer runs no JavaScript and sees no theme.css.
export const GET = defineHandler((c) => {
	const page = ogPage(c.req.param("slug"));
	if (page === undefined) {
		return c.notFound();
	}
	return new OgImageResponse(
		html`<article
			style="height:100%;display:flex;flex-direction:column;justify-content:center;padding:80px;background:#f7f7f5;color:#1f2328"
		>
			<h1 style="font-size:72px;margin:0">${page.title}</h1>
			<p style="font-size:36px;margin:24px 0 0;color:#4b525b">${page.subtitle}</p>
		</article>`,
	);
});
