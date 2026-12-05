/**
 * Law-based tests, after the ideas in TanStack Oracles, built on fast-check.
 *
 * - law:          the behaviour in one plain sentence (it becomes the test name)
 * - histories:    generated inputs; fast-check shrinks a failure to the smallest one
 * - model:        an independent, deliberately naive implementation that gives the expected answer
 * - run:          calls the production code
 * - calibrations: deliberately wrong answers; each must be rejected, which proves the check can fail
 */
import fc from "fast-check";
import { expect, it } from "vite-plus/test";

/** A wrong answer built from the model's answer. */
export type Calibration<H, A, E> = { name: string; corrupt: (expected: E, history: H) => A };

type Base<H, A, E> = {
	id: string;
	law: string;
	histories: fc.Arbitrary<H>;
	model: (history: H) => E;
	run: (history: H) => A;
	/** At least one: a law no wrong answer can fail proves nothing. */
	calibrations: readonly [Calibration<H, A, E>, ...Array<Calibration<H, A, E>>];
	numRuns?: number;
};

export type Oracle<H, A, E = A> = Base<H, A, E> & {
	/** Defaults to deep equality. Required when the model answers in another shape than the code. */
	check?: (actual: A, expected: E, history: H) => void;
};

const deepEqual = (actual: unknown, expected: unknown): void => {
	expect(actual).toEqual(expected);
};

export const oracle = <H, A, E = A>(spec: Oracle<H, A, E>): void => {
	const check = spec.check ?? deepEqual;
	const numRuns = spec.numRuns ?? 200;

	it(`${spec.id} ${spec.law}`, () => {
		fc.assert(
			fc.property(spec.histories, (h) => check(spec.run(h), spec.model(h), h)),
			{ numRuns },
		);
	});

	for (const c of spec.calibrations) {
		it(`${spec.id} calibration: rejects ${c.name}`, () => {
			// The corrupted answer must be caught for at least one history.
			const caught = fc.check(
				fc.property(spec.histories, (h) => {
					const expected = spec.model(h);
					check(c.corrupt(expected, h), expected, h);
				}),
				{ numRuns },
			);
			expect(caught.failed).toBe(true);
		});
	}
};
