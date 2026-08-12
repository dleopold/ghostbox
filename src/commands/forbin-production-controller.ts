import { lstat, readFile, realpath } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { FORBIN_REMEDIATION_POLICY } from "../features/forbin-policy.js";
import {
	type ForbinBacklogObservation,
	type ForbinBacklogTaskEvidence,
	type ForbinExecutionGraph,
	type ForbinMutationFootprint,
	type ForbinReadCommand,
	type ForbinWorktreeObservation,
	buildForbinExecutionRecords,
	compileForbinExecutionGraph,
	evaluateForbinRelevantOverlap,
	observeForbinBacklog,
	observeForbinWorktree,
} from "./forbin-execution-graph.js";
import { validateForbinManifest } from "./forbin-manifest.js";
import {
	cleanupForbinMaterializationBundleReceiptInput,
	evaluateForbinMaterializationBundleReceiptInput,
	prepareForbinMaterializationBundle,
} from "./forbin-materialization-bundle.js";
import { buildForbinMaterializationVerificationEvidence } from "./forbin-materialization-verification.js";
import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionCleanupAcknowledgement,
	type ForbinProductionDocumentationOutput,
	type ForbinProductionDocumentationVerification,
	type ForbinProductionEffect,
	type ForbinProductionFinalizationEvidence,
	type ForbinProductionFinalizationTaskSnapshot,
	type ForbinProductionFinalizationVerification,
	type ForbinProductionObservation,
	type ForbinProductionObservationOutcome,
	type ForbinProductionObservationResultCode,
	type ForbinProductionOwnerDecision,
	type ForbinProductionRecoveryRecord,
	type ForbinProductionRunEvent,
	type ForbinProductionRunModes,
	type ForbinProductionRunRelationship,
	type ForbinProductionRunResumedEvent,
	type ForbinProductionRunStartedEvent,
	type ForbinProductionRunState,
	type ForbinProductionWorkerResult,
	bindForbinProductionCanonicalHandoff,
	bindForbinProductionFinalizationEvidence,
	bindForbinProductionRemediationGeneration,
	bindForbinProductionSplitLifecycle,
	bindForbinProductionWorkerMonitorPolicy,
	canonicalForbinProductionRunJson,
	forbinProductionEventDigest,
	forbinProductionFileBytesDigest,
	forbinProductionRunDigest,
	replayForbinProductionRun,
} from "./forbin-production-run-protocol.js";
import {
	cleanupForbinRemediationBundleReceiptInput,
	evaluateForbinRemediationBundleReceiptInput,
	prepareForbinRemediationBundle,
} from "./forbin-remediation-bundle.js";
import { evaluateForbinRemediation } from "./forbin-remediation.js";
import {
	type ForbinProductionLedgerInspection,
	type ForbinProductionLedgerReceipt,
	type ForbinProductionRepositoryOwnership,
	acquireForbinProductionRepositoryOwnership,
	appendForbinProductionRunEvent,
	inspectForbinProductionRun,
	listForbinProductionRuns,
} from "./forbin-run-store.js";
import { evaluateForbinSplitLifecycle } from "./forbin-split-lifecycle.js";
import type {
	OpencodeProductionHostResult,
	OpencodeProductionReconciliation,
	OpencodeProductionWorkerHost,
} from "./opencode-production-worker-host.js";

export const FORBIN_PRODUCTION_CONTROLLER_VERSION = 1;

export interface ForbinProductionControllerAuthorization {
	authorizationDigest: string;
	materialGenerationDigest: string;
}

export interface ForbinProductionFreshControllerInput
	extends ForbinProductionControllerAuthorization {
	kind: "fresh";
	runId: string;
	requestedTaskIds: string[];
	modes: ForbinProductionRunModes;
	parentSessionId: string;
	runRelationships?: ForbinProductionRunRelationship[];
}

export interface ForbinProductionResumeControllerInput
	extends ForbinProductionControllerAuthorization {
	kind: "named-resume";
	runId: string;
	parentSessionId: string;
}

export type ForbinProductionControllerInput =
	| ForbinProductionFreshControllerInput
	| ForbinProductionResumeControllerInput;

export interface ForbinProductionEffectExecution {
	observation: ForbinProductionObservation;
	workerResult?: ForbinProductionWorkerResult;
	cleanupRereadDigest?: string;
}

export interface ForbinProductionEffectContext {
	repositoryRoot: string;
	state: ForbinProductionRunState;
	backlog: ForbinBacklogObservation | null;
	graph: ForbinExecutionGraph | null;
	worktree: ForbinWorktreeObservation | null;
}

export type ForbinProductionPhaseAdapter = (
	effect: ForbinProductionEffect,
	context: ForbinProductionEffectContext,
) => Promise<ForbinProductionEffectExecution>;

export interface ForbinProductionControllerHooks {
	afterIntent?: (effect: ForbinProductionEffect) => Promise<void>;
	afterEffect?: (execution: ForbinProductionEffectExecution) => Promise<void>;
	afterObservation?: (
		observation: ForbinProductionObservation,
	) => Promise<void>;
	beforeCleanupAcknowledgement?: (
		acknowledgement: ForbinProductionCleanupAcknowledgement,
	) => Promise<void>;
	afterRecoveryDisposition?: (
		recovery: ForbinProductionRecoveryRecord,
	) => Promise<void>;
}

export interface ForbinProductionControllerOptions {
	repositoryRoot: string;
	createHost(role: string): OpencodeProductionWorkerHost;
	buildCanonicalHandoff(
		effect: ForbinProductionEffect,
		context: ForbinProductionEffectContext,
	): Promise<unknown> | unknown;
	readCommand?: ForbinReadCommand;
	readDocumentationOutput?: (
		output: ForbinProductionDocumentationOutput,
		repositoryRoot: string,
	) => Promise<Buffer | string>;
	/** Internal/test override for private remediation bundle custody. */
	bundleStoreRoot?: string;
	phaseAdapters?: Partial<
		Record<ForbinProductionEffect["kind"], ForbinProductionPhaseAdapter>
	>;
	hooks?: ForbinProductionControllerHooks;
	nextOwnerDecision?: (
		state: ForbinProductionRunState,
	) => Promise<ForbinProductionOwnerDecision | null>;
	signal?: AbortSignal;
	/** Internal/test clock and monitor overrides; public execution uses defaults. */
	now?: () => number;
	sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
	workerMonitor?: Partial<{
		admissionTimeoutMs: number;
		executionTimeoutMs: number;
		pollIntervalMs: number;
		maxSamples: number;
	}>;
}

export type ForbinProductionControllerResult =
	| {
			version: typeof FORBIN_PRODUCTION_CONTROLLER_VERSION;
			status: "done" | "blocked" | "failed" | "unsafe" | "aborted";
			runId: string;
			state: ForbinProductionRunState;
			issues: [];
	  }
	| {
			version: typeof FORBIN_PRODUCTION_CONTROLLER_VERSION;
			status: "owner-paused" | "recovery-paused" | "unresolved";
			runId: string;
			state: ForbinProductionRunState;
			issues: [];
	  }
	| {
			version: typeof FORBIN_PRODUCTION_CONTROLLER_VERSION;
			status: "blocked" | "failed";
			runId: string;
			state: ForbinProductionRunState | null;
			issues: Array<{ code: string; message: string }>;
	  };

export interface ForbinProductionShadowEvidence {
	version: typeof FORBIN_PRODUCTION_CONTROLLER_VERSION;
	kind: "forbin-production-shadow-evidence";
	status: "proposal" | "blocked" | "unsupported";
	comparison: "not-performed";
	repositoryIdentityDigest: string;
	inventoryDigest: string;
	runId: string;
	journalDigest: string;
	generation: number;
	stateDigest: string;
	gate: ForbinProductionRunState["gate"];
	stage: ForbinProductionRunState["stage"];
	cursor: ForbinProductionRunState["cursor"];
	proposedEffects: Array<{
		effectId: string;
		kind: ForbinProductionEffect["kind"];
		payloadDigest: string;
		writeCapable: boolean;
	}>;
	authority: {
		authoritative: false;
		ownershipAcquired: false;
		authorizationConsumed: false;
		workersDispatched: false;
		journalWrites: false;
		backlogWrites: false;
		gitWrites: false;
	};
	evidenceDigest: string;
}

export type ForbinProductionShadowResult =
	| {
			version: typeof FORBIN_PRODUCTION_CONTROLLER_VERSION;
			valid: true;
			value: ForbinProductionShadowEvidence;
			issues: [];
	  }
	| {
			version: typeof FORBIN_PRODUCTION_CONTROLLER_VERSION;
			valid: false;
			value: null;
			issues: Array<{ code: string; message: string }>;
	  };

/**
 * Pure read-only shadow boundary over one existing journal. It deliberately
 * does not instantiate the mutable controller or compare prompt authority.
 */
export async function evaluateForbinProductionControllerShadow(
	repositoryRoot: string,
	runId: string,
): Promise<ForbinProductionShadowResult> {
	const inventory = await listForbinProductionRuns(repositoryRoot);
	if (!inventory.valid)
		return shadowFailure(
			inventory.issues.map((issue) => ({
				code: issue.code,
				message: issue.message,
			})),
		);
	const summary = inventory.value.runs.find((run) => run.runId === runId);
	if (!summary || summary.integrity !== "valid" || summary.receipt === null)
		return shadowFailure([
			{
				code: summary ? "shadow.journal-corrupt" : "shadow.journal-missing",
				message: summary
					? "Shadow evaluation requires one valid production journal."
					: "The requested production journal does not exist.",
			},
		]);
	const inspection = await inspectForbinProductionRun(repositoryRoot, runId);
	if (!inspection.valid)
		return shadowFailure(
			inspection.issues.map((issue) => ({
				code: issue.code,
				message: issue.message,
			})),
		);
	if (inspection.value.receipt.journalDigest !== summary.receipt.journalDigest)
		return shadowFailure([
			{
				code: "shadow.inventory-stale",
				message: "The journal changed after the shadow inventory observation.",
			},
		]);
	const replay = inspection.value.replay;
	const proposedEffects = replay.nextEffects.map((effect) => ({
		effectId: effect.effectId,
		kind: effect.kind,
		payloadDigest: effect.payloadDigest,
		writeCapable: effect.writeCapable,
	}));
	const status = replay.state.terminal
		? ("blocked" as const)
		: replay.state.gate !== "running"
			? ("blocked" as const)
			: proposedEffects.length === 1
				? ("proposal" as const)
				: ("unsupported" as const);
	const body = {
		version:
			FORBIN_PRODUCTION_CONTROLLER_VERSION as typeof FORBIN_PRODUCTION_CONTROLLER_VERSION,
		kind: "forbin-production-shadow-evidence" as const,
		status,
		comparison: "not-performed" as const,
		repositoryIdentityDigest: inventory.value.repositoryIdentityDigest,
		inventoryDigest: inventory.value.inventoryDigest,
		runId,
		journalDigest: inspection.value.receipt.journalDigest,
		generation: replay.state.generation,
		stateDigest: forbinProductionRunDigest(replay.state),
		gate: replay.state.gate,
		stage: replay.state.stage,
		cursor: replay.state.cursor,
		proposedEffects,
		authority: {
			authoritative: false as const,
			ownershipAcquired: false as const,
			authorizationConsumed: false as const,
			workersDispatched: false as const,
			journalWrites: false as const,
			backlogWrites: false as const,
			gitWrites: false as const,
		},
	};
	return {
		version: FORBIN_PRODUCTION_CONTROLLER_VERSION,
		valid: true,
		value: {
			...body,
			evidenceDigest: forbinProductionRunDigest(body),
		},
		issues: [],
	};
}

function shadowFailure(
	issues: Array<{ code: string; message: string }>,
): ForbinProductionShadowResult {
	return {
		version: FORBIN_PRODUCTION_CONTROLLER_VERSION,
		valid: false,
		value: null,
		issues,
	};
}

const TASK_ID = /^TASK-[1-9]\d*(?:\.[1-9]\d*)*$/;
const RUN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const DIGEST = /^[a-f0-9]{64}$/;
const DEFAULT_WORKER_MONITOR = {
	admissionTimeoutMs: 30_000,
	executionTimeoutMs: 30 * 60_000,
	pollIntervalMs: 5_000,
	maxSamples: 384,
} as const;
const REPOSITORY_MUTATION_KINDS = new Set<ForbinProductionEffect["kind"]>([
	"worker.dispatch",
	"bundle.prepare-materialization",
	"bundle.prepare-remediation",
	"bundle.evaluate-remediation",
	"worker.document",
]);
const LATER_PHASE_KINDS = new Set<ForbinProductionEffect["kind"]>([
	"worker.review",
	"bundle.prepare-remediation",
	"bundle.evaluate-remediation",
	"worker.document",
	"finalization.observe-authority",
	"bundle.cleanup",
]);

/** Internal, foreground-only production-v2 controller. It exposes no CLI. */
export class ForbinProductionController {
	readonly #options: ForbinProductionControllerOptions;
	readonly #hosts = new Map<string, OpencodeProductionWorkerHost>();
	readonly #handoffs = new Map<string, unknown>();
	#ownership: ForbinProductionRepositoryOwnership | null = null;
	#inspection: ForbinProductionLedgerInspection | null = null;
	#backlog: ForbinBacklogObservation | null = null;
	#graph: ForbinExecutionGraph | null = null;
	#worktree: ForbinWorktreeObservation | null = null;

	constructor(options: ForbinProductionControllerOptions) {
		this.#options = options;
	}

	async run(
		input: ForbinProductionControllerInput,
	): Promise<ForbinProductionControllerResult> {
		const invalidInput = validateInput(input);
		if (invalidInput) return failure(input.runId, "blocked", invalidInput);
		if (this.#options.signal?.aborted) {
			return failure(input.runId, "blocked", [
				{
					code: "controller.cancelled-before-ownership",
					message: "The foreground invocation was cancelled before ownership.",
				},
			]);
		}
		const acquired = await acquireForbinProductionRepositoryOwnership(
			this.#options.repositoryRoot,
		);
		if (!acquired.valid) {
			return failure(
				input.runId,
				"blocked",
				acquired.issues.map((issue) => ({
					code: issue.code,
					message: issue.message,
				})),
			);
		}
		this.#ownership = acquired.value;
		try {
			const entered =
				input.kind === "fresh"
					? await this.#startFresh(input)
					: await this.#resumeNamed(input);
			if (!entered.valid) return entered.result;
			return await this.#drive();
		} finally {
			await this.#ownership.release();
			this.#ownership = null;
		}
	}

	async #startFresh(
		input: ForbinProductionFreshControllerInput,
	): Promise<
		{ valid: true } | { valid: false; result: ForbinProductionControllerResult }
	> {
		if (
			this.#ownership?.repositoryIdentityDigest === undefined ||
			!this.#ownership.isActive()
		) {
			return {
				valid: false,
				result: failure(input.runId, "blocked", [
					{
						code: "controller.ownership-lost",
						message: "Repository ownership was lost before run creation.",
					},
				]),
			};
		}
		if (input.runRelationships && input.runRelationships.length > 0) {
			const inventory = await listForbinProductionRuns(
				this.#options.repositoryRoot,
			);
			if (
				!inventory.valid ||
				inventory.value.unexpectedEntries.length > 0 ||
				inventory.value.runs.some((run) => run.integrity !== "valid") ||
				input.runRelationships.some((relationship) => {
					const target = inventory.valid
						? inventory.value.runs.find(
								(run) => run.runId === relationship.runId,
							)
						: null;
					return (
						!target ||
						target.receipt?.journalDigest !== relationship.journalDigest
					);
				})
			) {
				return {
					valid: false,
					result: failure(input.runId, "blocked", [
						{
							code: "controller.run-relationship-stale",
							message:
								"Fresh run relationships require a complete valid inventory and exact current target journal digests.",
						},
					]),
				};
			}
		}
		const payload: ForbinProductionRunStartedEvent["payload"] = {
			requestedTaskIds: [...input.requestedTaskIds],
			modes: { ...input.modes },
			repositoryIdentityDigest: this.#ownership.repositoryIdentityDigest,
			parentSessionId: input.parentSessionId,
			authorizationDigest: input.authorizationDigest,
			materialGenerationDigest: input.materialGenerationDigest,
			...(input.runRelationships && input.runRelationships.length > 0
				? { runRelationships: structuredClone(input.runRelationships) }
				: {}),
		};
		const event: ForbinProductionRunStartedEvent = {
			version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
			type: "run.started",
			sequence: 1,
			eventId: `${input.runId}:event:1`,
			previousDigest: null,
			runId: input.runId,
			generation: 1,
			taskId: null,
			role: "controller",
			purpose: "compile-run",
			effectId: null,
			payloadDigest: forbinProductionRunDigest(payload),
			payload,
		};
		return this.#appendEntry(event, null);
	}

	async #resumeNamed(
		input: ForbinProductionResumeControllerInput,
	): Promise<
		{ valid: true } | { valid: false; result: ForbinProductionControllerResult }
	> {
		const inspected = await inspectForbinProductionRun(
			this.#options.repositoryRoot,
			input.runId,
		);
		if (!inspected.valid) {
			return {
				valid: false,
				result: failure(
					input.runId,
					"blocked",
					inspected.issues.map((issue) => ({
						code: issue.code,
						message: issue.message,
					})),
				),
			};
		}
		if (
			this.#ownership?.repositoryIdentityDigest !==
				inspected.value.repositoryIdentityDigest ||
			inspected.value.replay.state.terminal !== null
		) {
			return {
				valid: false,
				result: failure(input.runId, "blocked", [
					{
						code: "resume.run-ineligible",
						message:
							"Named resume requires one non-terminal journal owned by this repository.",
					},
				]),
			};
		}
		const state = inspected.value.replay.state;
		const backlog = await observeForbinBacklog(
			this.#options.repositoryRoot,
			state.requestedTaskIds,
			this.#options.readCommand,
		);
		const worktree = await observeForbinWorktree(
			this.#options.repositoryRoot,
			this.#options.readCommand,
		);
		const graph = compileForbinExecutionGraph({
			mode: "resume",
			requestedTaskIds: state.requestedTaskIds,
			observation: backlog,
			previousRecords: buildForbinExecutionRecords(
				state,
				backlog,
				inspected.value.events,
			),
		});
		const payload: ForbinProductionRunResumedEvent["payload"] = {
			resumeKind: "named",
			requestedTaskIds: [...state.requestedTaskIds],
			modes: { ...state.modes },
			parentSessionId: input.parentSessionId,
			authorizationDigest: input.authorizationDigest,
			materialGenerationDigest: input.materialGenerationDigest,
			pendingStructureDigest: graph.evidenceDigest,
			correctionTaskId: null,
			resumeEnvelopeDigest: null,
		};
		const event = eventBase(
			state,
			"run.resumed",
			null,
			"owner",
			"resume-run",
			null,
			forbinProductionRunDigest(payload),
			{
				generation: state.generation + 1,
			},
		) as ForbinProductionRunResumedEvent;
		event.payload = payload;
		this.#inspection = inspected.value;
		this.#backlog = backlog;
		this.#graph = graph;
		this.#worktree = worktree;
		return this.#appendEntry(event, inspected.value.receipt);
	}

	async #appendEntry(
		event: ForbinProductionRunEvent,
		expected: ForbinProductionLedgerReceipt | null,
	): Promise<
		{ valid: true } | { valid: false; result: ForbinProductionControllerResult }
	> {
		const appended = await appendForbinProductionRunEvent(
			this.#options.repositoryRoot,
			event,
			expected,
			this.#ownership as ForbinProductionRepositoryOwnership,
		);
		if (!appended.valid) {
			return {
				valid: false,
				result: failure(
					event.runId,
					appended.issues.some((issue) => issue.disposition === "terminal")
						? "failed"
						: "blocked",
					appended.issues.map((issue) => ({
						code: issue.code,
						message: issue.message,
					})),
				),
			};
		}
		this.#inspection = appended.value;
		return { valid: true };
	}

	async #drive(): Promise<ForbinProductionControllerResult> {
		for (;;) {
			const replay = this.#replay();
			if (!replay.valid) {
				return failure(
					this.#inspection?.runId ?? "unknown",
					"failed",
					replay.issues,
				);
			}
			const state = replay.state;
			if (state.terminal) {
				return {
					version: FORBIN_PRODUCTION_CONTROLLER_VERSION,
					status: state.terminal.outcome,
					runId: state.runId,
					state,
					issues: [],
				};
			}
			if (state.awaiting === "recovery-disposition" && state.expectedRecovery) {
				if (!(await this.#appendRecoveryDisposition(state)))
					return this.#appendFailure(state.runId);
				continue;
			}
			if (state.awaiting === "cleanup-acknowledgement") {
				const cleanup = [...state.effects]
					.reverse()
					.find(
						(entry) =>
							entry.effect.kind === "bundle.cleanup" &&
							entry.observation?.outcome === "cleanup-removed",
					);
				if (
					!cleanup?.observation ||
					!(await this.#acknowledgeCleanup(
						state,
						cleanup.observation.evidenceDigest,
					))
				) {
					return failure(
						state.runId,
						"blocked",
						[
							{
								code: "cleanup.acknowledgement-evidence-missing",
								message:
									"Cleanup acknowledgement requires exact durable reread evidence.",
							},
						],
						state,
					);
				}
				continue;
			}
			if (state.awaiting === "termination") {
				const pending = state.pendingTerminal as NonNullable<
					typeof state.pendingTerminal
				>;
				const event = eventBase(
					state,
					"run.terminated",
					state.activeTaskId,
					"controller",
					"terminate-run",
					null,
					forbinProductionRunDigest(pending),
				) as Extract<ForbinProductionRunEvent, { type: "run.terminated" }>;
				event.outcome = pending.outcome;
				event.reasonDigest = pending.reasonDigest;
				if (!(await this.#append(event)))
					return this.#appendFailure(state.runId);
				continue;
			}
			const cancellationDecision = this.#cancellationDecision(state);
			if (cancellationDecision) {
				if (!(await this.#appendOwnerDecision(state, cancellationDecision)))
					return this.#appendFailure(state.runId);
				continue;
			}
			const ownerDecision = await this.#options.nextOwnerDecision?.(state);
			if (ownerDecision) {
				if (!(await this.#appendOwnerDecision(state, ownerDecision)))
					return this.#appendFailure(state.runId);
				continue;
			}
			if (state.gate !== "running") {
				return {
					version: FORBIN_PRODUCTION_CONTROLLER_VERSION,
					status: state.gate,
					runId: state.runId,
					state,
					issues: [],
				};
			}
			if (state.awaiting !== null) {
				return failure(
					state.runId,
					"blocked",
					[
						{
							code: "controller.unhandled-awaiting-state",
							message: `Controller cannot autonomously satisfy ${state.awaiting}.`,
						},
					],
					state,
				);
			}
			const derived = replay.nextEffects;
			if (derived.length !== 1) {
				return failure(
					state.runId,
					"failed",
					[
						{
							code: "controller.effect-cardinality",
							message:
								"A running controller requires exactly one reducer-derived effect.",
						},
					],
					state,
				);
			}
			let effect = derived[0] as ForbinProductionEffect;
			if (effect.kind === "helper.evaluate-split") {
				try {
					effect = bindForbinProductionSplitLifecycle(
						effect,
						await this.#buildSplitLifecycleInput(state),
					);
				} catch (error) {
					return failure(
						state.runId,
						"blocked",
						[
							{
								code: "split.lifecycle-assembly-failed",
								message:
									error instanceof Error
										? error.message
										: "unknown split error",
							},
						],
						state,
					);
				}
			}
			if (effect.kind === "bundle.prepare-remediation") {
				try {
					const generation = await this.#buildRemediationGeneration(
						effect,
						state,
					);
					effect = bindForbinProductionRemediationGeneration(
						effect,
						generation.input,
						generation.custody,
					);
				} catch (error) {
					return failure(
						state.runId,
						"blocked",
						[
							{
								code: "remediation.generation-assembly-failed",
								message:
									error instanceof Error
										? error.message
										: "unknown remediation generation error",
							},
						],
						state,
					);
				}
			}
			if (
				effect.kind === "finalization.observe-authority" &&
				effect.payload.finalizationPhase === "pre-dispatch"
			) {
				try {
					effect = bindForbinProductionFinalizationEvidence(
						effect,
						await this.#buildFinalizationEvidence(effect, state),
					);
				} catch (error) {
					return failure(
						state.runId,
						"blocked",
						[
							{
								code: "finalization.authority-assembly-failed",
								message:
									error instanceof Error
										? error.message
										: "unknown finalization authority error",
							},
						],
						state,
					);
				}
			}
			if (effect.kind === "worker.dispatch") {
				const handoff =
					this.#roleWorkerHandoff(effect, state) ??
					(await this.#options.buildCanonicalHandoff(
						effect,
						this.#context(state),
					));
				effect = bindForbinProductionCanonicalHandoff(effect, handoff);
				const monitor = {
					...DEFAULT_WORKER_MONITOR,
					...this.#options.workerMonitor,
				};
				const startedAtMs = this.#now();
				effect = bindForbinProductionWorkerMonitorPolicy(effect, {
					startedAtMs,
					admissionDeadlineMs: startedAtMs + monitor.admissionTimeoutMs,
					executionDeadlineMs: startedAtMs + monitor.executionTimeoutMs,
					pollIntervalMs: monitor.pollIntervalMs,
					maxSamples: monitor.maxSamples,
				});
				this.#handoffs.set(effect.effectId, handoff);
			}
			const intent = effectIntent(state, effect);
			if (!(await this.#append(intent)))
				return this.#appendFailure(state.runId);
			await this.#options.hooks?.afterIntent?.(effect);
			const current = this.#validState();
			const rawExecution =
				effect.writeCapable &&
				!["bundle.prepare-remediation", "bundle.cleanup"].includes(effect.kind)
					? await this.#preflightAndExecute(effect, current)
					: await this.#execute(effect, current);
			const execution: ForbinProductionEffectExecution =
				effect.kind === "bundle.cleanup" &&
				rawExecution.observation.outcome === "cleanup-removed" &&
				DIGEST.test(rawExecution.cleanupRereadDigest ?? "")
					? {
							...rawExecution,
							observation: {
								...rawExecution.observation,
								evidenceDigest: rawExecution.cleanupRereadDigest as string,
							},
						}
					: effect.kind === "bundle.cleanup" &&
							rawExecution.observation.outcome === "cleanup-removed"
						? {
								observation: {
									...rawExecution.observation,
									outcome: "indeterminate" as const,
									resultCode: "none" as const,
									evidenceDigest: forbinProductionRunDigest({
										code: "cleanup-reread-missing",
										receiptDigest: effect.payload.receiptDigest,
									}),
									resultDigest: forbinProductionRunDigest({
										code: "cleanup-outcome-indeterminate",
										receiptDigest: effect.payload.receiptDigest,
									}),
									writeBoundary: "unknown" as const,
									writesObserved: true,
								},
							}
						: rawExecution;
			await this.#options.hooks?.afterEffect?.(execution);
			const observationEvent = observedEvent(current, execution.observation);
			if (!(await this.#append(observationEvent)))
				return this.#appendFailure(state.runId);
			await this.#options.hooks?.afterObservation?.(execution.observation);
			if (execution.workerResult) {
				const workerState = this.#validState();
				if (
					!(await this.#append(
						workerResultEvent(workerState, execution.workerResult),
					))
				)
					return this.#appendFailure(state.runId);
			}
			if (!(await this.#completeControllerOwnedTransition(execution)))
				return this.#appendFailure(state.runId);
			const nextState = this.#validState();
			if (
				effect.kind === "worker.reconcile" &&
				execution.observation.outcome === "worker-pending" &&
				nextState.gate === "running"
			) {
				await this.#sleep(
					effect.payload.workerMonitorPolicy?.pollIntervalMs ?? 0,
				);
			}
		}
	}

	#now(): number {
		return this.#options.now?.() ?? Date.now();
	}

	async #sleep(ms: number): Promise<void> {
		if (ms <= 0) return;
		if (this.#options.sleep) {
			await this.#options.sleep(ms, this.#options.signal);
			return;
		}
		await new Promise<void>((resolve) => {
			const signal = this.#options.signal;
			const finish = () => {
				clearTimeout(timer);
				signal?.removeEventListener("abort", finish);
				resolve();
			};
			const timer = setTimeout(finish, ms);
			signal?.addEventListener("abort", finish, { once: true });
		});
	}

	async #buildSplitLifecycleInput(
		state: ForbinProductionRunState,
	): Promise<Record<string, unknown>> {
		const saga = state.splitSaga;
		if (!saga || !state.activeTaskId) {
			throw new Error("Exact split saga and active parent are required.");
		}
		const fresh = await observeForbinBacklog(
			this.#options.repositoryRoot,
			state.requestedTaskIds,
			this.#options.readCommand,
		);
		const currentState = relevantSplitState(fresh, state.activeTaskId);
		const priorInput = isRecord(saga.lifecycleInput)
			? saga.lifecycleInput
			: null;
		const expectedState =
			priorInput && isRecord(priorInput.expectedState)
				? priorInput.expectedState
				: currentState;
		const validation = validateForbinManifest(saga.effectiveManifest);
		const revision = saga.revisionTransition
			? {
					requested: true,
					attempts: saga.revisionTransition.attempts,
					rejectedManifest: saga.revisionTransition.rejectedManifest,
					validatorIssues: saga.revisionTransition.validatorIssues,
					priorSignatures: saga.revisionTransition.priorSignatures,
					semanticScopePreserved: true,
					ownerDecisionRequired: false,
					safe: true,
					...(saga.revisionTransition.replacementManifest
						? {
								replacementManifest:
									saga.revisionTransition.replacementManifest,
							}
						: {}),
				}
			: !validation.valid && validation.revisionClassification === "eligible"
				? {
						requested: true,
						attempts: saga.revisionEvidence.length,
						rejectedManifest: saga.effectiveManifest,
						validatorIssues: validation.issues,
						priorSignatures: [],
						semanticScopePreserved: true,
						ownerDecisionRequired: false,
						safe: true,
					}
				: null;
		this.#backlog = fresh;
		return {
			version: 1,
			manifest: saga.effectiveManifest,
			expectedState,
			currentState,
			transport: {
				complete: true,
				writeBoundaryCrossed: false,
				writeOutcome: "none",
				controllerRepairAttempts: 0,
				repairKind: "none",
				deterministicRepairAvailable: false,
			},
			...(revision ? { revision } : {}),
			...(saga.authorization?.kind.startsWith("approved-") &&
			saga.authorization.status === "available"
				? { approvalSatisfied: true }
				: {}),
		};
	}

	async #buildRemediationGeneration(
		effect: ForbinProductionEffect,
		state: ForbinProductionRunState,
	) {
		if (effect.payload.targetEffectId) {
			const retained = state.effects.find(
				(entry) => entry.effect.effectId === effect.payload.targetEffectId,
			)?.effect;
			if (
				retained?.kind !== "bundle.prepare-remediation" ||
				!isRecord(retained.payload.remediationInput) ||
				!isRecord(retained.payload.remediationCustody)
			) {
				throw new Error(
					"Unresolved remediation preparation lacks its exact retained generation.",
				);
			}
			return {
				input: retained.payload.remediationInput,
				custody: retained.payload.remediationCustody,
			};
		}
		const reviewResult = state.lastWorkerResult;
		const reviewEvidence = reviewResult?.reviewEvidence;
		const authorization = state.remediation.authorization;
		if (
			!effect.taskId ||
			!reviewResult ||
			reviewResult.status !== "must-fix" ||
			!reviewEvidence ||
			reviewEvidence.outcome !== "must-fix" ||
			!authorization
		) {
			throw new Error(
				"Exact must-fix review evidence and remediation authorization are required.",
			);
		}
		const [backlog, worktree] = await Promise.all([
			observeForbinBacklog(
				this.#options.repositoryRoot,
				state.requestedTaskIds,
				this.#options.readCommand,
			),
			observeForbinWorktree(
				this.#options.repositoryRoot,
				this.#options.readCommand,
			),
		]);
		if (
			backlog.evidenceDigest !== this.#backlog?.evidenceDigest ||
			forbinProductionRunDigest(worktree) !== state.externalDigests.worktree
		) {
			throw new Error(
				"Fresh Backlog and worktree evidence must match the reviewed generation.",
			);
		}
		const task = backlog.tasks.find((item) => item.taskId === effect.taskId);
		if (!task) throw new Error("The active task evidence is unavailable.");
		const acceptanceCriteria = task.criteria.map((criterion) =>
			String(criterion.index),
		);
		const priorReviewFindingKeySets = state.remediation.findingKeySets.slice(
			0,
			-1,
		);
		const input = {
			version: 2,
			repairMode: state.modes.repairMode,
			task: { taskId: effect.taskId, acceptanceCriteria },
			review: { outcome: "must-fix" },
			history: { priorReviewFindingKeySets },
			findings: structuredClone(reviewEvidence.findings),
		};
		const evaluatorResult = evaluateForbinRemediation(input);
		if (!evaluatorResult.valid) {
			throw new Error("The exact remediation generation is evaluator-invalid.");
		}
		const selectedFindingKeys =
			evaluatorResult.subsetRepair?.eligibleFindingKeys ??
			reviewEvidence.findings.map((finding) => String(finding.key));
		const selectedFindingKeySet = new Set(selectedFindingKeys);
		const allowedPaths = [
			...new Set(
				reviewEvidence.findings.flatMap((finding) =>
					selectedFindingKeySet.has(String(finding.key)) &&
					Array.isArray(finding.paths)
						? finding.paths.filter(
								(path): path is string =>
									typeof path === "string" && path.length > 0,
							)
						: [],
				),
			),
		].sort();
		if (allowedPaths.length === 0) {
			throw new Error("Must-fix findings require exact allowed paths.");
		}
		this.#backlog = backlog;
		this.#worktree = worktree;
		return {
			input,
			custody: {
				version: 1 as const,
				runId: state.runId,
				generation: state.generation,
				taskFingerprint: task.fingerprint,
				reviewRequestDigest: reviewEvidence.requestDigest,
				reviewEvidenceDigest: forbinProductionRunDigest(reviewEvidence),
				repositoryIdentityDigest: state.repositoryIdentityDigest,
				backlogDigest: backlog.evidenceDigest,
				worktreeDigest: forbinProductionRunDigest(worktree),
				intentInputDigest: effect.payload.inputDigest,
				allowedPaths,
				acceptanceCriteria,
				maxPassesPerTask: FORBIN_REMEDIATION_POLICY.maxPassesPerTask,
				maxUnresolvedPassesPerFinding:
					FORBIN_REMEDIATION_POLICY.maxUnresolvedPassesPerFinding,
			},
		};
	}

	async #buildFinalizationEvidence(
		effect: ForbinProductionEffect,
		state: ForbinProductionRunState,
	): Promise<ForbinProductionFinalizationEvidence> {
		if (!effect.taskId || state.documentation.evidence === null) {
			throw new Error(
				"Finalization requires one active task and retained documentation generation.",
			);
		}
		if (
			!(["no-drift-verified", "verified"] as const).includes(
				state.documentation.status as "no-drift-verified" | "verified",
			)
		) {
			throw new Error("Documentation acknowledgement is incomplete.");
		}
		const [backlog, worktree] = await Promise.all([
			observeForbinBacklog(
				this.#options.repositoryRoot,
				state.requestedTaskIds,
				this.#options.readCommand,
			),
			observeForbinWorktree(
				this.#options.repositoryRoot,
				this.#options.readCommand,
			),
		]);
		const task = backlog.tasks.find((item) => item.taskId === effect.taskId);
		if (!task) throw new Error("The exact finalization task is unavailable.");
		if (task.status.trim().toLowerCase() === "done") {
			throw new Error("The task is already Done before finalization dispatch.");
		}
		if (
			task.criteria.length === 0 ||
			task.criteria.some((item) => item.checked)
		) {
			throw new Error(
				"Finalization requires the exact still-unchecked criterion generation.",
			);
		}
		const dependencies = task.dependencyTaskIds.map((taskId) => {
			const dependency = backlog.tasks.find((item) => item.taskId === taskId);
			if (!dependency || dependency.status.trim().toLowerCase() !== "done") {
				throw new Error(`Dependency ${taskId} is not authoritatively Done.`);
			}
			return {
				taskId,
				status: dependency.status,
				fingerprint: dependency.fingerprint,
			};
		});
		const relationshipIds = [
			...(task.parentTaskId ? [task.parentTaskId] : []),
			...task.subtaskIds,
		];
		const relationships = relationshipIds.map((taskId) => {
			const related = backlog.tasks.find((item) => item.taskId === taskId);
			if (!related) throw new Error(`Relationship ${taskId} is unavailable.`);
			return {
				taskId,
				status: related.status,
				fingerprint: related.fingerprint,
			};
		});
		const documentationGeneration = state.documentation.evidence.generation;
		if (
			documentationGeneration.taskId !== effect.taskId ||
			documentationGeneration.focusedVerificationDigest.length === 0
		) {
			throw new Error(
				"Task or verification evidence changed after documentation.",
			);
		}
		const passedRequestDigest = [...state.review.requests]
			.reverse()
			.filter((request) => request.taskId === effect.taskId)
			.map((request) => forbinProductionRunDigest(request))
			.find(
				(digest) =>
					state.review.passedRequestDigests.includes(digest) &&
					!state.review.invalidatedRequestDigests.includes(digest),
			);
		const review: ForbinProductionFinalizationEvidence["review"] =
			passedRequestDigest
				? {
						kind: "passed-review",
						requestDigest: passedRequestDigest,
						evidenceDigest: forbinProductionRunDigest({
							requestDigest: passedRequestDigest,
							status: "passed",
						}),
					}
				: state.modes.reviewMode === "off"
					? {
							kind: "review-bypass",
							reviewMode: "off",
							basis: "policy-off",
							evidenceDigest: forbinProductionRunDigest({
								reviewMode: state.modes.reviewMode,
								implementationEvidenceDigest:
									documentationGeneration.implementationEvidenceDigest,
							}),
						}
					: (() => {
							throw new Error(
								"A current passed review or legitimate policy-off bypass is required.",
							);
						})();
		const changedPathBaselines = await this.#readChangedPathBaselines(
			worktree.changedPaths,
		);
		const acknowledgementDigest =
			state.documentation.postResultVerificationDigest ??
			state.documentation.preDispatchVerificationDigest;
		if (!acknowledgementDigest) {
			throw new Error("Documentation acknowledgement digest is missing.");
		}
		const withoutDigest = {
			version: 1 as const,
			runId: state.runId,
			generation: state.generation,
			taskId: effect.taskId,
			finalizationIdentity: `${state.runId}:g${state.generation}:${effect.taskId}:finalization`,
			repositoryIdentityDigest: state.repositoryIdentityDigest,
			task: finalizationTaskSnapshot(task),
			dependencies,
			dependencySnapshotDigest: forbinProductionRunDigest(dependencies),
			relationships,
			relationshipSnapshotDigest: forbinProductionRunDigest(relationships),
			review,
			verification: {
				implementationEvidenceDigest:
					documentationGeneration.implementationEvidenceDigest,
				focusedVerificationDigest:
					documentationGeneration.focusedVerificationDigest,
			},
			documentation: {
				status: state.documentation.status as "no-drift-verified" | "verified",
				evidenceDigest: state.documentation.evidenceDigest as string,
				acknowledgementDigest,
			},
			repository: {
				headCommit: worktree.headCommit,
				observationDigest: worktree.evidenceDigest,
				changedPaths: [...worktree.changedPaths],
				changedPathBaselines,
			},
		};
		const evidence: ForbinProductionFinalizationEvidence = {
			...withoutDigest,
			envelopeDigest: forbinProductionRunDigest(withoutDigest),
		};
		this.#backlog = backlog;
		this.#worktree = worktree;
		return evidence;
	}

	async #observeFinalizationAuthority(
		effect: ForbinProductionEffect,
		state: ForbinProductionRunState,
	): Promise<ForbinProductionFinalizationVerification> {
		const evidence = effect.payload.finalizationEvidence;
		const phase = effect.payload.finalizationPhase;
		if (!effect.taskId || !evidence || !phase) {
			throw new Error("Exact finalization evidence and phase are required.");
		}
		const [backlog, worktree] = await Promise.all([
			observeForbinBacklog(
				this.#options.repositoryRoot,
				state.requestedTaskIds,
				this.#options.readCommand,
			),
			observeForbinWorktree(
				this.#options.repositoryRoot,
				this.#options.readCommand,
			),
		]);
		const task = backlog.tasks.find((item) => item.taskId === effect.taskId);
		const issues: string[] = [];
		if (!task) issues.push("task-unavailable");
		const taskSnapshot = task
			? finalizationTaskSnapshot(task)
			: structuredClone(evidence.task);
		const dependencies = evidence.dependencies.map((expected) => {
			const dependency = backlog.tasks.find(
				(item) => item.taskId === expected.taskId,
			);
			return dependency
				? {
						taskId: dependency.taskId,
						status: dependency.status,
						fingerprint: dependency.fingerprint,
					}
				: { taskId: expected.taskId, status: "unavailable", fingerprint: "" };
		});
		const dependencySnapshotDigest = forbinProductionRunDigest(dependencies);
		if (dependencySnapshotDigest !== evidence.dependencySnapshotDigest)
			issues.push("dependency-snapshot-stale");
		if (
			task &&
			!sameStrings(task.dependencyTaskIds, evidence.task.dependencyTaskIds)
		)
			issues.push("dependency-set-stale");
		const relationshipIds = [
			...(task?.parentTaskId ? [task.parentTaskId] : []),
			...(task?.subtaskIds ?? []),
		];
		const relationships = relationshipIds.map((taskId) => {
			const related = backlog.tasks.find((item) => item.taskId === taskId);
			return related
				? { taskId, status: related.status, fingerprint: related.fingerprint }
				: { taskId, status: "unavailable", fingerprint: "" };
		});
		const relationshipSnapshotDigest = forbinProductionRunDigest(relationships);
		if (
			!sameStrings(
				relationshipIds,
				evidence.relationships.map((item) => item.taskId),
			) ||
			relationshipSnapshotDigest !== evidence.relationshipSnapshotDigest
		) {
			issues.push("relationship-snapshot-stale");
		}
		if (worktree.headCommit !== evidence.repository.headCommit)
			issues.push("head-commit-stale");
		if (worktree.evidenceDigest !== evidence.repository.observationDigest)
			issues.push("repository-observation-stale");
		if (!sameStrings(worktree.changedPaths, evidence.repository.changedPaths))
			issues.push("changed-paths-stale");
		const changedPathDigests = await this.#readChangedPathBaselines(
			evidence.repository.changedPaths,
		).catch(() => {
			issues.push("changed-path-content-unavailable");
			return [];
		});
		if (
			canonicalForbinProductionRunJson(changedPathDigests) !==
			canonicalForbinProductionRunJson(evidence.repository.changedPathBaselines)
		) {
			issues.push("changed-path-content-stale");
		}
		if (phase === "pre-dispatch") {
			if (
				canonicalForbinProductionRunJson(taskSnapshot) !==
				canonicalForbinProductionRunJson(evidence.task)
			) {
				issues.push("task-state-stale");
			}
			if (state.finalization.resultEvidence !== null)
				issues.push("unexpected-finalization-result");
		} else {
			const result = state.finalization.resultEvidence;
			if (!result) issues.push("finalization-result-missing");
			if (task?.status.trim().toLowerCase() !== "done")
				issues.push("task-not-done");
			if (!task?.finalSummary) issues.push("final-summary-missing");
			if (
				task &&
				result?.finalSummaryDigest !==
					forbinProductionRunDigest(task.finalSummary)
			)
				issues.push("final-summary-mismatch");
			if (
				task &&
				(!sameFinalizationTaskMeaning(evidence.task, task) ||
					task.criteria.some((criterion) => !criterion.checked))
			) {
				issues.push("task-scope-or-criteria-invalid");
			}
			if (
				!result ||
				result.finalizationIdentity !== evidence.finalizationIdentity ||
				result.envelopeDigest !== evidence.envelopeDigest ||
				result.taskId !== evidence.taskId
			) {
				issues.push("finalization-result-identity-mismatch");
			}
		}
		this.#backlog = backlog;
		this.#worktree = worktree;
		return {
			version: 1,
			phase,
			valid: issues.length === 0,
			task: taskSnapshot,
			dependencySnapshotDigest,
			relationshipSnapshotDigest,
			repositoryObservationDigest: worktree.evidenceDigest,
			changedPaths: [...worktree.changedPaths],
			changedPathDigests,
			finalizationIdentity: evidence.finalizationIdentity,
			issues,
		};
	}

	async #readChangedPathBaselines(paths: string[]) {
		return Promise.all(
			paths.map(async (path) => {
				const descriptor = {
					identity: `changed-path:${path}`,
					path,
					baselineDigest: forbinProductionRunDigest({ pending: path }),
				};
				const content = this.#options.readDocumentationOutput
					? await this.#options.readDocumentationOutput(
							descriptor,
							this.#options.repositoryRoot,
						)
					: await readDocumentationOutput(
							this.#options.repositoryRoot,
							descriptor,
						);
				return { path, digest: forbinProductionFileBytesDigest(content) };
			}),
		);
	}

	async #observeDocumentationGeneration(
		effect: ForbinProductionEffect,
		state: ForbinProductionRunState,
	): Promise<ForbinProductionDocumentationVerification> {
		const evidence = effect.payload.documentationEvidence;
		const phase = effect.payload.documentationPhase;
		if (!effect.taskId || !evidence || !phase) {
			throw new Error("Exact documentation generation and phase are required.");
		}
		const [backlog, worktree] = await Promise.all([
			observeForbinBacklog(
				this.#options.repositoryRoot,
				state.requestedTaskIds,
				this.#options.readCommand,
			),
			observeForbinWorktree(
				this.#options.repositoryRoot,
				this.#options.readCommand,
			),
		]);
		const generation = evidence.generation;
		const task = backlog.tasks.find((item) => item.taskId === effect.taskId);
		const issues: string[] = [];
		if (!task) issues.push("task-unavailable");
		if (task && task.fingerprint !== generation.taskFingerprint)
			issues.push("task-stale");
		const dependencies = generation.dependencies.map((expected) => {
			const current = backlog.tasks.find(
				(item) => item.taskId === expected.taskId,
			);
			return current
				? {
						taskId: current.taskId,
						status: current.status,
						fingerprint: current.fingerprint,
					}
				: { taskId: expected.taskId, status: "unavailable", fingerprint: "" };
		});
		if (
			task &&
			!sameStrings(
				task.dependencyTaskIds,
				generation.dependencies.map((dependency) => dependency.taskId),
			)
		) {
			issues.push("dependency-set-mismatch");
		}
		const dependencySnapshotDigest = forbinProductionRunDigest(dependencies);
		if (dependencySnapshotDigest !== generation.dependencySnapshotDigest)
			issues.push("dependency-snapshot-stale");
		if (worktree.headCommit !== generation.headCommit)
			issues.push("head-commit-stale");
		const changedPathDigests: Array<{ path: string; digest: string }> = [];
		for (const baseline of generation.changedPathBaselines) {
			try {
				const descriptor = {
					identity: `changed-path:${baseline.path}`,
					path: baseline.path,
					baselineDigest: baseline.digest,
				};
				const content = this.#options.readDocumentationOutput
					? await this.#options.readDocumentationOutput(
							descriptor,
							this.#options.repositoryRoot,
						)
					: await readDocumentationOutput(
							this.#options.repositoryRoot,
							descriptor,
						);
				changedPathDigests.push({
					path: baseline.path,
					digest: forbinProductionFileBytesDigest(content),
				});
			} catch {
				issues.push(`changed-path-unavailable:${baseline.path}`);
				changedPathDigests.push({
					path: baseline.path,
					digest: forbinProductionRunDigest({ unavailable: baseline.path }),
				});
			}
		}

		const outputDigests: Array<{
			identity: string;
			path: string;
			digest: string;
		}> = [];
		const baselines = [
			...new Map(
				[
					...generation.durableContextBaselines,
					...generation.outputBaselines,
				].map((output) => [`${output.identity}\0${output.path}`, output]),
			).values(),
		];
		for (const output of baselines) {
			try {
				const content = this.#options.readDocumentationOutput
					? await this.#options.readDocumentationOutput(
							output,
							this.#options.repositoryRoot,
						)
					: await readDocumentationOutput(this.#options.repositoryRoot, output);
				outputDigests.push({
					identity: output.identity,
					path: output.path,
					digest: forbinProductionRunDigest(
						typeof content === "string" ? content : content.toString("utf8"),
					),
				});
			} catch {
				issues.push(`output-unavailable:${output.identity}`);
				outputDigests.push({
					identity: output.identity,
					path: output.path,
					digest: forbinProductionRunDigest({ unavailable: output.identity }),
				});
			}
		}

		if (phase === "pre-dispatch") {
			if (worktree.evidenceDigest !== generation.repositoryObservationDigest)
				issues.push("repository-observation-stale");
			if (!sameStrings(worktree.changedPaths, generation.changedPaths))
				issues.push("changed-paths-stale");
			for (const baseline of generation.changedPathBaselines) {
				if (
					changedPathDigests.find((item) => item.path === baseline.path)
						?.digest !== baseline.digest
				) {
					issues.push(`changed-path-content-stale:${baseline.path}`);
				}
			}
			for (const output of baselines) {
				if (
					outputDigests.find(
						(item) =>
							item.identity === output.identity && item.path === output.path,
					)?.digest !== output.baselineDigest
				) {
					issues.push(`output-baseline-stale:${output.identity}`);
				}
			}
		} else {
			const result = state.documentation.resultEvidence;
			const proposal = evidence.proposal;
			if (!result || !proposal) {
				issues.push("documentation-result-custody-missing");
			} else {
				const requestedPaths = new Set(
					proposal.requestedOutputs.map((output) => output.path),
				);
				if (result.changedPaths.some((path) => !requestedPaths.has(path)))
					issues.push("documentation-result-path-broadened");
				const expectedChangedPaths = [
					...new Set([...generation.changedPaths, ...result.changedPaths]),
				].sort();
				if (!sameStrings(worktree.changedPaths, expectedChangedPaths))
					issues.push("post-documentation-paths-stale");
				for (const baseline of generation.changedPathBaselines) {
					if (
						!result.changedPaths.includes(baseline.path) &&
						changedPathDigests.find((item) => item.path === baseline.path)
							?.digest !== baseline.digest
					) {
						issues.push(`unauthorized-path-changed:${baseline.path}`);
					}
				}
				for (const reported of result.outputs) {
					if (
						outputDigests.find(
							(item) =>
								item.identity === reported.identity &&
								item.path === reported.path,
						)?.digest !== reported.resultDigest
					) {
						issues.push(`output-result-mismatch:${reported.identity}`);
					}
				}
				for (const baseline of baselines) {
					const reported = result.outputs.find(
						(item) =>
							item.identity === baseline.identity &&
							item.path === baseline.path,
					);
					const expectedDigest =
						reported?.resultDigest ?? baseline.baselineDigest;
					if (
						outputDigests.find(
							(item) =>
								item.identity === baseline.identity &&
								item.path === baseline.path,
						)?.digest !== expectedDigest
					) {
						issues.push(`durable-context-stale:${baseline.identity}`);
					}
				}
			}
		}
		this.#backlog = backlog;
		this.#worktree = worktree;
		return {
			version: 1,
			phase,
			valid: issues.length === 0,
			taskFingerprint: task?.fingerprint ?? generation.taskFingerprint,
			dependencySnapshotDigest,
			headCommit: worktree.headCommit,
			repositoryObservationDigest: worktree.evidenceDigest,
			changedPaths: [...worktree.changedPaths],
			changedPathDigests,
			outputDigests,
			issues,
		};
	}

	#roleWorkerHandoff(
		effect: ForbinProductionEffect,
		state: ForbinProductionRunState,
	): unknown | null {
		if (effect.purpose === "revise-split") {
			const transition = state.splitSaga?.revisionTransition;
			if (!transition)
				throw new Error("Exact split revision evidence is missing.");
			return {
				version: 1,
				role: "revise-split",
				taskId: effect.taskId,
				attempt: transition.attempts + 1,
				limit: 2,
				rejectedManifest: transition.rejectedManifest,
				validatorIssues: transition.validatorIssues,
				priorSignatures: transition.priorSignatures,
				outputContract: {
					protocolVersion: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
					identitySource: "outer-dispatch-envelope",
					statuses: ["split-revised", "revision-stopped"],
					evidenceField: "splitRevision",
					writeBoundary: "not-reached",
				},
			};
		}
		if (effect.purpose === "materialize-split") {
			const pending = [...state.pendingCleanup]
				.reverse()
				.find((entry) => entry.receipt);
			if (!pending?.receipt)
				throw new Error("Exact materialization receipt is missing.");
			return {
				version: 1,
				role: "materialize-split",
				taskId: effect.taskId,
				receipt: pending.receipt,
				directCommands: ["backlog task view", "backlog task create"],
				outputContract: {
					protocolVersion: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
					identitySource: "outer-dispatch-envelope",
					statuses: [
						"materialized",
						"materialization-stopped",
						"handoff-assembly-no-write",
					],
					evidenceField: "materialization",
				},
			};
		}
		if (effect.purpose === "remediate-task") {
			const pending = [...state.pendingCleanup]
				.reverse()
				.find(
					(entry) =>
						entry.receipt &&
						"kind" in entry.receipt &&
						entry.receipt.kind === "forbin-remediation-receipt",
				);
			if (!pending?.receipt)
				throw new Error("Exact remediation receipt is missing.");
			return {
				version: 1,
				role: "remediate-task",
				taskId: effect.taskId,
				receipt: pending.receipt,
				outputContract: {
					protocolVersion: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
					identitySource: "outer-dispatch-envelope",
					statuses: [
						"review-ready",
						"blocked",
						"failed",
						"unsafe",
						"handoff-assembly-no-write",
					],
					receiptOnly: true,
				},
			};
		}
		if (effect.purpose === "finalize-task") {
			const evidence = effect.payload.finalizationEvidence;
			if (
				!evidence ||
				effect.payload.finalizationEvidenceDigest !==
					forbinProductionRunDigest(evidence) ||
				state.finalization.status !== "dispatch-ready"
			) {
				throw new Error("Exact verified finalization authority is missing.");
			}
			const criterionEvidence = evidence.task.criteria.map((criterion) => ({
				criterion: String(criterion.index),
				implementationEvidenceDigest:
					evidence.verification.implementationEvidenceDigest,
				verificationDigest: evidence.verification.focusedVerificationDigest,
			}));
			const finalizationEnvelope =
				evidence.review.kind === "passed-review"
					? {
							version: 1,
							task: {
								taskId: evidence.taskId,
								acceptanceCriteria: evidence.task.criteria.map((item) =>
									String(item.index),
								),
							},
							review: {
								outcome: "passed",
								verdict: "pass",
								findings: [],
							},
							audit: {
								taskId: evidence.taskId,
								reviewedPaths: evidence.repository.changedPaths,
								criterionEvidence,
								verification: evidence.verification,
							},
						}
					: {
							version: 1,
							task: {
								taskId: evidence.taskId,
								acceptanceCriteria: evidence.task.criteria.map((item) =>
									String(item.index),
								),
							},
							authorization: {
								kind: "review-bypass",
								reviewMode: "off",
								basis: "policy-off",
								evidence: evidence.review.evidenceDigest,
							},
							audit: {
								taskId: evidence.taskId,
								reviewedPaths: evidence.repository.changedPaths,
								criterionEvidence,
								verification: evidence.verification,
							},
						};
			return {
				version: 1,
				role: "finalize-task",
				identity: {
					runId: evidence.runId,
					generation: evidence.generation,
					taskId: evidence.taskId,
					finalizationIdentity: evidence.finalizationIdentity,
				},
				finalization: finalizationEnvelope,
				authority: evidence,
				directCommands: [
					"backlog instructions task-finalization",
					"backlog task view",
					"backlog task edit",
				],
				forbiddenMutations: [
					"archive",
					"scope",
					"dependencies",
					"criteria",
					"plan",
					"implementation",
					"unrelated-metadata",
				],
				outputContract: {
					protocolVersion: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
					identitySource: "outer-dispatch-envelope",
					statuses: ["done", "blocked", "failed"],
					evidenceField: "finalizationResultEvidence",
				},
			};
		}
		return null;
	}

	async #preflightAndExecute(
		effect: ForbinProductionEffect,
		state: ForbinProductionRunState,
	): Promise<ForbinProductionEffectExecution> {
		try {
			if (effect.kind === "worker.abort") {
				const refreshed = await this.#host(effect.role).refreshCompatibility(
					effect.payload.compatibilityAttestationDigest,
				);
				return refreshed.valid
					? this.#execute(effect, state)
					: {
							observation: blockedObservation(
								effect,
								"abort-preflight-host-stale",
								refreshed.issues,
							),
						};
			}
			const backlog = await observeForbinBacklog(
				this.#options.repositoryRoot,
				state.requestedTaskIds,
				this.#options.readCommand,
			);
			const graph = this.#compileGraph(state, backlog);
			const worktree = await observeForbinWorktree(
				this.#options.repositoryRoot,
				this.#options.readCommand,
			);
			const overlap = evaluateForbinRelevantOverlap({
				footprints: await this.#historyFootprints(state.runId, backlog),
				graph,
				backlog,
				worktree,
			});
			if (!overlap.clear) {
				return {
					observation: blockedObservation(
						effect,
						"write-preflight-overlap",
						overlap,
					),
				};
			}
			if (
				backlog.evidenceDigest !== this.#backlog?.evidenceDigest ||
				(effect.taskId !== null &&
					!["worker.abort", "bundle.cleanup"].includes(effect.kind) &&
					!graph.readyTaskIds.includes(effect.taskId))
			) {
				return {
					observation: blockedObservation(
						effect,
						"write-preflight-task-stale",
						{
							taskId: effect.taskId,
							graphDigest: graph.evidenceDigest,
							expectedGraphDigest: state.externalDigests.backlog,
							readyTaskIds: graph.readyTaskIds,
						},
					),
				};
			}
			if (
				["worker.create-session", "worker.dispatch", "worker.abort"].includes(
					effect.kind,
				)
			) {
				const refreshed = await this.#host(effect.role).refreshCompatibility(
					effect.payload.compatibilityAttestationDigest,
				);
				if (!refreshed.valid) {
					return {
						observation: blockedObservation(
							effect,
							"write-preflight-host-stale",
							refreshed.issues,
						),
					};
				}
			}
			this.#backlog = backlog;
			this.#graph = graph;
			this.#worktree = worktree;
			return this.#execute(effect, state);
		} catch (error) {
			return {
				observation: blockedObservation(effect, "write-preflight-unavailable", {
					message:
						error instanceof Error ? error.message : "unknown preflight error",
				}),
			};
		}
	}

	async #execute(
		effect: ForbinProductionEffect,
		state: ForbinProductionRunState,
	): Promise<ForbinProductionEffectExecution> {
		if (effect.kind === "host.check-compatibility") {
			this.#hosts.set(effect.role, this.#options.createHost(effect.role));
		}
		const adapter = this.#options.phaseAdapters?.[effect.kind];
		try {
			if (adapter) return await adapter(effect, this.#context(state));
			switch (effect.kind) {
				case "backlog.compile-current":
				case "backlog.refresh-pending": {
					const backlog = await observeForbinBacklog(
						this.#options.repositoryRoot,
						state.requestedTaskIds,
						this.#options.readCommand,
					);
					const graph = this.#compileGraph(state, backlog);
					this.#backlog = backlog;
					this.#graph = graph;
					return {
						observation: observation(effect, "read-complete", {
							evidence: backlog,
							result: graph,
							evidenceDigest: backlog.evidenceDigest,
							resultDigest: graph.evidenceDigest,
							nextTaskId: graph.readyTaskIds[0] ?? null,
						}),
					};
				}
				case "git.observe-worktree": {
					const worktree = await observeForbinWorktree(
						this.#options.repositoryRoot,
						this.#options.readCommand,
					);
					this.#worktree = worktree;
					return {
						observation: observation(effect, "read-complete", {
							evidence: worktree,
							result: worktree,
						}),
					};
				}
				case "history.check-overlap": {
					if (!this.#backlog || !this.#graph || !this.#worktree)
						throw new Error("Fresh graph and worktree evidence are required.");
					const overlap = evaluateForbinRelevantOverlap({
						footprints: await this.#historyFootprints(
							state.runId,
							this.#backlog,
						),
						graph: this.#graph,
						backlog: this.#backlog,
						worktree: this.#worktree,
					});
					return {
						observation: observation(effect, "read-complete", {
							resultCode: overlap.clear ? "history-clear" : "history-overlap",
							evidence: overlap,
							result: overlap,
						}),
					};
				}
				case "host.check-compatibility":
					return hostExecution(
						await this.#host(effect.role).checkCompatibility(effect),
						effect,
					);
				case "worker.create-session":
					return hostExecution(
						await this.#host(effect.role).createDirectChild(effect),
						effect,
					);
				case "worker.dispatch": {
					const handoff = this.#handoffs.get(effect.effectId);
					if (handoff === undefined)
						throw new Error(
							"The exact intent-bound canonical handoff is unavailable.",
						);
					return hostExecution(
						await this.#host(effect.role).dispatch(
							effect,
							canonicalForbinProductionRunJson(handoff),
						),
						effect,
					);
				}
				case "worker.reconcile": {
					const host = this.#host(effect.role);
					const refreshed = await host.refreshCompatibility(
						effect.payload.compatibilityAttestationDigest,
					);
					if (!refreshed.valid)
						return {
							observation: blockedObservation(
								effect,
								"reconcile-host-stale",
								refreshed.issues,
							),
						};
					return reconciliationExecution(await host.reconcile(effect), effect);
				}
				case "worker.abort":
					return hostExecution(
						await this.#host(effect.role).abort(effect),
						effect,
					);
				case "helper.evaluate-split": {
					const input = effect.payload.splitLifecycleInput;
					if (!isRecord(input)) {
						return {
							observation: blockedObservation(
								effect,
								"split.lifecycle-input-missing",
								{},
							),
						};
					}
					const manifestValidation = validateForbinManifest(input.manifest);
					const result = evaluateForbinSplitLifecycle(input);
					const inputDigest = forbinProductionRunDigest(input);
					const resultDigest = forbinProductionRunDigest(result);
					const splitEvaluation = {
						version: 1 as const,
						input,
						inputDigest,
						manifestValidation,
						manifestValidationDigest:
							forbinProductionRunDigest(manifestValidation),
						result,
						resultDigest,
					};
					return {
						observation: observation(effect, "helper-complete", {
							resultCode: splitLifecycleResultCode(result.action),
							evidence: input,
							result,
							evidenceDigest: inputDigest,
							resultDigest,
							splitEvaluation,
						}),
					};
				}
				case "bundle.prepare-materialization": {
					const saga = state.splitSaga;
					const authorization = saga?.authorization;
					if (
						!effect.taskId ||
						!authorization ||
						authorization.status !== "available" ||
						!isRecord(saga.lifecycleInput) ||
						!saga.manifestValidation
					) {
						return {
							observation: blockedObservation(
								effect,
								"materialization.saga-incomplete",
								{},
							),
						};
					}
					const prepared = await prepareForbinMaterializationBundle({
						version: 1,
						taskId: effect.taskId,
						attemptToken: authorization.attemptToken,
						authorization: {
							kind: authorization.kind,
							approvalEvidence:
								authorization.kind === "automatic"
									? null
									: { digest: authorization.authorizationDigest },
							approvedManifest:
								authorization.kind === "automatic"
									? null
									: saga.effectiveManifest,
							approvedValidatorResult:
								authorization.kind === "automatic"
									? null
									: saga.manifestValidation,
						},
						lifecycleInput: saga.lifecycleInput,
					});
					if (!prepared.valid || !prepared.receipt) {
						return {
							observation: blockedObservation(
								effect,
								"materialization.prepare-rejected",
								prepared,
							),
						};
					}
					const receiptDigest = forbinProductionRunDigest(prepared.receipt);
					return {
						observation: observation(effect, "bundle-prepared", {
							evidence: prepared,
							result: prepared,
							receiptDigest,
							writeBoundary: "crossed",
							writesObserved: true,
							materializationReceipt: prepared.receipt,
						}),
					};
				}
				case "bundle.evaluate-materialization": {
					const saga = state.splitSaga;
					const custody = saga?.materializationVerification;
					const pending = state.pendingCleanup.find(
						(item) => item.receiptDigest === effect.payload.receiptDigest,
					);
					if (
						!effect.taskId ||
						!pending?.receipt ||
						!pending.resultDigest ||
						!custody ||
						custody.status !== "reported" ||
						!isRecord(saga?.lifecycleInput)
					) {
						return {
							observation: blockedObservation(
								effect,
								"materialization.verification-custody-missing",
								{},
							),
						};
					}
					const receiptInput = canonicalForbinProductionRunJson(
						pending.receipt,
					);
					const bundle =
						await evaluateForbinMaterializationBundleReceiptInput(receiptInput);
					if (
						!bundle.valid ||
						bundle.helperInputDigest !== saga.lifecycleInputDigest ||
						bundle.helperResultDigest !== saga.lifecycleResultDigest
					) {
						return {
							observation: blockedObservation(
								effect,
								"materialization.bundle-evaluation-rejected",
								bundle,
							),
						};
					}
					const backlog = await observeForbinBacklog(
						this.#options.repositoryRoot,
						state.requestedTaskIds,
						this.#options.readCommand,
					);
					const verification = buildForbinMaterializationVerificationEvidence({
						version: 1,
						parentTaskId: effect.taskId,
						receiptDigest: pending.receiptDigest,
						materializationResultDigest: custody.materializationResultDigest,
						manifest: saga.effectiveManifest,
						createdTaskIds: custody.createdTaskIds,
						expectedState: saga.lifecycleInput.expectedState,
						backlog,
					});
					this.#backlog = backlog;
					return {
						observation: observation(effect, "helper-complete", {
							resultCode: verification.result.valid
								? "materialized"
								: "materialization-stopped",
							evidence: verification.input,
							result: verification.result,
							evidenceDigest: verification.inputDigest,
							resultDigest: verification.resultDigest,
							receiptDigest: pending.receiptDigest,
							materializationVerification: verification,
						}),
					};
				}
				case "bundle.prepare-remediation": {
					const input = effect.payload.remediationInput;
					const custody = effect.payload.remediationCustody;
					const authorization = state.remediation.authorization;
					if (
						!effect.taskId ||
						!isRecord(input) ||
						!isRecord(custody) ||
						!authorization ||
						effect.payload.remediationInputDigest !==
							forbinProductionRunDigest(input) ||
						effect.payload.remediationCustodyDigest !==
							forbinProductionRunDigest(custody)
					) {
						return {
							observation: blockedObservation(
								effect,
								"remediation.generation-custody-missing",
								{},
							),
						};
					}
					const evaluatorResult = evaluateForbinRemediation(input);
					if (!evaluatorResult.valid || evaluatorResult.nextAttempt === null) {
						return {
							observation: blockedObservation(
								effect,
								"remediation.evaluator-stopped",
								evaluatorResult,
							),
						};
					}
					const prepared = await prepareForbinRemediationBundle(
						{
							version: 1,
							taskId: effect.taskId,
							attempt: evaluatorResult.nextAttempt,
							attemptToken: `${custody.runId}:g${custody.generation}:${effect.taskId}:remediation:${evaluatorResult.nextAttempt}`,
							authorization: {
								kind: authorization.kind,
								approvalEvidence:
									authorization.kind === "approved"
										? { digest: authorization.evidenceDigest }
										: null,
							},
							remediationInput: input,
							evaluatorResult,
							productionCustody: custody,
						},
						{
							bundleId: custody.intentInputDigest.slice(0, 32),
							...(this.#options.bundleStoreRoot
								? { root: this.#options.bundleStoreRoot }
								: {}),
						},
					);
					if (!prepared.valid || !prepared.receipt) {
						return {
							observation: blockedObservation(
								effect,
								"remediation.prepare-rejected",
								prepared,
							),
						};
					}
					const receiptDigest = forbinProductionRunDigest(prepared.receipt);
					return {
						observation: observation(effect, "bundle-prepared", {
							evidence: prepared,
							result: prepared,
							receiptDigest,
							writeBoundary: "crossed",
							writesObserved: true,
							remediationReceipt: prepared.receipt,
						}),
					};
				}
				case "bundle.evaluate-remediation": {
					const pending = state.pendingCleanup.find(
						(item) => item.receiptDigest === effect.payload.receiptDigest,
					);
					if (
						!pending?.receipt ||
						!("kind" in pending.receipt) ||
						pending.receipt.kind !== "forbin-remediation-receipt"
					) {
						return {
							observation: blockedObservation(
								effect,
								"remediation.receipt-custody-missing",
								{},
							),
						};
					}
					const evaluated = await evaluateForbinRemediationBundleReceiptInput(
						canonicalForbinProductionRunJson(pending.receipt),
						this.#options.bundleStoreRoot
							? { root: this.#options.bundleStoreRoot }
							: {},
					);
					const custody = evaluated.productionCustody;
					const task = this.#backlog?.tasks.find(
						(item) => item.taskId === effect.taskId,
					);
					if (
						!evaluated.valid ||
						!custody ||
						!task ||
						custody.taskFingerprint !== task.fingerprint ||
						custody.backlogDigest !== this.#backlog?.evidenceDigest ||
						custody.worktreeDigest !==
							(this.#worktree
								? forbinProductionRunDigest(this.#worktree)
								: null) ||
						custody.repositoryIdentityDigest !== state.repositoryIdentityDigest
					) {
						return {
							observation: blockedObservation(
								effect,
								"remediation.bundle-evaluation-rejected",
								evaluated,
							),
						};
					}
					return {
						observation: observation(effect, "helper-complete", {
							evidence: evaluated.remediationInput,
							result: evaluated,
							resultDigest: forbinProductionRunDigest(evaluated),
							receiptDigest: pending.receiptDigest,
							writeBoundary: "not-reached",
							writesObserved: false,
							remediationEvaluation: evaluated,
						}),
					};
				}
				case "documentation.observe-generation": {
					const verification = await this.#observeDocumentationGeneration(
						effect,
						state,
					);
					return {
						observation: observation(effect, "read-complete", {
							resultCode: verification.valid
								? "documentation-verified"
								: "documentation-stale",
							evidence: verification,
							result: verification,
							resultDigest: forbinProductionRunDigest(verification),
							documentationVerification: verification,
						}),
					};
				}
				case "finalization.observe-authority": {
					const verification = await this.#observeFinalizationAuthority(
						effect,
						state,
					);
					return {
						observation: observation(effect, "read-complete", {
							resultCode: verification.valid
								? "finalization-verified"
								: "finalization-stale",
							evidence: verification,
							result: verification,
							resultDigest: forbinProductionRunDigest(verification),
							finalizationVerification: verification,
						}),
					};
				}
				case "bundle.cleanup": {
					const pending = state.pendingCleanup.find(
						(item) => item.receiptDigest === effect.payload.receiptDigest,
					);
					if (!pending?.receipt) {
						return {
							observation: blockedObservation(
								effect,
								"cleanup.receipt-custody-missing",
								{},
							),
						};
					}
					const receiptInput = canonicalForbinProductionRunJson(
						pending.receipt,
					);
					const priorCleanupAttempt = state.effects.some(
						(entry) =>
							entry.effect.effectId !== effect.effectId &&
							entry.effect.kind === "bundle.cleanup" &&
							entry.effect.payload.receiptDigest === pending.receiptDigest,
					);
					const cleanup =
						"kind" in pending.receipt &&
						pending.receipt.kind === "forbin-remediation-receipt"
							? await cleanupForbinRemediationBundleReceiptInput(receiptInput, {
									allowAlreadyAbsent: priorCleanupAttempt,
									...(this.#options.bundleStoreRoot
										? { root: this.#options.bundleStoreRoot }
										: {}),
								})
							: await cleanupForbinMaterializationBundleReceiptInput(
									receiptInput,
									{ allowAlreadyAbsent: priorCleanupAttempt },
								);
					if (!cleanup.valid || !cleanup.removed || !cleanup.absenceVerified) {
						return {
							observation: blockedObservation(
								effect,
								"cleanup.receipt-removal-unverified",
								cleanup,
							),
						};
					}
					const reread = {
						version: 1,
						receipt: pending.receipt,
						receiptDigest: pending.receiptDigest,
						status: "absent",
						alreadyAbsent: cleanup.alreadyAbsent,
					};
					return {
						observation: observation(effect, "cleanup-removed", {
							resultCode: "cleanup-removed",
							evidence: reread,
							result: cleanup,
							receiptDigest: pending.receiptDigest,
							writeBoundary: cleanup.alreadyAbsent ? "not-reached" : "crossed",
							writesObserved: !cleanup.alreadyAbsent,
						}),
						cleanupRereadDigest: forbinProductionRunDigest(reread),
					};
				}
				case "helper.evaluate-recovery":
					return {
						observation: observation(effect, "helper-complete", {
							resultCode: "recovery-confirmed",
							evidence: state.expectedRecovery,
							result: state.expectedRecovery,
						}),
					};
				default:
					if (LATER_PHASE_KINDS.has(effect.kind)) {
						return {
							observation: blockedObservation(
								effect,
								"phase-adapter-unavailable",
								{
									kind: effect.kind,
								},
							),
						};
					}
					return {
						observation: blockedObservation(
							effect,
							"effect-adapter-unavailable",
							{
								kind: effect.kind,
							},
						),
					};
			}
		} catch (error) {
			if (effect.writeCapable) {
				return {
					observation: observation(effect, "indeterminate", {
						evidence: {
							code: "effect-execution-threw",
							message:
								error instanceof Error ? error.message : "unknown effect error",
						},
						result: { code: "effect-outcome-unknown" },
						writeBoundary: "unknown",
						writesObserved: true,
						receiptDigest: effect.payload.receiptDigest,
					}),
				};
			}
			return {
				observation: blockedObservation(effect, "effect-execution-failed", {
					message:
						error instanceof Error ? error.message : "unknown effect error",
				}),
			};
		}
	}

	async #completeControllerOwnedTransition(
		execution: ForbinProductionEffectExecution,
	): Promise<boolean> {
		let state = this.#validState();
		if (state.awaiting === "recovery-disposition" && state.expectedRecovery) {
			if (!(await this.#appendRecoveryDisposition(state))) return false;
			state = this.#validState();
		}
		if (
			state.awaiting === "cleanup-acknowledgement" &&
			execution.cleanupRereadDigest
		) {
			return this.#acknowledgeCleanup(state, execution.cleanupRereadDigest);
		}
		return true;
	}

	async #appendRecoveryDisposition(
		state: ForbinProductionRunState,
	): Promise<boolean> {
		const expected = state.expectedRecovery;
		if (!expected) return false;
		const recovery: ForbinProductionRecoveryRecord = {
			version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
			recoveryId: `${state.runId}:recovery:${state.sequence + 1}`,
			transition: expected.transition,
			disposition: expected.disposition,
			inputDigest: expected.inputDigest,
			budgetKey: expected.budgetKey,
			attempt: expected.attempt,
			limit: expected.limit,
			downstream: expected.downstream,
		};
		const event = eventBase(
			state,
			"recovery.disposition-recorded",
			state.activeTaskId,
			"controller",
			"evaluate-recovery",
			state.effects.at(-1)?.effect.effectId ?? null,
			forbinProductionRunDigest(recovery),
		) as Extract<
			ForbinProductionRunEvent,
			{ type: "recovery.disposition-recorded" }
		>;
		event.recovery = recovery;
		const appended = await this.#append(event);
		if (appended)
			await this.#options.hooks?.afterRecoveryDisposition?.(recovery);
		return appended;
	}

	#cancellationDecision(
		state: ForbinProductionRunState,
	): ForbinProductionOwnerDecision | null {
		if (
			!this.#options.signal?.aborted ||
			state.gate !== "running" ||
			state.awaiting !== null ||
			state.expectedRecovery !== null ||
			state.outstandingEffectId !== null ||
			state.pendingCleanup.length > 0
		) {
			return null;
		}
		const dispatch = [...state.effects]
			.reverse()
			.find((entry) => entry.effect.kind === "worker.dispatch")?.effect;
		const abortExists = state.effects.some(
			(entry) => entry.effect.kind === "worker.abort",
		);
		if (
			state.worker.status === "running" &&
			dispatch &&
			!abortExists &&
			state.cursor !== "abort-worker"
		) {
			return {
				version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
				decisionId: `${state.runId}:cancel-abort:${state.sequence + 1}`,
				subject: "abort-worker",
				decision: "approve",
				authorizationDigest: forbinProductionRunDigest({
					runId: state.runId,
					generation: state.generation,
					targetEffectId: dispatch.effectId,
					reason: "foreground-cancelled",
				}),
				materialGenerationDigest: state.externalDigests.materialGeneration,
				targetEffectId: dispatch.effectId,
			};
		}
		if (["running", "indeterminate"].includes(state.worker.status)) return null;
		return {
			version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
			decisionId: `${state.runId}:cancel-pause:${state.sequence + 1}`,
			subject: "pause-run",
			decision: "pause",
			authorizationDigest: forbinProductionRunDigest({
				runId: state.runId,
				generation: state.generation,
				reason: "foreground-cancelled",
			}),
			materialGenerationDigest: state.externalDigests.materialGeneration,
			targetEffectId: null,
		};
	}

	async #appendOwnerDecision(
		state: ForbinProductionRunState,
		ownerDecision: ForbinProductionOwnerDecision,
	): Promise<boolean> {
		const event = eventBase(
			state,
			"owner.decision-recorded",
			state.activeTaskId,
			"owner",
			state.activePurpose,
			ownerDecision.targetEffectId,
			forbinProductionRunDigest(ownerDecision),
		) as Extract<ForbinProductionRunEvent, { type: "owner.decision-recorded" }>;
		event.decision = ownerDecision;
		return this.#append(event);
	}

	async #acknowledgeCleanup(
		state: ForbinProductionRunState,
		rereadDigest: string,
	): Promise<boolean> {
		const pending = state.pendingCleanup.find(
			(item) => item.cleanupEffectId !== null,
		);
		if (!pending?.cleanupEffectId || !pending.resultDigest) return false;
		const acknowledgement: ForbinProductionCleanupAcknowledgement = {
			version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
			acknowledgementId: `${state.runId}:cleanup:${state.sequence + 1}`,
			receiptDigest: pending.receiptDigest,
			sourceEffectId: pending.sourceEffectId,
			cleanupEffectId: pending.cleanupEffectId,
			resultDigest: pending.resultDigest,
			rereadDigest,
			status: "acknowledged",
		};
		await this.#options.hooks?.beforeCleanupAcknowledgement?.(acknowledgement);
		const event = eventBase(
			state,
			"cleanup.acknowledged",
			state.activeTaskId,
			"controller",
			"cleanup-private-bundle",
			pending.cleanupEffectId,
			forbinProductionRunDigest(acknowledgement),
		) as Extract<ForbinProductionRunEvent, { type: "cleanup.acknowledged" }>;
		event.acknowledgement = acknowledgement;
		return this.#append(event);
	}

	#compileGraph(
		state: ForbinProductionRunState,
		backlog: ForbinBacklogObservation,
	): ForbinExecutionGraph {
		const records = buildForbinExecutionRecords(
			state,
			backlog,
			this.#inspection?.events ?? [],
		);
		return compileForbinExecutionGraph(
			state.generation === 1
				? {
						mode: "fresh",
						requestedTaskIds: state.requestedTaskIds,
						observation: backlog,
					}
				: {
						mode: "resume",
						requestedTaskIds: state.requestedTaskIds,
						observation: backlog,
						previousRecords: records,
					},
		);
	}

	async #historyFootprints(
		activeRunId: string,
		backlog: ForbinBacklogObservation,
	): Promise<ForbinMutationFootprint[]> {
		const inventory = await listForbinProductionRuns(
			this.#options.repositoryRoot,
		);
		if (!inventory.valid) {
			return [ambiguousFootprint("history-unavailable", "inventory")];
		}
		const footprints: ForbinMutationFootprint[] = [];
		const taskEvidence = new Map(
			backlog.tasks.map((task) => [task.taskId, task] as const),
		);
		const started = this.#inspection?.events[0];
		const supersededRuns = new Map(
			started?.type === "run.started"
				? (started.payload.runRelationships ?? [])
						.filter((relationship) => relationship.relation === "supersedes")
						.map(
							(relationship) =>
								[relationship.runId, relationship.journalDigest] as const,
						)
				: [],
		);
		for (const summary of inventory.value.runs) {
			if (summary.runId === activeRunId) continue;
			if (
				summary.receipt &&
				supersededRuns.get(summary.runId) === summary.receipt.journalDigest
			) {
				continue;
			}
			if (summary.integrity !== "valid") {
				footprints.push(ambiguousFootprint(summary.runId, "corrupt"));
				continue;
			}
			const inspected = await inspectForbinProductionRun(
				this.#options.repositoryRoot,
				summary.runId,
			);
			if (!inspected.valid) {
				footprints.push(ambiguousFootprint(summary.runId, "inspection"));
				continue;
			}
			for (const entry of inspected.value.replay.state.effects) {
				if (!REPOSITORY_MUTATION_KINDS.has(entry.effect.kind)) continue;
				const observed = entry.observation;
				const relevant =
					entry.status === "intent-recorded" ||
					entry.status === "unresolved" ||
					observed?.writeBoundary === "crossed" ||
					observed?.writeBoundary === "unknown" ||
					observed?.writesObserved === true;
				if (!relevant) continue;
				const taskId = entry.effect.taskId;
				if (taskId && !taskEvidence.has(taskId)) {
					try {
						const observed = await observeForbinBacklog(
							this.#options.repositoryRoot,
							[taskId],
							this.#options.readCommand,
						);
						const exact = observed.tasks.find((task) => task.taskId === taskId);
						if (exact) taskEvidence.set(taskId, exact);
					} catch {
						// Missing exact task/path evidence remains explicitly ambiguous.
					}
				}
				const task = taskId ? taskEvidence.get(taskId) : undefined;
				const taskPaths = task?.modifiedPaths ?? [];
				footprints.push({
					runId: summary.runId,
					effectId: entry.effect.effectId,
					taskIds: entry.effect.taskId ? [entry.effect.taskId] : [],
					paths: taskPaths,
					completeness: task && taskPaths.length > 0 ? "complete" : "unknown",
					effect:
						entry.status === "unresolved" || entry.status === "intent-recorded"
							? "uncertain"
							: "executed",
					writeBoundary: observed?.writeBoundary ?? "unknown",
					writesObserved: observed?.writesObserved ?? true,
				});
			}
		}
		return footprints;
	}

	#host(role: string): OpencodeProductionWorkerHost {
		let host = this.#hosts.get(role);
		if (!host) {
			host = this.#options.createHost(role);
			this.#hosts.set(role, host);
		}
		return host;
	}

	#context(state: ForbinProductionRunState): ForbinProductionEffectContext {
		return {
			repositoryRoot: this.#options.repositoryRoot,
			state,
			backlog: this.#backlog,
			graph: this.#graph,
			worktree: this.#worktree,
		};
	}

	#replay() {
		return replayForbinProductionRun(this.#inspection?.events ?? []);
	}

	#validState(): ForbinProductionRunState {
		const replay = this.#replay();
		if (!replay.valid) throw new Error("The production journal failed replay.");
		return replay.state;
	}

	async #append(event: ForbinProductionRunEvent): Promise<boolean> {
		const appended = await appendForbinProductionRunEvent(
			this.#options.repositoryRoot,
			event,
			this.#inspection?.receipt ?? null,
			this.#ownership as ForbinProductionRepositoryOwnership,
		);
		if (!appended.valid) return false;
		this.#inspection = appended.value;
		return true;
	}

	#appendFailure(runId: string): ForbinProductionControllerResult {
		const replay = this.#replay();
		return failure(
			runId,
			"failed",
			[
				{
					code: "controller.append-failed",
					message:
						"A durable event append failed or became indeterminate; inspect the journal before any resume.",
				},
			],
			replay.valid ? replay.state : null,
		);
	}
}

function validateInput(
	input: ForbinProductionControllerInput,
): Array<{ code: string; message: string }> | null {
	const issues: Array<{ code: string; message: string }> = [];
	if (!RUN_ID.test(input.runId))
		issues.push({
			code: "input.run-id-invalid",
			message: "Run ID is invalid.",
		});
	if (!input.parentSessionId.trim())
		issues.push({
			code: "input.parent-session-invalid",
			message: "An active parent session identity is required.",
		});
	if (
		!DIGEST.test(input.authorizationDigest) ||
		!DIGEST.test(input.materialGenerationDigest)
	)
		issues.push({
			code: "input.digest-invalid",
			message:
				"Authorization and material generation must be canonical digests.",
		});
	if (
		input.kind === "fresh" &&
		(input.requestedTaskIds.length === 0 ||
			new Set(input.requestedTaskIds).size !== input.requestedTaskIds.length ||
			input.requestedTaskIds.some((taskId) => !TASK_ID.test(taskId)))
	)
		issues.push({
			code: "input.roots-invalid",
			message: "Fresh runs require unique ordered Backlog task IDs.",
		});
	if (
		input.kind === "fresh" &&
		input.runRelationships?.some(
			(relationship, index, relationships) =>
				!RUN_ID.test(relationship.runId) ||
				!DIGEST.test(relationship.journalDigest) ||
				!["depends-on", "supersedes"].includes(relationship.relation) ||
				relationship.runId === input.runId ||
				relationships.findIndex(
					(candidate) => candidate.runId === relationship.runId,
				) !== index,
		)
	)
		issues.push({
			code: "input.run-relationships-invalid",
			message:
				"Run relationships require unique, external, digest-bound depends-on or supersedes identities.",
		});
	if (
		input.kind === "fresh" &&
		(input.runRelationships?.filter(
			(relationship) => relationship.relation === "supersedes",
		).length ?? 0) > 1
	)
		issues.push({
			code: "input.run-relationship-supersedes-multiple",
			message: "A fresh successor may supersede exactly one predecessor run.",
		});
	return issues.length > 0 ? issues : null;
}

function effectIntent(
	state: ForbinProductionRunState,
	effect: ForbinProductionEffect,
): Extract<ForbinProductionRunEvent, { type: "effect.intent-recorded" }> {
	const event = eventBase(
		state,
		"effect.intent-recorded",
		effect.taskId,
		effect.role,
		effect.purpose,
		effect.effectId,
		effect.payloadDigest,
	) as Extract<ForbinProductionRunEvent, { type: "effect.intent-recorded" }>;
	event.effect = effect;
	return event;
}

function observedEvent(
	state: ForbinProductionRunState,
	value: ForbinProductionObservation,
): Extract<ForbinProductionRunEvent, { type: "effect.observed" }> {
	const event = eventBase(
		state,
		"effect.observed",
		value.taskId,
		value.role,
		value.purpose,
		value.effectId,
		value.payloadDigest,
	) as Extract<ForbinProductionRunEvent, { type: "effect.observed" }>;
	event.observation = value;
	return event;
}

function workerResultEvent(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): Extract<ForbinProductionRunEvent, { type: "worker.result-recorded" }> {
	const observer = state.effects.at(-1)?.effect;
	const event = eventBase(
		state,
		"worker.result-recorded",
		observer?.taskId ?? result.taskId,
		observer?.role ?? result.role,
		observer?.purpose ?? result.purpose,
		observer?.effectId ?? result.effectId,
		forbinProductionRunDigest(result),
	) as Extract<ForbinProductionRunEvent, { type: "worker.result-recorded" }>;
	event.result = result;
	return event;
}

function eventBase(
	state: ForbinProductionRunState,
	type: ForbinProductionRunEvent["type"],
	taskId: string | null,
	role: string,
	purpose: ForbinProductionRunEvent["purpose"],
	effectId: string | null,
	payloadDigest: string,
	overrides: { generation?: number } = {},
): ForbinProductionRunEvent {
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		type,
		sequence: state.sequence + 1,
		eventId: `${state.runId}:event:${state.sequence + 1}`,
		previousDigest: state.lastEventDigest,
		runId: state.runId,
		generation: overrides.generation ?? state.generation,
		taskId,
		role,
		purpose,
		effectId,
		payloadDigest,
	} as ForbinProductionRunEvent;
}

function observation(
	effect: ForbinProductionEffect,
	outcome: ForbinProductionObservationOutcome,
	options: {
		resultCode?: ForbinProductionObservationResultCode;
		evidence: unknown;
		result: unknown;
		evidenceDigest?: string;
		resultDigest?: string;
		nextTaskId?: string | null;
		receiptDigest?: string | null;
		writeBoundary?: "not-reached" | "crossed" | "unknown";
		writesObserved?: boolean;
		sessionId?: string | null;
		messageId?: string | null;
		splitEvaluation?: ForbinProductionObservation["splitEvaluation"];
		materializationReceipt?: ForbinProductionObservation["materializationReceipt"];
		materializationVerification?: ForbinProductionObservation["materializationVerification"];
		remediationReceipt?: ForbinProductionObservation["remediationReceipt"];
		remediationEvaluation?: ForbinProductionObservation["remediationEvaluation"];
		documentationVerification?: ForbinProductionObservation["documentationVerification"];
		finalizationVerification?: ForbinProductionObservation["finalizationVerification"];
	},
): ForbinProductionObservation {
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		observationId: `${effect.effectId}:observation`,
		effectId: effect.effectId,
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		kind: effect.kind,
		payloadDigest: effect.payloadDigest,
		outcome,
		resultCode: options.resultCode ?? "none",
		evidenceDigest:
			options.evidenceDigest ?? forbinProductionRunDigest(options.evidence),
		resultDigest:
			options.resultDigest ?? forbinProductionRunDigest(options.result),
		sessionId:
			options.sessionId === undefined ? effect.sessionId : options.sessionId,
		messageId:
			options.messageId === undefined ? effect.messageId : options.messageId,
		nextTaskId: options.nextTaskId ?? null,
		receiptDigest: options.receiptDigest ?? null,
		writeBoundary: options.writeBoundary ?? "not-reached",
		writesObserved: options.writesObserved ?? false,
		splitEvaluation: options.splitEvaluation ?? null,
		materializationReceipt: options.materializationReceipt ?? null,
		materializationVerification: options.materializationVerification ?? null,
		remediationReceipt: options.remediationReceipt ?? null,
		remediationEvaluation: options.remediationEvaluation ?? null,
		documentationVerification: options.documentationVerification ?? null,
		finalizationVerification: options.finalizationVerification ?? null,
	};
}

function relevantSplitState(
	backlog: ForbinBacklogObservation,
	parentTaskId: string,
): Record<string, unknown> {
	const byId = new Map(backlog.tasks.map((task) => [task.taskId, task]));
	const parent = byId.get(parentTaskId);
	if (!parent) throw new Error("Fresh split parent evidence is unavailable.");
	const lineage = [];
	let cursor = parent.parentTaskId;
	const seen = new Set<string>();
	while (cursor) {
		if (seen.has(cursor)) throw new Error("Split lineage contains a cycle.");
		seen.add(cursor);
		const task = byId.get(cursor);
		if (!task)
			throw new Error(`Split lineage evidence is missing for ${cursor}.`);
		lineage.push({ id: task.taskId, fingerprint: task.fingerprint });
		cursor = task.parentTaskId;
	}
	const prerequisiteIds = new Set(parent.dependencyTaskIds);
	const pending = [...parent.dependencyTaskIds];
	while (pending.length > 0) {
		const id = pending.shift() as string;
		const task = byId.get(id);
		if (!task)
			throw new Error(`Split prerequisite evidence is missing for ${id}.`);
		for (const dependency of task.dependencyTaskIds) {
			if (!prerequisiteIds.has(dependency)) {
				prerequisiteIds.add(dependency);
				pending.push(dependency);
			}
		}
	}
	const generatedChildren = parent.subtaskIds.flatMap((id) => {
		const task = byId.get(id);
		if (!task?.generatedChildProvenance) return [];
		return [
			{
				id,
				taskId: id,
				fingerprint: task.fingerprint,
				provenance: task.generatedChildProvenance,
			},
		];
	});
	const relevantIds = new Set([
		parentTaskId,
		...lineage.map((entry) => entry.id),
		...prerequisiteIds,
		...parent.subtaskIds,
	]);
	const downstreamBarriers = backlog.tasks
		.filter(
			(task) =>
				!relevantIds.has(task.taskId) &&
				task.dependencyTaskIds.some((id) =>
					[parentTaskId, ...parent.subtaskIds].includes(id),
				),
		)
		.map((task) => ({ id: task.taskId, fingerprint: task.fingerprint }));
	const included = new Set([
		...relevantIds,
		...downstreamBarriers.map((entry) => entry.id),
	]);
	return {
		parent: { id: parent.taskId, fingerprint: parent.fingerprint },
		lineage,
		prerequisites: [...prerequisiteIds]
			.sort()
			.map((id) => ({ id, fingerprint: byId.get(id)?.fingerprint as string })),
		generatedChildren: generatedChildren.sort((left, right) =>
			left.taskId.localeCompare(right.taskId),
		),
		downstreamBarriers: downstreamBarriers.sort((left, right) =>
			left.id.localeCompare(right.id),
		),
		unrelatedActiveTasks: backlog.tasks
			.filter((task) => !included.has(task.taskId))
			.map((task) => ({ id: task.taskId, fingerprint: task.fingerprint })),
	};
}

async function readDocumentationOutput(
	repositoryRoot: string,
	output: ForbinProductionDocumentationOutput,
): Promise<Buffer> {
	const root = await realpath(repositoryRoot);
	const candidate = resolve(root, output.path);
	const relativePath = relative(root, candidate);
	if (
		relativePath === "" ||
		relativePath === ".." ||
		relativePath.startsWith(`..${sep}`)
	) {
		throw new Error("Documentation output must remain inside the repository.");
	}
	const metadata = await lstat(candidate);
	if (!metadata.isFile() || metadata.isSymbolicLink()) {
		throw new Error(
			"Documentation output must be one regular non-symlink file.",
		);
	}
	const resolved = await realpath(candidate);
	const resolvedRelative = relative(root, resolved);
	if (resolvedRelative === ".." || resolvedRelative.startsWith(`..${sep}`)) {
		throw new Error("Documentation output resolved outside the repository.");
	}
	return readFile(resolved);
}

function sameStrings(left: string[], right: string[]): boolean {
	return (
		left.length === right.length &&
		left.every((value, index) => value === right[index])
	);
}

function finalizationTaskSnapshot(
	task: ForbinBacklogTaskEvidence,
): ForbinProductionFinalizationTaskSnapshot {
	return {
		taskId: task.taskId,
		status: task.status,
		parentTaskId: task.parentTaskId,
		dependencyTaskIds: [...task.dependencyTaskIds],
		subtaskIds: [...task.subtaskIds],
		modifiedPaths: [...task.modifiedPaths],
		generatedChildProvenance: task.generatedChildProvenance,
		criteria: task.criteria.map((criterion) => ({ ...criterion })),
		fingerprint: task.fingerprint,
	};
}

function sameFinalizationTaskMeaning(
	baseline: ForbinProductionFinalizationTaskSnapshot,
	current: ForbinBacklogTaskEvidence,
): boolean {
	return (
		baseline.taskId === current.taskId &&
		baseline.parentTaskId === current.parentTaskId &&
		sameStrings(baseline.dependencyTaskIds, current.dependencyTaskIds) &&
		sameStrings(baseline.subtaskIds, current.subtaskIds) &&
		sameStrings(baseline.modifiedPaths, current.modifiedPaths) &&
		baseline.generatedChildProvenance === current.generatedChildProvenance &&
		baseline.criteria.length === current.criteria.length &&
		baseline.criteria.every((criterion, index) => {
			const observed = current.criteria[index];
			return (
				observed?.index === criterion.index && observed.text === criterion.text
			);
		})
	);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function splitLifecycleResultCode(
	action: ReturnType<typeof evaluateForbinSplitLifecycle>["action"],
): ForbinProductionObservationResultCode {
	if (
		["proceed", "inspect-known-materialization-and-continue"].includes(action)
	) {
		return "split-materialize";
	}
	if (action === "request-owner") return "split-owner-required";
	if (action === "dispatch-split-reviser") return "split-revision-required";
	return "split-stop";
}

function blockedObservation(
	effect: ForbinProductionEffect,
	code: string,
	evidence: unknown,
): ForbinProductionObservation {
	return observation(effect, "blocked", {
		evidence: { code, evidence },
		result: { code, evidence },
		receiptDigest: effect.payload.receiptDigest,
		writeBoundary: "not-reached",
		writesObserved: false,
	});
}

function hostExecution(
	result: OpencodeProductionHostResult<ForbinProductionObservation>,
	effect: ForbinProductionEffect,
): ForbinProductionEffectExecution {
	return result.valid
		? { observation: result.value }
		: {
				observation: blockedObservation(
					effect,
					"host-adapter-rejected",
					result.issues,
				),
			};
}

function reconciliationExecution(
	result: OpencodeProductionHostResult<OpencodeProductionReconciliation>,
	effect: ForbinProductionEffect,
): ForbinProductionEffectExecution {
	return result.valid
		? {
				observation: result.value.observation,
				...(result.value.workerResult
					? { workerResult: result.value.workerResult }
					: {}),
			}
		: {
				observation: blockedObservation(
					effect,
					"host-adapter-rejected",
					result.issues,
				),
			};
}

function ambiguousFootprint(
	runId: string,
	effectId: string,
): ForbinMutationFootprint {
	return {
		runId,
		effectId,
		taskIds: [],
		paths: [],
		completeness: "unknown",
		effect: "uncertain",
		writeBoundary: "unknown",
		writesObserved: true,
	};
}

function failure(
	runId: string,
	status: "blocked" | "failed",
	issues: Array<{ code: string; message: string }>,
	state: ForbinProductionRunState | null = null,
): ForbinProductionControllerResult {
	return {
		version: FORBIN_PRODUCTION_CONTROLLER_VERSION,
		status,
		runId,
		state,
		issues,
	};
}
