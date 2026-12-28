import { assert, property } from "fast-check";
import type { Arbitrary } from "fast-check";
import { expect, it } from "vite-plus/test";

export type Calibration<H, A, E> = { name: string; corrupt: (expected: E, history: H) => A };

type Base<H, A, E> = {
	id: string;
	law: string;
	histories: Arbitrary<H>;
	model: (history: H) => E;
	run: (history: H) => A;
	calibrations: readonly [Calibration<H, A, E>, ...Array<Calibration<H, A, E>>];
	numRuns?: number;
};

export type Oracle<H, A, E = A> = Base<H, A, E> & {
	check?: (actual: A, expected: E, history: H) => void;
};

const deepEqual = (actual: unknown, expected: unknown): void => {
	expect(actual).toEqual(expected);
};

export const oracle = <H, A, E = A>(spec: Oracle<H, A, E>): void => {
	const check = spec.check ?? deepEqual;
	const numRuns = spec.numRuns ?? 200;

	it(`${spec.id} ${spec.law}`, async () => {
		await assert(
			property(spec.histories, (h) => check(spec.run(h), spec.model(h), h)),
			{ numRuns },
		);
	});

	for (const c of spec.calibrations) {
		it(`${spec.id} calibration: rejects ${c.name}`, async () => {
			const run = assert(
				property(spec.histories, (h) => {
					const expected = spec.model(h);
					check(c.corrupt(expected, h), expected, h);
				}),
				{ numRuns },
			);
			await expect(run).rejects.toThrow("Property failed after");
		});
	}
};
