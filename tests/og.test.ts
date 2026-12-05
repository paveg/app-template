import { describe, expect, it } from "vite-plus/test";
import { OG_PAGES, ogPage } from "../src/lib/og";

describe("ogPage", () => {
	it("O1 finds each page by its slug", () => {
		expect(ogPage("home")).toEqual({ title: "Notes", subtitle: "App Template" });
		expect(ogPage("login")).toEqual({ title: "Sign in", subtitle: "App Template" });
		expect(Object.keys(OG_PAGES)).toEqual(["home", "login"]);
	});
	it("O2 rejects an unknown slug", () => expect(ogPage("nope")).toBeUndefined());
	it("O3 rejects a missing slug", () => expect(ogPage(undefined)).toBeUndefined());
	it("O4 ignores inherited keys", () => expect(ogPage("toString")).toBeUndefined());
});
