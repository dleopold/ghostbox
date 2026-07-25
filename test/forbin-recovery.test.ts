import { describe, expect, it } from "vitest";
import {
	FORBIN_LOOP_WORKER_RESULTS,
	FORBIN_RECOVERY_POLICY,
	FORBIN_RECOVERY_TRANSITIONS,
	forbinRecoveryDispositionGuidance,
} from "../src/features/forbin-policy.js";

describe("Forbin loop recovery transition matrix", () => {
	it("binds every controller transition to its exact disposition and budget", () => {
		const expected = {
			"split.same-child-criterion-dedup": [
				"automatic-recovery",
				2,
				"preserves",
			],
			"split.canonical-order-correction": [
				"automatic-recovery",
				2,
				"preserves",
			],
			"split.queue-recomputation": ["automatic-recovery", null, "preserves"],
			"helper.transient-invocation-retry": [
				"automatic-recovery",
				2,
				"preserves",
			],
			"documentation.stale-classification-reclassification": [
				"automatic-recovery",
				1,
				"barrier",
			],
			"remediation.disjoint-subset-repair": [
				"automatic-recovery",
				12,
				"barrier",
			],
			"split.proposal-validation-and-approval": [
				"pause-resume",
				null,
				"barrier",
			],
			"review.pipeline-barrier": ["pause-resume", null, "barrier"],
			"review.approval-gates": ["pause-resume", null, "barrier"],
			"ui.configuration-required": ["pause-resume", null, "barrier"],
			"approval.stale-renewal": ["pause-resume", null, "barrier"],
			"documentation.required-gate": ["pause-resume", null, "barrier"],
			"review.owner-required-findings": ["owner-deferral", null, "skips"],
			"documentation.deferred-obligation": [
				"owner-deferral",
				null,
				"preserves",
			],
			"worker.terminal-results": ["terminal-stop", null, "skips"],
			"prequeue.entry-boundaries": ["terminal-stop", null, "skips"],
		} as const;
		expect(Object.keys(FORBIN_RECOVERY_TRANSITIONS)).toEqual(
			Object.keys(expected),
		);
		for (const [key, [disposition, maxAttempts, downstream]] of Object.entries(
			expected,
		)) {
			expect(FORBIN_RECOVERY_TRANSITIONS[key]).toMatchObject({
				disposition,
				maxAttempts,
				downstream,
			});
			expect(FORBIN_RECOVERY_TRANSITIONS[key].cause).not.toBe("");
		}
	});

	it("covers every non-done worker result with a pause, recovery, or terminal transition", () => {
		const covered = new Set(
			Object.values(FORBIN_RECOVERY_TRANSITIONS).flatMap(
				(transition) => transition.covers,
			),
		);
		for (const result of Object.keys(FORBIN_LOOP_WORKER_RESULTS)) {
			if (result !== "done") expect(covered.has(result)).toBe(true);
		}
	});

	it("keeps helper retries and generation-bound recovery finite", () => {
		expect(
			FORBIN_RECOVERY_TRANSITIONS["helper.transient-invocation-retry"],
		).toMatchObject({
			disposition: "automatic-recovery",
			maxAttempts: 2,
		});
		expect(
			FORBIN_RECOVERY_TRANSITIONS[
				"documentation.stale-classification-reclassification"
			].maxAttempts,
		).toBe(1);
		expect(
			FORBIN_RECOVERY_TRANSITIONS["split.queue-recomputation"].cause,
		).toContain("once per new materialized generation");
	});

	it("retains entry boundaries, approval renewal, owner barriers, and hard stops", () => {
		expect(
			FORBIN_RECOVERY_TRANSITIONS["prequeue.entry-boundaries"],
		).toMatchObject({
			disposition: "terminal-stop",
			downstream: "skips",
		});
		expect(FORBIN_RECOVERY_TRANSITIONS["approval.stale-renewal"]).toMatchObject(
			{
				disposition: "pause-resume",
				downstream: "barrier",
			},
		);
		expect(
			FORBIN_RECOVERY_TRANSITIONS["review.owner-required-findings"],
		).toMatchObject({
			disposition: "owner-deferral",
		});
		expect(
			FORBIN_RECOVERY_TRANSITIONS["worker.terminal-results"],
		).toMatchObject({
			disposition: "terminal-stop",
			downstream: "skips",
		});
	});

	it("applies one disposition contract to all normalized entry forms", () => {
		const guidance = forbinRecoveryDispositionGuidance();
		for (const entry of [
			"`/loop`",
			"explicit loop-mode instruction",
			"ordered chain",
			"correction-plus-resume",
		])
			expect(guidance).toContain(entry);
		const matrixSnapshots = ["/loop", "instruction", "chain", "resume"].map(
			() => JSON.stringify(FORBIN_RECOVERY_TRANSITIONS),
		);
		expect(new Set(matrixSnapshots).size).toBe(1);
		expect(guidance).toContain("never repeats on unchanged inputs");
		expect(guidance).toContain("one retry");
	});
});
