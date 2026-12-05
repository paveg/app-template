import { defineMiddleware } from "void";

/**
 * Headers every response carries. Pages are never framed (clickjacking on /account),
 * browsers keep to the declared content type, and other sites see only the origin.
 */
export default defineMiddleware(async (c, next) => {
	await next();
	c.header("Content-Security-Policy", "frame-ancestors 'none'");
	c.header("X-Frame-Options", "DENY");
	c.header("X-Content-Type-Options", "nosniff");
	c.header("Referrer-Policy", "strict-origin-when-cross-origin");
});
