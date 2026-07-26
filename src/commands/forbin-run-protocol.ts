import {
	canonicalBundleDigest,
	canonicalBundleJson,
} from "./forbin-private-bundle-store.js";

export const FORBIN_RUN_PROTOCOL_VERSION = 1;

export type ForbinRunEffectKind =
	| "check-host-compatibility"
	| "create-worker-session"
	| "dispatch-worker"
	| "reconcile-worker"
	| "abort-worker"
	| "observe-backlog"
	| "observe-worktree"
	| "evaluate-recovery-policy"
	| "evaluate-split-lifecycle"
	| "prepare-materialization"
	| "evaluate-materialization"
	| "prepare-remediation"
	| "evaluate-remediation"
	| "review-task"
	| "route-documentation"
	| "finalize-task"
	| "cleanup-private-bundle";

export type ForbinRunObservationOutcome =
	| "compatible"
	| "session-created"
	| "dispatch-accepted"
	| "dispatch-indeterminate"
	| "worker-completed"
	| "worker-aborted"
	| "worker-error"
	| "abort-accepted"
	| "abort-indeterminate"
	| "blocked";

export type ForbinRunPhase =
	| "accepted"
	| "host-compatible"
	| "session-created"
	| "dispatch-planned"
	| "dispatch-acknowledged"
	| "dispatch-indeterminate"
	| "worker-observed"
	| "abort-authorized"
	| "abort-indeterminate"
	| "paused"
	| "terminal";

export interface ForbinRunModes {
	reviewMode: "auto" | "ask" | "off";
	splitMode: "bounded" | "ask" | "off";
	repairMode: "bounded" | "ask" | "off";
}

export interface ForbinRunEffect {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	effectId: string;
	runId: string;
	generation: number;
	sequence: number;
	kind: ForbinRunEffectKind;
	taskId: string | null;
	sessionId: string | null;
	messageId: string | null;
	payloadDigest: string;
	writeCapable: boolean;
}

export interface ForbinRunObservation {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	observationId: string;
	effectId: string;
	runId: string;
	generation: number;
	kind: ForbinRunEffectKind;
	outcome: ForbinRunObservationOutcome;
	payloadDigest: string;
	sessionId: string | null;
	messageId: string | null;
	writeBoundary: "not-reached" | "unknown" | "crossed";
}

export interface ForbinRunAcceptedEvent {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	type: "run.accepted";
	sequence: 1;
	eventId: string;
	previousDigest: null;
	runId: string;
	generation: number;
	requestedTaskIds: string[];
	modes: ForbinRunModes;
	repository: string;
	workerRole: string;
	authorizationDigest: string;
}

export interface ForbinEffectPlannedEvent {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	type: "effect.planned";
	sequence: number;
	eventId: string;
	previousDigest: string;
	effect: ForbinRunEffect;
}

export interface ForbinEffectObservedEvent {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	type: "effect.observed";
	sequence: number;
	eventId: string;
	previousDigest: string;
	observation: ForbinRunObservation;
}

export interface ForbinAbortAuthorizedEvent {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	type: "worker.abort-authorized";
	sequence: number;
	eventId: string;
	previousDigest: string;
	runId: string;
	generation: number;
	sessionId: string;
	messageId: string;
	authorizationDigest: string;
}

export interface ForbinRunPausedEvent {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	type: "run.paused";
	sequence: number;
	eventId: string;
	previousDigest: string;
	runId: string;
	generation: number;
	reason: string;
}

export interface ForbinRunTerminatedEvent {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	type: "run.terminated";
	sequence: number;
	eventId: string;
	previousDigest: string;
	runId: string;
	generation: number;
	outcome: "done" | "blocked" | "failed" | "unsafe";
	reason: string;
}

export type ForbinRunEvent =
	| ForbinRunAcceptedEvent
	| ForbinEffectPlannedEvent
	| ForbinEffectObservedEvent
	| ForbinAbortAuthorizedEvent
	| ForbinRunPausedEvent
	| ForbinRunTerminatedEvent;

export interface ForbinRunState {
	version: typeof FORBIN_RUN_PROTOCOL_VERSION;
	runId: string;
	generation: number;
	requestedTaskIds: string[];
	modes: ForbinRunModes;
	repository: string;
	workerRole: string;
	authorization: {
		digest: string;
		status: "available" | "consumed";
		writeBoundary: "not-reached" | "unknown" | "crossed";
	};
	phase: ForbinRunPhase;
	sequence: number;
	lastEventDigest: string;
	eventIds: string[];
	observationIds: string[];
	effects: Array<{
		effect: ForbinRunEffect;
		status: "planned" | "observed";
		observation: ForbinRunObservation | null;
	}>;
	outstandingEffectId: string | null;
	worker: {
		sessionId: string | null;
		messageId: string | null;
		status:
			| "not-created"
			| "created"
			| "dispatch-planned"
			| "running"
			| "indeterminate"
			| "completed"
			| "aborted"
			| "error";
	};
	abort: {
		status:
			| "not-requested"
			| "authorized"
			| "planned"
			| "acknowledged"
			| "indeterminate";
		attemptCount: number;
	};
	budgets: {
		transportRecoveriesUsed: number;
		workerRetriesUsed: number;
		noProgressCount: number;
	};
	review: { status: "not-started"; passes: number };
	remediation: { status: "not-started"; attempts: number };
	pause: { reason: string } | null;
	cleanup: { pendingBundleIds: string[] };
	terminal: {
		outcome: "done" | "blocked" | "failed" | "unsafe";
		reason: string;
	} | null;
}

export interface ForbinRunProtocolIssue {
	code: string;
	path: string;
	message: string;
	disposition: "terminal";
}

export type ForbinRunReplayResult =
	| {
			version: typeof FORBIN_RUN_PROTOCOL_VERSION;
			valid: true;
			state: ForbinRunState;
			nextEffects: ForbinRunEffect[];
			stateDigest: string;
			issues: [];
	  }
	| {
			version: typeof FORBIN_RUN_PROTOCOL_VERSION;
			valid: false;
			state: null;
			nextEffects: [];
			stateDigest: null;
			issues: ForbinRunProtocolIssue[];
	  };

export const FORBIN_FUTURE_EFFECT_BOUNDARIES = {
	"observe-backlog": "Fresh Backlog task, dependency, and relationship reads.",
	"observe-worktree": "Fresh Git worktree and concrete changed-path reads.",
	"evaluate-recovery-policy":
		"FORBIN_RECOVERY_TRANSITIONS and evaluateForbinHandoffAssemblyScenario",
	"evaluate-split-lifecycle": "evaluateForbinSplitLifecycle",
	"prepare-materialization": "prepareForbinMaterializationBundle",
	"evaluate-materialization": "evaluateForbinMaterializationBundleReceiptInput",
	"prepare-remediation": "prepareForbinRemediationBundle",
	"evaluate-remediation": "evaluateForbinRemediationBundleReceiptInput",
	"review-task": "Fresh gb-reviewer request and typed result.",
	"route-documentation": "Fresh bounded Scribe request and typed result.",
	"finalize-task": "Fresh finalization worker and Backlog reread.",
	"cleanup-private-bundle":
		"Digest-bound materialization or remediation cleanup.",
} as const satisfies Partial<Record<ForbinRunEffectKind, string>>;

export function canonicalForbinRunJson(value: unknown): string {
	return canonicalBundleJson(value);
}

export function forbinRunDigest(value: unknown): string {
	return canonicalBundleDigest(value);
}

export function forbinRunEventDigest(event: ForbinRunEvent): string {
	return forbinRunDigest(event);
}

export function forbinRunEffectPayloadDigest(input: {
	runId: string;
	generation: number;
	kind: ForbinRunEffectKind;
	taskId: string | null;
	repository: string;
	workerRole: string;
	sessionId: string | null;
	messageId: string | null;
}): string {
	return forbinRunDigest({
		version: FORBIN_RUN_PROTOCOL_VERSION,
		...input,
	});
}

export function replayForbinRun(input: unknown): ForbinRunReplayResult {
	if (!Array.isArray(input) || input.length === 0) {
		return invalid("journal.empty", "$", "Run journal must contain events.");
	}
	const events: ForbinRunEvent[] = [];
	for (const [index, value] of input.entries()) {
		const event = parseEvent(value);
		if (!event) {
			return invalid(
				"event.invalid",
				`$[${index}]`,
				"Event must use one exact supported version-1 shape.",
			);
		}
		events.push(event);
	}

	const accepted = events[0];
	if (accepted?.type !== "run.accepted") {
		return invalid(
			"journal.first-event-invalid",
			"$[0].type",
			"The first event must be run.accepted.",
		);
	}
	let state = initialState(accepted);
	let previousDigest = forbinRunEventDigest(accepted);
	for (let index = 1; index < events.length; index += 1) {
		const event = events[index];
		if (!event) continue;
		if (event.sequence !== index + 1) {
			return invalid(
				"journal.sequence-gap",
				`$[${index}].sequence`,
				"Event sequence must be contiguous and one-based.",
			);
		}
		if (event.previousDigest !== previousDigest) {
			return invalid(
				"journal.digest-chain-mismatch",
				`$[${index}].previousDigest`,
				"Event previousDigest must bind the exact prior event.",
			);
		}
		if (state.eventIds.includes(event.eventId)) {
			return invalid(
				"journal.duplicate-event",
				`$[${index}].eventId`,
				"Event identities must be unique within a run.",
			);
		}
		const applied = applyEvent(state, event);
		if ("issue" in applied) return invalid(...applied.issue);
		state = applied.state;
		previousDigest = forbinRunEventDigest(event);
	}
	state.lastEventDigest = previousDigest;
	return {
		version: FORBIN_RUN_PROTOCOL_VERSION,
		valid: true,
		state,
		nextEffects: deriveForbinRunNextEffects(state),
		stateDigest: forbinRunDigest(state),
		issues: [],
	};
}

export function deriveForbinRunNextEffects(
	state: ForbinRunState,
): ForbinRunEffect[] {
	if (state.outstandingEffectId !== null || state.terminal !== null) return [];
	let kind: ForbinRunEffectKind | null = null;
	switch (state.phase) {
		case "accepted":
			kind = "check-host-compatibility";
			break;
		case "host-compatible":
			kind = "create-worker-session";
			break;
		case "session-created":
			kind = "dispatch-worker";
			break;
		case "dispatch-acknowledged":
		case "dispatch-indeterminate":
		case "abort-indeterminate":
			kind = "reconcile-worker";
			break;
		case "abort-authorized":
			kind = "abort-worker";
			break;
		default:
			return [];
	}
	const sequence = state.sequence + 1;
	const taskId = state.requestedTaskIds[0] ?? null;
	const sessionId = state.worker.sessionId;
	const messageId =
		kind === "dispatch-worker"
			? `${state.runId}-g${state.generation}-message-${sequence}`
			: state.worker.messageId;
	const payloadDigest = forbinRunEffectPayloadDigest({
		runId: state.runId,
		generation: state.generation,
		kind,
		taskId,
		repository: state.repository,
		workerRole: state.workerRole,
		sessionId,
		messageId,
	});
	return [
		{
			version: FORBIN_RUN_PROTOCOL_VERSION,
			effectId: `${state.runId}:g${state.generation}:e${sequence}:${kind}`,
			runId: state.runId,
			generation: state.generation,
			sequence,
			kind,
			taskId,
			sessionId,
			messageId,
			payloadDigest,
			writeCapable: kind === "dispatch-worker",
		},
	];
}

function initialState(event: ForbinRunAcceptedEvent): ForbinRunState {
	return {
		version: FORBIN_RUN_PROTOCOL_VERSION,
		runId: event.runId,
		generation: event.generation,
		requestedTaskIds: [...event.requestedTaskIds],
		modes: { ...event.modes },
		repository: event.repository,
		workerRole: event.workerRole,
		authorization: {
			digest: event.authorizationDigest,
			status: "available",
			writeBoundary: "not-reached",
		},
		phase: "accepted",
		sequence: 1,
		lastEventDigest: forbinRunEventDigest(event),
		eventIds: [event.eventId],
		observationIds: [],
		effects: [],
		outstandingEffectId: null,
		worker: { sessionId: null, messageId: null, status: "not-created" },
		abort: { status: "not-requested", attemptCount: 0 },
		budgets: {
			transportRecoveriesUsed: 0,
			workerRetriesUsed: 0,
			noProgressCount: 0,
		},
		review: { status: "not-started", passes: 0 },
		remediation: { status: "not-started", attempts: 0 },
		pause: null,
		cleanup: { pendingBundleIds: [] },
		terminal: null,
	};
}

function applyEvent(
	state: ForbinRunState,
	event: Exclude<ForbinRunEvent, ForbinRunAcceptedEvent>,
): { state: ForbinRunState } | { issue: [string, string, string] } {
	if (state.terminal !== null) {
		return {
			issue: [
				"transition.after-terminal",
				"event.type",
				"Terminal run state is absorbing.",
			],
		};
	}
	const next = structuredClone(state);
	next.sequence = event.sequence;
	next.eventIds.push(event.eventId);
	next.lastEventDigest = forbinRunEventDigest(event);

	if (event.type === "effect.planned") {
		const expected = deriveForbinRunNextEffects(state)[0];
		if (
			!expected ||
			canonicalForbinRunJson(expected) !== canonicalForbinRunJson(event.effect)
		) {
			return {
				issue: [
					"effect.not-derived",
					"event.effect",
					"A planned effect must exactly equal the reducer-derived next effect.",
				],
			};
		}
		next.effects.push({
			effect: event.effect,
			status: "planned",
			observation: null,
		});
		next.outstandingEffectId = event.effect.effectId;
		if (event.effect.kind === "dispatch-worker") {
			next.phase = "dispatch-planned";
			next.worker.status = "dispatch-planned";
			next.worker.messageId = event.effect.messageId;
			next.authorization.status = "consumed";
			next.authorization.writeBoundary = "unknown";
		}
		if (event.effect.kind === "abort-worker") {
			next.abort.status = "planned";
		}
		return { state: next };
	}

	if (event.type === "effect.observed") {
		if (state.observationIds.includes(event.observation.observationId)) {
			return {
				issue: [
					"observation.duplicate-identity",
					"event.observation.observationId",
					"Observation identities must be unique within a run.",
				],
			};
		}
		if (state.outstandingEffectId !== event.observation.effectId) {
			return {
				issue: [
					"observation.effect-mismatch",
					"event.observation.effectId",
					"Observation must match the one outstanding effect.",
				],
			};
		}
		const entry = next.effects.find(
			(candidate) => candidate.effect.effectId === event.observation.effectId,
		);
		if (!entry || entry.status !== "planned") {
			return {
				issue: [
					"observation.duplicate-or-missing",
					"event.observation",
					"Observation requires one previously planned, unobserved effect.",
				],
			};
		}
		if (
			event.observation.runId !== state.runId ||
			event.observation.generation !== state.generation ||
			event.observation.kind !== entry.effect.kind ||
			event.observation.payloadDigest !== entry.effect.payloadDigest
		) {
			return {
				issue: [
					"observation.identity-mismatch",
					"event.observation",
					"Observation must bind the exact run, generation, effect kind, and payload digest.",
				],
			};
		}
		const transition = applyObservation(next, entry.effect, event.observation);
		if (transition) return { issue: transition };
		entry.status = "observed";
		entry.observation = event.observation;
		next.observationIds.push(event.observation.observationId);
		next.outstandingEffectId = null;
		return { state: next };
	}

	if (event.runId !== state.runId || event.generation !== state.generation) {
		return {
			issue: [
				"event.identity-mismatch",
				"event",
				"Event must bind the active run and generation.",
			],
		};
	}
	if (event.type === "worker.abort-authorized") {
		if (
			state.outstandingEffectId !== null ||
			state.abort.status !== "not-requested" ||
			!(["running", "indeterminate"] as const).includes(
				state.worker.status as "running" | "indeterminate",
			) ||
			!state.worker.sessionId ||
			!state.worker.messageId ||
			event.sessionId !== state.worker.sessionId ||
			event.messageId !== state.worker.messageId ||
			event.authorizationDigest !== state.authorization.digest
		) {
			return {
				issue: [
					"abort.authorization-invalid",
					"event",
					"Abort authorization requires the exact active worker identity and no outstanding effect.",
				],
			};
		}
		next.phase = "abort-authorized";
		next.abort = { status: "authorized", attemptCount: 1 };
		return { state: next };
	}
	if (event.type === "run.paused") {
		if (state.outstandingEffectId !== null) {
			return {
				issue: [
					"pause.outstanding-effect",
					"event",
					"A run with an outstanding effect must be reconciled, not rewritten as a clean pause.",
				],
			};
		}
		next.phase = "paused";
		next.pause = { reason: event.reason };
		return { state: next };
	}
	next.phase = "terminal";
	next.terminal = { outcome: event.outcome, reason: event.reason };
	return { state: next };
}

function applyObservation(
	state: ForbinRunState,
	effect: ForbinRunEffect,
	observation: ForbinRunObservation,
): [string, string, string] | null {
	const permitted: Partial<
		Record<ForbinRunEffectKind, ForbinRunObservationOutcome[]>
	> = {
		"check-host-compatibility": ["compatible", "blocked"],
		"create-worker-session": ["session-created", "blocked"],
		"dispatch-worker": [
			"dispatch-accepted",
			"dispatch-indeterminate",
			"blocked",
		],
		"reconcile-worker": [
			"worker-completed",
			"worker-aborted",
			"worker-error",
			"dispatch-indeterminate",
			"abort-indeterminate",
			"blocked",
		],
		"abort-worker": ["abort-accepted", "abort-indeterminate", "blocked"],
	};
	if (!permitted[effect.kind]?.includes(observation.outcome)) {
		return [
			"observation.outcome-invalid",
			"event.observation.outcome",
			"Observation outcome is not valid for the planned effect kind.",
		];
	}
	const identityIssue = validateObservationIdentity(state, effect, observation);
	if (identityIssue) return identityIssue;
	if (observation.outcome === "blocked") {
		state.phase = "paused";
		state.pause = { reason: `Effect ${effect.kind} was blocked.` };
		return null;
	}
	switch (effect.kind) {
		case "check-host-compatibility":
			state.phase = "host-compatible";
			break;
		case "create-worker-session":
			if (!observation.sessionId) {
				return [
					"observation.session-missing",
					"event.observation.sessionId",
					"Session creation requires a correlated session identity.",
				];
			}
			state.phase = "session-created";
			state.worker.sessionId = observation.sessionId;
			state.worker.status = "created";
			break;
		case "dispatch-worker":
			if (
				!observation.sessionId ||
				!observation.messageId ||
				observation.sessionId !== state.worker.sessionId ||
				observation.messageId !== state.worker.messageId
			) {
				return [
					"observation.worker-identity-mismatch",
					"event.observation",
					"Dispatch observation must match the pre-persisted session and message identity.",
				];
			}
			state.authorization.writeBoundary = observation.writeBoundary;
			if (observation.outcome === "dispatch-accepted") {
				state.phase = "dispatch-acknowledged";
				state.worker.status = "running";
			} else {
				state.phase = "dispatch-indeterminate";
				state.worker.status = "indeterminate";
			}
			break;
		case "abort-worker":
			state.abort.status =
				observation.outcome === "abort-accepted"
					? "acknowledged"
					: "indeterminate";
			state.phase =
				observation.outcome === "abort-accepted"
					? "dispatch-acknowledged"
					: "abort-indeterminate";
			break;
		case "reconcile-worker":
			if (
				observation.sessionId !== state.worker.sessionId ||
				observation.messageId !== state.worker.messageId
			) {
				return [
					"observation.reconciliation-identity-mismatch",
					"event.observation",
					"Reconciliation must bind the exact worker session and message.",
				];
			}
			if (
				observation.outcome === "dispatch-indeterminate" ||
				observation.outcome === "abort-indeterminate"
			) {
				state.phase =
					observation.outcome === "abort-indeterminate"
						? "abort-indeterminate"
						: "dispatch-indeterminate";
				state.worker.status = "indeterminate";
			} else {
				state.phase = "worker-observed";
				state.worker.status =
					observation.outcome === "worker-completed"
						? "completed"
						: observation.outcome === "worker-aborted"
							? "aborted"
							: "error";
			}
			break;
	}
	return null;
}

function validateObservationIdentity(
	state: ForbinRunState,
	effect: ForbinRunEffect,
	observation: ForbinRunObservation,
): [string, string, string] | null {
	if (effect.kind === "check-host-compatibility") {
		if (
			observation.sessionId !== null ||
			observation.messageId !== null ||
			observation.writeBoundary !== "not-reached"
		) {
			return [
				"observation.preflight-identity-mismatch",
				"event.observation",
				"Compatibility evidence must remain before worker identity and write boundaries.",
			];
		}
	}
	if (effect.kind === "create-worker-session") {
		if (
			(observation.outcome === "blocked"
				? observation.sessionId !== null
				: !observation.sessionId) ||
			observation.messageId !== null ||
			observation.writeBoundary !== "not-reached"
		) {
			return [
				"observation.session-identity-mismatch",
				"event.observation",
				"Session evidence must bind one created session only after successful creation.",
			];
		}
	}
	if (effect.kind === "dispatch-worker") {
		if (
			observation.sessionId !== state.worker.sessionId ||
			observation.messageId !== state.worker.messageId ||
			observation.writeBoundary === "not-reached"
		) {
			return [
				"observation.worker-identity-mismatch",
				"event.observation",
				"Dispatch evidence must bind the exact worker identity and retain write uncertainty.",
			];
		}
	}
	if (effect.kind === "reconcile-worker" || effect.kind === "abort-worker") {
		if (
			observation.sessionId !== state.worker.sessionId ||
			observation.messageId !== state.worker.messageId ||
			observation.writeBoundary === "not-reached"
		) {
			return [
				`observation.${effect.kind === "abort-worker" ? "abort" : "reconciliation"}-identity-mismatch`,
				"event.observation",
				"Worker lifecycle evidence must bind the exact worker identity and retain write uncertainty.",
			];
		}
	}
	return null;
}

function parseEvent(value: unknown): ForbinRunEvent | null {
	if (!isRecord(value) || value.version !== FORBIN_RUN_PROTOCOL_VERSION)
		return null;
	switch (value.type) {
		case "run.accepted":
			return parseAccepted(value);
		case "effect.planned":
			return parsePlanned(value);
		case "effect.observed":
			return parseObserved(value);
		case "worker.abort-authorized":
			return parseAbortAuthorized(value);
		case "run.paused":
			return parsePaused(value);
		case "run.terminated":
			return parseTerminated(value);
		default:
			return null;
	}
}

function parseAccepted(
	value: Record<string, unknown>,
): ForbinRunAcceptedEvent | null {
	if (
		!hasExactKeys(value, [
			"version",
			"type",
			"sequence",
			"eventId",
			"previousDigest",
			"runId",
			"generation",
			"requestedTaskIds",
			"modes",
			"repository",
			"workerRole",
			"authorizationDigest",
		]) ||
		value.type !== "run.accepted" ||
		value.sequence !== 1 ||
		value.previousDigest !== null ||
		!nonEmpty(value.eventId) ||
		!nonEmpty(value.runId) ||
		!positiveInteger(value.generation) ||
		!uniqueNonEmptyStrings(value.requestedTaskIds) ||
		!parseModes(value.modes) ||
		!nonEmpty(value.repository) ||
		!nonEmpty(value.workerRole) ||
		!digest(value.authorizationDigest)
	)
		return null;
	return value as unknown as ForbinRunAcceptedEvent;
}

function parsePlanned(
	value: Record<string, unknown>,
): ForbinEffectPlannedEvent | null {
	if (
		!hasCommonEventKeys(value, ["effect"]) ||
		value.type !== "effect.planned" ||
		!parseEffect(value.effect)
	)
		return null;
	return value as unknown as ForbinEffectPlannedEvent;
}

function parseObserved(
	value: Record<string, unknown>,
): ForbinEffectObservedEvent | null {
	if (
		!hasCommonEventKeys(value, ["observation"]) ||
		value.type !== "effect.observed" ||
		!parseObservation(value.observation)
	)
		return null;
	return value as unknown as ForbinEffectObservedEvent;
}

function parseAbortAuthorized(
	value: Record<string, unknown>,
): ForbinAbortAuthorizedEvent | null {
	if (
		!hasCommonEventKeys(value, [
			"runId",
			"generation",
			"sessionId",
			"messageId",
			"authorizationDigest",
		]) ||
		value.type !== "worker.abort-authorized" ||
		!nonEmpty(value.runId) ||
		!positiveInteger(value.generation) ||
		!nonEmpty(value.sessionId) ||
		!nonEmpty(value.messageId) ||
		!digest(value.authorizationDigest)
	)
		return null;
	return value as unknown as ForbinAbortAuthorizedEvent;
}

function parsePaused(
	value: Record<string, unknown>,
): ForbinRunPausedEvent | null {
	if (
		!hasCommonEventKeys(value, ["runId", "generation", "reason"]) ||
		value.type !== "run.paused" ||
		!nonEmpty(value.runId) ||
		!positiveInteger(value.generation) ||
		!nonEmpty(value.reason)
	)
		return null;
	return value as unknown as ForbinRunPausedEvent;
}

function parseTerminated(
	value: Record<string, unknown>,
): ForbinRunTerminatedEvent | null {
	if (
		!hasCommonEventKeys(value, ["runId", "generation", "outcome", "reason"]) ||
		value.type !== "run.terminated" ||
		!nonEmpty(value.runId) ||
		!positiveInteger(value.generation) ||
		!["done", "blocked", "failed", "unsafe"].includes(String(value.outcome)) ||
		!nonEmpty(value.reason)
	)
		return null;
	return value as unknown as ForbinRunTerminatedEvent;
}

function parseEffect(value: unknown): value is ForbinRunEffect {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"effectId",
			"runId",
			"generation",
			"sequence",
			"kind",
			"taskId",
			"sessionId",
			"messageId",
			"payloadDigest",
			"writeCapable",
		])
	)
		return false;
	return (
		value.version === FORBIN_RUN_PROTOCOL_VERSION &&
		nonEmpty(value.effectId) &&
		nonEmpty(value.runId) &&
		positiveInteger(value.generation) &&
		positiveInteger(value.sequence) &&
		EFFECT_KINDS.includes(value.kind as ForbinRunEffectKind) &&
		(value.taskId === null || nonEmpty(value.taskId)) &&
		(value.sessionId === null || nonEmpty(value.sessionId)) &&
		(value.messageId === null || nonEmpty(value.messageId)) &&
		digest(value.payloadDigest) &&
		typeof value.writeCapable === "boolean"
	);
}

function parseObservation(value: unknown): value is ForbinRunObservation {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"observationId",
			"effectId",
			"runId",
			"generation",
			"kind",
			"outcome",
			"payloadDigest",
			"sessionId",
			"messageId",
			"writeBoundary",
		])
	)
		return false;
	return (
		value.version === FORBIN_RUN_PROTOCOL_VERSION &&
		nonEmpty(value.observationId) &&
		nonEmpty(value.effectId) &&
		nonEmpty(value.runId) &&
		positiveInteger(value.generation) &&
		EFFECT_KINDS.includes(value.kind as ForbinRunEffectKind) &&
		OBSERVATION_OUTCOMES.includes(
			value.outcome as ForbinRunObservationOutcome,
		) &&
		digest(value.payloadDigest) &&
		(value.sessionId === null || nonEmpty(value.sessionId)) &&
		(value.messageId === null || nonEmpty(value.messageId)) &&
		["not-reached", "unknown", "crossed"].includes(String(value.writeBoundary))
	);
}

function parseModes(value: unknown): value is ForbinRunModes {
	return (
		isRecord(value) &&
		hasExactKeys(value, ["reviewMode", "splitMode", "repairMode"]) &&
		["auto", "ask", "off"].includes(String(value.reviewMode)) &&
		["bounded", "ask", "off"].includes(String(value.splitMode)) &&
		["bounded", "ask", "off"].includes(String(value.repairMode))
	);
}

function hasCommonEventKeys(
	value: Record<string, unknown>,
	rest: string[],
): boolean {
	return (
		hasExactKeys(value, [
			"version",
			"type",
			"sequence",
			"eventId",
			"previousDigest",
			...rest,
		]) &&
		positiveInteger(value.sequence) &&
		value.sequence !== 1 &&
		nonEmpty(value.eventId) &&
		digest(value.previousDigest)
	);
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
	const actual = Object.keys(value).sort();
	const expected = [...keys].sort();
	return (
		actual.length === expected.length &&
		actual.every((key, index) => key === expected[index])
	);
}

function uniqueNonEmptyStrings(value: unknown): value is string[] {
	return (
		Array.isArray(value) &&
		value.length > 0 &&
		value.every(nonEmpty) &&
		new Set(value).size === value.length
	);
}

function positiveInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function nonEmpty(value: unknown): value is string {
	return typeof value === "string" && value.length > 0;
}

function digest(value: unknown): value is string {
	return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

const EFFECT_KINDS: ForbinRunEffectKind[] = [
	"check-host-compatibility",
	"create-worker-session",
	"dispatch-worker",
	"reconcile-worker",
	"abort-worker",
	"observe-backlog",
	"observe-worktree",
	"evaluate-recovery-policy",
	"evaluate-split-lifecycle",
	"prepare-materialization",
	"evaluate-materialization",
	"prepare-remediation",
	"evaluate-remediation",
	"review-task",
	"route-documentation",
	"finalize-task",
	"cleanup-private-bundle",
];

const OBSERVATION_OUTCOMES: ForbinRunObservationOutcome[] = [
	"compatible",
	"session-created",
	"dispatch-accepted",
	"dispatch-indeterminate",
	"worker-completed",
	"worker-aborted",
	"worker-error",
	"abort-accepted",
	"abort-indeterminate",
	"blocked",
];

function invalid(
	code: string,
	path: string,
	message: string,
): ForbinRunReplayResult {
	return {
		version: FORBIN_RUN_PROTOCOL_VERSION,
		valid: false,
		state: null,
		nextEffects: [],
		stateDigest: null,
		issues: [{ code, path, message, disposition: "terminal" }],
	};
}
