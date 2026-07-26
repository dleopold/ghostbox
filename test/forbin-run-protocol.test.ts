import { describe, expect, it } from "vitest";
import {
	FORBIN_FUTURE_EFFECT_BOUNDARIES,
	FORBIN_RUN_PROTOCOL_VERSION,
	type ForbinRunAcceptedEvent,
	type ForbinRunEffect,
	type ForbinRunEvent,
	type ForbinRunObservationOutcome,
	canonicalForbinRunJson,
	forbinRunDigest,
	forbinRunEventDigest,
	replayForbinRun,
} from "../src/commands/forbin-run-protocol.js";

function accepted(): ForbinRunAcceptedEvent {
	return {
		version: FORBIN_RUN_PROTOCOL_VERSION,
		type: "run.accepted",
		sequence: 1,
		eventId: "event-1",
		previousDigest: null,
		runId: "run-task-88-1",
		generation: 1,
		requestedTaskIds: ["TASK-88.1", "TASK-89"],
		modes: {
			reviewMode: "auto",
			splitMode: "bounded",
			repairMode: "bounded",
		},
		repository: "/repo",
		workerRole: "gb-task-runner",
		authorizationDigest: forbinRunDigest({ user: "approved" }),
	};
}

function plan(
	events: ForbinRunEvent[],
	effect: ForbinRunEffect,
): ForbinRunEvent[] {
	const previous = events.at(-1);
	if (!previous) throw new Error("prior event required");
	return [
		...events,
		{
			version: 1,
			type: "effect.planned",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinRunEventDigest(previous),
			effect,
		},
	];
}

function observe(
	events: ForbinRunEvent[],
	effect: ForbinRunEffect,
	outcome: ForbinRunObservationOutcome,
	identity: { sessionId?: string | null; messageId?: string | null } = {},
): ForbinRunEvent[] {
	const previous = events.at(-1);
	if (!previous) throw new Error("prior event required");
	return [
		...events,
		{
			version: 1,
			type: "effect.observed",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinRunEventDigest(previous),
			observation: {
				version: 1,
				observationId: `observation-${events.length + 1}`,
				effectId: effect.effectId,
				runId: effect.runId,
				generation: effect.generation,
				kind: effect.kind,
				outcome,
				payloadDigest: effect.payloadDigest,
				sessionId: identity.sessionId ?? null,
				messageId: identity.messageId ?? null,
				writeBoundary: [
					"dispatch-worker",
					"reconcile-worker",
					"abort-worker",
				].includes(effect.kind)
					? "unknown"
					: "not-reached",
			},
		},
	];
}

function next(events: ForbinRunEvent[]): ForbinRunEffect {
	const result = replayForbinRun(events);
	if (!result.valid || !result.nextEffects[0]) {
		throw new Error(`expected next effect: ${JSON.stringify(result)}`);
	}
	return result.nextEffects[0];
}

function throughSession(): {
	events: ForbinRunEvent[];
	sessionId: string;
} {
	let events: ForbinRunEvent[] = [accepted()];
	const compatibility = next(events);
	events = observe(plan(events, compatibility), compatibility, "compatible");
	const createSession = next(events);
	events = observe(
		plan(events, createSession),
		createSession,
		"session-created",
		{ sessionId: "session-1" },
	);
	return { events, sessionId: "session-1" };
}

function throughDispatch(): {
	events: ForbinRunEvent[];
	sessionId: string;
	messageId: string;
} {
	const session = throughSession();
	const dispatch = next(session.events);
	const messageId = `${dispatch.runId}-g1-message-${dispatch.sequence}`;
	return {
		events: observe(
			plan(session.events, dispatch),
			dispatch,
			"dispatch-accepted",
			{ sessionId: session.sessionId, messageId },
		),
		sessionId: session.sessionId,
		messageId,
	};
}

describe("Forbin durable run protocol", () => {
	it("replays accepted events to byte-identical state and next effects", () => {
		const events = [accepted()];
		const first = replayForbinRun(events);
		const second = replayForbinRun(JSON.parse(JSON.stringify(events)));

		expect(first).toEqual(second);
		expect(first.valid).toBe(true);
		if (!first.valid) throw new Error("expected valid replay");
		expect(canonicalForbinRunJson(first.state)).toBe(
			canonicalForbinRunJson(second.valid ? second.state : null),
		);
		expect(first.nextEffects).toEqual([
			expect.objectContaining({
				kind: "check-host-compatibility",
				writeCapable: false,
			}),
		]);
	});

	it("requires the exact derived effect before any external work", () => {
		const events: ForbinRunEvent[] = [accepted()];
		const effect = next(events);
		const planned = plan(events, { ...effect, payloadDigest: "0".repeat(64) });

		expect(replayForbinRun(planned)).toMatchObject({
			valid: false,
			issues: [{ code: "effect.not-derived" }],
		});
	});

	it("persists a write-capable dispatch intent before host invocation", () => {
		const session = throughSession();
		const dispatch = next(session.events);
		const result = replayForbinRun(plan(session.events, dispatch));

		expect(dispatch).toMatchObject({
			kind: "dispatch-worker",
			writeCapable: true,
		});
		expect(result).toMatchObject({
			valid: true,
			state: {
				phase: "dispatch-planned",
				outstandingEffectId: dispatch.effectId,
				authorization: { status: "consumed", writeBoundary: "unknown" },
				worker: {
					sessionId: session.sessionId,
					messageId: `${dispatch.runId}-g1-message-${dispatch.sequence}`,
					status: "dispatch-planned",
				},
			},
			nextEffects: [],
		});
	});

	it("reconciles an indeterminate dispatch without proposing redispatch", () => {
		const session = throughSession();
		const dispatch = next(session.events);
		const messageId = `${dispatch.runId}-g1-message-${dispatch.sequence}`;
		const events = observe(
			plan(session.events, dispatch),
			dispatch,
			"dispatch-indeterminate",
			{ sessionId: session.sessionId, messageId },
		);
		const result = replayForbinRun(events);

		expect(result).toMatchObject({
			valid: true,
			state: {
				phase: "dispatch-indeterminate",
				worker: { status: "indeterminate" },
			},
			nextEffects: [
				expect.objectContaining({
					kind: "reconcile-worker",
					writeCapable: false,
				}),
			],
		});
		expect(
			result.valid &&
				result.nextEffects.some((effect) => effect.kind === "dispatch-worker"),
		).toBe(false);
	});

	it("fails closed on unknown keys, gaps, stale identities, and digest drift", () => {
		const extra = { ...accepted(), unexpected: true };
		expect(replayForbinRun([extra])).toMatchObject({
			valid: false,
			issues: [{ code: "event.invalid" }],
		});

		const base: ForbinRunEvent[] = [accepted()];
		const effect = next(base);
		const planned = plan(base, effect);
		const gap = structuredClone(planned);
		if (gap[1]) gap[1].sequence = 3;
		expect(replayForbinRun(gap)).toMatchObject({
			valid: false,
			issues: [{ code: "journal.sequence-gap" }],
		});

		const drift = structuredClone(planned);
		if (drift[1] && drift[1].type === "effect.planned") {
			drift[1].previousDigest = "f".repeat(64);
		}
		expect(replayForbinRun(drift)).toMatchObject({
			valid: false,
			issues: [{ code: "journal.digest-chain-mismatch" }],
		});

		const observed = observe(planned, effect, "compatible");
		if (observed[2]?.type === "effect.observed") {
			observed[2].observation.runId = "stale-run";
		}
		expect(replayForbinRun(observed)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.identity-mismatch" }],
		});
	});

	it("rejects duplicate observation identities across different effects", () => {
		const session = throughSession();
		const duplicate = structuredClone(session.events);
		const firstObservation = duplicate.find(
			(event) => event.type === "effect.observed",
		);
		const last = duplicate.at(-1);
		if (
			firstObservation?.type !== "effect.observed" ||
			last?.type !== "effect.observed"
		) {
			throw new Error("expected observations");
		}
		last.observation.observationId = firstObservation.observation.observationId;

		expect(replayForbinRun(duplicate)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.duplicate-identity" }],
		});
	});

	it("binds abort authorization and evidence to the exact active worker", () => {
		const dispatched = throughDispatch();
		const previous = dispatched.events.at(-1) as ForbinRunEvent;
		const wrongAuthorization: ForbinRunEvent[] = [
			...dispatched.events,
			{
				version: 1,
				type: "worker.abort-authorized",
				sequence: dispatched.events.length + 1,
				eventId: `event-${dispatched.events.length + 1}`,
				previousDigest: forbinRunEventDigest(previous),
				runId: "run-task-88-1",
				generation: 1,
				sessionId: dispatched.sessionId,
				messageId: dispatched.messageId,
				authorizationDigest: "f".repeat(64),
			},
		];
		expect(replayForbinRun(wrongAuthorization)).toMatchObject({
			valid: false,
			issues: [{ code: "abort.authorization-invalid" }],
		});

		const authorization = accepted().authorizationDigest;
		const authorized: ForbinRunEvent[] = [
			...dispatched.events,
			{
				version: 1,
				type: "worker.abort-authorized",
				sequence: dispatched.events.length + 1,
				eventId: `event-${dispatched.events.length + 1}`,
				previousDigest: forbinRunEventDigest(previous),
				runId: "run-task-88-1",
				generation: 1,
				sessionId: dispatched.sessionId,
				messageId: dispatched.messageId,
				authorizationDigest: authorization,
			},
		];
		const abortEffect = next(authorized);
		const wrongAbortIdentity = observe(
			plan(authorized, abortEffect),
			abortEffect,
			"abort-accepted",
			{ sessionId: dispatched.sessionId, messageId: "wrong-message" },
		);
		expect(replayForbinRun(wrongAbortIdentity)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.abort-identity-mismatch" }],
		});
	});

	it("does not authorize abort after terminal worker evidence", () => {
		const dispatched = throughDispatch();
		const reconcile = next(dispatched.events);
		const completed = observe(
			plan(dispatched.events, reconcile),
			reconcile,
			"worker-completed",
			{
				sessionId: dispatched.sessionId,
				messageId: dispatched.messageId,
			},
		);
		const previous = completed.at(-1) as ForbinRunEvent;
		completed.push({
			version: 1,
			type: "worker.abort-authorized",
			sequence: completed.length + 1,
			eventId: `event-${completed.length + 1}`,
			previousDigest: forbinRunEventDigest(previous),
			runId: "run-task-88-1",
			generation: 1,
			sessionId: dispatched.sessionId,
			messageId: dispatched.messageId,
			authorizationDigest: accepted().authorizationDigest,
		});

		expect(replayForbinRun(completed)).toMatchObject({
			valid: false,
			issues: [{ code: "abort.authorization-invalid" }],
		});
	});

	it.each(["abort-accepted", "abort-indeterminate"] as const)(
		"never authorizes a repeated abort after %s",
		(outcome) => {
			const dispatched = throughDispatch();
			const previous = dispatched.events.at(-1) as ForbinRunEvent;
			let events: ForbinRunEvent[] = [
				...dispatched.events,
				{
					version: 1,
					type: "worker.abort-authorized",
					sequence: dispatched.events.length + 1,
					eventId: `event-${dispatched.events.length + 1}`,
					previousDigest: forbinRunEventDigest(previous),
					runId: "run-task-88-1",
					generation: 1,
					sessionId: dispatched.sessionId,
					messageId: dispatched.messageId,
					authorizationDigest: accepted().authorizationDigest,
				},
			];
			const abort = next(events);
			events = observe(plan(events, abort), abort, outcome, {
				sessionId: dispatched.sessionId,
				messageId: dispatched.messageId,
			});
			const last = events.at(-1) as ForbinRunEvent;
			events.push({
				version: 1,
				type: "worker.abort-authorized",
				sequence: events.length + 1,
				eventId: `event-${events.length + 1}`,
				previousDigest: forbinRunEventDigest(last),
				runId: "run-task-88-1",
				generation: 1,
				sessionId: dispatched.sessionId,
				messageId: dispatched.messageId,
				authorizationDigest: accepted().authorizationDigest,
			});

			expect(replayForbinRun(events)).toMatchObject({
				valid: false,
				issues: [{ code: "abort.authorization-invalid" }],
			});
		},
	);

	it("validates worker identity before accepting blocked observations", () => {
		const session = throughSession();
		const dispatch = next(session.events);
		expect(
			replayForbinRun(
				observe(plan(session.events, dispatch), dispatch, "blocked"),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "observation.worker-identity-mismatch" }],
		});

		const dispatched = throughDispatch();
		const reconcile = next(dispatched.events);
		expect(
			replayForbinRun(
				observe(plan(dispatched.events, reconcile), reconcile, "blocked", {
					sessionId: dispatched.sessionId,
					messageId: "wrong",
				}),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "observation.reconciliation-identity-mismatch" }],
		});

		const prior = dispatched.events.at(-1) as ForbinRunEvent;
		const authorized: ForbinRunEvent[] = [
			...dispatched.events,
			{
				version: 1,
				type: "worker.abort-authorized",
				sequence: dispatched.events.length + 1,
				eventId: `event-${dispatched.events.length + 1}`,
				previousDigest: forbinRunEventDigest(prior),
				runId: "run-task-88-1",
				generation: 1,
				sessionId: dispatched.sessionId,
				messageId: dispatched.messageId,
				authorizationDigest: accepted().authorizationDigest,
			},
		];
		const abort = next(authorized);
		expect(
			replayForbinRun(
				observe(plan(authorized, abort), abort, "blocked", {
					sessionId: dispatched.sessionId,
					messageId: "wrong",
				}),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "observation.abort-identity-mismatch" }],
		});
	});

	it("keeps future helper boundaries typed without executing them", () => {
		expect(FORBIN_FUTURE_EFFECT_BOUNDARIES).toMatchObject({
			"evaluate-recovery-policy":
				"FORBIN_RECOVERY_TRANSITIONS and evaluateForbinHandoffAssemblyScenario",
			"evaluate-split-lifecycle": "evaluateForbinSplitLifecycle",
			"prepare-materialization": "prepareForbinMaterializationBundle",
			"prepare-remediation": "prepareForbinRemediationBundle",
			"evaluate-remediation": "evaluateForbinRemediationBundleReceiptInput",
		});
	});
});
