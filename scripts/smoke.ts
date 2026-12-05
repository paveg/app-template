// Starts the production build in workerd (`vp preview`) and requests each path below.
// Run after `vp build` and `void db seed`; .env must hold BETTER_AUTH_SECRET and the
// Google client id/secret (any value works: no request reaches Google).
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

type Expectation = {
	path: string;
	status: number;
	method?: "GET" | "PUT";
	contains?: string;
	type?: string;
	header?: [name: string, value: string];
};

const PORT = 4173;
const EXPECTATIONS: ReadonlyArray<Expectation> = [
	{
		path: "/",
		status: 200,
		contains: 'property="og:image"',
		header: ["content-security-policy", "frame-ancestors 'none'"],
	},
	{ path: "/", method: "PUT", status: 405 },
	{ path: "/login", status: 200, contains: "Continue with Google" },
	{ path: "/account", status: 302 },
	{ path: "/api/health", status: 200, contains: '"ok":true' },
	{ path: "/dev/gallery", status: 404 },
	{ path: "/no-such-page", status: 404 },
	{ path: "/og/home", status: 200, type: "image/png" },
	{ path: "/og/no-such-page", status: 404 },
];

const base = `http://localhost:${PORT}`;

const answers = async (): Promise<boolean> => {
	try {
		await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(2000) });
		return true;
	} catch {
		return false;
	}
};

// A server left on the port would answer instead of this build's.
if (await answers()) {
	throw new Error(`Something already answers on ${base}: stop it and run the smoke test again`);
}

// Its own process group, so the cleanup below stops vp, vite and workerd together.
const server = spawn("vp", ["preview", "--port", String(PORT), "--strictPort"], {
	stdio: ["ignore", "inherit", "inherit"],
	detached: true,
});
let exited = false;
server.on("exit", () => {
	exited = true;
});

/**
 * Sends `signal` to the whole group (vp, vite and workerd); false when no process of the group is
 * left. Signal 0 only checks. Bash's own kill: procps' kill (4.0.4) misses negative group ids.
 */
const signalGroup = (signal: "TERM" | "KILL" | "0"): boolean =>
	server.pid !== undefined &&
	spawnSync("bash", ["-c", 'kill -s "$1" -- "-$2"', "kill", signal, String(server.pid)], {
		stdio: "ignore",
	}).status === 0;

/** Asks the group to stop, then kills it: vite can keep serving after SIGTERM. */
const stop = async (): Promise<void> => {
	const deadline = Date.now() + 3000;
	let alive = signalGroup("TERM");
	while (alive && Date.now() < deadline) {
		await sleep(100);
		alive = signalGroup("0");
	}
	if (alive) {
		signalGroup("KILL");
	}
};

const waitForServer = async (deadline: number): Promise<void> => {
	while (Date.now() < deadline && !exited) {
		if (await answers()) {
			return;
		}
		await sleep(250);
	}
	throw new Error(
		exited ? "vp preview exited before it answered" : `vp preview did not answer on ${base}`,
	);
};

const check = async (e: Expectation): Promise<string | null> => {
	const { path, status, method = "GET", contains, type, header } = e;
	const init: RequestInit = { method, redirect: "manual", signal: AbortSignal.timeout(30_000) };
	if (method !== "GET") {
		// A valid note, so only the method can turn it away.
		init.headers = { "content-type": "application/json" };
		init.body = '{"text":"smoke"}';
	}
	const response = await fetch(`${base}${path}`, init);
	const body = await response.text();
	if (response.status !== status) {
		return `${method} ${path}: status ${response.status}, expected ${status}`;
	}
	if (header !== undefined && response.headers.get(header[0]) !== header[1]) {
		return `${path}: ${header[0]} is ${response.headers.get(header[0])}, expected ${header[1]}`;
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
	await stop();
}
