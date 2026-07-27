import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import {
	mkdir,
	mkdtemp,
	readFile,
	readdir,
	rm,
	truncate,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { evaluateForbinProductionControllerShadow } from "../src/commands/forbin-production-controller.js";
import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionEffect,
	type ForbinProductionRecoveryRecord,
	type ForbinProductionRunEvent,
	type ForbinProductionRunRelationship,
	type ForbinProductionRunStartedEvent,
	type ForbinProductionWorkerResult,
	bindForbinProductionCanonicalHandoff,
	forbinProductionEventDigest,
	forbinProductionRunDigest,
	replayForbinProductionRun,
} from "../src/commands/forbin-production-run-protocol.js";
import {
	acquireForbinProductionRepositoryOwnership,
	appendForbinProductionRunEvent,
	cleanupForbinProductionRun,
	listForbinProductionRuns,
	prepareForbinProductionLedger,
	previewForbinProductionRunCleanup,
	showForbinProductionRun,
	validateForbinProductionRuns,
} from "../src/commands/forbin-run-store.js";

const temporaryParents: string[] = [];
const children: ChildProcess[] = [];
const ownerships: Array<{ release(): Promise<void> }> = [];

afterEach(async () => {
	for (const child of children.splice(0)) {
		if (child.exitCode === null && child.signalCode === null)
			child.kill("SIGKILL");
	}
	await Promise.all(
		ownerships.splice(0).map((ownership) => ownership.release()),
	);
	await Promise.all(
		temporaryParents
			.splice(0)
			.map((root) => rm(root, { recursive: true, force: true })),
	);
});

async function run(command: string, args: string[], cwd: string) {
	const child = spawn(command, args, {
		cwd,
		stdio: ["ignore", "pipe", "pipe"],
	});
	const stdout: Buffer[] = [];
	const stderr: Buffer[] = [];
	child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
	child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
	const [code] = await once(child, "exit");
	return {
		code,
		stdout: Buffer.concat(stdout).toString("utf8"),
		stderr: Buffer.concat(stderr).toString("utf8"),
	};
}

async function repository(name = "repo") {
	const parent = await mkdtemp(join(tmpdir(), "ghostbox-production-controls-"));
	temporaryParents.push(parent);
	const root = join(parent, name);
	await mkdir(root);
	expect((await run("git", ["init", "--quiet"], root)).code).toBe(0);
	await writeFile(join(root, ".gitignore"), ".gb/forbin/\n", "utf8");
	return { parent, root };
}

async function identity(root: string) {
	const result = await prepareForbinProductionLedger(root);
	if (!result.valid) throw new Error(JSON.stringify(result));
	return result.value.repositoryIdentityDigest;
}

async function ownership(root: string, signal?: AbortSignal) {
	const result = await acquireForbinProductionRepositoryOwnership(root, {
		signal,
	});
	if (!result.valid) throw new Error(JSON.stringify(result));
	ownerships.push(result.value);
	return result.value;
}

function started(
	repositoryIdentityDigest: string,
	runId: string,
	runRelationships: ForbinProductionRunRelationship[] = [],
): ForbinProductionRunStartedEvent {
	const payload: ForbinProductionRunStartedEvent["payload"] = {
		requestedTaskIds: ["TASK-88.5"],
		modes: {
			reviewMode: "auto",
			splitMode: "bounded",
			repairMode: "bounded",
		},
		repositoryIdentityDigest,
		parentSessionId: "parent-session-88-5",
		authorizationDigest: forbinProductionRunDigest("authorization"),
		materialGenerationDigest: forbinProductionRunDigest("generation"),
		...(runRelationships.length > 0 ? { runRelationships } : {}),
	};
	return {
		version: 2 as const,
		type: "run.started",
		sequence: 1,
		eventId: `${runId}-event-1`,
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
}

function compileIntent(events: ForbinProductionRunEvent[]) {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.nextEffects[0])
		throw new Error("compile effect");
	const effect = replay.nextEffects[0];
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return {
		version: 2 as const,
		type: "effect.intent-recorded" as const,
		sequence: events.length + 1,
		eventId: `${effect.runId}-event-${events.length + 1}`,
		previousDigest: forbinProductionEventDigest(previous),
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		effectId: effect.effectId,
		payloadDigest: effect.payloadDigest,
		effect,
	} satisfies ForbinProductionRunEvent;
}

function compileObserved(events: ForbinProductionRunEvent[]) {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.state.outstandingEffectId)
		throw new Error("outstanding compile effect");
	const effect = replay.state.effects.find(
		(entry) => entry.effect.effectId === replay.state.outstandingEffectId,
	)?.effect;
	if (!effect) throw new Error("compile effect");
	const observation = {
		version: 2 as const,
		observationId: `${effect.runId}-observation`,
		effectId: effect.effectId,
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		kind: effect.kind,
		payloadDigest: effect.payloadDigest,
		outcome: "read-complete" as const,
		resultCode: "none" as const,
		evidenceDigest: forbinProductionRunDigest("no-pending-task"),
		resultDigest: forbinProductionRunDigest("compiled-empty-run"),
		sessionId: null,
		messageId: null,
		nextTaskId: null,
		receiptDigest: null,
		writeBoundary: "not-reached" as const,
		writesObserved: false,
	};
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return {
		version: 2 as const,
		type: "effect.observed" as const,
		sequence: events.length + 1,
		eventId: `${effect.runId}-event-${events.length + 1}`,
		previousDigest: forbinProductionEventDigest(previous),
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		effectId: effect.effectId,
		payloadDigest: effect.payloadDigest,
		observation,
	} satisfies ForbinProductionRunEvent;
}

function terminated(events: ForbinProductionRunEvent[]) {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.state.pendingTerminal)
		throw new Error("pending terminal");
	const previous = events.at(-1) as ForbinProductionRunEvent;
	const { outcome, reasonDigest } = replay.state.pendingTerminal;
	return {
		version: 2 as const,
		type: "run.terminated" as const,
		sequence: events.length + 1,
		eventId: `${replay.state.runId}-event-${events.length + 1}`,
		previousDigest: forbinProductionEventDigest(previous),
		runId: replay.state.runId,
		generation: replay.state.generation,
		taskId: replay.state.activeTaskId,
		role: "controller" as const,
		purpose: "terminate-run" as const,
		effectId: null,
		payloadDigest: forbinProductionRunDigest({ outcome, reasonDigest }),
		outcome,
		reasonDigest,
	} satisfies ForbinProductionRunEvent;
}

function nextEffect(events: ForbinProductionRunEvent[]) {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || replay.nextEffects.length !== 1)
		throw new Error(`next effect: ${JSON.stringify(replay)}`);
	const effect = replay.nextEffects[0] as ForbinProductionEffect;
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
	effect: ForbinProductionEffect,
): ForbinProductionRunEvent[] {
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
			type: "effect.intent-recorded",
			sequence: events.length + 1,
			eventId: `${effect.runId}-event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: effect.runId,
			generation: effect.generation,
			taskId: effect.taskId,
			role: effect.role,
			purpose: effect.purpose,
			effectId: effect.effectId,
			payloadDigest: effect.payloadDigest,
			effect,
		} satisfies ForbinProductionRunEvent,
	];
}

function applyObservedEffect(
	events: ForbinProductionRunEvent[],
	options: {
		outcome:
			| "read-complete"
			| "compatible"
			| "session-created"
			| "dispatch-accepted"
			| "worker-completed"
			| "helper-complete";
		resultCode?: "none" | "history-clear" | "recovery-confirmed";
		nextTaskId?: string | null;
		sessionId?: string | null;
		resultDigest?: string;
	},
): { events: ForbinProductionRunEvent[]; effect: ForbinProductionEffect } {
	const effect = nextEffect(events);
	const planned = appendIntent(events, effect);
	const previous = planned.at(-1) as ForbinProductionRunEvent;
	const observation = {
		version: 2 as const,
		observationId: `${effect.runId}-observation-${planned.length + 1}`,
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
		evidenceDigest: forbinProductionRunDigest({
			effectId: effect.effectId,
			evidence: planned.length + 1,
		}),
		resultDigest:
			options.resultDigest ??
			forbinProductionRunDigest({
				effectId: effect.effectId,
				result: planned.length + 1,
			}),
		sessionId: options.sessionId ?? effect.sessionId,
		messageId: effect.messageId,
		nextTaskId: options.nextTaskId ?? null,
		receiptDigest: null,
		writeBoundary: effect.writeCapable
			? ("crossed" as const)
			: ("not-reached" as const),
		writesObserved: effect.writeCapable,
	};
	return {
		effect,
		events: [
			...planned,
			{
				version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
				type: "effect.observed",
				sequence: planned.length + 1,
				eventId: `${effect.runId}-event-${planned.length + 1}`,
				previousDigest: forbinProductionEventDigest(previous),
				runId: effect.runId,
				generation: effect.generation,
				taskId: effect.taskId,
				role: effect.role,
				purpose: effect.purpose,
				effectId: effect.effectId,
				payloadDigest: effect.payloadDigest,
				observation,
			} satisfies ForbinProductionRunEvent,
		],
	};
}

function terminalWorkerFailureEvents(
	repositoryIdentityDigest: string,
	runId: string,
	workerStatus: "blocked" | "failed",
	runRelationships: ForbinProductionRunRelationship[] = [],
): ForbinProductionRunEvent[] {
	let events: ForbinProductionRunEvent[] = [
		started(repositoryIdentityDigest, runId, runRelationships),
	];
	({ events } = applyObservedEffect(events, {
		outcome: "read-complete",
		nextTaskId: "TASK-88.5",
	}));
	({ events } = applyObservedEffect(events, { outcome: "read-complete" }));
	({ events } = applyObservedEffect(events, {
		outcome: "read-complete",
		resultCode: "history-clear",
	}));
	({ events } = applyObservedEffect(events, { outcome: "compatible" }));
	({ events } = applyObservedEffect(events, {
		outcome: "session-created",
		sessionId: "blocked-worker-session",
	}));
	({ events } = applyObservedEffect(events, { outcome: "dispatch-accepted" }));
	const reconcileEffect = nextEffect(events);
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error(JSON.stringify(replay));
	const origin = replay.state.effects.find(
		(entry) =>
			entry.effect.effectId ===
			reconcileEffect.payload.workerDispatchBinding?.effectId,
	)?.effect;
	if (!origin?.taskId) throw new Error("blocked worker origin");
	const result: ForbinProductionWorkerResult = {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		resultId: `${runId}-blocked-result`,
		effectId: origin.effectId,
		runId,
		generation: origin.generation,
		taskId: origin.taskId,
		role: origin.role,
		purpose: "execute-task",
		payloadDigest: origin.payloadDigest,
		status: workerStatus,
		controlDigest: forbinProductionRunDigest(`${workerStatus}-control`),
		progressDigest: forbinProductionRunDigest(`${workerStatus}-progress`),
		receiptDigest: null,
		writeBoundary: "crossed",
		writesObserved: true,
		recoveryEvidence: null,
		splitProposal: null,
		splitRevision: null,
		materialization: null,
		reviewEvidence: null,
		remediationEvidence: null,
		documentationEvidence: null,
		documentationResultEvidence: null,
		finalizationResultEvidence: null,
	};
	({ events } = applyObservedEffect(events, {
		outcome: "worker-completed",
		resultDigest: forbinProductionRunDigest(result),
	}));
	const previous = events.at(-1) as ForbinProductionRunEvent;
	events = [
		...events,
		{
			version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
			type: "worker.result-recorded",
			sequence: events.length + 1,
			eventId: `${runId}-event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId,
			generation: reconcileEffect.generation,
			taskId: reconcileEffect.taskId,
			role: reconcileEffect.role,
			purpose: reconcileEffect.purpose,
			effectId: reconcileEffect.effectId,
			payloadDigest: forbinProductionRunDigest(result),
			result,
		} satisfies ForbinProductionRunEvent,
	];
	({ events } = applyObservedEffect(events, {
		outcome: "helper-complete",
		resultCode: "recovery-confirmed",
	}));
	const recoveryReplay = replayForbinProductionRun(events);
	if (!recoveryReplay.valid || !recoveryReplay.state.expectedRecovery)
		throw new Error(`terminal recovery: ${JSON.stringify(recoveryReplay)}`);
	const expected = recoveryReplay.state.expectedRecovery;
	const recovery: ForbinProductionRecoveryRecord = {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		recoveryId: `${runId}-recovery`,
		transition: expected.transition,
		disposition: expected.disposition,
		inputDigest: expected.inputDigest,
		budgetKey: expected.budgetKey,
		attempt: expected.attempt,
		limit: expected.limit,
		downstream: expected.downstream,
	};
	const recoveryPrevious = events.at(-1) as ForbinProductionRunEvent;
	events = [
		...events,
		{
			version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
			type: "recovery.disposition-recorded",
			sequence: events.length + 1,
			eventId: `${runId}-event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(recoveryPrevious),
			runId,
			generation: recoveryReplay.state.generation,
			taskId: recoveryReplay.state.activeTaskId,
			role: "controller",
			purpose: "evaluate-recovery",
			effectId: recoveryReplay.state.effects.at(-1)?.effect.effectId ?? null,
			payloadDigest: forbinProductionRunDigest(recovery),
			recovery,
		} satisfies ForbinProductionRunEvent,
	];
	return [...events, terminated(events)];
}

async function createRun(
	root: string,
	runId: string,
	terminal = false,
	runRelationships: ForbinProductionRunRelationship[] = [],
) {
	const owner = await ownership(root);
	let events: ForbinProductionRunEvent[] = [
		started(await identity(root), runId, runRelationships),
	];
	let receipt = null;
	for (const event of terminal
		? [events[0], compileIntent(events)]
		: [events[0]]) {
		if (!event) throw new Error("event");
		const appended = await appendForbinProductionRunEvent(
			root,
			event,
			receipt,
			owner,
		);
		if (!appended.valid) throw new Error(JSON.stringify(appended));
		events = appended.value.events;
		receipt = appended.value.receipt;
	}
	if (terminal) {
		for (const event of [
			compileObserved(events),
			terminated([...events, compileObserved(events)]),
		]) {
			const appended = await appendForbinProductionRunEvent(
				root,
				event,
				receipt,
				owner,
			);
			if (!appended.valid) throw new Error(JSON.stringify(appended));
			events = appended.value.events;
			receipt = appended.value.receipt;
		}
	}
	await owner.release();
	if (!receipt) throw new Error("missing receipt");
	return receipt;
}

async function createTerminalWorkerFailureRun(
	root: string,
	runId: string,
	workerStatus: "blocked" | "failed",
	runRelationships: ForbinProductionRunRelationship[] = [],
) {
	const owner = await ownership(root);
	let receipt = null;
	for (const event of terminalWorkerFailureEvents(
		await identity(root),
		runId,
		workerStatus,
		runRelationships,
	)) {
		const appended = await appendForbinProductionRunEvent(
			root,
			event,
			receipt,
			owner,
		);
		if (!appended.valid) throw new Error(JSON.stringify(appended));
		receipt = appended.value.receipt;
	}
	await owner.release();
	if (!receipt) throw new Error("missing blocked receipt");
	return receipt;
}

function createBlockedRun(
	root: string,
	runId: string,
	runRelationships: ForbinProductionRunRelationship[] = [],
) {
	return createTerminalWorkerFailureRun(
		root,
		runId,
		"blocked",
		runRelationships,
	);
}

function createFailedRun(
	root: string,
	runId: string,
	runRelationships: ForbinProductionRunRelationship[] = [],
) {
	return createTerminalWorkerFailureRun(
		root,
		runId,
		"failed",
		runRelationships,
	);
}

async function waitForReady(child: ChildProcess) {
	if (!child.stdout) throw new Error("stdout unavailable");
	let stderr = "";
	child.stderr?.on("data", (chunk) => {
		stderr += String(chunk);
	});
	for await (const chunk of child.stdout) {
		if (String(chunk).includes("READY")) return;
	}
	throw new Error(`owner exited before ready: ${stderr}`);
}

describe("Forbin production repository controls", () => {
	it("holds one kernel-released owner and binds cancellation to authority", async () => {
		const { root } = await repository();
		await createRun(root, "run-unresolved");
		const controller = new AbortController();
		const first = await ownership(root, controller.signal);
		expect(first.endpoint).toMatch(/^@ghostbox-forbin-/);
		expect(first.isActive()).toBe(true);
		await expect(
			acquireForbinProductionRepositoryOwnership(root),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "ownership.already-held" }],
		});
		controller.abort();
		await new Promise((complete) => setTimeout(complete, 5));
		expect(first.isActive()).toBe(false);
		const reacquired = await ownership(root);
		expect(reacquired.isActive()).toBe(true);
		await expect(
			showForbinProductionRun(root, "run-unresolved"),
		).resolves.toMatchObject({
			valid: true,
			value: { disposition: { kind: "active", reconciled: false } },
		});
		expect(await readdir(join(root, ".gb", "forbin"))).toEqual([
			"run-unresolved.journal",
		]);
	});

	it("releases ownership after SIGTERM and process crash", async () => {
		for (const signal of ["SIGTERM", "SIGKILL"] as const) {
			const { root } = await repository(signal.toLowerCase());
			await identity(root);
			const fixture = join(root, "owner.ts");
			const moduleUrl = pathToFileURL(
				join(process.cwd(), "src/commands/forbin-run-store.ts"),
			).href;
			await writeFile(
				fixture,
				[
					`import { acquireForbinProductionRepositoryOwnership } from ${JSON.stringify(moduleUrl)};`,
					"void (async () => {",
					"const result = await acquireForbinProductionRepositoryOwnership(process.argv[2]);",
					"if (!result.valid) process.exit(4);",
					"console.log('READY');",
					"setInterval(() => {}, 1000);",
					"})().catch(() => process.exit(5));",
				].join("\n"),
			);
			const child = spawn(
				process.execPath,
				["--import", "tsx", fixture, root],
				{ cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"] },
			);
			children.push(child);
			await waitForReady(child);
			await expect(
				acquireForbinProductionRepositoryOwnership(root),
			).resolves.toMatchObject({ valid: false });
			child.kill(signal);
			await once(child, "exit");
			const next = await ownership(root);
			expect(next.isActive()).toBe(true);
			await next.release();
		}
	});

	it("uses linked-worktree identity while excluding each worktree repository", async () => {
		const { parent, root } = await repository();
		await writeFile(join(root, "README.md"), "controls\n");
		expect(
			(await run("git", ["add", "README.md", ".gitignore"], root)).code,
		).toBe(0);
		expect(
			(
				await run(
					"git",
					[
						"-c",
						"user.name=Ghostbox",
						"-c",
						"user.email=ghostbox@example.invalid",
						"commit",
						"--quiet",
						"-m",
						"fixture",
					],
					root,
				)
			).code,
		).toBe(0);
		const linked = join(parent, "linked");
		expect(
			(
				await run(
					"git",
					["worktree", "add", "--quiet", "--detach", linked],
					root,
				)
			).code,
		).toBe(0);
		await writeFile(join(linked, ".gitignore"), ".gb/forbin/\n", "utf8");
		const primaryOwner = await ownership(root);
		const linkedOwner = await ownership(linked);
		expect(primaryOwner.repositoryIdentityDigest).not.toBe(
			linkedOwner.repositoryIdentityDigest,
		);
		await expect(
			acquireForbinProductionRepositoryOwnership(linked),
		).resolves.toMatchObject({ valid: false });
	});

	it("lists, shows, and validates journals read-only during ownership", async () => {
		const { root } = await repository();
		await createRun(root, "run-active");
		const owner = await ownership(root);
		const before = await readFile(
			join(root, ".gb", "forbin", "run-active.journal"),
		);
		const listed = await listForbinProductionRuns(root);
		const shown = await showForbinProductionRun(root, "run-active");
		expect(listed).toMatchObject({
			valid: true,
			value: {
				runs: [
					{
						runId: "run-active",
						integrity: "valid",
						requestedTaskIds: ["TASK-88.5"],
						parentSessionId: "parent-session-88-5",
						phase: { stage: "entry", gate: "running" },
					},
				],
			},
		});
		expect(shown).toMatchObject({ valid: true, value: { worker: {} } });
		expect(owner.isActive()).toBe(true);
		expect(
			await readFile(join(root, ".gb", "forbin", "run-active.journal")),
		).toEqual(before);
	});

	it("previews exact eligibility and deletes only a reconciled terminal journal", async () => {
		const { root } = await repository();
		await createRun(root, "run-active");
		await createRun(root, "run-terminal", true);
		await expect(
			previewForbinProductionRunCleanup(root, "run-active"),
		).resolves.toMatchObject({
			valid: true,
			value: {
				candidate: {
					eligible: false,
					reasons: expect.arrayContaining(["run-non-terminal"]),
				},
			},
		});
		const preview = await previewForbinProductionRunCleanup(
			root,
			"run-terminal",
		);
		if (!preview.valid) throw new Error(JSON.stringify(preview));
		expect(preview.value.candidate).toMatchObject({
			runId: "run-terminal",
			eligible: true,
			referencedByRunIds: [],
			supersededByRunIds: [],
		});
		const held = await ownership(root);
		await expect(
			cleanupForbinProductionRun(root, preview.value),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "ownership.already-held" }],
		});
		await held.release();
		await expect(
			cleanupForbinProductionRun(root, preview.value),
		).resolves.toMatchObject({
			valid: true,
			value: { deletedRunId: "run-terminal" },
		});
		expect(await readdir(join(root, ".gb", "forbin"))).toEqual([
			"run-active.journal",
		]);
	});

	it("refuses corrupt journals and malformed or stale deletion previews", async () => {
		const { root } = await repository();
		await createRun(root, "run-corrupt", true);
		const path = join(root, ".gb", "forbin", "run-corrupt.journal");
		const bytes = await readFile(path);
		await truncate(path, bytes.length - 2);
		await expect(listForbinProductionRuns(root)).resolves.toMatchObject({
			valid: true,
			value: { runs: [{ integrity: "corrupt" }] },
		});
		await expect(
			previewForbinProductionRunCleanup(root, "run-corrupt"),
		).resolves.toMatchObject({
			valid: true,
			value: {
				candidate: {
					eligible: false,
					reasons: expect.arrayContaining(["journal-corrupt"]),
				},
			},
		});
		await expect(cleanupForbinProductionRun(root, {})).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "cleanup.preview-malformed" }],
		});
	});

	it("rejects unsafe, self, and duplicate persisted relationship identities", async () => {
		const { root } = await repository();
		const owner = await ownership(root);
		const repositoryIdentityDigest = await identity(root);
		for (const [runId, runRelationships] of [
			[
				"run-unsafe-reference",
				[
					{
						runId: "../unsafe",
						journalDigest: forbinProductionRunDigest("unsafe"),
						relation: "supersedes" as const,
					},
				],
			],
			[
				"run-self-reference",
				[
					{
						runId: "run-self-reference",
						journalDigest: forbinProductionRunDigest("self"),
						relation: "depends-on" as const,
					},
				],
			],
			[
				"run-duplicate-reference",
				[
					{
						runId: "run-target",
						journalDigest: forbinProductionRunDigest("one"),
						relation: "depends-on" as const,
					},
					{
						runId: "run-target",
						journalDigest: forbinProductionRunDigest("two"),
						relation: "supersedes" as const,
					},
				],
			],
		] satisfies Array<[string, ForbinProductionRunRelationship[]]>) {
			await expect(
				appendForbinProductionRunEvent(
					root,
					started(repositoryIdentityDigest, runId, runRelationships),
					null,
					owner,
				),
			).resolves.toMatchObject({
				valid: false,
				issues: [{ code: "append.replay-invalid" }],
			});
		}
	});

	it("binds cleanup to explicit references and the complete inventory", async () => {
		const { root } = await repository();
		const target = await createRun(root, "run-target", true);
		await createRun(root, "run-dependent", true, [
			{
				runId: "run-target",
				journalDigest: target.journalDigest,
				relation: "depends-on",
			},
		]);
		await expect(
			previewForbinProductionRunCleanup(root, "run-target"),
		).resolves.toMatchObject({
			valid: true,
			value: {
				candidate: {
					eligible: false,
					referencedByRunIds: ["run-dependent"],
					reasons: expect.arrayContaining(["run-referenced"]),
				},
			},
		});

		const disposable = await createRun(root, "run-disposable", true);
		const preview = await previewForbinProductionRunCleanup(
			root,
			"run-disposable",
		);
		if (!preview.valid) throw new Error(JSON.stringify(preview));
		expect(preview.value.candidate.receipt?.journalDigest).toBe(
			disposable.journalDigest,
		);
		await createRun(root, "run-new-inventory", true);
		await expect(
			cleanupForbinProductionRun(root, preview.value),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "cleanup.preview-stale" }],
		});
	});

	it("retains blocked predecessors for absent, active, and failed supersession", async () => {
		for (const successor of ["absent", "active", "failed"] as const) {
			const { root } = await repository(`blocked-${successor}`);
			const target = await createBlockedRun(root, "run-blocked-predecessor");
			if (successor !== "absent") {
				const relationship = {
					runId: "run-blocked-predecessor",
					journalDigest: target.journalDigest,
					relation: "supersedes" as const,
				};
				if (successor === "active")
					await createRun(root, "run-active-successor", false, [relationship]);
				else
					await createFailedRun(root, "run-failed-successor", [relationship]);
			}
			await expect(
				previewForbinProductionRunCleanup(root, "run-blocked-predecessor"),
			).resolves.toMatchObject({
				valid: true,
				value: {
					candidate: {
						eligible: false,
						reasons: expect.arrayContaining([
							successor === "absent"
								? "blocked-run-not-superseded"
								: "run-referenced",
						]),
					},
				},
			});
		}
	});

	it("releases a blocked predecessor only after successful explicit supersession", async () => {
		const { root } = await repository();
		const target = await createBlockedRun(root, "run-predecessor");
		await expect(
			previewForbinProductionRunCleanup(root, "run-predecessor"),
		).resolves.toMatchObject({
			valid: true,
			value: {
				candidate: {
					eligible: false,
					reasons: expect.arrayContaining(["blocked-run-not-superseded"]),
				},
			},
		});
		await createRun(root, "run-successor", true, [
			{
				runId: "run-predecessor",
				journalDigest: target.journalDigest,
				relation: "supersedes",
			},
		]);
		const preview = await previewForbinProductionRunCleanup(
			root,
			"run-predecessor",
		);
		expect(preview).toMatchObject({
			valid: true,
			value: {
				candidate: {
					eligible: true,
					referencedByRunIds: [],
					supersededByRunIds: ["run-successor"],
				},
			},
		});
		if (!preview.valid) throw new Error(JSON.stringify(preview));
		await expect(
			cleanupForbinProductionRun(root, preview.value),
		).resolves.toMatchObject({ valid: true });
		await expect(validateForbinProductionRuns(root)).resolves.toMatchObject({
			valid: true,
			value: {
				status: "valid",
				runs: [{ runId: "run-successor", issueCodes: [] }],
			},
		});
	});

	it("exposes preview-bound deletion through the internal CLI", async () => {
		const { root } = await repository();
		await createRun(root, "run-cli-terminal", true);
		const entrypoint = join(process.cwd(), "src", "main.ts");
		const tsxLoader = pathToFileURL(
			join(process.cwd(), "node_modules", "tsx", "dist", "loader.mjs"),
		).href;
		const listed = await run(
			process.execPath,
			["--import", tsxLoader, entrypoint, "loop", "runs", "list"],
			root,
		);
		expect(listed.code, listed.stderr).toBe(0);
		expect(JSON.parse(listed.stdout)).toMatchObject({
			valid: true,
			value: { runs: [{ runId: "run-cli-terminal", integrity: "valid" }] },
		});
		const previewed = await run(
			process.execPath,
			[
				"--import",
				tsxLoader,
				entrypoint,
				"loop",
				"runs",
				"preview-cleanup",
				"run-cli-terminal",
			],
			root,
		);
		expect(previewed.code, previewed.stderr).toBe(0);
		const deleted = await run(
			process.execPath,
			[
				"--import",
				tsxLoader,
				entrypoint,
				"loop",
				"runs",
				"cleanup",
				"--input",
				previewed.stdout.trim(),
			],
			root,
		);
		expect(deleted.code, deleted.stderr).toBe(0);
		expect(JSON.parse(deleted.stdout)).toMatchObject({
			valid: true,
			value: { deletedRunId: "run-cli-terminal" },
		});
		expect(await readdir(join(root, ".gb", "forbin"))).toEqual([]);
	});

	it("emits dedicated validation and byte-preserving non-authoritative shadow evidence", async () => {
		const { root } = await repository();
		await createRun(root, "run-shadow");
		const path = join(root, ".gb", "forbin", "run-shadow.journal");
		const before = await readFile(path);
		await expect(validateForbinProductionRuns(root)).resolves.toMatchObject({
			valid: true,
			value: { kind: "forbin-production-run-validation", status: "valid" },
		});
		await expect(
			evaluateForbinProductionControllerShadow(root, "run-shadow"),
		).resolves.toMatchObject({
			valid: true,
			value: {
				status: "proposal",
				comparison: "not-performed",
				authority: {
					authoritative: false,
					ownershipAcquired: false,
					authorizationConsumed: false,
					workersDispatched: false,
					journalWrites: false,
					backlogWrites: false,
					gitWrites: false,
				},
			},
		});
		expect(await readFile(path)).toEqual(before);
	});

	it("uses documented CLI refusal exit codes and one JSON result", async () => {
		const { root } = await repository();
		await createRun(root, "run-cli-active");
		await createRun(root, "run-cli-done", true);
		const entrypoint = join(process.cwd(), "src", "main.ts");
		const tsxLoader = pathToFileURL(
			join(process.cwd(), "node_modules", "tsx", "dist", "loader.mjs"),
		).href;
		const invoke = (...args: string[]) =>
			run(
				process.execPath,
				["--import", tsxLoader, entrypoint, "loop", "runs", ...args],
				root,
			);
		for (const args of [["validate"], ["shadow", "run-cli-active"]]) {
			const result = await invoke(...args);
			expect(result.code, result.stderr).toBe(0);
			expect(result.stdout.trim().split("\n")).toHaveLength(1);
			expect(JSON.parse(result.stdout)).toMatchObject({ valid: true });
		}
		for (const args of [
			["show", "run-missing"],
			["preview-cleanup", "run-cli-active"],
			["shadow", "run-cli-done"],
			["compare", "--input", "{"],
			["cleanup", "--input", "{"],
		]) {
			const result = await invoke(...args);
			expect(result.code, result.stderr).toBe(1);
			expect(result.stdout.trim().split("\n")).toHaveLength(1);
			expect(() => JSON.parse(result.stdout)).not.toThrow();
		}
		const canonical = await invoke("preview-cleanup", "run-cli-done");
		const alias = await invoke("preview-delete", "run-cli-done");
		expect(alias.code, alias.stderr).toBe(0);
		expect(JSON.parse(alias.stdout)).toEqual(JSON.parse(canonical.stdout));
		await createRun(root, "run-cli-later", true);
		const stale = await invoke("cleanup", "--input", canonical.stdout.trim());
		expect(stale.code, stale.stderr).toBe(1);
		expect(JSON.parse(stale.stdout)).toMatchObject({
			valid: false,
			issues: [{ code: "cleanup.preview-stale" }],
		});
		await createRun(root, "run-cli-alias", true);
		const aliasPreview = await invoke("preview-delete", "run-cli-alias");
		expect(aliasPreview.code, aliasPreview.stderr).toBe(0);
		const aliasCleanup = await invoke(
			"delete",
			"--input",
			aliasPreview.stdout.trim(),
		);
		expect(aliasCleanup.code, aliasCleanup.stderr).toBe(0);
		expect(JSON.parse(aliasCleanup.stdout)).toMatchObject({
			valid: true,
			value: { deletedRunId: "run-cli-alias" },
		});
		await createRun(root, "run-cli-corrupt", true);
		const corruptPath = join(root, ".gb", "forbin", "run-cli-corrupt.journal");
		const corruptBytes = await readFile(corruptPath);
		await truncate(corruptPath, corruptBytes.length - 2);
		const invalidValidation = await invoke("validate");
		expect(invalidValidation.code, invalidValidation.stderr).toBe(1);
		expect(JSON.parse(invalidValidation.stdout)).toMatchObject({
			valid: true,
			value: { status: "invalid" },
		});
	});
});
