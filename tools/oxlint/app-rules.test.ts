import { describe, it } from "vite-plus/test";
import { RuleTester } from "vite-plus/lint/plugins-dev";
import plugin from "./app-rules";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } });
const rule = (name: string) => {
	const found = plugin.rules[name];
	if (found === undefined) {
		throw new Error(`no rule ${name}`);
	}
	return found;
};

tester.run("L1 no-class", rule("no-class"), {
	valid: ["const make = () => ({ a: 1 });", "type Point = { x: number };"],
	invalid: [
		{ code: "class A {}", errors: [{ messageId: "noClass" }] },
		{ code: "const B = class {};", errors: [{ messageId: "noClass" }] },
	],
});

tester.run("L2 base-ui-only-in-ui", rule("base-ui-only-in-ui"), {
	valid: [
		{ code: 'import { Dialog } from "@base-ui/react/dialog";', filename: "/app/src/ui/Dialog.tsx" },
		{ code: 'import { Button } from "../src/ui";', filename: "/app/pages/index.tsx" },
	],
	invalid: [
		{
			code: 'import { Dialog } from "@base-ui/react/dialog";',
			filename: "/app/pages/index.tsx",
			errors: [{ messageId: "wrap" }],
		},
	],
});

tester.run("L3 arrow-components", rule("arrow-components"), {
	valid: [
		{ code: "const Page = () => null;", filename: "/app/pages/a.tsx" },
		{ code: "function helper() { return 1; }", filename: "/app/pages/a.tsx" },
		{ code: "function Upper() { return 1; }", filename: "/app/src/lib/a.ts" },
	],
	invalid: [
		{
			code: "export default function Page() { return null; }",
			filename: "/app/pages/a.tsx",
			errors: [{ messageId: "arrow", data: { name: "Page" } }],
		},
	],
});

tester.run("L4 no-use-effect", rule("no-use-effect"), {
	valid: ["useMemo(() => 1, []);", "const x = useDisclosure();", "obj.run();", "fns[0]();"],
	invalid: [
		{
			code: "useEffect(() => {}, []);",
			errors: [{ messageId: "effect", data: { name: "useEffect" } }],
		},
		{
			code: "React.useLayoutEffect(() => {});",
			errors: [{ messageId: "effect", data: { name: "useLayoutEffect" } }],
		},
		{ code: "useInsertionEffect(() => {});", errors: [{ messageId: "effect" }] },
	],
});
