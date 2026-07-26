import { describe, expect, it } from "vitest";
import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionCleanupAcknowledgement,
	type ForbinProductionEffect,
	type ForbinProductionObservationOutcome,
	type ForbinProductionObservationResultCode,
	type ForbinProductionOwnerDecision,
	type ForbinProductionRecoveryRecord,
	type ForbinProductionRunEvent,
	type ForbinProductionRunResumedEvent,
	type ForbinProductionRunStartedEvent,
	type ForbinProductionWorkerResult,
	type ForbinProductionWorkerResultStatus,
	bindForbinProductionCanonicalHandoff,
	canonicalForbinProductionRunJson,
	forbinProductionEventDigest,
	forbinProductionRunDigest,
	replayForbinProductionRun,
} from "../src/commands/forbin-production-run-protocol.js";

const digest = (value: unknown) => forbinProductionRunDigest(value);

function started(
	modes: Partial<ForbinProductionRunStartedEvent["payload"]["modes"]> = {},
	requestedTaskIds = ["TASK-88.3"],
): ForbinProductionRunStartedEvent {
	const payload: ForbinProductionRunStartedEvent["payload"] = {
		requestedTaskIds,
		modes: {
			reviewMode: modes.reviewMode ?? "auto",
			splitMode: modes.splitMode ?? "bounded",
			repairMode: modes.repairMode ?? "bounded",
		},
		repositoryIdentityDigest: digest("repository"),
		parentSessionId: "forbin-session-1",
		authorizationDigest: digest("fresh-authorization"),
		materialGenerationDigest: digest("material-generation-1"),
	};
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		type: "run.started",
		sequence: 1,
		eventId: "event-1",
		previousDigest: null,
		runId: "run-task-88-3",
		generation: 1,
		taskId: null,
		role: "controller",
		purpose: "compile-run",
		effectId: null,
		payloadDigest: digest(payload),
		payload,
	};
}

function next(events: ForbinProductionRunEvent[]): ForbinProductionEffect {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.nextEffects[0]) {
		throw new Error(`expected next effect: ${JSON.stringify(replay)}`);
	}
	const effect = replay.nextEffects[0];
	return effect.kind === "worker.dispatch"
		? bindForbinProductionCanonicalHandoff(effect, {
				version: 2,
				effectId: effect.effectId,
				taskId: effect.taskId,
				role: effect.role,
				purpose: effect.purpose,
			})
		: effect;
}

function appendIntent(
	events: ForbinProductionRunEvent[],
	effect = next(events),
): ForbinProductionRunEvent[] {
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: 2,
			type: "effect.intent-recorded",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: effect.runId,
			generation: effect.generation,
			taskId: effect.taskId,
			role: effect.role,
			purpose: effect.purpose,
			effectId: effect.effectId,
			payloadDigest: effect.payloadDigest,
			effect,
		},
	];
}

function appendObservation(
	events: ForbinProductionRunEvent[],
	effect: ForbinProductionEffect,
	options: {
		outcome: ForbinProductionObservationOutcome;
		resultCode?: ForbinProductionObservationResultCode;
		nextTaskId?: string | null;
		receiptDigest?: string | null;
		sessionId?: string | null;
		messageId?: string | null;
		writeBoundary?: "not-reached" | "crossed" | "unknown";
		writesObserved?: boolean;
		resultDigest?: string;
	} = { outcome: "read-complete" },
): ForbinProductionRunEvent[] {
	const previous = events.at(-1) as ForbinProductionRunEvent;
	const writeBoundary =
		options.writeBoundary ?? (effect.writeCapable ? "crossed" : "not-reached");
	const observation = {
		version: 2 as const,
		observationId: `observation-${events.length + 1}`,
		effectId: effect.effectId,
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		kind: effect.kind,
		payloadDigest: effect.payloadDigest,
		outcome: options.outcome,
		resultCode: options.resultCode ?? "none",
		evidenceDigest: digest({ evidence: events.length + 1 }),
		resultDigest: options.resultDigest ?? digest({ result: events.length + 1 }),
		sessionId:
			options.sessionId === undefined ? effect.sessionId : options.sessionId,
		messageId:
			options.messageId === undefined ? effect.messageId : options.messageId,
		nextTaskId: options.nextTaskId ?? null,
		receiptDigest: options.receiptDigest ?? null,
		writeBoundary,
		writesObserved: options.writesObserved ?? effect.writeCapable,
	};
	return [
		...events,
		{
			version: 2,
			type: "effect.observed",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: effect.runId,
			generation: effect.generation,
			taskId: effect.taskId,
			role: effect.role,
			purpose: effect.purpose,
			effectId: effect.effectId,
			payloadDigest: effect.payloadDigest,
			observation,
		},
	];
}

function applyEffect(
	events: ForbinProductionRunEvent[],
	options: Parameters<typeof appendObservation>[2],
): { events: ForbinProductionRunEvent[]; effect: ForbinProductionEffect } {
	const effect = next(events);
	const planned = appendIntent(events, effect);
	return { events: appendObservation(planned, effect, options), effect };
}

function throughWorkerCompleted(
	modes: Partial<ForbinProductionRunStartedEvent["payload"]["modes"]> = {},
	dispatchWriteBoundary: "crossed" | "unknown" = "crossed",
): { events: ForbinProductionRunEvent[]; effect: ForbinProductionEffect } {
	let events: ForbinProductionRunEvent[] = [started(modes)];
	({ events } = applyEffect(events, {
		outcome: "read-complete",
		nextTaskId: "TASK-88.3",
	}));
	return runWorkerFromScheduling(events, dispatchWriteBoundary);
}

function runWorkerFromScheduling(
	initialEvents: ForbinProductionRunEvent[],
	dispatchWriteBoundary: "crossed" | "unknown" = "crossed",
): { events: ForbinProductionRunEvent[]; effect: ForbinProductionEffect } {
	let events = initialEvents;
	({ events } = applyEffect(events, { outcome: "read-complete" }));
	({ events } = applyEffect(events, {
		outcome: "read-complete",
		resultCode: "history-clear",
	}));
	({ events } = applyEffect(events, { outcome: "compatible" }));
	({ events } = applyEffect(events, {
		outcome: "session-created",
		sessionId: "worker-session-1",
	}));
	({ events } = applyEffect(events, {
		outcome: "dispatch-accepted",
		writeBoundary: dispatchWriteBoundary,
		writesObserved: dispatchWriteBoundary === "crossed",
	}));
	const completed = applyEffect(events, { outcome: "worker-completed" });
	return completed;
}

function appendWorkerResult(
	events: ForbinProductionRunEvent[],
	effect: ForbinProductionEffect,
	status: ForbinProductionWorkerResultStatus,
	options: {
		progressDigest?: string;
		receiptDigest?: string | null;
		writeBoundary?: "not-reached" | "crossed" | "unknown";
		writesObserved?: boolean;
		recoveryEvidence?: ForbinProductionWorkerResult["recoveryEvidence"];
	} = {},
): {
	events: ForbinProductionRunEvent[];
	result: ForbinProductionWorkerResult;
} {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error("valid replay required");
	const dispatchBinding = effect.payload.workerDispatchBinding;
	const origin =
		effect.kind === "worker.reconcile" && dispatchBinding
			? replay.state.effects.find(
					(entry) => entry.effect.effectId === dispatchBinding.effectId,
				)?.effect
			: effect;
	if (!origin) throw new Error("worker result origin required");
	const writeBoundary =
		options.writeBoundary ??
		(origin.purpose === "review-task" || status === "handoff-assembly-no-write"
			? "not-reached"
			: "crossed");
	const noWriteStateDigest = digest({
		taskId: origin.taskId,
		inputDigest: origin.payload.inputDigest,
	});
	const result: ForbinProductionWorkerResult = {
		version: 2,
		resultId: `result-${events.length + 1}`,
		effectId: origin.effectId,
		runId: origin.runId,
		generation: origin.generation,
		taskId: origin.taskId as string,
		role: origin.role,
		purpose: origin.purpose as ForbinProductionWorkerResult["purpose"],
		payloadDigest: origin.payloadDigest,
		status,
		controlDigest: digest({ status, event: events.length + 1 }),
		progressDigest:
			options.progressDigest ?? digest({ progress: events.length + 1 }),
		receiptDigest: options.receiptDigest ?? null,
		writeBoundary,
		writesObserved: options.writesObserved ?? writeBoundary === "crossed",
		recoveryEvidence:
			options.recoveryEvidence !== undefined
				? options.recoveryEvidence
				: status === "handoff-assembly-no-write"
					? {
							inputDigest: origin.payload.inputDigest,
							baselineStateDigest: noWriteStateDigest,
							currentStateDigest: noWriteStateDigest,
							authorizationDigest: replay.state.authorization.digest,
							writeBoundary: "not-reached",
							writesObserved: false,
							authorizationConsumed: false,
						}
					: null,
	};
	const boundEvents =
		effect.kind === "worker.reconcile"
			? events.map((event, index) =>
					index === events.length - 1 && event.type === "effect.observed"
						? {
								...event,
								observation: {
									...event.observation,
									resultDigest: digest(result),
								},
							}
						: event,
				)
			: events;
	const previous = boundEvents.at(-1) as ForbinProductionRunEvent;
	return {
		events: [
			...boundEvents,
			{
				version: 2,
				type: "worker.result-recorded",
				sequence: events.length + 1,
				eventId: `event-${events.length + 1}`,
				previousDigest: forbinProductionEventDigest(previous),
				runId: result.runId,
				generation: effect.generation,
				taskId: effect.taskId,
				role: effect.role,
				purpose: effect.purpose,
				effectId: effect.effectId,
				payloadDigest: digest(result),
				result,
			},
		],
		result,
	};
}

function finishCurrentTask(
	events: ForbinProductionRunEvent[],
	completedEffect: ForbinProductionEffect,
): ForbinProductionRunEvent[] {
	let result = appendWorkerResult(events, completedEffect, "review-ready");
	const reviewed = applyEffect(result.events, { outcome: "worker-completed" });
	result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
	const documented = applyEffect(result.events, {
		outcome: "worker-completed",
	});
	result = appendWorkerResult(
		documented.events,
		documented.effect,
		"documentation-completed",
	);
	const finalized = applyEffect(result.events, { outcome: "worker-completed" });
	return appendWorkerResult(finalized.events, finalized.effect, "done").events;
}

function appendOwnerDecision(
	events: ForbinProductionRunEvent[],
	decision: ForbinProductionOwnerDecision,
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error("valid replay required");
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: 2,
			type: "owner.decision-recorded",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation,
			taskId: replay.state.activeTaskId,
			role: "owner",
			purpose: replay.state.activePurpose,
			effectId: decision.targetEffectId,
			payloadDigest: digest(decision),
			decision,
		},
	];
}

function appendRecovery(
	events: ForbinProductionRunEvent[],
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.state.expectedRecovery) {
		throw new Error("expected recovery required");
	}
	const expected = replay.state.expectedRecovery;
	const recovery: ForbinProductionRecoveryRecord = {
		version: 2,
		recoveryId: `recovery-${events.length + 1}`,
		transition: expected.transition,
		disposition: expected.disposition,
		inputDigest: expected.inputDigest,
		budgetKey: expected.budgetKey,
		attempt: expected.attempt,
		limit: expected.limit,
		downstream: expected.downstream,
	};
	const previous = events.at(-1) as ForbinProductionRunEvent;
	const effectId = replay.state.effects.at(-1)?.effect.effectId ?? null;
	return [
		...events,
		{
			version: 2,
			type: "recovery.disposition-recorded",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation,
			taskId: replay.state.activeTaskId,
			role: "controller",
			purpose: "evaluate-recovery",
			effectId,
			payloadDigest: digest(recovery),
			recovery,
		},
	];
}

function evaluateAndRecordRecovery(
	events: ForbinProductionRunEvent[],
): ForbinProductionRunEvent[] {
	const evaluated = applyEffect(events, {
		outcome: "helper-complete",
		resultCode: "recovery-confirmed",
	}).events;
	return appendRecovery(evaluated);
}

function appendCleanupAcknowledgement(
	events: ForbinProductionRunEvent[],
	cleanupEffect: ForbinProductionEffect,
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error("valid replay required");
	const pending = replay.state.pendingCleanup.find(
		(item) => item.cleanupEffectId === cleanupEffect.effectId,
	);
	if (!pending?.resultDigest) throw new Error("pending cleanup required");
	const cleanupObservation = replay.state.effects.find(
		(entry) => entry.effect.effectId === cleanupEffect.effectId,
	)?.observation;
	if (!cleanupObservation) throw new Error("cleanup observation required");
	const acknowledgement: ForbinProductionCleanupAcknowledgement = {
		version: 2,
		acknowledgementId: `ack-${events.length + 1}`,
		receiptDigest: pending.receiptDigest,
		sourceEffectId: pending.sourceEffectId,
		cleanupEffectId: cleanupEffect.effectId,
		resultDigest: pending.resultDigest,
		rereadDigest: cleanupObservation.evidenceDigest,
		status: "acknowledged",
	};
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: 2,
			type: "cleanup.acknowledged",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation,
			taskId: replay.state.activeTaskId,
			role: "controller",
			purpose: "cleanup-private-bundle",
			effectId: cleanupEffect.effectId,
			payloadDigest: digest(acknowledgement),
			acknowledgement,
		},
	];
}

function appendTermination(
	events: ForbinProductionRunEvent[],
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.state.pendingTerminal) {
		throw new Error("pending terminal required");
	}
	const previous = events.at(-1) as ForbinProductionRunEvent;
	const { outcome, reasonDigest } = replay.state.pendingTerminal;
	return [
		...events,
		{
			version: 2,
			type: "run.terminated",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation,
			taskId: replay.state.activeTaskId,
			role: "controller",
			purpose: "terminate-run",
			effectId: null,
			payloadDigest: digest({ outcome, reasonDigest }),
			outcome,
			reasonDigest,
		},
	];
}

function appendResume(
	events: ForbinProductionRunEvent[],
	resumeKind: "named" | "correction-plus-resume",
	authorizationDigest?: string,
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error("valid replay required");
	const correctionTaskId =
		resumeKind === "correction-plus-resume" ? "TASK-99" : null;
	const payload: ForbinProductionRunResumedEvent["payload"] = {
		resumeKind,
		requestedTaskIds: replay.state.requestedTaskIds,
		modes: replay.state.modes,
		parentSessionId: "forbin-session-2",
		authorizationDigest:
			authorizationDigest ?? digest(`resume-authorization-${events.length}`),
		materialGenerationDigest: digest(`material-generation-${events.length}`),
		pendingStructureDigest: digest(`pending-structure-${events.length}`),
		correctionTaskId,
		resumeEnvelopeDigest:
			resumeKind === "correction-plus-resume"
				? digest("resume-envelope")
				: null,
	};
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: 2,
			type: "run.resumed",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation + 1,
			taskId: correctionTaskId,
			role: "owner",
			purpose: "resume-run",
			effectId: null,
			payloadDigest: digest(payload),
			payload,
		},
	];
}

describe("Forbin production run protocol v2", () => {
	it("keeps production v2 separate, deterministic, and free of copied authority graphs", () => {
		const events = [started()];
		const first = replayForbinProductionRun(events);
		const second = replayForbinProductionRun(
			JSON.parse(JSON.stringify(events)),
		);

		expect(first).toEqual(second);
		expect(first.valid).toBe(true);
		if (!first.valid) throw new Error("valid replay expected");
		expect(canonicalForbinProductionRunJson(first.state)).toBe(
			canonicalForbinProductionRunJson(second.valid ? second.state : null),
		);
		expect(first.nextEffects[0]).toMatchObject({
			kind: "backlog.compile-current",
			writeCapable: false,
		});
		const stateJson = JSON.stringify(first.state);
		expect(stateJson).not.toContain('"queue"');
		expect(stateJson).not.toContain('"dependencies"');
		expect(stateJson).not.toContain('"gitState"');
		expect(
			replayForbinProductionRun([{ ...started(), version: 1 }]),
		).toMatchObject({
			valid: false,
			issues: [{ code: "event.invalid", disposition: "terminal-stop" }],
		});
	});

	it("runs the serial execution, review, documentation, finalization, and terminal path", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const documented = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(
			documented.events,
			documented.effect,
			"documentation-completed",
		);
		const finalized = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(finalized.events, finalized.effect, "done");
		const refreshed = applyEffect(result.events, {
			outcome: "read-complete",
			nextTaskId: null,
		});
		const events = appendTermination(refreshed.events);
		const replay = replayForbinProductionRun(events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				stage: "terminal",
				terminal: { outcome: "done", reconciled: true },
				review: { passes: 1 },
			},
			nextEffects: [],
		});
		expect(
			replay.valid && replay.state.effects.map((entry) => entry.effect.kind),
		).toEqual([
			"backlog.compile-current",
			"git.observe-worktree",
			"history.check-overlap",
			"host.check-compatibility",
			"worker.create-session",
			"worker.dispatch",
			"worker.reconcile",
			"worker.review",
			"worker.document",
			"worker.finalize",
			"backlog.refresh-pending",
		]);
	});

	it("refreshes authoritative pending work between serial tasks before terminating", () => {
		let events: ForbinProductionRunEvent[] = [
			started({}, ["TASK-88.3", "TASK-89"]),
		];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		let completed = runWorkerFromScheduling(events);
		events = finishCurrentTask(completed.events, completed.effect);
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "backlog.refresh-pending" }],
		});
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-89",
		}));
		completed = runWorkerFromScheduling(events);
		events = finishCurrentTask(completed.events, completed.effect);
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: null,
		}));
		events = appendTermination(events);

		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: {
				touchedTaskIds: ["TASK-88.3", "TASK-89"],
				terminal: { outcome: "done", reconciled: true },
			},
		});
	});

	it("persists compatibility, active-parent, and canonical-handoff bindings before host writes", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		const attestationDigest = digest("host-attestation");
		({ events } = applyEffect(events, {
			outcome: "compatible",
			resultDigest: attestationDigest,
		}));
		let replay = replayForbinProductionRun(events);
		if (!replay.valid || !replay.nextEffects[0])
			throw new Error("create expected");
		const create = replay.nextEffects[0];
		expect(create).toMatchObject({
			kind: "worker.create-session",
			writeCapable: true,
			payload: {
				compatibilityAttestationDigest: attestationDigest,
				parentSessionId: "forbin-session-1",
				canonicalHandoffDigest: null,
			},
		});
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		replay = replayForbinProductionRun(events);
		if (!replay.valid || !replay.nextEffects[0])
			throw new Error("dispatch expected");
		const unboundDispatch = replay.nextEffects[0];
		expect(unboundDispatch.payload).toMatchObject({
			compatibilityAttestationDigest: attestationDigest,
			parentSessionId: "forbin-session-1",
			canonicalHandoffDigest: null,
		});
		expect(
			replayForbinProductionRun(appendIntent(events, unboundDispatch)),
		).toMatchObject({ valid: false, issues: [{ code: "event.invalid" }] });

		const handoff = { version: 2, taskId: "TASK-88.3", bounded: true };
		const dispatch = bindForbinProductionCanonicalHandoff(
			unboundDispatch,
			handoff,
		);
		events = appendObservation(appendIntent(events, dispatch), dispatch, {
			outcome: "dispatch-accepted",
		});
		replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			nextEffects: [
				{
					kind: "worker.reconcile",
					payload: {
						compatibilityAttestationDigest: attestationDigest,
						parentSessionId: "forbin-session-1",
						canonicalHandoffDigest: digest(handoff),
						workerDispatchBinding: {
							effectId: dispatch.effectId,
							generation: dispatch.generation,
							payloadDigest: dispatch.payloadDigest,
						},
					},
				},
			],
		});
	});

	it("fails closed when pending refresh attempts to replay a touched task", () => {
		const completed = throughWorkerCompleted();
		const finalized = finishCurrentTask(completed.events, completed.effect);
		const replayed = applyEffect(finalized, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		});
		expect(replayForbinProductionRun(replayed.events)).toMatchObject({
			valid: false,
			issues: [{ code: "backlog.refresh-touched-task" }],
		});
	});

	it("routes bounded split materialization through same-receipt cleanup before refresh", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const split = applyEffect(result.events, {
			outcome: "helper-complete",
			resultCode: "split-materialize",
		});
		const receiptDigest = digest("materialization-receipt");
		const prepared = applyEffect(split.events, {
			outcome: "bundle-prepared",
			receiptDigest,
		});
		const evaluated = applyEffect(prepared.events, {
			outcome: "helper-complete",
			resultCode: "materialized",
			receiptDigest,
		});
		const cleanup = applyEffect(evaluated.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const events = appendCleanupAcknowledgement(cleanup.events, cleanup.effect);
		const replay = replayForbinProductionRun(events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				stage: "scheduling",
				pendingCleanup: [],
				cursor: "refresh-pending-backlog",
			},
			nextEffects: [{ kind: "backlog.refresh-pending" }],
		});
	});

	it("requires exact owner authority for ask-mode split approval", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		let replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: { gate: "owner-paused", awaiting: "owner-decision" },
			nextEffects: [],
		});
		if (!replay.valid || !replay.state.expectedOwnerDecision) {
			throw new Error("owner gate required");
		}
		const expected = replay.state.expectedOwnerDecision;
		const wrong: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "decision-wrong",
			subject: "split-approval",
			decision: "approve",
			authorizationDigest: digest("wrong"),
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: expected.targetEffectId,
		};
		expect(
			replayForbinProductionRun(appendOwnerDecision(result.events, wrong)),
		).toMatchObject({
			valid: false,
			issues: [{ code: "owner-decision.not-expected" }],
		});

		const approved = {
			...wrong,
			decisionId: "decision-approved",
			authorizationDigest: expected.inputDigest,
		};
		result.events = appendOwnerDecision(result.events, approved);
		replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: { gate: "running", cursor: "evaluate-split" },
			nextEffects: [{ kind: "helper.evaluate-split" }],
		});
	});

	it("rejects named and correction resumes while an exact owner decision is pending", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		for (const resumeKind of ["named", "correction-plus-resume"] as const) {
			expect(
				replayForbinProductionRun(appendResume(result.events, resumeKind)),
			).toMatchObject({
				valid: false,
				issues: [{ code: "resume.invalid-state" }],
			});
		}
	});

	it("models remediation approval, decline, and owner deferral without bypass", () => {
		const completed = throughWorkerCompleted({ repairMode: "ask" });
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const replay = replayForbinProductionRun(result.events);
		if (!replay.valid || !replay.state.expectedOwnerDecision) {
			throw new Error("remediation owner gate required");
		}
		const expected = replay.state.expectedOwnerDecision;
		const baseDecision: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "remediation-decision",
			subject: "remediation-approval",
			decision: "approve",
			authorizationDigest: expected.inputDigest,
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: expected.targetEffectId,
		};
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(result.events, baseDecision),
			),
		).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "bundle.prepare-remediation" }],
		});
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(result.events, {
					...baseDecision,
					decisionId: "remediation-declined",
					decision: "decline",
				}),
			),
		).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		let deferred = appendOwnerDecision(result.events, {
			...baseDecision,
			decisionId: "remediation-deferred",
			decision: "defer",
		});
		expect(replayForbinProductionRun(deferred)).toMatchObject({
			valid: true,
			state: {
				gate: "owner-paused",
				awaiting: "owner-decision",
				pause: { kind: "deferred-approval" },
			},
			nextEffects: [],
		});
		deferred = appendResume(deferred, "named");
		const resumed = replayForbinProductionRun(deferred);
		expect(resumed).toMatchObject({
			valid: true,
			state: { gate: "owner-paused", awaiting: "owner-decision" },
			nextEffects: [],
		});
		if (!resumed.valid || !resumed.state.expectedOwnerDecision) {
			throw new Error("deferred owner gate must survive resume");
		}
		const resumedApproval: ForbinProductionOwnerDecision = {
			...baseDecision,
			decisionId: "remediation-approved-after-resume",
			materialGenerationDigest:
				resumed.state.externalDigests.materialGeneration,
			targetEffectId: resumed.state.expectedOwnerDecision.targetEffectId,
			authorizationDigest: resumed.state.expectedOwnerDecision.inputDigest,
		};
		expect(
			replayForbinProductionRun(appendOwnerDecision(deferred, resumedApproval)),
		).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "bundle.prepare-remediation" }],
		});
	});

	it("rejects authority-invalid owner subject and decision combinations", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		const split = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const splitReplay = replayForbinProductionRun(split.events);
		if (!splitReplay.valid || !splitReplay.state.expectedOwnerDecision) {
			throw new Error("split owner gate required");
		}
		const expected = splitReplay.state.expectedOwnerDecision;
		const invalidApprovalPause: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "invalid-approval-pause",
			subject: "split-approval",
			decision: "pause",
			authorizationDigest: expected.inputDigest,
			materialGenerationDigest:
				splitReplay.state.externalDigests.materialGeneration,
			targetEffectId: expected.targetEffectId,
		};
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(split.events, invalidApprovalPause),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "owner-decision.combination-invalid" }],
		});

		let cleanEvents: ForbinProductionRunEvent[] = [started()];
		({ events: cleanEvents } = applyEffect(cleanEvents, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		const cleanReplay = replayForbinProductionRun(cleanEvents);
		if (!cleanReplay.valid) throw new Error("clean owner boundary required");
		const invalidPauseApprove: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "invalid-pause-approve",
			subject: "pause-run",
			decision: "approve",
			authorizationDigest: digest("invalid-pause"),
			materialGenerationDigest:
				cleanReplay.state.externalDigests.materialGeneration,
			targetEffectId: null,
		};
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(cleanEvents, invalidPauseApprove),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "owner-decision.combination-invalid" }],
		});
	});

	it("models remediation, review return, and acknowledgement-gated bundle cleanup", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receiptDigest = digest("remediation-receipt");
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
		});
		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		result = appendWorkerResult(
			remediated.events,
			remediated.effect,
			"review-ready",
			{
				receiptDigest,
			},
		);
		const cleanup = applyEffect(result.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const mismatched = appendCleanupAcknowledgement(
			cleanup.events,
			cleanup.effect,
		);
		const mismatchedAck = mismatched.at(-1);
		if (mismatchedAck?.type !== "cleanup.acknowledged")
			throw new Error("cleanup acknowledgement required");
		mismatchedAck.acknowledgement.rereadDigest = digest("wrong-reread");
		mismatchedAck.payloadDigest = digest(mismatchedAck.acknowledgement);
		expect(replayForbinProductionRun(mismatched)).toMatchObject({
			valid: false,
			issues: [{ code: "cleanup.acknowledgement-invalid" }],
		});
		const events = appendCleanupAcknowledgement(cleanup.events, cleanup.effect);
		const replay = replayForbinProductionRun(events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				stage: "review",
				cursor: "review-task",
				remediation: { attempts: 1 },
				pendingCleanup: [],
			},
			nextEffects: [{ kind: "worker.review", role: "gb-reviewer" }],
		});
	});

	it("pauses blocked receipt cleanup and retries it only after named resume", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receiptDigest = digest("blocked-cleanup-receipt");
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
		});
		const evaluationFailed = applyEffect(prepared.events, {
			outcome: "blocked",
			receiptDigest,
			writeBoundary: "not-reached",
			writesObserved: false,
		});
		const cleanup = applyEffect(evaluationFailed.events, {
			outcome: "blocked",
			receiptDigest,
			writeBoundary: "not-reached",
			writesObserved: false,
		});
		expect(
			replayForbinProductionRun(
				appendResume(cleanup.events, "correction-plus-resume"),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "resume.invalid-state" }],
		});
		const paused = evaluateAndRecordRecovery(cleanup.events);
		expect(replayForbinProductionRun(paused)).toMatchObject({
			valid: true,
			state: { gate: "recovery-paused", pendingCleanup: [{ ready: true }] },
			nextEffects: [],
		});
		expect(
			replayForbinProductionRun(appendResume(paused, "correction-plus-resume")),
		).toMatchObject({
			valid: false,
			issues: [{ code: "resume.invalid-state" }],
		});
		const resumed = appendResume(paused, "named");
		expect(replayForbinProductionRun(resumed)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "bundle.cleanup", payload: { receiptDigest } }],
		});
		const retriedCleanup = applyEffect(resumed, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const acknowledged = appendCleanupAcknowledgement(
			retriedCleanup.events,
			retriedCleanup.effect,
		);
		expect(replayForbinProductionRun(acknowledged)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		const recovered = evaluateAndRecordRecovery(acknowledged);
		expect(replayForbinProductionRun(recovered)).toMatchObject({
			valid: true,
			state: { awaiting: "termination", pendingCleanup: [] },
		});
		expect(
			replayForbinProductionRun(appendTermination(recovered)),
		).toMatchObject({
			valid: true,
			state: { terminal: { outcome: "blocked", reconciled: true } },
		});
	});

	it("binds abort authority to the exact active worker and never repeats abort", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		const dispatched = applyEffect(events, { outcome: "dispatch-accepted" });
		let replay = replayForbinProductionRun(dispatched.events);
		if (!replay.valid) throw new Error("valid dispatch expected");
		const decision: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "abort-decision",
			subject: "abort-worker",
			decision: "approve",
			authorizationDigest: digest("abort-approved"),
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: dispatched.effect.effectId,
		};
		events = appendOwnerDecision(dispatched.events, decision);
		replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({ nextEffects: [{ kind: "worker.abort" }] });
		const aborted = applyEffect(events, { outcome: "abort-accepted" });
		expect(replayForbinProductionRun(aborted.events)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "worker.reconcile" }],
		});
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(aborted.events, {
					...decision,
					decisionId: "repeat",
				}),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "owner-decision.abort-invalid" }],
		});
		const completedRace = applyEffect(aborted.events, {
			outcome: "worker-completed",
		});
		const completedResult = appendWorkerResult(
			completedRace.events,
			completedRace.effect,
			"review-ready",
		);
		const completedReplay = replayForbinProductionRun(completedResult.events);
		expect(completedReplay).toMatchObject({
			valid: true,
			state: { stage: "review", cursor: "review-task" },
			nextEffects: [{ kind: "worker.review" }],
		});
		expect(
			completedReplay.valid &&
				completedReplay.state.effects.filter(
					(entry) => entry.effect.kind === "worker.abort",
				),
		).toHaveLength(1);
		const reconciled = applyEffect(aborted.events, {
			outcome: "worker-aborted",
		});
		events = evaluateAndRecordRecovery(reconciled.events);
		events = appendTermination(events);
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: { terminal: { outcome: "aborted" } },
		});
	});

	it("routes worker errors directly through explicit failed recovery", () => {
		const completed = throughWorkerCompleted();
		const events = structuredClone(completed.events);
		const last = events.at(-1);
		if (last?.type !== "effect.observed")
			throw new Error("observation expected");
		last.observation.outcome = "worker-error";
		const replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				awaiting: null,
				expectedRecovery: { transition: "worker.error" },
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
	});

	it("preserves unresolved intent across named resume and derives read-only reconciliation", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		const dispatch = next(events);
		events = appendIntent(events, dispatch);
		events = appendResume(events, "named");
		const replay = replayForbinProductionRun(events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				generation: 2,
				unresolvedEffectIds: [dispatch.effectId],
				resumeTargetEffectId: dispatch.effectId,
			},
			nextEffects: [
				{
					kind: "worker.reconcile",
					writeCapable: false,
					payload: { targetEffectId: dispatch.effectId },
				},
			],
		});
		expect(
			replay.valid &&
				replay.nextEffects.some((effect) => effect.kind === "worker.dispatch"),
		).toBe(false);
	});

	it("keeps the root uncertain write through repeated resume and resolves the full chain", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		const dispatch = next(events);
		events = appendIntent(events, dispatch);
		events = appendResume(events, "named");
		const firstReconciliation = next(events);
		events = appendIntent(events, firstReconciliation);
		events = appendResume(events, "named");
		let replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				rootUnresolvedEffectId: dispatch.effectId,
				unresolvedEffectIds: [dispatch.effectId, firstReconciliation.effectId],
			},
			nextEffects: [
				{
					kind: "worker.reconcile",
					payload: { targetEffectId: dispatch.effectId },
				},
			],
		});
		const resolved = applyEffect(events, { outcome: "worker-completed" });
		const result = appendWorkerResult(
			resolved.events,
			resolved.effect,
			"review-ready",
		);
		expect(result.result).toMatchObject({
			effectId: dispatch.effectId,
			generation: dispatch.generation,
			payloadDigest: dispatch.payloadDigest,
		});
		const resultEvent = result.events.at(-1);
		expect(resultEvent).toMatchObject({
			type: "worker.result-recorded",
			generation: resolved.effect.generation,
			effectId: resolved.effect.effectId,
		});
		replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				rootUnresolvedEffectId: null,
				unresolvedEffectIds: [],
			},
		});
		const forged = structuredClone(result.events);
		const forgedObservation = forged.at(-2);
		const forgedResultEvent = forged.at(-1);
		if (
			forgedObservation?.type !== "effect.observed" ||
			forgedResultEvent?.type !== "worker.result-recorded"
		) {
			throw new Error("result evidence expected");
		}
		forgedResultEvent.result.effectId = resolved.effect.effectId;
		forgedResultEvent.result.generation = resolved.effect.generation;
		forgedResultEvent.result.payloadDigest = resolved.effect.payloadDigest;
		forgedObservation.observation.resultDigest = digest(
			forgedResultEvent.result,
		);
		forgedResultEvent.previousDigest =
			forbinProductionEventDigest(forgedObservation);
		forgedResultEvent.payloadDigest = digest(forgedResultEvent.result);
		expect(replayForbinProductionRun(forged)).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});
	});

	it("resumes only the exact safe boundaries of a required recovery transition", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"blocked",
		);
		const withRecoveryIntent = appendIntent(result.events);
		const afterRecoveryObservation = applyEffect(result.events, {
			outcome: "helper-complete",
			resultCode: "recovery-confirmed",
		}).events;
		for (const resumeKind of ["named", "correction-plus-resume"] as const) {
			expect(
				replayForbinProductionRun(appendResume(result.events, resumeKind)),
			).toMatchObject({
				valid: true,
				nextEffects: [{ kind: "helper.evaluate-recovery" }],
			});
			expect(
				replayForbinProductionRun(appendResume(withRecoveryIntent, resumeKind)),
			).toMatchObject({
				valid: false,
				issues: [{ code: "resume.invalid-state" }],
			});
			expect(
				replayForbinProductionRun(
					appendResume(afterRecoveryObservation, resumeKind),
				),
			).toMatchObject({
				valid: true,
				state: { awaiting: "recovery-disposition" },
			});
		}
	});

	it("consumes correction-plus-resume authority on the first resumed transition", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		const replay = replayForbinProductionRun(events);
		if (!replay.valid) throw new Error("valid replay expected");
		const pause: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "pause-decision",
			subject: "pause-run",
			decision: "pause",
			authorizationDigest: digest("pause"),
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: null,
		};
		events = appendOwnerDecision(events, pause);
		events = appendResume(events, "correction-plus-resume");
		let resumed = replayForbinProductionRun(events);
		expect(resumed).toMatchObject({
			valid: true,
			state: {
				correctionResume: { status: "available", correctionTaskId: "TASK-99" },
			},
			nextEffects: [{ kind: "git.observe-worktree" }],
		});
		const continuation = next(events);
		events = appendIntent(events, continuation);
		resumed = replayForbinProductionRun(events);
		expect(resumed).toMatchObject({
			valid: true,
			state: { correctionResume: { status: "consumed" } },
			nextEffects: [],
		});
		events = appendObservation(events, continuation, {
			outcome: "read-complete",
		});
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "history.check-overlap" }],
		});
	});

	it("rejects resume reuse of consumed and uncertain authorization identities", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const consumedReplay = replayForbinProductionRun(result.events);
		if (!consumedReplay.valid) throw new Error("consumed boundary required");
		const consumedDigest = consumedReplay.state.authorization.digest;
		const pause: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "pause-after-consumed",
			subject: "pause-run",
			decision: "pause",
			authorizationDigest: digest("pause-after-consumed"),
			materialGenerationDigest:
				consumedReplay.state.externalDigests.materialGeneration,
			targetEffectId: null,
		};
		const paused = appendOwnerDecision(result.events, pause);
		expect(
			replayForbinProductionRun(appendResume(paused, "named", consumedDigest)),
		).toMatchObject({
			valid: false,
			issues: [{ code: "resume.authorization-reuse" }],
		});

		const uncertainCompleted = throughWorkerCompleted({}, "unknown");
		const uncertainEvents = structuredClone(uncertainCompleted.events);
		const last = uncertainEvents.at(-1);
		if (last?.type !== "effect.observed") {
			throw new Error("uncertain reconciliation observation required");
		}
		last.observation.outcome = "indeterminate";
		const uncertainReplay = replayForbinProductionRun(uncertainEvents);
		if (!uncertainReplay.valid) throw new Error("uncertain boundary required");
		expect(
			replayForbinProductionRun(
				appendResume(
					uncertainEvents,
					"named",
					uncertainReplay.state.authorization.digest,
				),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "resume.authorization-reuse" }],
		});
	});

	it("records explicit terminal recovery dispositions instead of trusting worker prose", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"blocked",
		);
		let replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		result.events = evaluateAndRecordRecovery(result.events);
		replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				awaiting: "termination",
				pendingTerminal: { outcome: "blocked" },
			},
		});

		const withProse = structuredClone(completed.events);
		const bad = appendWorkerResult(
			withProse,
			completed.effect,
			"blocked",
		).events;
		const last = bad.at(-1) as unknown as { result: Record<string, unknown> };
		last.result.prose = "I think the controller should continue";
		expect(replayForbinProductionRun(bad)).toMatchObject({
			valid: false,
			issues: [{ code: "event.invalid" }],
		});
	});

	it("enforces generation-keyed split retry budgets without repeating unchanged recovery", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const unchangedDigest = digest("unchanged-split-input");
		let events = result.events;
		for (let attempt = 1; attempt <= 2; attempt += 1) {
			events = applyEffect(events, {
				outcome: "helper-complete",
				resultCode: "split-revision-required",
				resultDigest: unchangedDigest,
			}).events;
			events = evaluateAndRecordRecovery(events);
			expect(replayForbinProductionRun(events)).toMatchObject({
				valid: true,
				nextEffects: [{ kind: "helper.evaluate-split" }],
			});
		}
		events = applyEffect(events, {
			outcome: "helper-complete",
			resultCode: "split-revision-required",
			resultDigest: unchangedDigest,
		}).events;
		const evaluated = applyEffect(events, {
			outcome: "helper-complete",
			resultCode: "recovery-confirmed",
		}).events;
		expect(replayForbinProductionRun(appendRecovery(evaluated))).toMatchObject({
			valid: false,
			issues: [{ code: "recovery.budget-exhausted" }],
		});
	});

	it("stops repeated worker cycles when the no-progress budget is exhausted", () => {
		const progressDigest = digest("no-progress");
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
			{ progressDigest },
		);
		let reviewed = applyEffect(result.events, { outcome: "worker-completed" });
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix", {
			progressDigest,
		});
		const receiptDigest = digest("no-progress-remediation-receipt");
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
		});
		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		result = appendWorkerResult(
			remediated.events,
			remediated.effect,
			"review-ready",
			{ progressDigest, receiptDigest },
		);
		const cleanup = applyEffect(result.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const cleaned = appendCleanupAcknowledgement(
			cleanup.events,
			cleanup.effect,
		);
		reviewed = applyEffect(cleaned, { outcome: "worker-completed" });
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix", {
			progressDigest,
		});
		const replay = replayForbinProductionRun(result.events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				noProgressCounts: { "TASK-88.3": 3 },
				expectedRecovery: {
					transition: "worker.no-progress-exhausted",
					limit: 3,
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
	});

	it("retains no-write reports as fail-closed evidence without renewing uncertain or consumed authority", () => {
		const crossed = throughWorkerCompleted();
		const crossedResult = appendWorkerResult(
			crossed.events,
			crossed.effect,
			"handoff-assembly-no-write",
		);
		expect(replayForbinProductionRun(crossedResult.events)).toMatchObject({
			valid: true,
			state: {
				authorization: { status: "consumed", writeBoundary: "crossed" },
				expectedRecovery: {
					transition: "handoff.no-write-assembly-stop",
					disposition: "terminal-stop",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});

		const noWrite = throughWorkerCompleted({}, "unknown");
		const replayBeforeEvidence = replayForbinProductionRun(noWrite.events);
		if (!replayBeforeEvidence.valid)
			throw new Error("valid no-write boundary expected");
		const changedEvidence = {
			inputDigest: noWrite.effect.payload.inputDigest,
			baselineStateDigest: digest("baseline"),
			currentStateDigest: digest("changed"),
			authorizationDigest: replayBeforeEvidence.state.authorization.digest,
			writeBoundary: "not-reached" as const,
			writesObserved: false as const,
			authorizationConsumed: false as const,
		};
		expect(
			replayForbinProductionRun(
				appendWorkerResult(
					noWrite.events,
					noWrite.effect,
					"handoff-assembly-no-write",
					{ recoveryEvidence: changedEvidence },
				).events,
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});

		const stateDigest = digest("unchanged");
		const wrongInputEvidence = {
			...changedEvidence,
			inputDigest: digest("wrong-input"),
			baselineStateDigest: stateDigest,
			currentStateDigest: stateDigest,
		};
		expect(
			replayForbinProductionRun(
				appendWorkerResult(
					noWrite.events,
					noWrite.effect,
					"handoff-assembly-no-write",
					{ recoveryEvidence: wrongInputEvidence },
				).events,
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});

		const result = appendWorkerResult(
			noWrite.events,
			noWrite.effect,
			"handoff-assembly-no-write",
		);
		expect(replayForbinProductionRun(result.events)).toMatchObject({
			valid: true,
			state: {
				authorization: { status: "uncertain", writeBoundary: "unknown" },
				expectedRecovery: {
					transition: "handoff.no-write-assembly-stop",
					disposition: "terminal-stop",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		const stopped = evaluateAndRecordRecovery(result.events);
		expect(replayForbinProductionRun(stopped)).toMatchObject({
			valid: true,
			state: { pendingTerminal: { outcome: "blocked" } },
			nextEffects: [],
		});
	});

	it("requires exact remediation receipts before result handling or cleanup", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receiptDigest = digest("receipt-correct");
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
		});
		const wrongObservation = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest: digest("receipt-wrong"),
		});
		expect(replayForbinProductionRun(wrongObservation.events)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.receipt-mismatch" }],
		});

		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		expect(
			replayForbinProductionRun(
				appendWorkerResult(
					remediated.events,
					remediated.effect,
					"review-ready",
					{ receiptDigest: digest("receipt-wrong") },
				).events,
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});
	});

	it("cleans a remediation no-write receipt before terminal recovery without reevaluation", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receiptDigest = digest("no-write-remediation-receipt");
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
		});
		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		result = appendWorkerResult(
			remediated.events,
			remediated.effect,
			"handoff-assembly-no-write",
			{ receiptDigest },
		);
		let replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				expectedRecovery: {
					transition: "handoff.no-write-assembly-stop",
				},
			},
			nextEffects: [{ kind: "bundle.cleanup" }],
		});
		const cleanup = applyEffect(result.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		let events = appendCleanupAcknowledgement(cleanup.events, cleanup.effect);
		replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			state: { pendingCleanup: [] },
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		events = evaluateAndRecordRecovery(events);
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: { pendingTerminal: { outcome: "blocked" } },
			nextEffects: [],
		});
	});

	it("rejects invalid result-code authority and mismatched recovery task identity", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		const history = next(events);
		const invalidHistory = appendObservation(
			appendIntent(events, history),
			history,
			{ outcome: "read-complete", resultCode: "none" },
		);
		expect(replayForbinProductionRun(invalidHistory)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.result-code-invalid" }],
		});

		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"blocked",
		);
		events = applyEffect(result.events, {
			outcome: "helper-complete",
			resultCode: "recovery-confirmed",
		}).events;
		const wrongTaskRecovery = appendRecovery(events);
		const last = wrongTaskRecovery.at(-1);
		if (last?.type !== "recovery.disposition-recorded") {
			throw new Error("recovery event expected");
		}
		last.taskId = "TASK-other";
		expect(replayForbinProductionRun(wrongTaskRecovery)).toMatchObject({
			valid: false,
			issues: [{ code: "recovery.disposition-invalid" }],
		});
	});

	it("fails closed on malformed, duplicate, stale, out-of-order, and post-terminal inputs", () => {
		const base: ForbinProductionRunEvent[] = [started()];
		const extra = { ...started(), queue: ["TASK-88.3"] };
		expect(replayForbinProductionRun([extra])).toMatchObject({
			valid: false,
			issues: [{ code: "event.invalid" }],
		});

		const effect = next(base);
		const planned = appendIntent(base, effect);
		const gap = structuredClone(planned);
		if (gap[1]) gap[1].sequence = 3;
		expect(replayForbinProductionRun(gap)).toMatchObject({
			valid: false,
			issues: [{ code: "journal.sequence-gap" }],
		});

		const stale = appendObservation(planned, effect, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		});
		if (stale[2]?.type === "effect.observed")
			stale[2].observation.generation = 2;
		expect(replayForbinProductionRun(stale)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.identity-mismatch" }],
		});

		let duplicateEvents: ForbinProductionRunEvent[] = [started()];
		({ events: duplicateEvents } = applyEffect(duplicateEvents, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events: duplicateEvents } = applyEffect(duplicateEvents, {
			outcome: "read-complete",
		}));
		const observations = duplicateEvents.filter(
			(event) => event.type === "effect.observed",
		);
		if (
			observations[0]?.type === "effect.observed" &&
			observations[1]?.type === "effect.observed"
		) {
			observations[1].observation.observationId =
				observations[0].observation.observationId;
		}
		expect(replayForbinProductionRun(duplicateEvents)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.duplicate-identity" }],
		});

		let emptyEvents: ForbinProductionRunEvent[] = [started()];
		const compiled = applyEffect(emptyEvents, {
			outcome: "read-complete",
			nextTaskId: null,
		});
		emptyEvents = appendTermination(compiled.events);
		const postTerminal = [
			...emptyEvents,
			{
				...emptyEvents.at(-1),
				sequence: emptyEvents.length + 1,
				eventId: "after-terminal",
				previousDigest: forbinProductionEventDigest(
					emptyEvents.at(-1) as ForbinProductionRunEvent,
				),
			},
		] as ForbinProductionRunEvent[];
		expect(replayForbinProductionRun(postTerminal)).toMatchObject({
			valid: false,
			issues: [{ code: "transition.after-terminal" }],
		});
	});
});
