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
import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionRunEvent,
	type ForbinProductionRunStartedEvent,
	forbinProductionEventDigest,
	forbinProductionRunDigest,
	replayForbinProductionRun,
} from "../src/commands/forbin-production-run-protocol.js";
import {
	acquireForbinProductionRepositoryOwnership,
	appendForbinProductionRunEvent,
	deleteForbinProductionRuns,
	listForbinProductionRuns,
	prepareForbinProductionLedger,
	previewForbinProductionRunDeletion,
	showForbinProductionRun,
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
	};
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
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

async function createRun(root: string, runId: string, terminal = false) {
	const owner = await ownership(root);
	let events: ForbinProductionRunEvent[] = [
		started(await identity(root), runId),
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
			previewForbinProductionRunDeletion(root, ["run-active"]),
		).resolves.toMatchObject({
			valid: true,
			value: {
				candidates: [
					{
						eligible: false,
						reasons: expect.arrayContaining(["run-non-terminal"]),
					},
				],
			},
		});
		const preview = await previewForbinProductionRunDeletion(root, [
			"run-terminal",
		]);
		if (!preview.valid) throw new Error(JSON.stringify(preview));
		expect(preview.value.candidates).toMatchObject([
			{ runId: "run-terminal", eligible: true, referencedByRunIds: [] },
		]);
		const held = await ownership(root);
		await expect(
			deleteForbinProductionRuns(root, preview.value),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "ownership.already-held" }],
		});
		await held.release();
		await expect(
			deleteForbinProductionRuns(root, preview.value),
		).resolves.toMatchObject({
			valid: true,
			value: { deletedRunIds: ["run-terminal"] },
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
			previewForbinProductionRunDeletion(root, ["run-corrupt"]),
		).resolves.toMatchObject({
			valid: true,
			value: {
				candidates: [
					{
						eligible: false,
						reasons: expect.arrayContaining(["journal-corrupt"]),
					},
				],
			},
		});
		await expect(deleteForbinProductionRuns(root, {})).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "deletion.preview-malformed" }],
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
				"preview-delete",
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
				"delete",
				"--input",
				previewed.stdout.trim(),
			],
			root,
		);
		expect(deleted.code, deleted.stderr).toBe(0);
		expect(JSON.parse(deleted.stdout)).toMatchObject({
			valid: true,
			value: { deletedRunIds: ["run-cli-terminal"] },
		});
		expect(await readdir(join(root, ".gb", "forbin"))).toEqual([]);
	});
});
