import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";

const root = join(import.meta.dirname, "..");
const read = (file: string) => readFileSync(join(root, file), "utf8");

const PINS: ReadonlyArray<[file: string, tool: string, at: RegExp]> = [
	[".node-version", "node", /^(.+)$/m],
	["README.md", "node", /badge\/node-([\d.]+)-/],
	["package.json", "bun", /"packageManager": "bun@([^"]+)"/],
	["README.md", "bun", /badge\/bun-([\d.]+)-/],
	[".github/workflows/ci.yml", "opentofu", /tofu_version: (\S+)/],
];

const stalePins = (source: (file: string) => string) =>
	PINS.flatMap(([file, tool, at]) => {
		const pin = new RegExp(`^${tool} = "([^"]+)"`, "m").exec(source("mise.toml"))?.[1];
		const found = at.exec(source(file))?.[1];
		const want =
			file === "README.md" ? pin?.split(".").slice(0, found?.split(".").length).join(".") : pin;
		return found !== undefined && found === want
			? []
			: [`${file}: ${tool} is ${found}, set it to ${want} as in mise.toml`];
	});

describe("deploy config", () => {
	it("C1 names the Worker the same in void.config.ts and infra/ (Access protects that name)", () => {
		const names = [
			/cloudflare:\s*\{\s*name:\s*"([^"]+)"/.exec(read("void.config.ts"))?.[1],
			/variable "worker_name"[^}]*default\s*=\s*"([^"]+)"/.exec(read("infra/variables.tf"))?.[1],
			/worker_name\s*=\s*"([^"]+)"/.exec(read("infra/terraform.tfvars.example"))?.[1],
		];
		expect(names[0]).toBeTypeOf("string");
		expect(new Set(names)).toEqual(new Set([names[0]]));
	});
});

describe("tool versions", () => {
	it("C2 gives each tool the version in mise.toml wherever a file names it", () => {
		expect(stalePins(read)).toEqual([]);
	});

	it("C2 calibration: rejects a bump in mise.toml alone", () => {
		expect(
			stalePins((file) =>
				file === "mise.toml" ? read(file).replaceAll(/"\d+\.\d+\.\d+"/g, '"99.98.97"') : read(file),
			),
		).toHaveLength(PINS.length);
	});
});
