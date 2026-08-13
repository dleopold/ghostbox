import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	FORBIN_RUN_PROTOCOL_VERSION,
	type ForbinRunAcceptedEvent,
	type ForbinRunEffect,
	type ForbinRunEvent,
	type ForbinRunObservation,
	forbinRunDigest,
	forbinRunEventDigest,
	replayForbinRun,
} from "../src/commands/forbin-run-protocol.js";
import {
	acquireForbinRunLease,
	commitForbinRunDocument,
	inspectForbinRun,
	releaseForbinRunLease,
} from "../src/commands/forbin-run-store.js";
import {
	type OpencodeHttpRequest,
	type OpencodeHttpResponse,
	type OpencodeTransport,
	OpencodeWorkerHost,
	bindOpencodeCompatibilityObservation,
	bindOpencodeDispatchObservation,
	bindOpencodeReconciliationObservation,
	bindOpencodeSessionObservation,
} from "../src/commands/opencode-worker-host.js";

class ScriptedTransport implements OpencodeTransport {
	readonly requests: OpencodeHttpRequest[] = [];
	readonly #steps: Array<OpencodeHttpResponse | Error>;

	constructor(steps: Array<OpencodeHttpResponse | Error>) {
		this.#steps = [...steps];
	}

	async request(request: OpencodeHttpRequest) {
		this.requests.push(request);
		const step = this.#steps.shift();
		if (!step) throw new Error("unexpected request");
		if (step instanceof Error) throw step;
		return step;
	}
}

const roots: string[] = [];

afterEach(async () => {
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

function json(body: unknown): OpencodeHttpResponse {
	return {
		status: 200,
		contentType: "application/json",
		body: JSON.stringify(body),
	};
}

function accepted(): ForbinRunAcceptedEvent {
	return {
		version: FORBIN_RUN_PROTOCOL_VERSION,
		type: "run.accepted",
		sequence: 1,
		eventId: "event-1",
		previousDigest: null,
		runId: "run-host-proof",
		generation: 1,
		requestedTaskIds: ["TASK-88.1"],
		modes: {
			reviewMode: "auto",
			splitMode: "bounded",
			repairMode: "bounded",
		},
		repository: "/repo",
		workerRole: "gb-task-runner",
		authorizationDigest: forbinRunDigest({ approved: true }),
	};
}

function next(events: ForbinRunEvent[]) {
	const replay = replayForbinRun(events);
	if (!replay.valid || !replay.nextEffects[0]) throw new Error("next effect");
	return replay.nextEffects[0];
}

function appendPlanned(events: ForbinRunEvent[], effect: ForbinRunEffect) {
	return [
		...events,
		{
			version: 1,
			type: "effect.planned",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinRunEventDigest(events.at(-1) as ForbinRunEvent),
			effect,
		} satisfies ForbinRunEvent,
	];
}

function appendObserved(
	events: ForbinRunEvent[],
	observation: ForbinRunObservation,
) {
	return [
		...events,
		{
			version: 1,
			type: "effect.observed",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinRunEventDigest(events.at(-1) as ForbinRunEvent),
			observation,
		} satisfies ForbinRunEvent,
	];
}

function value<T>(result: { valid: true; value: T } | { valid: false }): T {
	if (!result.valid) throw new Error("expected valid result");
	return result.value;
}

describe("executable Forbin host boundary proof", () => {
	it("persists each intent before exactly one worker dispatch and reconciles a lost acknowledgement", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-host-proof-"));
		roots.push(root);
		const transport = new ScriptedTransport([
			json({ healthy: true, version: "1.18.18" }),
			json([{ name: "gb-task-runner", mode: "subagent" }]),
			json({ id: "session-1", directory: "/repo", title: "proof" }),
			new Error("prompt acknowledgement lost"),
			json({ id: "session-1", directory: "/repo" }),
			json({ "session-1": { type: "idle" } }),
			json([
				{
					info: {
						id: "run-host-proof-g1-message-6",
						sessionID: "session-1",
						role: "user",
						agent: "gb-task-runner",
					},
					parts: [],
				},
				{
					info: {
						id: "assistant-1",
						sessionID: "session-1",
						role: "assistant",
						parentID: "run-host-proof-g1-message-6",
						time: { created: 1, completed: 2 },
						finish: "stop",
					},
					parts: [],
				},
			]),
		]);
		const host = new OpencodeWorkerHost({
			transport,
			directory: "/repo",
			role: "gb-task-runner",
		});
		const lease = value(
			await acquireForbinRunLease("run-host-proof", {
				root,
				leaseToken: "11111111111111111111111111111111",
			}),
		);
		let revision = 0;
		let events: ForbinRunEvent[] = [accepted()];
		await commitForbinRunDocument(lease, events, revision++, { root });

		const compatibilityEffect = next(events);
		events = appendPlanned(events, compatibilityEffect);
		await commitForbinRunDocument(lease, events, revision++, { root });
		const compatibility = value(await host.checkCompatibility());
		const compatibilityObservation = value(
			bindOpencodeCompatibilityObservation(
				compatibilityEffect,
				compatibility,
				{
					directory: "/repo",
					role: "gb-task-runner",
					sessionId: null,
					messageId: null,
				},
				"observation-compatibility",
			),
		);
		events = appendObserved(events, compatibilityObservation);
		await commitForbinRunDocument(lease, events, revision++, { root });

		const sessionEffect = next(events);
		events = appendPlanned(events, sessionEffect);
		await commitForbinRunDocument(lease, events, revision++, { root });
		const session = value(await host.createFreshSession("run-host-proof"));
		const sessionObservation = value(
			bindOpencodeSessionObservation(
				sessionEffect,
				session,
				{
					directory: "/repo",
					role: "gb-task-runner",
					sessionId: null,
					messageId: null,
				},
				"observation-session",
			),
		);
		events = appendObserved(events, sessionObservation);
		await commitForbinRunDocument(lease, events, revision++, { root });

		const dispatchEffect = next(events);
		events = appendPlanned(events, dispatchEffect);
		await commitForbinRunDocument(lease, events, revision++, { root });
		const planned = replayForbinRun(events);
		if (!planned.valid || !planned.state.worker.messageId) {
			throw new Error("missing persisted worker identity");
		}
		await expect(
			inspectForbinRun("run-host-proof", { root }),
		).resolves.toMatchObject({
			valid: true,
			value: { outstandingWriteCapableEffect: true, nextEffects: [] },
		});
		const dispatch = value(
			await host.dispatch({
				sessionId: session.sessionId,
				messageId: planned.state.worker.messageId,
				prompt: "Return one typed proof result without tools.",
			}),
		);
		expect(dispatch.status).toBe("dispatch-indeterminate");
		const dispatchObservation = value(
			bindOpencodeDispatchObservation(
				dispatchEffect,
				dispatch,
				{
					directory: "/repo",
					role: "gb-task-runner",
					sessionId: session.sessionId,
					messageId: planned.state.worker.messageId,
				},
				"observation-dispatch",
			),
		);
		events = appendObserved(events, dispatchObservation);
		await commitForbinRunDocument(lease, events, revision++, { root });
		expect(next(events).kind).toBe("reconcile-worker");

		const reconcileEffect = next(events);
		events = appendPlanned(events, reconcileEffect);
		await commitForbinRunDocument(lease, events, revision++, { root });
		const reconciled = value(
			await host.reconcile({
				sessionId: session.sessionId,
				messageId: planned.state.worker.messageId,
			}),
		);
		expect(reconciled.status).toBe("worker-completed");
		const reconcileObservation = value(
			bindOpencodeReconciliationObservation(
				reconcileEffect,
				reconciled,
				{
					directory: "/repo",
					role: "gb-task-runner",
					sessionId: session.sessionId,
					messageId: planned.state.worker.messageId,
				},
				"observation-reconcile",
			),
		);
		events = appendObserved(events, reconcileObservation);
		await commitForbinRunDocument(lease, events, revision++, { root });

		const finalReplay = replayForbinRun(events);
		expect(finalReplay).toMatchObject({
			valid: true,
			state: {
				phase: "worker-observed",
				worker: { status: "completed" },
				outstandingEffectId: null,
			},
			nextEffects: [],
		});
		expect(
			transport.requests.filter((request) =>
				request.path.endsWith("/prompt_async"),
			),
		).toHaveLength(1);
		await releaseForbinRunLease(lease, { root });
		await expect(
			inspectForbinRun("run-host-proof", { root }),
		).resolves.toMatchObject({
			valid: true,
			value: {
				lease: "absent",
				outstandingWriteCapableEffect: false,
				recoveryDisposition: "inspectable",
			},
		});
	});
});
