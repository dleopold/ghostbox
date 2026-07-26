import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	evaluateForbinRemediation,
	evaluateForbinRemediationInput,
} from "../src/commands/forbin-remediation.js";
import { FORBIN_REMEDIATION_POLICY } from "../src/features/forbin-policy.js";
import { createProgram, runCli } from "../src/program.js";

function validEnvelope() {
	return {
		version: 1,
		repairMode: "bounded",
		task: { taskId: "TASK-66", acceptanceCriteria: ["2"] },
		review: { outcome: "must-fix" },
		history: {
			completedPasses: 0,
			previousPassMadeProgress: false,
			resolvedFindingKeys: [] as string[],
			immediatelyPriorFindingKeys: [] as string[],
			newFindingKeyStreak: 0,
		},
		findings: [
			{
				key: "criterion-2-policy",
				evidence: "The evaluator has no bounded mode.",
				mapping: { criterion: "2" },
				correction: "Add the finite policy evaluator.",
				scope: "owned",
				paths: ["src/commands/forbin-remediation.ts"],
				verification: "Run focused evaluator tests.",
				comparison: "new",
				remediationPasses: 0,
				ownerDecisionDomains: [] as string[],
			},
		],
	};
}

function validEventEnvelope() {
	const envelope = validEnvelope();
	const { remediationPasses: _derived, ...finding } = envelope.findings[0];
	return {
		version: 2,
		repairMode: "bounded",
		task: envelope.task,
		review: envelope.review,
		history: { priorReviewFindingKeySets: [] as string[][] },
		findings: [finding],
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("Forbin remediation evaluator", () => {
	it("defaults to bounded and returns a deterministic automatic repair", () => {
		const { repairMode: _repairMode, ...envelope } = validEnvelope();
		const first = evaluateForbinRemediation(envelope);
		expect(first).toEqual(evaluateForbinRemediation(envelope));
		expect(first).toMatchObject({
			valid: true,
			action: "automatic-repair",
			nextAttempt: 1,
			errors: [],
		});
		expect(first.limitations.join(" ")).toContain("cannot prove semantic");
	});

	it("finalizes a passed review without considering repair mode", () => {
		const result = evaluateForbinRemediation({
			...validEnvelope(),
			repairMode: "off",
			review: { outcome: "passed" },
			findings: [],
		});
		expect(result).toMatchObject({ valid: true, action: "finalize" });
	});

	it("derives transition-local remediation history from ordered prior reviews", () => {
		const current = validEventEnvelope();
		current.history.priorReviewFindingKeySets = [
			["global-profile-default-path-xdg", "global-profile-symlink-boundary"],
		];
		current.findings[0].key = "global-profile-conservative-upgrade-hash";
		const currentResult = evaluateForbinRemediation(current);
		expect(currentResult).toMatchObject({
			version: 2,
			valid: true,
			action: "automatic-repair",
			normalizedHistory: {
				completedPasses: 1,
				resolvedFindingKeys: [
					"global-profile-default-path-xdg",
					"global-profile-symlink-boundary",
				],
				immediatelyPriorFindingKeys: [
					"global-profile-default-path-xdg",
					"global-profile-symlink-boundary",
				],
				remediationPassesByFinding: {
					"global-profile-conservative-upgrade-hash": 0,
				},
			},
		});
		expect(currentResult.historyDigest).toMatch(/^[a-f0-9]{64}$/);

		const passed = {
			...validEventEnvelope(),
			review: { outcome: "passed" },
			history: {
				priorReviewFindingKeySets: [
					[
						"global-profile-default-path-xdg",
						"global-profile-symlink-boundary",
					],
					["global-profile-conservative-upgrade-hash"],
				],
			},
			findings: [],
		};
		const passedResult = evaluateForbinRemediation(passed);
		expect(passedResult).toMatchObject({
			version: 2,
			valid: true,
			action: "finalize",
			normalizedHistory: {
				completedPasses: 2,
				resolvedFindingKeys: ["global-profile-conservative-upgrade-hash"],
				immediatelyPriorFindingKeys: [
					"global-profile-conservative-upgrade-hash",
				],
			},
		});
	});

	it("classifies cumulative v1 resolved history as one controller-fixable correction", () => {
		const envelope = validEnvelope();
		envelope.review = { outcome: "passed" };
		envelope.findings = [];
		envelope.history = {
			completedPasses: 2,
			previousPassMadeProgress: true,
			resolvedFindingKeys: ["old-a", "old-b", "immediately-prior"],
			immediatelyPriorFindingKeys: ["immediately-prior"],
			newFindingKeyStreak: 0,
		};
		(
			envelope.history as typeof envelope.history & {
				priorReviewFindingKeySets: string[][];
			}
		).priorReviewFindingKeySets = [["old-a", "old-b"], ["immediately-prior"]];
		const result = evaluateForbinRemediation(envelope);
		expect(result).toMatchObject({
			valid: false,
			action: "repair-controller-and-retry",
			disposition: "controller-fixable",
			correction: {
				kind: "replace-transition-resolved-keys",
				value: ["immediately-prior"],
				retryAttempt: "1/1",
			},
		});

		const corrected = {
			...envelope,
			history: {
				...envelope.history,
				resolvedFindingKeys: ["immediately-prior"],
			},
			recovery: {
				attempt: 1,
				baselineStateDigest: "a".repeat(64),
				currentStateDigest: "a".repeat(64),
				canonicalReviewRecordId: "review:g2",
				canonicalReviewRecordDigest: "b".repeat(64),
				canonicalRecordAvailable: true,
				writeBoundaryReached: false,
				writesObserved: false,
				authorizationConsumed: false,
			},
		};
		expect(evaluateForbinRemediation(corrected)).toMatchObject({
			valid: true,
			action: "finalize",
			disposition: "proceed",
		});

		for (const unsafeRecovery of [
			{ currentStateDigest: "changed" },
			{ writeBoundaryReached: true },
			{ writesObserved: true },
			{ authorizationConsumed: true },
			{ canonicalRecordAvailable: false },
		])
			expect(
				evaluateForbinRemediation({
					...corrected,
					recovery: { ...corrected.recovery, ...unsafeRecovery },
				}),
			).toMatchObject({ valid: false, disposition: "terminal" });

		expect(
			evaluateForbinRemediation({
				...corrected,
				history: envelope.history,
			}),
		).toMatchObject({
			valid: false,
			action: "ineligible",
			disposition: "terminal",
			correction: null,
		});
	});

	it("keeps reappearing or controller-authored v2 history fields terminal", () => {
		const reappeared = validEventEnvelope();
		reappeared.history.priorReviewFindingKeySets = [
			["criterion-2-policy"],
			["different-key"],
		];
		const reappearedResult = evaluateForbinRemediation(reappeared);
		expect(reappearedResult).toMatchObject({
			valid: false,
			disposition: "terminal",
		});
		expect(reappearedResult.errors.map((error) => error.code)).toContain(
			"history.finding-reappeared",
		);

		const historicalCycle = validEventEnvelope();
		historicalCycle.history.priorReviewFindingKeySets = [
			["criterion-2-policy"],
			["different-key"],
			["criterion-2-policy"],
		];
		historicalCycle.findings[0].comparison = "narrowed";
		expect(
			evaluateForbinRemediation(historicalCycle).errors.map(
				(error) => error.code,
			),
		).toContain("history.finding-reappeared");

		const reviewAfterPassed = validEventEnvelope();
		reviewAfterPassed.history.priorReviewFindingKeySets = [
			["first-key"],
			[],
			["criterion-2-policy"],
		];
		reviewAfterPassed.findings[0].comparison = "narrowed";
		expect(
			evaluateForbinRemediation(reviewAfterPassed).errors.map(
				(error) => error.code,
			),
		).toContain("history.review-after-passed");

		const authoredPassCount = {
			...validEventEnvelope(),
			history: {
				priorReviewFindingKeySets: [],
				completedPasses: 0,
			},
		};
		expect(evaluateForbinRemediation(authoredPassCount)).toMatchObject({
			valid: false,
			disposition: "terminal",
			errors: [expect.objectContaining({ code: "field.unknown" })],
		});
	});

	it("derives v2 no-progress and exact task/finding budget boundaries", () => {
		const noProgress = validEventEnvelope();
		noProgress.history.priorReviewFindingKeySets = [["criterion-2-policy"]];
		noProgress.findings[0].comparison = "unchanged";
		expect(evaluateForbinRemediation(noProgress).action).toBe("no-progress");

		const findingActions = [3, 4].map((passes) => {
			const envelope = validEventEnvelope();
			envelope.history.priorReviewFindingKeySets = Array.from(
				{ length: passes },
				() => ["criterion-2-policy"],
			);
			envelope.findings[0].comparison = "narrowed";
			return evaluateForbinRemediation(envelope).action;
		});
		expect(findingActions).toEqual([
			"automatic-repair",
			"per-finding-exhausted",
		]);

		const taskActions = [11, 12].map((passes) => {
			const envelope = validEventEnvelope();
			envelope.history.priorReviewFindingKeySets = Array.from(
				{ length: passes },
				(_, index) => [`resolved-${index}`],
			);
			envelope.findings[0].key = "current-new-key";
			return evaluateForbinRemediation(envelope).action;
		});
		expect(taskActions).toEqual(["automatic-repair", "task-budget-exhausted"]);
	});

	it("accepts only the evaluator v1 review outcomes after the complete envelope validates", () => {
		for (const outcome of ["passed", "must-fix"] as const) {
			const envelope = validEnvelope();
			envelope.review.outcome = outcome;
			envelope.findings = outcome === "passed" ? [] : envelope.findings;
			expect(evaluateForbinRemediation(envelope)).toMatchObject({
				valid: true,
				action: outcome === "passed" ? "finalize" : "automatic-repair",
			});
		}

		const unevaluated = validEnvelope();
		unevaluated.review.outcome = "needs-more-evidence";
		expect(evaluateForbinRemediation(unevaluated)).toMatchObject({
			valid: false,
			action: "ineligible",
			errors: [expect.objectContaining({ code: "review-outcome.invalid" })],
		});
	});

	it("enforces complete stable finding records and criterion xor policy mappings", () => {
		const bothMappings = validEnvelope();
		bothMappings.findings[0].mapping = {
			criterion: "2",
			policy: "policy",
		} as (typeof bothMappings.findings)[0]["mapping"];
		expect(evaluateForbinRemediation(bothMappings).errors).toContainEqual(
			expect.objectContaining({ code: "finding.mapping.invalid" }),
		);

		const missingStableField = validEnvelope();
		(
			missingStableField.findings[0] as Partial<
				(typeof missingStableField.findings)[number]
			>
		).verification = undefined;
		expect(evaluateForbinRemediation(missingStableField).errors).toContainEqual(
			expect.objectContaining({
				code: "field.required",
				path: "findings[0].verification",
			}),
		);
	});

	it("enforces the exact v1 key set and required history nesting", () => {
		const cases = [
			{ ...validEnvelope(), extra: true },
			{ ...validEnvelope(), task: { ...validEnvelope().task, extra: true } },
			{
				...validEnvelope(),
				review: { ...validEnvelope().review, extra: true },
			},
			{
				...validEnvelope(),
				history: { ...validEnvelope().history, extra: true },
			},
			{
				...validEnvelope(),
				findings: [{ ...validEnvelope().findings[0], extra: true }],
			},
			{
				...validEnvelope(),
				findings: [
					{
						...validEnvelope().findings[0],
						mapping: { criterion: "2", extra: true },
					},
				],
			},
		];
		for (const envelope of cases)
			expect(evaluateForbinRemediation(envelope).errors).toContainEqual(
				expect.objectContaining({ code: "field.unknown" }),
			);

		const missingPriorKeys = validEnvelope();
		const { immediatelyPriorFindingKeys: _missing, ...history } =
			missingPriorKeys.history;
		expect(
			evaluateForbinRemediation({ ...missingPriorKeys, history }).errors,
		).toContainEqual(
			expect.objectContaining({
				code: "field.invalid-string-array",
				path: "history.immediatelyPriorFindingKeys",
			}),
		);
	});

	it.each([
		["ask", "approval-required"],
		["off", "disabled"],
	] as const)("handles %s policy without dispatch", (repairMode, action) => {
		expect(
			evaluateForbinRemediation({ ...validEnvelope(), repairMode }),
		).toMatchObject({ valid: true, action });
	});

	it("stops for owner gates, expanded scope, regressions, and a per-finding cap", () => {
		const ownerGate = validEnvelope();
		ownerGate.findings[0].ownerDecisionDomains = ["project-direction"];
		expect(evaluateForbinRemediation(ownerGate).action).toBe("owner-required");

		const expanded = validEnvelope();
		expanded.findings[0].scope = "expanded";
		expect(evaluateForbinRemediation(expanded).action).toBe("ineligible");

		const regression = validEnvelope();
		regression.findings[0].comparison = "regressed";
		expect(evaluateForbinRemediation(regression).action).toBe("regression");

		const perFindingCap = validEnvelope();
		perFindingCap.history.completedPasses = 3;
		perFindingCap.history.previousPassMadeProgress = true;
		perFindingCap.findings[0].comparison = "narrowed";
		perFindingCap.findings[0].remediationPasses = 4;
		expect(evaluateForbinRemediation(perFindingCap).action).toBe(
			"per-finding-exhausted",
		);
	});

	it("repairs only a mechanically disjoint eligible subset", () => {
		const envelope = validEnvelope();
		envelope.task.acceptanceCriteria = ["1", "2"];
		envelope.findings.push({
			...envelope.findings[0],
			key: "owner-required-doc",
			mapping: { criterion: "1" },
			paths: ["README.md"],
			verification: "Review README wording.",
			ownerDecisionDomains: ["project-direction"],
		});
		expect(evaluateForbinRemediation(envelope)).toMatchObject({
			valid: true,
			action: "subset-repair",
			subsetRepair: {
				eligibleFindingKeys: ["criterion-2-policy"],
				blockedFindingKeys: ["owner-required-doc"],
			},
		});

		const ask = evaluateForbinRemediation({ ...envelope, repairMode: "ask" });
		expect(ask).toMatchObject({
			action: "approval-required",
			subsetRepair: {
				eligibleFindingKeys: ["criterion-2-policy"],
				blockedFindingKeys: ["owner-required-doc"],
			},
		});
	});

	it.each([
		["path", { paths: ["src/commands/forbin-remediation.ts"] }],
		["mapping", { mapping: { criterion: "2" } }],
		["verification", { verification: "Run focused evaluator tests." }],
	] as const)(
		"blocks a mixed batch with overlapping %s evidence",
		(_kind, overlap) => {
			const baseEnvelope = validEnvelope();
			const blockedFinding = {
				...baseEnvelope.findings[0],
				key: "blocked",
				paths: "paths" in overlap ? [...overlap.paths] : ["README.md"],
				mapping:
					"mapping" in overlap ? overlap.mapping : { policy: "workflow" },
				verification:
					"verification" in overlap
						? overlap.verification
						: "Review README wording.",
				ownerDecisionDomains: ["project-direction"],
			};
			const envelope = {
				...baseEnvelope,
				findings: [...baseEnvelope.findings, blockedFinding],
			};
			expect(evaluateForbinRemediation(envelope)).toMatchObject({
				valid: true,
				action: "owner-required",
				subsetRepair: null,
			});
		},
	);

	it.each(["./README.md", "docs/../README.md", "/README.md", "README.md/"])(
		"rejects non-canonical finding path %s",
		(findingPath) => {
			const envelope = validEnvelope();
			envelope.findings[0].paths = [findingPath];
			expect(evaluateForbinRemediation(envelope)).toMatchObject({
				valid: false,
				action: "ineligible",
				errors: [
					expect.objectContaining({ code: "finding.path.non-canonical" }),
				],
			});
		},
	);

	it("blocks subset repair when one finding path is an ancestor of another", () => {
		const baseEnvelope = validEnvelope();
		baseEnvelope.findings[0].paths = ["src/commands"];
		const blockedFinding = {
			...baseEnvelope.findings[0],
			key: "blocked-child-path",
			mapping: { policy: "workflow" },
			paths: ["src/commands/forbin-remediation.ts"],
			verification: "Review workflow policy.",
			ownerDecisionDomains: ["project-direction"],
		};
		const result = evaluateForbinRemediation({
			...baseEnvelope,
			findings: [...baseEnvelope.findings, blockedFinding],
		});
		expect(result).toMatchObject({
			valid: true,
			action: "owner-required",
			subsetRepair: null,
		});
	});

	it.each(FORBIN_REMEDIATION_POLICY.ownerDecisionDomains)(
		"requires the owner for the %s domain",
		(domain) => {
			const envelope = validEnvelope();
			envelope.findings[0].ownerDecisionDomains = [domain];
			expect(evaluateForbinRemediation(envelope)).toMatchObject({
				valid: true,
				action: "owner-required",
			});
		},
	);

	it("enforces no-progress, task budget, and the pass-five warning", () => {
		const noProgress = validEnvelope();
		noProgress.history.completedPasses = 1;
		noProgress.findings[0].comparison = "unchanged";
		expect(evaluateForbinRemediation(noProgress).action).toBe("no-progress");

		const exhausted = validEnvelope();
		exhausted.history.completedPasses = 12;
		exhausted.findings[0].comparison = "narrowed";
		expect(evaluateForbinRemediation(exhausted).action).toBe(
			"task-budget-exhausted",
		);

		const checkpoint = validEnvelope();
		checkpoint.history.completedPasses = 4;
		checkpoint.history.previousPassMadeProgress = true;
		checkpoint.findings[0].comparison = "narrowed";
		const result = evaluateForbinRemediation(checkpoint);
		expect(result).toMatchObject({
			action: "automatic-repair",
			nextAttempt: 5,
		});
		expect(result.warnings.map((warning) => warning.code)).toContain(
			"attempt.extended-remediation-checkpoint",
		);
	});

	it("enforces task and finding limits only at their exact boundaries", () => {
		const taskActions = [11, 12, 13].map((completedPasses) => {
			const envelope = validEnvelope();
			envelope.history.completedPasses = completedPasses;
			envelope.history.previousPassMadeProgress = true;
			envelope.findings[0].comparison = "narrowed";
			return evaluateForbinRemediation(envelope).action;
		});
		expect(taskActions).toEqual([
			"automatic-repair",
			"task-budget-exhausted",
			"task-budget-exhausted",
		]);

		const findingActions = [3, 4, 5].map((remediationPasses) => {
			const envelope = validEnvelope();
			envelope.history.completedPasses = 1;
			envelope.history.previousPassMadeProgress = true;
			envelope.findings[0].comparison = "narrowed";
			envelope.findings[0].remediationPasses = remediationPasses;
			return evaluateForbinRemediation(envelope).action;
		});
		expect(findingActions).toEqual([
			"automatic-repair",
			"per-finding-exhausted",
			"per-finding-exhausted",
		]);
	});

	it("requires objective current progress and flags novelty without stopping it", () => {
		const envelope = validEnvelope();
		envelope.history = {
			completedPasses: 2,
			previousPassMadeProgress: true,
			resolvedFindingKeys: ["prior-blocker"],
			immediatelyPriorFindingKeys: ["prior-blocker"],
			newFindingKeyStreak: 3,
		};
		const result = evaluateForbinRemediation(envelope);
		expect(result).toMatchObject({ action: "automatic-repair" });
		expect(result.warnings.map((warning) => warning.code)).toContain(
			"finding.novelty-streak",
		);
	});

	it("allows an immediately prior resolved key with an unchanged remaining finding", () => {
		const envelope = validEnvelope();
		envelope.history = {
			completedPasses: 2,
			previousPassMadeProgress: true,
			resolvedFindingKeys: ["prior-blocker"],
			immediatelyPriorFindingKeys: ["prior-blocker"],
			newFindingKeyStreak: 0,
		};
		envelope.findings[0].comparison = "unchanged";
		expect(evaluateForbinRemediation(envelope)).toMatchObject({
			valid: true,
			action: "automatic-repair",
		});
	});

	it("rejects an explicit null repair mode instead of defaulting it", () => {
		const result = evaluateForbinRemediation({
			...validEnvelope(),
			repairMode: null,
		});
		expect(result).toMatchObject({ valid: false, action: "ineligible" });
		expect(result.errors).toContainEqual(
			expect.objectContaining({
				code: "repair-mode.invalid",
				path: "repairMode",
			}),
		);
	});

	it("requires resolved keys to be immediately prior and absent from current findings", () => {
		const overlap = validEnvelope();
		overlap.history = {
			completedPasses: 1,
			previousPassMadeProgress: true,
			resolvedFindingKeys: ["criterion-2-policy"],
			immediatelyPriorFindingKeys: ["criterion-2-policy"],
			newFindingKeyStreak: 0,
		};
		expect(evaluateForbinRemediation(overlap).errors).toContainEqual(
			expect.objectContaining({
				code: "history.resolved-keys.current-overlap",
			}),
		);

		const arbitrary = validEnvelope();
		arbitrary.history = {
			completedPasses: 1,
			previousPassMadeProgress: true,
			resolvedFindingKeys: ["arbitrary-blocker"],
			immediatelyPriorFindingKeys: ["different-prior-blocker"],
			newFindingKeyStreak: 0,
		};
		(
			arbitrary.history as typeof arbitrary.history & {
				priorReviewFindingKeySets: string[][];
			}
		).priorReviewFindingKeySets = [
			["canonical-older-blocker"],
			["different-prior-blocker"],
		];
		const arbitraryResult = evaluateForbinRemediation(arbitrary);
		expect(arbitraryResult.errors).toContainEqual(
			expect.objectContaining({
				code: "history.resolved-keys.not-immediately-prior",
			}),
		);
		expect(arbitraryResult).toMatchObject({
			disposition: "terminal",
			correction: null,
		});

		const stale = validEnvelope();
		stale.history = {
			completedPasses: 1,
			previousPassMadeProgress: true,
			resolvedFindingKeys: ["stale-blocker"],
			immediatelyPriorFindingKeys: ["current-prior-blocker"],
			newFindingKeyStreak: 0,
		};
		const staleResult = evaluateForbinRemediation(stale);
		expect(staleResult.errors).toContainEqual(
			expect.objectContaining({
				code: "history.resolved-keys.not-immediately-prior",
			}),
		);
		expect(staleResult).toMatchObject({
			disposition: "terminal",
			correction: null,
		});
	});

	it("rejects malformed and structurally incomplete inputs", () => {
		expect(evaluateForbinRemediationInput("{")).toMatchObject({
			valid: false,
			action: "ineligible",
			errors: [{ code: "input.malformed-json" }],
		});
		const result = evaluateForbinRemediation({
			...validEnvelope(),
			findings: [
				{ ...validEnvelope().findings[0], mapping: { criterion: "9" } },
			],
		});
		expect(result.errors.map((error) => error.code)).toContain(
			"finding.mapping.unknown-criterion",
		);
	});

	it("uses structured JSON, stable exits, and no writes", async () => {
		const directory = await mkdtemp(join(tmpdir(), "ghostbox-remediation-"));
		const originalCwd = process.cwd();
		const originalExitCode = process.exitCode;
		const output = vi.spyOn(console, "log").mockImplementation(() => undefined);
		try {
			process.chdir(directory);
			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"loop",
				"evaluate-remediation",
				"--input",
				JSON.stringify(validEnvelope()),
			]);
			expect(process.exitCode).toBeUndefined();
			expect(JSON.parse(output.mock.calls[0][0] as string)).toMatchObject({
				action: "automatic-repair",
			});
			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"loop",
				"evaluate-remediation",
				"--input",
				JSON.stringify(validEventEnvelope()),
			]);
			expect(process.exitCode).toBeUndefined();
			expect(JSON.parse(output.mock.calls[1][0] as string)).toMatchObject({
				version: 2,
				action: "automatic-repair",
				normalizedHistory: { completedPasses: 0 },
			});
			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"loop",
				"evaluate-remediation",
				"--input",
				"{",
			]);
			expect(process.exitCode).toBe(1);
			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"loop",
				"evaluate-remediation",
				"--input",
				JSON.stringify({ ...validEnvelope(), repairMode: null }),
			]);
			expect(process.exitCode).toBe(1);
			expect(JSON.parse(output.mock.calls[3][0] as string)).toMatchObject({
				valid: false,
				errors: [{ code: "repair-mode.invalid" }],
			});
			expect(await readdir(directory)).toEqual([]);
		} finally {
			output.mockRestore();
			process.exitCode = originalExitCode;
			process.chdir(originalCwd);
			await rm(directory, { recursive: true, force: true });
		}
	});

	it("documents the evaluator command in loop help", () => {
		expect(
			createProgram()
				.commands.find((command) => command.name() === "loop")
				?.helpInformation(),
		).toContain("evaluate-remediation");
	});
});
