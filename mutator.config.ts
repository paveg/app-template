// Mutation testing gate (mizchi/mutator). CI fails below 95%; aim for 100%.
// Pure logic lives in src/lib; UI, pages and routes are covered by smoke tests instead.
export default {
	include: ["src/lib/**/*.ts", "tools/budget/**/*.ts"],
	exclude: ["**/*.test.ts"],
	vitestConfig: "vite.config.ts",
	thresholds: { high: 100, low: 95, break: 95 },
};
