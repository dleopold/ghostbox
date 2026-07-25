import { describe, expect, it } from "vitest";
import { validateForbinManifest } from "../src/commands/forbin-manifest.js";
import {
	evaluateForbinSplitLifecycle,
	relevantStateDigest,
	splitChildProvenance,
	splitRevisionSignature,
} from "../src/commands/forbin-split-lifecycle.js";
import { createProgram } from "../src/program.js";

function manifest() {
	return {
		version: 1,
		splitMode: "bounded",
		lineage: { rootTaskId: "TASK-79", immediateParentTaskId: "TASK-79" },
		splitDepth: 1,
		invocationGeneratedTaskUsage: 0,
		rationale: "Bounded recovery regression.",
		parentCriteria: ["1", "2"],
		children: [
			{
				id: "implementation",
				outcome: "Implement the bounded change.",
				criteria: ["1"],
				scopeExclusions: ["No unrelated work."],
				verification: ["Run focused tests."],
				dependsOn: [],
				inheritedPrerequisites: ["TASK-78"],
			},
			{
				id: "documentation",
				outcome: "Synchronize established guidance.",
				criteria: ["2"],
				scopeExclusions: ["No product changes."],
				verification: ["Run template tests."],
				dependsOn: ["implementation"],
				inheritedPrerequisites: ["TASK-78"],
			},
		],
		executionOrder: ["implementation", "documentation"],
		resultingQueue: ["implementation", "documentation", "TASK-79"],
	};
}

function state(unrelated: string[] = []) {
	return {
		parent: { id: "TASK-79", fingerprint: "parent:g1" },
		lineage: [{ id: "TASK-79", fingerprint: "lineage:g1" }],
		prerequisites: [{ id: "TASK-78", fingerprint: "done:g1" }],
		generatedChildren: [],
		downstreamBarriers: [
			{ id: "TASK-80", fingerprint: "blocked-by:TASK-79" },
			{ id: "TASK-81", fingerprint: "blocked-by:TASK-80" },
		],
		unrelatedActiveTasks: unrelated.map((id) => ({
			id,
			fingerprint: `${id}:active`,
		})),
	};
}

function envelope() {
	return {
		version: 1,
		manifest: manifest(),
		expectedState: state(),
		currentState: state(),
		transport: {
			complete: true,
			writeBoundaryCrossed: false,
			writeOutcome: "none",
			controllerRepairAttempts: 0,
			repairKind: "transport-omission",
			deterministicRepairAvailable: true,
		},
	};
}

describe("Forbin split lifecycle recovery", () => {
	it("publishes the non-interactive evaluator through the loop CLI", () => {
		expect(
			createProgram()
				.commands.find((command) => command.name() === "loop")
				?.helpInformation(),
		).toContain("evaluate-split-lifecycle");
	});

	it("keeps valid ask-mode policy findings owner-required until exact approval is supplied", () => {
		const askManifest = { ...manifest(), splitMode: "ask" };
		const pending = evaluateForbinSplitLifecycle({
			...envelope(),
			manifest: askManifest,
		});
		expect(pending).toMatchObject({
			action: "request-owner",
			issues: [
				expect.objectContaining({
					code: "split-mode.requires-approval",
					disposition: "owner-required",
				}),
			],
		});
		expect(
			evaluateForbinSplitLifecycle({
				...envelope(),
				manifest: askManifest,
				approvalSatisfied: true,
			}),
		).toMatchObject({ action: "proceed", issues: [] });
	});
	it("reproduces TASK-79 without letting unrelated active TASK-37 and TASK-58 stale the split", () => {
		const input = envelope();
		input.transport.complete = false;
		input.currentState = state(["TASK-37", "TASK-58"]);
		const result = evaluateForbinSplitLifecycle(input);
		expect(result).toMatchObject({
			valid: true,
			action: "repair-controller-and-retry",
			writeAuthorizationConsumed: false,
			controllerRepairAttempt: "1/1",
			issues: [
				{
					code: "transport.preflight-incomplete",
					disposition: "controller-fixable",
				},
			],
		});
		expect(result.relevantStateDigest.expected).toBe(
			result.relevantStateDigest.current,
		);
		expect(relevantStateDigest(state())).toBe(
			relevantStateDigest(state(["TASK-37", "TASK-58"])),
		);
	});

	it("stops when parent or dependency-barrier relevant state is stale", () => {
		const input = envelope();
		input.currentState.parent.fingerprint = "parent:g2";
		const result = evaluateForbinSplitLifecycle(input);
		expect(result.action).toBe("stop");
		expect(result.relevantStateDigest.expected).not.toBe(
			result.relevantStateDigest.current,
		);
		expect(result.issues).toContainEqual(
			expect.objectContaining({
				code: "state.relevant-drift",
				disposition: "terminal",
			}),
		);
	});

	it("does not consume a materialization attempt for a pre-write defect and stops its repeat", () => {
		const first = envelope();
		first.transport.complete = false;
		expect(evaluateForbinSplitLifecycle(first)).toMatchObject({
			action: "repair-controller-and-retry",
			writeAuthorizationConsumed: false,
		});

		const repeated = envelope();
		repeated.transport.complete = false;
		repeated.transport.controllerRepairAttempts = 1;
		expect(evaluateForbinSplitLifecycle(repeated)).toMatchObject({
			action: "stop",
			writeAuthorizationConsumed: false,
			issues: [
				expect.objectContaining({
					code: "transport.preflight-repeated-or-written",
					disposition: "terminal",
				}),
			],
		});
	});

	it.each(["partial", "conflict", "mismatch"] as const)(
		"consumes the write authorization and refuses automatic retry after a %s write",
		(writeOutcome) => {
			const input = envelope();
			input.transport.writeBoundaryCrossed = true;
			input.transport.writeOutcome = writeOutcome;
			expect(evaluateForbinSplitLifecycle(input)).toMatchObject({
				action: "stop",
				writeAuthorizationConsumed: true,
				issues: [
					expect.objectContaining({
						code: `write.${writeOutcome}`,
						disposition: "terminal",
					}),
				],
			});
		},
	);

	it("routes exact eligible validator evidence to one bounded split reviser", () => {
		const rejected = manifest();
		rejected.children[0].criteria = ["1", "1"];
		const validator = validateForbinManifest(rejected);
		expect(validator.issues).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					code: "criterion.duplicate-within-child",
					disposition: "split-reviser-fixable",
				}),
			]),
		);
		const result = evaluateForbinSplitLifecycle({
			...envelope(),
			manifest: rejected,
			revision: {
				requested: true,
				attempts: 0,
				rejectedManifest: rejected,
				validatorIssues: validator.issues,
				priorSignatures: [],
				semanticScopePreserved: true,
				ownerDecisionRequired: false,
				safe: true,
			},
		});
		expect(result).toMatchObject({
			action: "dispatch-split-reviser",
			revisionAttempt: "1/2",
			issues: [
				expect.objectContaining({
					code: "revision.mechanical-repair",
					disposition: "split-reviser-fixable",
				}),
			],
		});
	});

	it("fully revalidates a replacement before proceeding", () => {
		const rejected = manifest();
		rejected.children[0].criteria = ["1", "1"];
		const issues = validateForbinManifest(rejected).issues;
		const result = evaluateForbinSplitLifecycle({
			...envelope(),
			manifest: rejected,
			revision: {
				requested: true,
				attempts: 1,
				rejectedManifest: rejected,
				validatorIssues: issues,
				priorSignatures: [],
				semanticScopePreserved: true,
				ownerDecisionRequired: false,
				safe: true,
				replacementManifest: manifest(),
			},
		});
		expect(result).toMatchObject({ action: "proceed", issues: [] });
	});

	it("stops no-progress replacements and routes owner decisions without reviser authority", () => {
		const rejected = manifest();
		rejected.children[0].criteria = ["1", "1"];
		const issues = validateForbinManifest(rejected).issues;
		const baseRevision = {
			requested: true,
			attempts: 0,
			rejectedManifest: rejected,
			validatorIssues: issues,
			priorSignatures: [],
			semanticScopePreserved: true,
			ownerDecisionRequired: false,
			safe: true,
		};
		expect(
			evaluateForbinSplitLifecycle({
				...envelope(),
				manifest: rejected,
				revision: { ...baseRevision, replacementManifest: rejected },
			}),
		).toMatchObject({
			action: "stop",
			issues: [
				expect.objectContaining({
					code: "revision.no-progress",
					disposition: "terminal",
				}),
			],
		});
		expect(
			evaluateForbinSplitLifecycle({
				...envelope(),
				manifest: rejected,
				revision: { ...baseRevision, ownerDecisionRequired: true },
			}),
		).toMatchObject({
			action: "request-owner",
			issues: [expect.objectContaining({ disposition: "owner-required" })],
		});
	});

	it.each([
		["scope expansion", { semanticScopePreserved: false }],
		["unsafe correction", { safe: false }],
	] as const)("keeps %s terminal", (_name, mutation) => {
		const rejected = manifest();
		rejected.children[0].criteria = ["1", "1"];
		const issues = validateForbinManifest(rejected).issues;
		const result = evaluateForbinSplitLifecycle({
			...envelope(),
			manifest: rejected,
			revision: {
				requested: true,
				attempts: 0,
				rejectedManifest: rejected,
				validatorIssues: issues,
				priorSignatures: [],
				semanticScopePreserved: true,
				ownerDecisionRequired: false,
				safe: true,
				...mutation,
			},
		});
		expect(result).toMatchObject({
			action: "stop",
			issues: [
				expect.objectContaining({
					code: "revision.semantic-or-safety-blocker",
					disposition: "terminal",
				}),
			],
		});
	});

	it("stops equivalent revision failures and exhausted attempts", () => {
		const rejected = manifest();
		rejected.children[0].criteria = ["1", "1"];
		const issues = validateForbinManifest(rejected).issues;
		const signature = splitRevisionSignature(rejected, issues);
		for (const revision of [
			{
				requested: true,
				attempts: 1,
				rejectedManifest: rejected,
				validatorIssues: issues,
				priorSignatures: [signature],
				semanticScopePreserved: true,
				ownerDecisionRequired: false,
				safe: true,
			},
			{
				requested: true,
				attempts: 2,
				rejectedManifest: rejected,
				validatorIssues: issues,
				priorSignatures: [],
				semanticScopePreserved: true,
				ownerDecisionRequired: false,
				safe: true,
			},
		]) {
			const result = evaluateForbinSplitLifecycle({
				...envelope(),
				manifest: rejected,
				revision,
			});
			expect(result.action).toBe("stop");
			expect(result.issues[0]?.disposition).toBe("terminal");
		}
	});

	it("uses deterministic child provenance to continue a known complete materialization without duplicates", () => {
		const provenance = splitChildProvenance(manifest());
		expect(provenance).not.toBeNull();
		const generatedChildren = (provenance ?? []).map((entry, index) => ({
			id: entry.childId,
			taskId: `TASK-79.${index + 1}`,
			fingerprint: `child:g${index + 1}`,
			provenance: entry.provenance,
		}));
		const knownState = { ...state(), generatedChildren };
		const result = evaluateForbinSplitLifecycle({
			...envelope(),
			expectedState: knownState,
			currentState: knownState,
			transport: {
				complete: true,
				writeBoundaryCrossed: true,
				writeOutcome: "complete",
				controllerRepairAttempts: 0,
				repairKind: "transport-omission",
				deterministicRepairAvailable: true,
			},
		});
		expect(result).toMatchObject({
			action: "inspect-known-materialization-and-continue",
			writeAuthorizationConsumed: true,
			issues: [],
		});
		expect(splitChildProvenance(manifest())).toEqual(provenance);
	});
});
