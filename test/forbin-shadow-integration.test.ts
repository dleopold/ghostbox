import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	type ForbinReadCommand,
	buildForbinExecutionRecords,
	compileForbinExecutionGraph,
	observeForbinBacklog,
	observeForbinWorktree,
} from "../src/commands/forbin-execution-graph.js";
import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionRunStartedEvent,
	forbinProductionRunDigest,
	replayForbinProductionRun,
} from "../src/commands/forbin-production-run-protocol.js";
import type {
	ForbinProductionLedgerInspection,
	ForbinProductionRunInventory,
} from "../src/commands/forbin-run-store.js";
import {
	FORBIN_SHADOW_COMPARISON_VERSION,
	FORBIN_SHADOW_DECISION_DOMAINS,
	type ForbinShadowComparisonInput,
	type ForbinShadowLegacyProposal,
	forbinShadowComparisonDigest,
} from "../src/commands/forbin-shadow-comparison.js";
import {
	FORBIN_SHADOW_INTEGRATION_VERSION,
	type ForbinShadowIntegrationOptions,
	type ForbinShadowSnapshot,
	buildForbinShadowExecutableProposal,
	evaluateForbinShadowIntegration,
	isForbinShadowIntegrationSuccess,
} from "../src/commands/forbin-shadow-integration.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "../src/commands/opencode-production-compatibility.js";

const REPOSITORY_ID = "a".repeat(64);
const JOURNAL_DIGEST = "b".repeat(64);
const OBSERVED_AT = "2026-07-27T20:00:00.000Z";

describe("read-only Forbin shadow comparison integration", () => {
	it.each(["fresh", "named-resume"] as const)(
		"derives a stable complete %s semantic proposal without authority",
		async (kind) => {
			const fixture = await comparisonFixture(kind);
			const first = await evaluateForbinShadowIntegration(
				"/repo",
				fixture.input,
				fixture.options,
			);
			const second = await evaluateForbinShadowIntegration(
				"/repo",
				fixture.input,
				fixture.options,
			);

			expect(first).toEqual(second);
			expect(first).toMatchObject({
				valid: true,
				status: "compared",
				classification: "exact-parity",
				authority: {
					authoritative: false,
					transitionSelected: false,
					ownershipAcquired: false,
					authorizationConsumed: false,
					workersDispatched: false,
					hostSessionsCreated: false,
					journalWrites: false,
					journalCleanup: false,
					backlogWrites: false,
					gitWrites: false,
					productionEffectsEmitted: false,
					cutoverAuthorized: false,
					fallbackAuthorized: false,
					rollbackAuthorized: false,
				},
			});
			expect(isForbinShadowIntegrationSuccess(first)).toBe(true);
			if (!first.valid) throw new Error("expected valid result");
			expect(fixture.input.comparison.observations.compatibilityDigest).toBe(
				forbinShadowComparisonDigest({
					version: 1,
					kind: "forbin-shadow-semantic-projection-compatibility",
					opencodeProductionPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
					opencodeProductionPolicyDigest:
						OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
					comparisonVersion: FORBIN_SHADOW_COMPARISON_VERSION,
					productionProtocolVersion: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
					platform: "linux",
					productionOwnershipSupported: true,
					hostInstantiated: false,
					semanticProjectionOnly: true,
					decisionDomains: FORBIN_SHADOW_DECISION_DOMAINS,
				}),
			);
			expect(
				first.executableProposal.decisions.map((item) => item.domain),
			).toEqual(FORBIN_SHADOW_DECISION_DOMAINS);
			expect(first.freshness.firstSnapshotDigest).toBe(
				first.freshness.secondSnapshotDigest,
			);
		},
	);

	it.each([
		["legacy-ambiguity", "ambiguous", "proposal"],
		["executable-refusal", "proposal", "unsupported"],
		["unsafe-divergence", "proposal", "proposal"],
	] as const)(
		"keeps %s visible as a typed refusal",
		async (classification, legacyStatus, executableStatus) => {
			const fixture = await comparisonFixture("fresh", {
				legacyStatus,
				executableStatus,
				diverge: classification === "unsafe-divergence",
				platform: executableStatus === "unsupported" ? "darwin" : "linux",
			});
			const result = await evaluateForbinShadowIntegration(
				"/repo",
				fixture.input,
				fixture.options,
			);
			expect(result).toMatchObject({
				valid: true,
				status: "refused",
				classification,
			});
			expect(isForbinShadowIntegrationSuccess(result)).toBe(false);
		},
	);

	it("accepts only an exactly bound owner-approved intentional difference", async () => {
		const fixture = await comparisonFixture("fresh", { diverge: true });
		const comparison = fixture.input.comparison;
		const domains = [comparison.legacyProposal.decisions[0]?.domain].filter(
			(value): value is (typeof FORBIN_SHADOW_DECISION_DOMAINS)[number] =>
				value !== undefined,
		);
		const approvalBody = {
			policyId: "owner-approved-test-difference",
			domains,
			ownerInstructionDigest: forbinShadowComparisonDigest("owner instruction"),
			approvedAt: "2026-07-27T20:01:00.000Z",
			ownerRequestDigest: comparison.ownerRequest.requestDigest,
			observationDigest: comparison.observations.observationDigest,
			legacyProposalDigest: comparison.legacyProposal.proposalDigest,
			executableProposalDigest: comparison.executableProposal.proposalDigest,
		};
		const approvedDifference = {
			...approvalBody,
			approvalEvidenceDigest: forbinShadowComparisonDigest(approvalBody),
		};
		const policyBody = {
			mode: "approved-differences" as const,
			approvedDifferences: [approvedDifference],
		};
		comparison.compatibilityPolicy = {
			...policyBody,
			policyDigest: forbinShadowComparisonDigest(policyBody),
		};
		comparison.identity.compatibilityPolicyDigest =
			comparison.compatibilityPolicy.policyDigest;

		const result = await evaluateForbinShadowIntegration(
			"/repo",
			fixture.input,
			fixture.options,
		);
		expect(result).toMatchObject({
			valid: true,
			status: "compared",
			classification: "approved-intentional-difference",
		});
	});

	it("fails closed when authoritative evidence changes between snapshots", async () => {
		const fixture = await comparisonFixture("fresh");
		let inventory = fixture.inventory;
		const result = await evaluateForbinShadowIntegration(
			"/repo",
			fixture.input,
			{
				...fixture.options,
				listRuns: async () => ({
					version: 1,
					valid: true,
					value: inventory,
					issues: [],
				}),
				afterFirstSnapshot: () => {
					inventory = { ...inventory, inventoryDigest: "f".repeat(64) };
				},
			},
		);
		expect(result).toMatchObject({
			valid: false,
			issues: [{ code: "compare.observation-stale" }],
			authority: { authoritative: false, journalWrites: false },
		});
	});

	it("rejects malformed, stale, mismatched, and unsupported envelopes", async () => {
		const fixture = await comparisonFixture("fresh");
		const malformed = await evaluateForbinShadowIntegration("/repo", "{", {});
		expect(malformed).toMatchObject({
			valid: false,
			issues: [{ code: "compare.input-invalid" }],
		});

		fixture.input.comparison.identity.repositoryIdentityDigest = "e".repeat(64);
		const mismatch = await evaluateForbinShadowIntegration(
			"/repo",
			fixture.input,
			fixture.options,
		);
		expect(mismatch).toMatchObject({
			valid: false,
			issues: [{ code: "compare.observation-refused" }],
		});

		const unsupported = await comparisonFixture("fresh", {
			reviewMode: "always",
		});
		const unsupportedResult = await evaluateForbinShadowIntegration(
			"/repo",
			unsupported.input,
			unsupported.options,
		);
		expect(unsupportedResult).toMatchObject({
			valid: false,
			issues: [{ code: "compare.mode-unsupported" }],
		});
	});

	it("preserves source bytes and has no mutable-controller adapter imports", async () => {
		const sourcePath = join(
			process.cwd(),
			"src",
			"commands",
			"forbin-shadow-integration.ts",
		);
		const before = await readFile(sourcePath);
		const fixture = await comparisonFixture("fresh");
		await expect(
			evaluateForbinShadowIntegration("/repo", fixture.input, fixture.options),
		).resolves.toMatchObject({ valid: true, status: "compared" });
		expect(await readFile(sourcePath)).toEqual(before);
		const source = before.toString("utf8");
		for (const forbidden of [
			"ForbinProductionController",
			"acquireForbinProductionRepositoryOwnership",
			"appendForbinProductionRunEvent",
			"cleanupForbinProductionRun",
			"prepareForbinProductionLedger",
		])
			expect(source).not.toContain(forbidden);
	});
});

async function comparisonFixture(
	kind: "fresh" | "named-resume",
	options: {
		legacyStatus?: "proposal" | "ambiguous";
		executableStatus?: "proposal" | "unsupported";
		diverge?: boolean;
		platform?: NodeJS.Platform;
		reviewMode?: "auto" | "always";
	} = {},
) {
	const runId = kind === "fresh" ? "run-compare-fresh" : "run-compare-resume";
	const readCommand = fixtureReadCommand();
	const backlog = await observeForbinBacklog(
		"/repo",
		["TASK-88.12.2"],
		readCommand,
	);
	const worktree = await observeForbinWorktree("/repo", readCommand);
	const inspection =
		kind === "named-resume" ? productionInspection(runId) : null;
	const inventory = productionInventory(runId, inspection);
	const graph = compileForbinExecutionGraph(
		inspection
			? {
					mode: "resume",
					requestedTaskIds: ["TASK-88.12.2"],
					observation: backlog,
					previousRecords: buildForbinExecutionRecords(
						inspection.replay.state,
						backlog,
						inspection.events,
					),
				}
			: {
					mode: "fresh",
					requestedTaskIds: ["TASK-88.12.2"],
					observation: backlog,
				},
	);
	const ownerRequestBody = {
		kind,
		runId,
		requestedTaskIds: ["TASK-88.12.2"],
		modes: {
			reviewMode: options.reviewMode ?? ("auto" as const),
			splitMode: "bounded" as const,
			repairMode: "bounded" as const,
		},
	};
	const ownerRequest = {
		...ownerRequestBody,
		requestDigest: forbinShadowComparisonDigest(ownerRequestBody),
	};
	const runtimeEvidence = inspection
		? {
				version: 1,
				kind: "named-resume-replay",
				runId,
				generation: inspection.replay.state.generation,
				inventoryDigest: inventory.inventoryDigest,
				journalDigest: inspection.receipt.journalDigest,
				stateDigest: inspection.replay.stateDigest,
				nextEffectsDigest: forbinProductionRunDigest(
					inspection.replay.nextEffects.map((effect) => ({
						effectId: effect.effectId,
						taskId: effect.taskId,
						kind: effect.kind,
						purpose: effect.purpose,
						payloadDigest: effect.payloadDigest,
						writeCapable: effect.writeCapable,
					})),
				),
				graphDigest: graph.evidenceDigest,
			}
		: {
				version: 1,
				kind: "fresh-unstarted",
				runId,
				generation: 1,
				runIdAvailable: true,
				inventoryDigest: inventory.inventoryDigest,
				graphDigest: graph.evidenceDigest,
				authorityPresent: false,
				sessionPresent: false,
			};
	const platform = options.platform ?? "linux";
	const compatibilityEvidence = {
		version: 1,
		kind: "forbin-shadow-semantic-projection-compatibility",
		opencodeProductionPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
		opencodeProductionPolicyDigest:
			OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
		comparisonVersion: FORBIN_SHADOW_COMPARISON_VERSION,
		productionProtocolVersion: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		platform,
		productionOwnershipSupported: platform === "linux",
		hostInstantiated: false,
		semanticProjectionOnly: true,
		decisionDomains: FORBIN_SHADOW_DECISION_DOMAINS,
	};
	const observationBody = {
		observedAt: OBSERVED_AT,
		backlogDigest: backlog.evidenceDigest,
		gitDigest: worktree.evidenceDigest,
		runtimeDigest: forbinShadowComparisonDigest(runtimeEvidence),
		compatibilityDigest: forbinShadowComparisonDigest(compatibilityEvidence),
	};
	const observations = {
		...observationBody,
		observationDigest: forbinShadowComparisonDigest(observationBody),
	};
	const policyBody = {
		mode: "strict" as const,
		approvedDifferences: [],
	};
	const compatibilityPolicy = {
		...policyBody,
		policyDigest: forbinShadowComparisonDigest(policyBody),
	};
	const placeholderExecutable = executablePlaceholder(
		ownerRequest.requestDigest,
		observations.observationDigest,
	);
	const comparison: ForbinShadowComparisonInput = {
		version: FORBIN_SHADOW_COMPARISON_VERSION,
		identity: {
			repositoryIdentityDigest: REPOSITORY_ID,
			runId,
			generation: inspection?.replay.state.generation ?? 1,
			ownerRequestDigest: ownerRequest.requestDigest,
			observationDigest: observations.observationDigest,
			compatibilityPolicyDigest: compatibilityPolicy.policyDigest,
			legacyProposalDigest: forbinShadowComparisonDigest("placeholder-legacy"),
			executableProposalDigest: placeholderExecutable.proposalDigest,
		},
		ownerRequest,
		observations,
		compatibilityPolicy,
		legacyProposal: legacyPlaceholder(
			ownerRequest.requestDigest,
			observations.observationDigest,
		),
		executableProposal: placeholderExecutable,
	};
	const snapshot: ForbinShadowSnapshot = {
		comparisonInput: comparison,
		backlog,
		worktree,
		graph,
		inventory,
		inspection,
		runtimeEvidence,
		compatibilityEvidence,
		observations,
		snapshotDigest: "c".repeat(64),
	};
	const executableProposal = buildForbinShadowExecutableProposal(snapshot);
	if (options.executableStatus === "unsupported" && platform === "linux")
		throw new Error("unsupported fixture requires a non-Linux platform");
	if (
		options.executableStatus === "proposal" &&
		executableProposal.status !== "proposal"
	)
		throw new Error("proposal fixture requires Linux compatibility");
	let legacyProposal: ForbinShadowLegacyProposal;
	if (options.legacyStatus === "ambiguous") {
		const issueBody = {
			code: "legacy.ambiguous",
			message: "The legacy prompt proposal is ambiguous.",
		};
		const body = {
			source: "legacy-prompt" as const,
			status: "ambiguous" as const,
			ownerRequestDigest: ownerRequest.requestDigest,
			observationDigest: observations.observationDigest,
			decisions: [] as [],
			issues: [
				{
					...issueBody,
					evidenceDigest: forbinShadowComparisonDigest(issueBody),
				},
			],
		};
		legacyProposal = {
			...body,
			proposalDigest: forbinShadowComparisonDigest(body),
		};
	} else {
		let decisions =
			executableProposal.status === "proposal"
				? executableProposal.decisions
				: [
						{
							domain: "ordered-roots" as const,
							action: "legacy-proposal",
							subjects: ["TASK-88.12.2"],
							evidenceDigest: forbinShadowComparisonDigest("legacy-proposal"),
						},
					];
		if (options.diverge && decisions[0]) {
			decisions = [
				{ ...decisions[0], action: `${decisions[0].action}-legacy` },
				...decisions.slice(1),
			];
		}
		const body = {
			source: "legacy-prompt" as const,
			status: "proposal" as const,
			ownerRequestDigest: ownerRequest.requestDigest,
			observationDigest: observations.observationDigest,
			decisions,
			issues: [] as [],
		};
		legacyProposal = {
			...body,
			proposalDigest: forbinShadowComparisonDigest(body),
		};
	}
	comparison.legacyProposal = legacyProposal;
	comparison.executableProposal = executableProposal;
	comparison.identity.legacyProposalDigest = legacyProposal.proposalDigest;
	comparison.identity.executableProposalDigest =
		executableProposal.proposalDigest;
	const integrationOptions: ForbinShadowIntegrationOptions = {
		readCommand,
		platform,
		listRuns: async () => ({
			version: 1,
			valid: true,
			value: inventory,
			issues: [],
		}),
		inspectRun: async () =>
			inspection
				? { version: 1, valid: true, value: inspection, issues: [] }
				: {
						version: 1,
						valid: false,
						value: null,
						issues: [
							{
								code: "unexpected",
								message: "Fresh comparison must not inspect a journal.",
								disposition: "terminal",
							},
						],
					},
	};
	return {
		input: {
			version: FORBIN_SHADOW_INTEGRATION_VERSION,
			comparison,
		},
		options: integrationOptions,
		inventory,
	};
}

function fixtureReadCommand(): ForbinReadCommand {
	return async (command, args) => {
		if (command === "backlog")
			return JSON.stringify({
				schemaVersion: 1,
				kind: "task-view",
				task: {
					id: args[2],
					status: "To Do",
					parentTaskId: null,
					dependencies: [],
					subtasks: [],
					modifiedFiles: ["src/commands/forbin-shadow-integration.ts"],
					description: "comparison fixture",
					acceptanceCriteria: [],
				},
			});
		switch (args.join(" ")) {
			case "rev-parse --show-toplevel":
				return "/repo\n";
			case "rev-parse HEAD":
				return `${"d".repeat(40)}\n`;
			case "symbolic-ref --quiet --short HEAD":
				return "main\n";
			default:
				return " M src/commands/forbin-shadow-integration.ts\0";
		}
	};
}

function productionInspection(runId: string): ForbinProductionLedgerInspection {
	const payload: ForbinProductionRunStartedEvent["payload"] = {
		requestedTaskIds: ["TASK-88.12.2"],
		modes: {
			reviewMode: "auto",
			splitMode: "bounded",
			repairMode: "bounded",
		},
		repositoryIdentityDigest: REPOSITORY_ID,
		parentSessionId: "historical-parent-session",
		authorizationDigest: forbinProductionRunDigest("historical-authorization"),
		materialGenerationDigest: forbinProductionRunDigest(
			"historical-generation",
		),
	};
	const event: ForbinProductionRunStartedEvent = {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		type: "run.started",
		sequence: 1,
		eventId: `${runId}:event:1`,
		previousDigest: null,
		runId,
		generation: 1,
		taskId: null,
		role: "controller",
		purpose: "compile-run",
		effectId: null,
		payloadDigest: forbinProductionRunDigest(payload),
		payload,
	};
	const replay = replayForbinProductionRun([event]);
	if (!replay.valid) throw new Error("fixture replay failed");
	return {
		runId,
		repositoryIdentityDigest: REPOSITORY_ID,
		events: [event],
		replay,
		receipt: {
			version: 1,
			kind: "forbin-production-ledger-receipt",
			runId,
			repositoryIdentityDigest: REPOSITORY_ID,
			journalDevice: 1,
			journalInode: 2,
			byteLength: 100,
			recordCount: 1,
			tailRecordDigest: "e".repeat(64),
			journalDigest: JOURNAL_DIGEST,
		},
	};
}

function productionInventory(
	runId: string,
	inspection: ForbinProductionLedgerInspection | null,
): ForbinProductionRunInventory {
	return {
		version: 1,
		kind: "forbin-production-run-inventory",
		repositoryIdentityDigest: REPOSITORY_ID,
		runs: inspection
			? [
					{
						runId,
						integrity: "valid",
						issues: [],
						repositoryIdentityDigest: REPOSITORY_ID,
						requestedTaskIds: ["TASK-88.12.2"],
						modes: inspection.replay.state.modes,
						phase: {
							stage: inspection.replay.state.stage,
							gate: inspection.replay.state.gate,
							cursor: inspection.replay.state.cursor,
							awaiting: inspection.replay.state.awaiting,
						},
						disposition: {
							kind: "active",
							outcome: null,
							reconciled: false,
						},
						outstandingEffects: [],
						overlapBlockers: [],
						worker: null,
						parentSessionId: "historical-parent-session",
						recoveryEvidence: [],
						runRelationships: [],
						receipt: inspection.receipt,
					},
				]
			: [],
		unexpectedEntries: [],
		inventoryDigest: forbinProductionRunDigest({
			runId,
			present: !!inspection,
		}),
	};
}

function executablePlaceholder(
	ownerRequestDigest: string,
	observationDigest: string,
) {
	const decision = {
		domain: "ordered-roots" as const,
		action: "placeholder",
		subjects: ["TASK-88.12.2"],
		evidenceDigest: forbinShadowComparisonDigest("placeholder-executable"),
	};
	const body = {
		source: "executable-controller" as const,
		status: "proposal" as const,
		ownerRequestDigest,
		observationDigest,
		decisions: [decision],
		issues: [] as [],
	};
	return { ...body, proposalDigest: forbinShadowComparisonDigest(body) };
}

function legacyPlaceholder(
	ownerRequestDigest: string,
	observationDigest: string,
): ForbinShadowLegacyProposal {
	const decision = {
		domain: "ordered-roots" as const,
		action: "placeholder",
		subjects: ["TASK-88.12.2"],
		evidenceDigest: forbinShadowComparisonDigest("placeholder-legacy"),
	};
	const body = {
		source: "legacy-prompt" as const,
		status: "proposal" as const,
		ownerRequestDigest,
		observationDigest,
		decisions: [decision],
		issues: [] as [],
	};
	return { ...body, proposalDigest: forbinShadowComparisonDigest(body) };
}
