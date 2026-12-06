export default {
	include: ["src/lib/**/*.ts", "tools/budget/**/*.ts"],
	exclude: ["**/*.test.ts"],
	vitestConfig: "vite.config.ts",
	thresholds: { high: 100, low: 95, break: 95 },
};
