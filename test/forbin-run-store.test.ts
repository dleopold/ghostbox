import { spawn } from "node:child_process";
import { once } from "node:events";
import {
	chmod,
	mkdtemp,
	readFile,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
	FORBIN_RUN_PROTOCOL_VERSION,
	type ForbinRunAcceptedEvent,
	type ForbinRunEvent,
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

const roots: string[] = [];

afterEach(async () => {
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

async function temporaryRoot() {
	const root = await mkdtemp(join(tmpdir(), "ghostbox-forbin-run-store-"));
	roots.push(root);
	return root;
}

function accepted(runId = "run-task-88-1"): ForbinRunAcceptedEvent {
	return {
		version: FORBIN_RUN_PROTOCOL_VERSION,
		type: "run.accepted",
		sequence: 1,
		eventId: "event-1",
		previousDigest: null,
		runId,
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

function plannedDispatch(runId = "run-task-88-1"): ForbinRunEvent[] {
	let events: ForbinRunEvent[] = [accepted(runId)];
	for (const outcome of ["compatible", "session-created"] as const) {
		const replay = replayForbinRun(events);
		if (!replay.valid || !replay.nextEffects[0]) throw new Error("next effect");
		const effect = replay.nextEffects[0];
		const planned: ForbinRunEvent = {
			version: 1,
			type: "effect.planned",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinRunEventDigest(events.at(-1) as ForbinRunEvent),
			effect,
		};
		events = [...events, planned];
		const sessionId = outcome === "session-created" ? "session-1" : null;
		events.push({
			version: 1,
			type: "effect.observed",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinRunEventDigest(planned),
			observation: {
				version: 1,
				observationId: `observation-${events.length + 1}`,
				effectId: effect.effectId,
				runId,
				generation: 1,
				kind: effect.kind,
				outcome,
				payloadDigest: effect.payloadDigest,
				sessionId,
				messageId: null,
				writeBoundary: "not-reached",
			},
		});
	}
	const replay = replayForbinRun(events);
	if (!replay.valid || !replay.nextEffects[0])
		throw new Error("dispatch effect");
	const effect = replay.nextEffects[0];
	events.push({
		version: 1,
		type: "effect.planned",
		sequence: events.length + 1,
		eventId: `event-${events.length + 1}`,
		previousDigest: forbinRunEventDigest(events.at(-1) as ForbinRunEvent),
		effect,
	});
	return events;
}

function plannedAbort(runId = "run-task-88-1"): ForbinRunEvent[] {
	const events = plannedDispatch(runId);
	const dispatchPlan = events.at(-1);
	if (dispatchPlan?.type !== "effect.planned") throw new Error("dispatch plan");
	events.push({
		version: 1,
		type: "effect.observed",
		sequence: events.length + 1,
		eventId: `event-${events.length + 1}`,
		previousDigest: forbinRunEventDigest(dispatchPlan),
		observation: {
			version: 1,
			observationId: `observation-${events.length + 1}`,
			effectId: dispatchPlan.effect.effectId,
			runId,
			generation: 1,
			kind: "dispatch-worker",
			outcome: "dispatch-accepted",
			payloadDigest: dispatchPlan.effect.payloadDigest,
			sessionId: dispatchPlan.effect.sessionId,
			messageId: dispatchPlan.effect.messageId,
			writeBoundary: "unknown",
		},
	});
	const prior = events.at(-1) as ForbinRunEvent;
	events.push({
		version: 1,
		type: "worker.abort-authorized",
		sequence: events.length + 1,
		eventId: `event-${events.length + 1}`,
		previousDigest: forbinRunEventDigest(prior),
		runId,
		generation: 1,
		sessionId: dispatchPlan.effect.sessionId as string,
		messageId: dispatchPlan.effect.messageId as string,
		authorizationDigest: accepted(runId).authorizationDigest,
	});
	const replay = replayForbinRun(events);
	if (!replay.valid || !replay.nextEffects[0]) throw new Error("abort effect");
	events.push({
		version: 1,
		type: "effect.planned",
		sequence: events.length + 1,
		eventId: `event-${events.length + 1}`,
		previousDigest: forbinRunEventDigest(events.at(-1) as ForbinRunEvent),
		effect: replay.nextEffects[0],
	});
	return events;
}

async function lease(root: string, runId = "run-task-88-1") {
	const result = await acquireForbinRunLease(runId, {
		root,
		leaseToken: "11111111111111111111111111111111",
	});
	if (!result.valid) throw new Error(JSON.stringify(result));
	return result.value;
}

describe("Forbin durable run store", () => {
	it("admits exactly one controller lease and never steals it", async () => {
		const root = await temporaryRoot();
		const first = await lease(root);
		const second = await acquireForbinRunLease("run-task-88-1", {
			root,
			leaseToken: "22222222222222222222222222222222",
		});

		expect(first).toMatchObject({ runId: "run-task-88-1" });
		expect(second).toMatchObject({
			valid: false,
			issues: [{ code: "lease.already-held", disposition: "blocked" }],
		});
		expect(await readFile(join(root, "run-task-88-1.lease"), "utf8")).toContain(
			"11111111111111111111111111111111",
		);
	});

	it("atomically persists and freshly replays canonical journal state", async () => {
		const root = await temporaryRoot();
		const owned = await lease(root);
		const committed = await commitForbinRunDocument(owned, [accepted()], 0, {
			root,
		});

		expect(committed).toMatchObject({
			valid: true,
			value: { runId: "run-task-88-1", revision: 1 },
		});
		await expect(
			inspectForbinRun("run-task-88-1", { root }),
		).resolves.toMatchObject({
			valid: true,
			value: {
				document: { revision: 1 },
				lease: "held",
				recoveryDisposition: "blocked-lease-held",
				nextEffects: [{ kind: "check-host-compatibility" }],
			},
		});
		const state = await readFile(join(root, "run-task-88-1.json"), "utf8");
		expect(state.endsWith("\n")).toBe(false);
		expect(JSON.stringify(JSON.parse(state))).toBe(state);
	});

	it("rejects stale revisions and lease receipts", async () => {
		const root = await temporaryRoot();
		const otherRoot = await temporaryRoot();
		const owned = await lease(root);
		await lease(otherRoot);
		await commitForbinRunDocument(owned, [accepted()], 0, { root });

		await expect(
			commitForbinRunDocument(owned, [accepted()], 0, { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "commit.revision-conflict" }],
		});
		await expect(
			releaseForbinRunLease({ ...owned, token: "f".repeat(32) }, { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "lease.identity-mismatch" }],
		});
		await expect(
			commitForbinRunDocument(owned, [accepted()], 0, { root: otherRoot }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "commit.lease-root-mismatch" }],
		});
		await expect(
			releaseForbinRunLease(owned, { root: otherRoot }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "lease.root-mismatch" }],
		});
	});

	it("allows only strict append-only journal revisions", async () => {
		const root = await temporaryRoot();
		const owned = await lease(root);
		await commitForbinRunDocument(owned, [accepted()], 0, { root });

		await expect(
			commitForbinRunDocument(owned, [accepted()], 1, { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "commit.history-fork" }],
		});

		const altered = {
			...accepted(),
			modes: { ...accepted().modes, splitMode: "off" as const },
		};
		await expect(
			commitForbinRunDocument(owned, [altered], 1, { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "commit.history-fork" }],
		});

		const replay = replayForbinRun([altered]);
		if (!replay.valid || !replay.nextEffects[0]) throw new Error("fork effect");
		const fork: ForbinRunEvent[] = [
			altered,
			{
				version: 1,
				type: "effect.planned",
				sequence: 2,
				eventId: "event-2",
				previousDigest: forbinRunEventDigest(altered),
				effect: replay.nextEffects[0],
			},
		];
		await expect(
			commitForbinRunDocument(owned, fork, 1, { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "commit.history-fork" }],
		});
	});

	it("preserves the prior revision when failure occurs before rename", async () => {
		const root = await temporaryRoot();
		const owned = await lease(root);
		await commitForbinRunDocument(owned, [accepted()], 0, { root });

		await expect(
			commitForbinRunDocument(owned, plannedDispatch(), 1, {
				root,
				beforeStateRename: async () => {
					throw new Error("injected pre-rename crash");
				},
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "commit.outcome-indeterminate" }],
		});
		await expect(
			inspectForbinRun("run-task-88-1", { root }),
		).resolves.toMatchObject({
			valid: true,
			value: { document: { revision: 1 } },
		});
	});

	it("retains outstanding write-capable effects as blocked after lease release", async () => {
		const root = await temporaryRoot();
		const owned = await lease(root);
		await commitForbinRunDocument(owned, plannedDispatch(), 0, { root });
		await releaseForbinRunLease(owned, { root });

		await expect(
			inspectForbinRun("run-task-88-1", { root }),
		).resolves.toMatchObject({
			valid: true,
			value: {
				lease: "absent",
				outstandingWriteCapableEffect: true,
				recoveryDisposition: "blocked-outstanding-write-capable-effect",
				nextEffects: [],
			},
		});
	});

	it("blocks restart with an outstanding non-idempotent abort effect", async () => {
		const root = await temporaryRoot();
		const owned = await lease(root);
		await commitForbinRunDocument(owned, plannedAbort(), 0, { root });
		await releaseForbinRunLease(owned, { root });

		await expect(
			inspectForbinRun("run-task-88-1", { root }),
		).resolves.toMatchObject({
			valid: true,
			value: {
				outstandingEffect: true,
				outstandingWriteCapableEffect: false,
				recoveryDisposition: "blocked-outstanding-effect",
			},
		});
	});

	it("fails closed on tampered canonical bytes and unsafe roots", async () => {
		const root = await temporaryRoot();
		const owned = await lease(root);
		await commitForbinRunDocument(owned, [accepted()], 0, { root });
		const path = join(root, "run-task-88-1.json");
		const parsed = JSON.parse(await readFile(path, "utf8"));
		await writeFile(path, JSON.stringify(parsed, null, 2), { mode: 0o600 });
		await expect(
			inspectForbinRun("run-task-88-1", { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "document.schema-invalid" }],
		});

		const parent = await temporaryRoot();
		const privateTarget = await temporaryRoot();
		const unsafe = join(parent, "symlink-root");
		await symlink(privateTarget, unsafe);
		await expect(
			acquireForbinRunLease("run-unsafe", { root: unsafe }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "lease.acquire-failed" }],
		});
	});

	it("survives a real process exit after rename without inferring acknowledgement", async () => {
		const root = await temporaryRoot();
		const fixture = join(root, "crash-fixture.ts");
		const storeModule = pathToFileURL(
			join(process.cwd(), "src/commands/forbin-run-store.ts"),
		).href;
		const protocolModule = pathToFileURL(
			join(process.cwd(), "src/commands/forbin-run-protocol.ts"),
		).href;
		await writeFile(
			fixture,
			[
				`import { acquireForbinRunLease, commitForbinRunDocument } from ${JSON.stringify(storeModule)};`,
				`import { forbinRunDigest } from ${JSON.stringify(protocolModule)};`,
				"void (async () => {",
				"const root = process.argv[2];",
				"const event = { version: 1, type: 'run.accepted', sequence: 1, eventId: 'event-1', previousDigest: null, runId: 'run-crash', generation: 1, requestedTaskIds: ['TASK-88.1'], modes: { reviewMode: 'auto', splitMode: 'bounded', repairMode: 'bounded' }, repository: '/repo', workerRole: 'gb-task-runner', authorizationDigest: forbinRunDigest({ approved: true }) };",
				"const lease = await acquireForbinRunLease('run-crash', { root, leaseToken: '33333333333333333333333333333333' });",
				"if (!lease.valid) process.exit(2);",
				"await commitForbinRunDocument(lease.value, [event], 0, { root, afterStateRename: async () => process.exit(91) });",
				"process.exit(3);",
				"})().catch((error) => { console.error(error); process.exit(4); });",
			].join("\n"),
			"utf8",
		);
		await chmod(fixture, 0o600);
		const child = spawn(process.execPath, ["--import", "tsx", fixture, root], {
			cwd: process.cwd(),
			stdio: ["ignore", "ignore", "pipe"],
		});
		const stderr: Buffer[] = [];
		child.stderr?.on("data", (chunk: Buffer) => stderr.push(chunk));
		const [code] = await once(child, "exit");
		expect(code, Buffer.concat(stderr).toString("utf8")).toBe(91);

		await expect(
			inspectForbinRun("run-crash", { root }),
		).resolves.toMatchObject({
			valid: true,
			value: {
				document: { revision: 1 },
				lease: "held",
				recoveryDisposition: "blocked-lease-held",
			},
		});
		await expect(
			acquireForbinRunLease("run-crash", {
				root,
				leaseToken: "44444444444444444444444444444444",
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "lease.already-held" }],
		});
	});
});
