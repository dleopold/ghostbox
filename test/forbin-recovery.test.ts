import { describe, expect, it } from "vitest";
import {
	FORBIN_LOOP_WORKER_RESULTS,
	FORBIN_RECOVERY_POLICY,
	FORBIN_RECOVERY_TRANSITIONS,
	evaluateForbinHandoffAssemblyScenario,
	forbinRecoveryDispositionGuidance,
} from "../src/features/forbin-policy.js";
import type { ForbinHandoffAssemblyScenario } from "../src/features/forbin-policy.js";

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
			"split.prewrite-controller-repair": ["automatic-recovery", 1, "barrier"],
			"split.known-materialization-continuation": [
				"automatic-recovery",
				1,
				"barrier",
			],
			"helper.transient-invocation-retry": [
				"automatic-recovery",
				2,
				"preserves",
			],
			"handoff.no-write-assembly-retry": ["automatic-recovery", 1, "barrier"],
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
			"split.relevant-state-or-write-stop": ["terminal-stop", null, "skips"],
			"prequeue.entry-boundaries": ["terminal-stop", null, "skips"],
		} as const;
		expect(Object.keys(FORBIN_RECOVERY_TRANSITIONS)).toEqual(
			Object.keys(expected),
		);
		expect(
			FORBIN_RECOVERY_TRANSITIONS["handoff.no-write-assembly-retry"],
		).toMatchObject({
			disposition: "automatic-recovery",
			maxAttempts: 1,
			downstream: "barrier",
		});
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

	it("exhaustively enumerates automatic-recovery transitions in generated guidance", () => {
		const expectedAutomaticRecoveryKeys = [
			"split.same-child-criterion-dedup",
			"split.canonical-order-correction",
			"split.queue-recomputation",
			"split.prewrite-controller-repair",
			"split.known-materialization-continuation",
			"helper.transient-invocation-retry",
			"handoff.no-write-assembly-retry",
			"documentation.stale-classification-reclassification",
			"remediation.disjoint-subset-repair",
		];
		const actualAutomaticRecoveryKeys = Object.entries(
			FORBIN_RECOVERY_TRANSITIONS,
		)
			.filter(
				([, transition]) => transition.disposition === "automatic-recovery",
			)
			.map(([key]) => key);

		expect(actualAutomaticRecoveryKeys).toEqual(expectedAutomaticRecoveryKeys);
		const guidance = forbinRecoveryDispositionGuidance();
		for (const phrase of [
			"same-child criterion dedup",
			"validator-computed canonical order correction",
			"queue recomputation",
			"pre-write controller repair",
			"known-materialization continuation",
			"byte-identical retry of a transient helper invocation",
			"handoff.no-write-assembly-retry",
			"fresh read-only documentation reclassification",
			"bounded repair of a disjoint eligible subset",
		])
			expect(guidance).toContain(phrase);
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
		expect(FORBIN_RECOVERY_POLICY.helpers).toContain(
			"gb loop evaluate-materialization",
		);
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

	it("allows only the complete no-write assembly case and retains generic terminal blockers", () => {
		const assembly =
			FORBIN_RECOVERY_TRANSITIONS["handoff.no-write-assembly-retry"];
		expect(assembly).toMatchObject({
			disposition: "automatic-recovery",
			maxAttempts: 1,
			downstream: "barrier",
		});
		for (const requiredEvidence of [
			"fail-closed no-write response",
			"unchanged task, dependency, repository, and canonical-record state",
			"exact available canonical records",
			"only the same retained opaque receipt may be resent",
			"canonical bundle is never reissued or reconstructed",
		])
			expect(assembly.cause).toContain(requiredEvidence);
		for (const terminalBlocker of [
			"partial writes",
			"changed state",
			"semantic or ownership uncertainty",
			"unsafe scope",
			"stale approval",
			"missing canonical records",
			"repeated assembly failure",
		])
			expect(assembly.cause).toContain(terminalBlocker);
		expect(assembly.cause).toContain("worker.terminal-results");
	});

	const recoverableScenario: ForbinHandoffAssemblyScenario = {
		phase: "review",
		workerResult: "handoff-assembly-no-write",
		omittedRecord: "documentation-proposal",
		canonicalRecordId: "proposal:g1",
		workerReportedMissingRecordId: "proposal:g1",
		canonicalRecordAvailable: true,
		writesOccurred: false,
		taskUnchanged: true,
		dependenciesUnchanged: true,
		repositoryUnchanged: true,
		approvalUnchanged: true,
		generationUnchanged: true,
		semanticCertain: true,
		ownershipCertain: true,
		safeScope: true,
		priorRetries: 0,
		freshWorker: true,
		retryResult: "documentation-completed",
		outputReread: true,
	};

	it.each([
		{
			name: "proposal omitted during review",
			scenario: recoverableScenario,
		},
		{
			name: "remediation envelope omitted during proposal correction",
			scenario: {
				...recoverableScenario,
				phase: "documentation-proposal-correction" as const,
				omittedRecord: "remediation-envelope" as const,
				canonicalRecordId: "remediation:g1",
				workerReportedMissingRecordId: "remediation:g1",
			},
		},
	])("recovers the complete $name lifecycle", ({ scenario }) => {
		expect(evaluateForbinHandoffAssemblyScenario(scenario)).toEqual({
			transition: "handoff.no-write-assembly-retry",
			disposition: "automatic-recovery",
			redispatch: true,
			retryAttempt: "1/1",
			nextStep: "finalize-task",
		});
	});

	const recoverableMaterializationScenario: ForbinHandoffAssemblyScenario = {
		...recoverableScenario,
		phase: "materialization",
		omittedRecord: "materialization-receipt",
		canonicalRecordId: "receipt:bundle-1:digest-1",
		workerReportedMissingRecordId: "receipt:bundle-1:digest-1",
		bundleAvailable: true,
		retryRecordId: "receipt:bundle-1:digest-1",
		retryResult: "materialized",
	};

	it("mechanically recovers one unchanged omitted materialization receipt", () => {
		expect(
			evaluateForbinHandoffAssemblyScenario(recoverableMaterializationScenario),
		).toEqual({
			transition: "handoff.no-write-assembly-retry",
			disposition: "automatic-recovery",
			redispatch: true,
			retryAttempt: "1/1",
			nextStep: "resume-materialization",
		});
	});

	it.each([
		["changed receipt", { retryRecordId: "receipt:bundle-2:digest-2" }],
		["unavailable bundle", { bundleAvailable: false }],
		["write before recovery", { writesOccurred: true }],
		["relevant task drift", { taskUnchanged: false }],
		["second recovery", { priorRetries: 1 }],
	] as const)("keeps materialization %s terminal", (_name, mutation) => {
		expect(
			evaluateForbinHandoffAssemblyScenario({
				...recoverableMaterializationScenario,
				...mutation,
			}),
		).toEqual({
			transition: "worker.terminal-results",
			disposition: "terminal-stop",
			redispatch: false,
			retryAttempt: null,
			nextStep: "stop",
		});
	});

	it.each([
		["generic blocked response", { workerResult: "blocked" as const }],
		["partial write", { writesOccurred: true }],
		["task drift", { taskUnchanged: false }],
		["dependency drift", { dependenciesUnchanged: false }],
		["repository drift", { repositoryUnchanged: false }],
		["stale approval", { approvalUnchanged: false }],
		["generation drift", { generationUnchanged: false }],
		["missing canonical record", { canonicalRecordAvailable: false }],
		["mismatched record identity", { workerReportedMissingRecordId: "other" }],
		["semantic uncertainty", { semanticCertain: false }],
		["ownership uncertainty", { ownershipCertain: false }],
		["unsafe scope", { safeScope: false }],
		["repeated assembly failure", { priorRetries: 1 }],
		["non-fresh retry worker", { freshWorker: false }],
	])("keeps %s terminal", (_name, mutation) => {
		expect(
			evaluateForbinHandoffAssemblyScenario({
				...recoverableScenario,
				...mutation,
			}),
		).toEqual({
			transition: "worker.terminal-results",
			disposition: "terminal-stop",
			redispatch: false,
			retryAttempt: null,
			nextStep: "stop",
		});
	});

	it.each([
		["failed retry", { retryResult: "blocked" as const }],
		["missing output reread", { outputReread: false }],
	])(
		"records the consumed one-time redispatch before %s stops",
		(_name, mutation) => {
			expect(
				evaluateForbinHandoffAssemblyScenario({
					...recoverableScenario,
					...mutation,
				}),
			).toEqual({
				transition: "worker.terminal-results",
				disposition: "terminal-stop",
				redispatch: true,
				retryAttempt: "1/1",
				nextStep: "stop",
			});
		},
	);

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
