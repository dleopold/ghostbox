import { resolve } from "node:path";
import {
	type ForbinBacklogObservation,
	type ForbinExecutionGraph,
	type ForbinReadCommand,
	type ForbinWorktreeObservation,
	buildForbinExecutionRecords,
	compileForbinExecutionGraph,
	observeForbinBacklog,
	observeForbinWorktree,
} from "./forbin-execution-graph.js";
import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionEffect,
	type ForbinProductionRunState,
	forbinProductionRunDigest,
} from "./forbin-production-run-protocol.js";
import {
	type ForbinProductionLedgerInspection,
	type ForbinProductionRunInventory,
	inspectForbinProductionRun,
	listForbinProductionRuns,
} from "./forbin-run-store.js";
import {
	FORBIN_SHADOW_COMPARISON_VERSION,
	FORBIN_SHADOW_DECISION_DOMAINS,
	type ForbinShadowComparisonInput,
	type ForbinShadowComparisonIssue,
	type ForbinShadowComparisonResult,
	type ForbinShadowDecision,
	type ForbinShadowDecisionDomain,
	type ForbinShadowExecutableProposal,
	canonicalForbinShadowComparisonJson,
	evaluateForbinShadowComparison,
	forbinShadowComparisonDigest,
} from "./forbin-shadow-comparison.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "./opencode-production-compatibility.js";

export const FORBIN_SHADOW_INTEGRATION_VERSION = 1;

export interface ForbinShadowIntegrationInput {
	version: typeof FORBIN_SHADOW_INTEGRATION_VERSION;
	comparison: ForbinShadowComparisonInput;
}

export interface ForbinShadowIntegrationAuthority {
	authoritative: false;
	transitionSelected: false;
	ownershipAcquired: false;
	authorizationConsumed: false;
	workersDispatched: false;
	hostSessionsCreated: false;
	journalWrites: false;
	journalCleanup: false;
	backlogWrites: false;
	gitWrites: false;
	productionEffectsEmitted: false;
	cutoverAuthorized: false;
	fallbackAuthorized: false;
	rollbackAuthorized: false;
}

export type ForbinShadowIntegrationResult =
	| {
			version: typeof FORBIN_SHADOW_INTEGRATION_VERSION;
			valid: true;
			status: "compared" | "refused";
			classification: Exclude<
				ForbinShadowComparisonResult["classification"],
				null
			>;
			identity: ForbinShadowComparisonInput["identity"];
			freshness: {
				firstSnapshotDigest: string;
				secondSnapshotDigest: string;
				stable: true;
			};
			executableProposal: ForbinShadowExecutableProposal;
			comparison: Extract<ForbinShadowComparisonResult, { valid: true }>;
			authority: ForbinShadowIntegrationAuthority;
			limitations: string[];
			issues: [];
			evidenceDigest: string;
	  }
	| {
			version: typeof FORBIN_SHADOW_INTEGRATION_VERSION;
			valid: false;
			status: "refused";
			classification: null;
			identity: null;
			freshness: null;
			executableProposal: null;
			comparison: ForbinShadowComparisonResult | null;
			authority: ForbinShadowIntegrationAuthority;
			limitations: string[];
			issues: ForbinShadowComparisonIssue[];
			evidenceDigest: string;
	  };

export interface ForbinShadowSnapshot {
	comparisonInput: ForbinShadowComparisonInput;
	backlog: ForbinBacklogObservation;
	worktree: ForbinWorktreeObservation;
	graph: ForbinExecutionGraph;
	inventory: ForbinProductionRunInventory;
	inspection: ForbinProductionLedgerInspection | null;
	runtimeEvidence: Record<string, unknown>;
	compatibilityEvidence: Record<string, unknown>;
	observations: ForbinShadowComparisonInput["observations"];
	snapshotDigest: string;
}

export interface ForbinShadowIntegrationOptions {
	readCommand?: ForbinReadCommand;
	listRuns?: typeof listForbinProductionRuns;
	inspectRun?: typeof inspectForbinProductionRun;
	platform?: NodeJS.Platform;
	afterFirstSnapshot?: () => Promise<void> | void;
}

const AUTHORITY: ForbinShadowIntegrationAuthority = {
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
};

const LIMITATIONS = [
	"The command compares semantic lifecycle proposals, not consumable production effects, and never synthesizes authorization, session, ownership, run.started, or run.resumed evidence.",
	"Freshness is established by byte-stable authoritative content identities across two complete snapshots; the sealed source observedAt timestamp is preserved and no nondeterministic verification timestamp is added.",
	"A valid comparison is not transition authority. Only exact parity or an exactly bound owner-approved intentional difference completes successfully; ambiguity, refusal, unsupported behavior, and unsafe divergence remain visible refusals.",
];

export async function evaluateForbinShadowIntegration(
	repositoryRoot: string,
	value: unknown,
	options: ForbinShadowIntegrationOptions = {},
): Promise<ForbinShadowIntegrationResult> {
	const input = parseIntegrationInput(value);
	if (!input.valid) return integrationFailure(input.issues, input.comparison);

	let first: ForbinShadowSnapshot;
	let second: ForbinShadowSnapshot;
	try {
		first = await collectSnapshot(
			repositoryRoot,
			input.value.comparison,
			options,
		);
		await options.afterFirstSnapshot?.();
		second = await collectSnapshot(
			repositoryRoot,
			input.value.comparison,
			options,
		);
	} catch (error) {
		return integrationFailure([
			issue(
				"compare.observation-refused",
				"comparison.observations",
				error instanceof Error
					? error.message
					: "Authoritative comparison observation failed.",
			),
		]);
	}

	if (first.snapshotDigest !== second.snapshotDigest) {
		return integrationFailure([
			issue(
				"compare.observation-stale",
				"comparison.observations",
				"Authoritative evidence changed between comparison snapshots.",
			),
		]);
	}
	if (
		canonicalForbinShadowComparisonJson(second.observations) !==
		canonicalForbinShadowComparisonJson(input.value.comparison.observations)
	) {
		return integrationFailure([
			issue(
				"compare.observation-mismatch",
				"comparison.observations",
				"Fresh Backlog, Git, runtime, or compatibility evidence does not match the sealed observation.",
			),
		]);
	}

	const actualProposal = buildForbinShadowExecutableProposal(second);
	if (
		canonicalForbinShadowComparisonJson(actualProposal) !==
		canonicalForbinShadowComparisonJson(
			input.value.comparison.executableProposal,
		)
	) {
		return integrationFailure([
			issue(
				"compare.executable-proposal-mismatch",
				"comparison.executableProposal",
				"The expected executable proposal does not match the fresh authority-free projection.",
			),
		]);
	}

	const comparison = evaluateForbinShadowComparison({
		...input.value.comparison,
		executableProposal: actualProposal,
	});
	if (!comparison.valid)
		return integrationFailure(comparison.issues, comparison);
	const status =
		comparison.classification === "exact-parity" ||
		comparison.classification === "approved-intentional-difference"
			? ("compared" as const)
			: ("refused" as const);
	const body = {
		version:
			FORBIN_SHADOW_INTEGRATION_VERSION as typeof FORBIN_SHADOW_INTEGRATION_VERSION,
		valid: true as const,
		status,
		classification: comparison.classification,
		identity: input.value.comparison.identity,
		freshness: {
			firstSnapshotDigest: first.snapshotDigest,
			secondSnapshotDigest: second.snapshotDigest,
			stable: true as const,
		},
		executableProposal: actualProposal,
		comparison,
		authority: AUTHORITY,
		limitations: LIMITATIONS,
		issues: [] as [],
	};
	return { ...body, evidenceDigest: forbinShadowComparisonDigest(body) };
}

export function isForbinShadowIntegrationSuccess(
	result: ForbinShadowIntegrationResult,
): boolean {
	return result.valid && result.status === "compared";
}

function parseIntegrationInput(value: unknown):
	| { valid: true; value: ForbinShadowIntegrationInput }
	| {
			valid: false;
			issues: ForbinShadowComparisonIssue[];
			comparison: ForbinShadowComparisonResult | null;
	  } {
	if (!isRecord(value))
		return {
			valid: false,
			issues: [issue("compare.input-invalid", "$", "Input must be an object.")],
			comparison: null,
		};
	const unknown = Object.keys(value).filter(
		(key) => !["version", "comparison"].includes(key),
	);
	if (unknown.length > 0)
		return {
			valid: false,
			issues: [
				issue(
					"compare.field-unknown",
					"$",
					`Input contains unknown field "${unknown.sort()[0]}".`,
				),
			],
			comparison: null,
		};
	if (value.version !== FORBIN_SHADOW_INTEGRATION_VERSION)
		return {
			valid: false,
			issues: [
				issue(
					"compare.version-unsupported",
					"version",
					`Version must be ${FORBIN_SHADOW_INTEGRATION_VERSION}.`,
				),
			],
			comparison: null,
		};
	const comparison = evaluateForbinShadowComparison(value.comparison);
	if (!comparison.valid)
		return { valid: false, issues: comparison.issues, comparison };
	const parsed = value.comparison as ForbinShadowComparisonInput;
	if (parsed.ownerRequest.modes.reviewMode === "always")
		return {
			valid: false,
			issues: [
				issue(
					"compare.mode-unsupported",
					"comparison.ownerRequest.modes.reviewMode",
					"The executable production controller does not support reviewMode always.",
				),
			],
			comparison,
		};
	return {
		valid: true,
		value: {
			version: FORBIN_SHADOW_INTEGRATION_VERSION,
			comparison: parsed,
		},
	};
}

async function collectSnapshot(
	repositoryRoot: string,
	comparison: ForbinShadowComparisonInput,
	options: ForbinShadowIntegrationOptions,
): Promise<ForbinShadowSnapshot> {
	const listRuns = options.listRuns ?? listForbinProductionRuns;
	const inspectRun = options.inspectRun ?? inspectForbinProductionRun;
	const request = comparison.ownerRequest;
	const [backlog, worktree, listed] = await Promise.all([
		observeForbinBacklog(
			repositoryRoot,
			request.requestedTaskIds,
			options.readCommand,
		),
		observeForbinWorktree(repositoryRoot, options.readCommand),
		listRuns(repositoryRoot),
	]);
	if (!listed.valid)
		throw new Error(
			`Run inventory refused comparison: ${listed.issues.map((entry) => entry.code).join(", ")}.`,
		);
	const inventory = listed.value;
	if (resolve(worktree.repositoryRoot) !== resolve(repositoryRoot))
		throw new Error(
			"Git observation does not belong to the requested repository.",
		);
	if (
		inventory.unexpectedEntries.length > 0 ||
		inventory.runs.some((run) => run.integrity !== "valid")
	)
		throw new Error(
			"Comparison requires a complete valid run inventory with no unexpected entries.",
		);
	if (
		inventory.repositoryIdentityDigest !==
		comparison.identity.repositoryIdentityDigest
	)
		throw new Error(
			"Repository identity changed or does not match the envelope.",
		);

	let inspection: ForbinProductionLedgerInspection | null = null;
	let graph: ForbinExecutionGraph;
	let runtimeEvidence: Record<string, unknown>;
	const summary = inventory.runs.find((run) => run.runId === request.runId);
	if (request.kind === "fresh") {
		if (summary)
			throw new Error("A fresh comparison requires an unused run ID.");
		if (comparison.identity.generation !== 1)
			throw new Error("A fresh comparison generation must be 1.");
		graph = compileForbinExecutionGraph({
			mode: "fresh",
			requestedTaskIds: request.requestedTaskIds,
			observation: backlog,
		});
		runtimeEvidence = {
			version: FORBIN_SHADOW_INTEGRATION_VERSION,
			kind: "fresh-unstarted",
			runId: request.runId,
			generation: 1,
			runIdAvailable: true,
			inventoryDigest: inventory.inventoryDigest,
			graphDigest: graph.evidenceDigest,
			authorityPresent: false,
			sessionPresent: false,
		};
	} else {
		if (
			!summary ||
			summary.integrity !== "valid" ||
			summary.receipt === null ||
			summary.disposition?.kind === "terminal"
		)
			throw new Error(
				"Named-resume comparison requires one exact valid nonterminal journal.",
			);
		const inspected = await inspectRun(repositoryRoot, request.runId);
		if (!inspected.valid)
			throw new Error(
				`Run inspection refused comparison: ${inspected.issues.map((entry) => entry.code).join(", ")}.`,
			);
		inspection = inspected.value;
		if (
			inspection.receipt.journalDigest !== summary.receipt.journalDigest ||
			inspection.repositoryIdentityDigest !== inventory.repositoryIdentityDigest
		)
			throw new Error(
				"Named-resume journal identity changed during observation.",
			);
		const state = inspection.replay.state;
		if (
			canonicalForbinShadowComparisonJson(state.requestedTaskIds) !==
				canonicalForbinShadowComparisonJson(request.requestedTaskIds) ||
			canonicalForbinShadowComparisonJson(state.modes) !==
				canonicalForbinShadowComparisonJson(request.modes) ||
			state.generation !== comparison.identity.generation
		)
			throw new Error(
				"Named-resume roots, modes, or generation do not match the journal.",
			);
		graph = compileForbinExecutionGraph({
			mode: "resume",
			requestedTaskIds: request.requestedTaskIds,
			observation: backlog,
			previousRecords: buildForbinExecutionRecords(
				state,
				backlog,
				inspection.events,
			),
		});
		runtimeEvidence = {
			version: FORBIN_SHADOW_INTEGRATION_VERSION,
			kind: "named-resume-replay",
			runId: request.runId,
			generation: state.generation,
			inventoryDigest: inventory.inventoryDigest,
			journalDigest: inspection.receipt.journalDigest,
			stateDigest: inspection.replay.stateDigest,
			nextEffectsDigest: forbinProductionRunDigest(
				summarizeEffects(inspection.replay.nextEffects),
			),
			graphDigest: graph.evidenceDigest,
		};
	}

	const platform = options.platform ?? process.platform;
	const compatibilityEvidence = {
		version: FORBIN_SHADOW_INTEGRATION_VERSION,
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
		observedAt: comparison.observations.observedAt,
		backlogDigest: backlog.evidenceDigest,
		gitDigest: worktree.evidenceDigest,
		runtimeDigest: forbinShadowComparisonDigest(runtimeEvidence),
		compatibilityDigest: forbinShadowComparisonDigest(compatibilityEvidence),
	};
	const observationDigest = forbinShadowComparisonDigest(observationBody);
	const actualObservations = { ...observationBody, observationDigest };
	const snapshotBody = {
		repositoryIdentityDigest: inventory.repositoryIdentityDigest,
		ownerRequestDigest: request.requestDigest,
		observations: actualObservations,
		inventoryDigest: inventory.inventoryDigest,
		graphDigest: graph.evidenceDigest,
		runtimeEvidence,
		compatibilityEvidence,
	};
	return {
		comparisonInput: comparison,
		backlog,
		worktree,
		graph,
		inventory,
		inspection,
		runtimeEvidence,
		compatibilityEvidence,
		observations: actualObservations,
		snapshotDigest: forbinShadowComparisonDigest(snapshotBody),
	};
}

export function buildForbinShadowExecutableProposal(
	snapshot: ForbinShadowSnapshot,
): ForbinShadowExecutableProposal {
	const comparison = snapshot.comparisonInput;
	const compatible =
		snapshot.compatibilityEvidence.productionOwnershipSupported === true;
	const base = {
		source: "executable-controller" as const,
		ownerRequestDigest: comparison.ownerRequest.requestDigest,
		observationDigest: comparison.observations.observationDigest,
	};
	if (!compatible) {
		const issueBody = {
			code: "executable.platform-unsupported",
			message:
				"The executable production controller ownership boundary is unsupported on this platform.",
		};
		const body = {
			...base,
			status: "unsupported" as const,
			decisions: [] as [],
			issues: [
				{
					...issueBody,
					evidenceDigest: forbinShadowComparisonDigest({
						...issueBody,
						compatibility: snapshot.compatibilityEvidence,
					}),
				},
			],
		};
		return {
			...body,
			proposalDigest: forbinShadowComparisonDigest(body),
		};
	}
	const decisions = FORBIN_SHADOW_DECISION_DOMAINS.map((domain) =>
		projectDecision(domain, snapshot),
	);
	const body = {
		...base,
		status: "proposal" as const,
		decisions,
		issues: [] as [],
	};
	return { ...body, proposalDigest: forbinShadowComparisonDigest(body) };
}

function projectDecision(
	domain: ForbinShadowDecisionDomain,
	snapshot: ForbinShadowSnapshot,
): ForbinShadowDecision {
	const request = snapshot.comparisonInput.ownerRequest;
	const state = snapshot.inspection?.replay.state ?? null;
	const effects = summarizeEffects(
		snapshot.inspection?.replay.nextEffects ?? [],
	);
	const shared = {
		requestKind: request.kind,
		runId: request.runId,
		generation: snapshot.comparisonInput.identity.generation,
		graphDigest: snapshot.graph.evidenceDigest,
		runtimeDigest: forbinShadowComparisonDigest(snapshot.runtimeEvidence),
	};
	const projection = domainProjection(
		domain,
		snapshot.graph,
		state,
		effects,
		request,
	);
	const evidence = { ...shared, domain, projection };
	return {
		domain,
		action: projection.action,
		subjects: [...new Set(projection.subjects)].sort(),
		evidenceDigest: forbinShadowComparisonDigest(evidence),
	};
}

function domainProjection(
	domain: ForbinShadowDecisionDomain,
	graph: ForbinExecutionGraph,
	state: ForbinProductionRunState | null,
	effects: ReturnType<typeof summarizeEffects>,
	request: ForbinShadowComparisonInput["ownerRequest"],
): { action: string; subjects: string[]; evidence: unknown } {
	const active = state?.activeTaskId ? [state.activeTaskId] : [];
	switch (domain) {
		case "ordered-roots":
			return {
				action: "preserve-request-order",
				subjects: request.requestedTaskIds,
				evidence: {
					requestedTaskIds: request.requestedTaskIds,
					executionOrder: graph.executionOrder,
				},
			};
		case "dependencies":
			return {
				action: "apply-current-dependency-graph",
				subjects: graph.nodes.flatMap((node) => [
					node.taskId,
					...node.dependsOn,
				]),
				evidence: {
					nodes: graph.nodes.map((node) => ({
						taskId: node.taskId,
						dependsOn: node.dependsOn,
					})),
					externalPrerequisites: graph.externalPrerequisites,
					readyTaskIds: graph.readyTaskIds,
				},
			};
		case "skips":
			return {
				action: "propagate-current-skips",
				subjects: graph.skips.flatMap((skip) => [
					skip.taskId,
					skip.blockedByTaskId,
				]),
				evidence: { skips: graph.skips, preserved: graph.preservedRecords },
			};
		case "parent-fan-in": {
			const parents = graph.nodes.filter(
				(node) => node.kind === "parent-fan-in" || node.parentTaskId !== null,
			);
			return {
				action: "wait-for-current-child-fan-in",
				subjects: parents.map((node) => node.taskId),
				evidence: parents,
			};
		}
		case "splitting":
			return {
				action: `apply-split-mode-${request.modes.splitMode}`,
				subjects: active,
				evidence: {
					mode: request.modes.splitMode,
					splitSaga: state?.splitSaga ?? null,
					stage: state?.stage ?? "fresh-unstarted",
					effects,
				},
			};
		case "review":
			return {
				action: `apply-review-mode-${request.modes.reviewMode}`,
				subjects: active,
				evidence: {
					mode: request.modes.reviewMode,
					review: state?.review ?? null,
					stage: state?.stage ?? "fresh-unstarted",
					effects,
				},
			};
		case "remediation":
			return {
				action: `apply-repair-mode-${request.modes.repairMode}`,
				subjects: active,
				evidence: {
					mode: request.modes.repairMode,
					remediation: state?.remediation ?? null,
					stage: state?.stage ?? "fresh-unstarted",
					effects,
				},
			};
		case "documentation":
			return {
				action: "evaluate-bounded-documentation-drift",
				subjects: active,
				evidence: {
					documentation: state?.documentation ?? null,
					stage: state?.stage ?? "fresh-unstarted",
					effects,
				},
			};
		case "finalization":
			return {
				action: "verify-authoritative-finalization",
				subjects: active,
				evidence: {
					finalization: state?.finalization ?? null,
					terminal: state?.terminal ?? null,
					stage: state?.stage ?? "fresh-unstarted",
					effects,
				},
			};
		case "pauses":
			return {
				action:
					state?.gate === "running"
						? "pause-only-on-typed-boundary"
						: `preserve-${state?.gate ?? "fresh-unstarted"}`,
				subjects: active,
				evidence: {
					gate: state?.gate ?? "fresh-unstarted",
					pause: state?.pause ?? null,
					awaiting: state?.awaiting ?? null,
					expectedRecovery: state?.expectedRecovery ?? null,
				},
			};
		case "retries":
			return {
				action: "apply-bounded-recovery-policy",
				subjects: active,
				evidence: {
					retryCounters: state?.retryCounters ?? {},
					noProgressCounts: state?.noProgressCounts ?? {},
					unresolvedEffectIds: state?.unresolvedEffectIds ?? [],
					expectedRecovery: state?.expectedRecovery ?? null,
				},
			};
		case "cleanup":
			return {
				action:
					(state?.pendingCleanup.length ?? 0) > 0
						? "complete-pending-private-cleanup"
						: "no-pending-private-cleanup",
				subjects: active,
				evidence: {
					pendingCleanup: state?.pendingCleanup ?? [],
					awaiting: state?.awaiting ?? null,
					effects,
				},
			};
	}
}

function summarizeEffects(effects: ForbinProductionEffect[]) {
	return effects.map((effect) => ({
		effectId: effect.effectId,
		taskId: effect.taskId,
		kind: effect.kind,
		purpose: effect.purpose,
		payloadDigest: effect.payloadDigest,
		writeCapable: effect.writeCapable,
	}));
}

function integrationFailure(
	issues: ForbinShadowComparisonIssue[],
	comparison: ForbinShadowComparisonResult | null = null,
): ForbinShadowIntegrationResult {
	const body = {
		version:
			FORBIN_SHADOW_INTEGRATION_VERSION as typeof FORBIN_SHADOW_INTEGRATION_VERSION,
		valid: false as const,
		status: "refused" as const,
		classification: null,
		identity: null,
		freshness: null,
		executableProposal: null,
		comparison,
		authority: AUTHORITY,
		limitations: LIMITATIONS,
		issues,
	};
	return { ...body, evidenceDigest: forbinShadowComparisonDigest(body) };
}

function issue(
	code: string,
	path: string,
	message: string,
): ForbinShadowComparisonIssue {
	return { code, path, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
