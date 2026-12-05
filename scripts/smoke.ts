// Starts the production build in workerd (`vp preview`) and requests each path below.
// Run after `vp build` and `void db seed`; .env must hold BETTER_AUTH_SECRET and the
// Google client id/secret (any value works: no request reaches Google).
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

type Expectation = { path: string; status: number; contains?: string; type?: string };

const PORT = 4173;
const EXPECTATIONS: ReadonlyArray<Expectation> = [
	{ path: "/", status: 200, contains: 'property="og:image"' },
	{ path: "/login", status: 200, contains: "Continue with Google" },
	{ path: "/account", status: 302 },
	{ path: "/api/health", status: 200, contains: '"ok":true' },
	{ path: "/dev/gallery", status: 404 },
	{ path: "/no-such-page", status: 404 },
	{ path: "/og/home", status: 200, type: "image/png" },
	{ path: "/og/no-such-page", status: 404 },
];

const base = `http://localhost:${PORT}`;
const server = spawn("vp", ["preview", "--port", String(PORT), "--strictPort"], {
	stdio: ["ignore", "inherit", "inherit"],
});

const waitForServer = async (deadline: number): Promise<void> => {
	while (Date.now() < deadline) {
		try {
			await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(2000) });
			return;
		} catch {
			await sleep(250);
		}
	}
	throw new Error(`vp preview did not answer on ${base} within the deadline`);
};

const check = async ({ path, status, contains, type }: Expectation): Promise<string | null> => {
	const response = await fetch(`${base}${path}`, {
		redirect: "manual",
		signal: AbortSignal.timeout(30_000),
	});
	const body = await response.text();
	if (response.status !== status) {
		return `${path}: status ${response.status}, expected ${status}`;
	}
	if (contains !== undefined && !body.includes(contains)) {
		return `${path}: body lacks ${contains}`;
	}
	const contentType = response.headers.get("content-type") ?? "";
	if (type !== undefined && !contentType.startsWith(type)) {
		return `${path}: content-type ${contentType}, expected ${type}`;
	}
	return null;
};

try {
	await waitForServer(Date.now() + 60_000);
	const failures = (
		await Promise.all(
			EXPECTATIONS.map((e) => check(e).catch((error: unknown) => `${e.path}: ${String(error)}`)),
		)
	).filter((f) => f !== null);
	console.log(
		`smoke: ${EXPECTATIONS.length - failures.length}/${EXPECTATIONS.length} paths as expected`,
	);
	if (failures.length > 0) {
		throw new Error(`Smoke test failed:\n- ${failures.join("\n- ")}`);
	}
} finally {
	server.kill();
}
