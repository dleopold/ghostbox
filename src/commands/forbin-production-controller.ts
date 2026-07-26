import {
	type ForbinBacklogObservation,
	type ForbinExecutionGraph,
	type ForbinExecutionRecord,
	type ForbinMutationFootprint,
	type ForbinReadCommand,
	type ForbinWorktreeObservation,
	compileForbinExecutionGraph,
	evaluateForbinRelevantOverlap,
	observeForbinBacklog,
	observeForbinWorktree,
} from "./forbin-execution-graph.js";
import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionCleanupAcknowledgement,
	type ForbinProductionEffect,
	type ForbinProductionObservation,
	type ForbinProductionObservationOutcome,
	type ForbinProductionObservationResultCode,
	type ForbinProductionOwnerDecision,
	type ForbinProductionRecoveryRecord,
	type ForbinProductionRunEvent,
	type ForbinProductionRunModes,
	type ForbinProductionRunResumedEvent,
	type ForbinProductionRunStartedEvent,
	type ForbinProductionRunState,
	type ForbinProductionWorkerResult,
	bindForbinProductionCanonicalHandoff,
	canonicalForbinProductionRunJson,
	forbinProductionEventDigest,
	forbinProductionRunDigest,
	replayForbinProductionRun,
} from "./forbin-production-run-protocol.js";
import {
	type ForbinProductionLedgerInspection,
	type ForbinProductionLedgerReceipt,
	type ForbinProductionRepositoryOwnership,
	acquireForbinProductionRepositoryOwnership,
	appendForbinProductionRunEvent,
	inspectForbinProductionRun,
	listForbinProductionRuns,
} from "./forbin-run-store.js";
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
	phaseAdapters?: Partial<
		Record<ForbinProductionEffect["kind"], ForbinProductionPhaseAdapter>
	>;
	hooks?: ForbinProductionControllerHooks;
	nextOwnerDecision?: (
		state: ForbinProductionRunState,
	) => Promise<ForbinProductionOwnerDecision | null>;
	signal?: AbortSignal;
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

const TASK_ID = /^TASK-[1-9]\d*(?:\.[1-9]\d*)*$/;
const RUN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const DIGEST = /^[a-f0-9]{64}$/;
const REPOSITORY_MUTATION_KINDS = new Set<ForbinProductionEffect["kind"]>([
	"worker.dispatch",
	"bundle.prepare-materialization",
	"bundle.evaluate-materialization",
	"bundle.prepare-remediation",
	"bundle.evaluate-remediation",
	"worker.document",
	"worker.finalize",
]);
const LATER_PHASE_KINDS = new Set<ForbinProductionEffect["kind"]>([
	"helper.evaluate-split",
	"bundle.prepare-materialization",
	"bundle.evaluate-materialization",
	"worker.review",
	"bundle.prepare-remediation",
	"bundle.evaluate-remediation",
	"worker.document",
	"worker.finalize",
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
		const payload: ForbinProductionRunStartedEvent["payload"] = {
			requestedTaskIds: [...input.requestedTaskIds],
			modes: { ...input.modes },
			repositoryIdentityDigest: this.#ownership.repositoryIdentityDigest,
			parentSessionId: input.parentSessionId,
			authorizationDigest: input.authorizationDigest,
			materialGenerationDigest: input.materialGenerationDigest,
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
			previousRecords: executionRecords(state, backlog, inspected.value.events),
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
			if (effect.kind === "worker.dispatch") {
				const handoff = await this.#options.buildCanonicalHandoff(
					effect,
					this.#context(state),
				);
				effect = bindForbinProductionCanonicalHandoff(effect, handoff);
				this.#handoffs.set(effect.effectId, handoff);
			}
			const intent = effectIntent(state, effect);
			if (!(await this.#append(intent)))
				return this.#appendFailure(state.runId);
			await this.#options.hooks?.afterIntent?.(effect);
			const current = this.#validState();
			const rawExecution = effect.writeCapable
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
		}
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
		const records = executionRecords(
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
		for (const summary of inventory.value.runs) {
			if (summary.runId === activeRunId) continue;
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
	};
}

function blockedObservation(
	effect: ForbinProductionEffect,
	code: string,
	evidence: unknown,
): ForbinProductionObservation {
	return observation(effect, "blocked", {
		evidence: { code, evidence },
		result: { code, evidence },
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

function executionRecords(
	state: ForbinProductionRunState,
	backlog: ForbinBacklogObservation,
	events: ForbinProductionRunEvent[],
): ForbinExecutionRecord[] {
	const results = events.flatMap((event) =>
		event.type === "worker.result-recorded" ? [event.result] : [],
	);
	return state.touchedTaskIds.flatMap((taskId) => {
		const taskEvidence = backlog.tasks.find((task) => task.taskId === taskId);
		if (!taskEvidence) return [];
		const taskResults = state.effects
			.filter((entry) => entry.effect.taskId === taskId)
			.map((entry) => entry.effect.effectId);
		const taskResultsForTask = results.filter(
			(result) => result.taskId === taskId,
		);
		const completed = taskResultsForTask.some(
			(result) =>
				result.purpose === "finalize-task" && result.status === "done",
		);
		const uncertain = state.unresolvedEffectIds.some((effectId) =>
			taskResults.includes(effectId),
		);
		const partial = taskResultsForTask.some((result) =>
			[
				"partial",
				"blocked",
				"failed",
				"unsafe",
				"application-safety-stop",
			].includes(result.status),
		);
		return [
			{
				taskId,
				state: completed
					? "completed"
					: uncertain
						? "uncertain"
						: partial
							? "partial"
							: "pending",
				authorizationConsumed: state.authorization.status === "consumed",
				writeBoundary: state.authorization.writeBoundary,
				taskEvidence,
			},
		];
	});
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
