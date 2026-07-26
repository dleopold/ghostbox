import { spawn } from "node:child_process";
import { once } from "node:events";
import {
	chmod,
	cp,
	mkdir,
	mkdtemp,
	readFile,
	readdir,
	rename,
	rm,
	symlink,
	truncate,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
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
	FORBIN_PRODUCTION_LEDGER_ASSUMPTIONS,
	acquireForbinProductionRepositoryOwnership,
	appendForbinProductionRecoveryDisposition,
	appendForbinProductionRunEvent,
	inspectForbinProductionRun,
	prepareForbinProductionLedger,
} from "../src/commands/forbin-run-store.js";

const temporaryParents: string[] = [];
const ownerships: Array<{ release(): Promise<void> }> = [];

afterEach(async () => {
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
	const parent = await mkdtemp(join(tmpdir(), "ghostbox-production-ledger-"));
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

async function ownership(root: string) {
	const result = await acquireForbinProductionRepositoryOwnership(root);
	if (!result.valid) throw new Error(JSON.stringify(result));
	ownerships.push(result.value);
	return result.value;
}

function started(
	repositoryIdentityDigest: string,
	runId = "run-task-88-4",
): ForbinProductionRunStartedEvent {
	const payload: ForbinProductionRunStartedEvent["payload"] = {
		requestedTaskIds: ["TASK-88.4"],
		modes: {
			reviewMode: "auto",
			splitMode: "bounded",
			repairMode: "bounded",
		},
		repositoryIdentityDigest,
		parentSessionId: "parent-session-1",
		authorizationDigest: forbinProductionRunDigest("authorization"),
		materialGenerationDigest: forbinProductionRunDigest("generation"),
	};
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		type: "run.started",
		sequence: 1,
		eventId: "event-1",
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

function intent(events: ForbinProductionRunEvent[]): ForbinProductionRunEvent {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.nextEffects[0]) throw new Error("next effect");
	const effect = replay.nextEffects[0];
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		type: "effect.intent-recorded",
		sequence: events.length + 1,
		eventId: `event-${events.length + 1}`,
		previousDigest: forbinProductionEventDigest(
			events.at(-1) as ForbinProductionRunEvent,
		),
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		effectId: effect.effectId,
		payloadDigest: effect.payloadDigest,
		effect,
	};
}

async function createRun(root: string, runId = "run-task-88-4") {
	const first = started(await identity(root), runId);
	const owner = await ownership(root);
	const appended = await appendForbinProductionRunEvent(
		root,
		first,
		null,
		owner,
	);
	await owner.release();
	if (!appended.valid) throw new Error(JSON.stringify(appended));
	return appended.value;
}

function journal(root: string, runId = "run-task-88-4") {
	return join(root, ".gb", "forbin", `${runId}.journal`);
}

describe("Forbin production append-only run ledger", () => {
	it("creates only the narrow ignored private subtree and canonical journal", async () => {
		const { root } = await repository();
		const inspection = await createRun(root);
		const bytes = await readFile(journal(root), "utf8");

		expect(inspection.events).toHaveLength(1);
		expect(bytes.endsWith("\n")).toBe(true);
		expect(JSON.stringify(JSON.parse(bytes.trim()))).toBe(bytes.trim());
		expect((await run("git", ["status", "--short"], root)).stdout).toBe(
			"?? .gitignore\n",
		);
		expect(await readdir(join(root, ".gb"))).toEqual(["forbin"]);
	});

	it("appends intent as an exact immutable durable prefix", async () => {
		const { root } = await repository();
		const initial = await createRun(root);
		const prefix = await readFile(journal(root));
		const effectIntent = intent(initial.events);
		const owner = await ownership(root);
		const appended = await appendForbinProductionRunEvent(
			root,
			effectIntent,
			initial.receipt,
			owner,
		);
		const bytes = await readFile(journal(root));

		expect(appended).toMatchObject({
			valid: true,
			value: {
				events: [{ type: "run.started" }, { type: "effect.intent-recorded" }],
			},
		});
		expect(bytes.subarray(0, prefix.length)).toEqual(prefix);
		expect(bytes.length).toBeGreaterThan(prefix.length);
	});

	it("rejects stale receipts and concurrent in-process appenders", async () => {
		const { root } = await repository();
		const initial = await createRun(root);
		const effectIntent = intent(initial.events);
		const owner = await ownership(root);
		let release: (() => void) | undefined;
		const held = new Promise<void>((complete) => {
			release = complete;
		});
		let entered: (() => void) | undefined;
		const active = appendForbinProductionRunEvent(
			root,
			effectIntent,
			initial.receipt,
			owner,
			{
				beforeAppend: async () => {
					entered?.();
					await held;
				},
			},
		);
		await new Promise<void>((complete) => {
			entered = complete;
		});
		await expect(
			appendForbinProductionRunEvent(
				root,
				effectIntent,
				initial.receipt,
				owner,
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "append.concurrent" }],
		});
		release?.();
		expect((await active).valid).toBe(true);
		await expect(
			appendForbinProductionRunEvent(
				root,
				effectIntent,
				initial.receipt,
				owner,
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "append.prefix-conflict" }],
		});
	});

	it("detects torn tails, corrupt chains, reordered records, and unsupported versions", async () => {
		for (const corruption of [
			"torn",
			"digest",
			"reordered",
			"version",
		] as const) {
			const { root } = await repository(corruption);
			const initial = await createRun(root, `run-${corruption}`);
			const owner = await ownership(root);
			await appendForbinProductionRunEvent(
				root,
				intent(initial.events),
				initial.receipt,
				owner,
			);
			await owner.release();
			const path = journal(root, `run-${corruption}`);
			const original = await readFile(path, "utf8");
			const lines = original.trimEnd().split("\n");
			if (corruption === "torn") await truncate(path, original.length - 4);
			if (corruption === "digest") {
				const record = JSON.parse(lines[1]);
				record.recordDigest = "0".repeat(64);
				lines[1] = JSON.stringify(record);
				await writeFile(path, `${lines.join("\n")}\n`);
			}
			if (corruption === "reordered") {
				await writeFile(path, `${[lines[1], lines[0]].join("\n")}\n`);
			}
			if (corruption === "version") {
				const record = JSON.parse(lines[0]);
				record.version = 99;
				await writeFile(path, `${JSON.stringify(record)}\n`);
			}
			const inspected = await inspectForbinProductionRun(
				root,
				`run-${corruption}`,
			);
			expect(inspected.valid).toBe(false);
			expect(inspected.issues[0]?.code).toMatch(
				/journal\.(torn-tail|chain-invalid|version-unsupported)/,
			);
		}
	});

	it("fails closed on missing ignores, tracked paths, symlinks, and collisions", async () => {
		const missing = await repository("missing-ignore");
		await writeFile(join(missing.root, ".gitignore"), "*.log\n");
		await expect(
			prepareForbinProductionLedger(missing.root),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "root.not-ignored" }],
		});

		const tracked = await repository("tracked");
		await mkdir(join(tracked.root, ".gb", "forbin"), { recursive: true });
		await writeFile(join(tracked.root, ".gb", "forbin", "owned"), "tracked");
		expect(
			(await run("git", ["add", "--force", ".gb/forbin/owned"], tracked.root))
				.code,
		).toBe(0);
		await expect(
			prepareForbinProductionLedger(tracked.root),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "root.tracked-path-conflict" }],
		});

		const linked = await repository("symlink");
		const outside = join(linked.parent, "outside");
		await mkdir(outside);
		await symlink(outside, join(linked.root, ".gb"));
		await expect(
			prepareForbinProductionLedger(linked.root),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "root.path-collision" }],
		});

		const collision = await repository("collision");
		await mkdir(join(collision.root, ".gb"));
		await writeFile(join(collision.root, ".gb", "forbin"), "collision");
		await expect(
			prepareForbinProductionLedger(collision.root),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "root.path-collision" }],
		});
	});

	it("survives a move of the same tree and rejects copied history in another clone", async () => {
		const source = await repository("source");
		await createRun(source.root);
		const moved = join(source.parent, "moved");
		await rename(source.root, moved);
		await expect(
			inspectForbinProductionRun(moved, "run-task-88-4"),
		).resolves.toMatchObject({
			valid: true,
		});

		const clone = await repository("clone");
		await mkdir(join(clone.root, ".gb", "forbin"), {
			recursive: true,
			mode: 0o700,
		});
		await cp(journal(moved), journal(clone.root));
		await chmod(journal(clone.root), 0o600);
		await expect(
			inspectForbinProductionRun(clone.root, "run-task-88-4"),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "journal.repository-identity-mismatch" }],
		});
	});

	it("requires read-only evidence before a recovery-only append", async () => {
		const { root } = await repository();
		const initial = await createRun(root);
		const owner = await ownership(root);
		await expect(
			appendForbinProductionRecoveryDisposition(
				root,
				intent(initial.events),
				initial.receipt,
				owner,
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "recovery.event-invalid" }],
		});
		const changed = await appendForbinProductionRunEvent(
			root,
			intent(initial.events),
			initial.receipt,
			owner,
		);
		expect(changed.valid).toBe(true);
		await expect(
			appendForbinProductionRecoveryDisposition(
				root,
				{
					...intent(initial.events),
					type: "recovery.disposition-recorded",
				} as never,
				initial.receipt,
				owner,
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "append.prefix-conflict" }],
		});
	});

	it("contains corrupt history to the named run instead of globally blocking unrelated history", async () => {
		const { root } = await repository();
		await createRun(root, "run-corrupt");
		await createRun(root, "run-unrelated");
		const path = journal(root, "run-corrupt");
		const bytes = await readFile(path, "utf8");
		await truncate(path, bytes.length - 2);

		await expect(
			inspectForbinProductionRun(root, "run-corrupt"),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "journal.torn-tail" }],
		});
		await expect(
			inspectForbinProductionRun(root, "run-unrelated"),
		).resolves.toMatchObject({ valid: true });
	});

	it("exposes fail-closed reboot and routine-cleanup assumptions without temp state", async () => {
		const { root } = await repository();
		await createRun(root);
		expect(FORBIN_PRODUCTION_LEDGER_ASSUMPTIONS.join(" ")).toMatch(
			/reboot.*device and inode/i,
		);
		expect(await readdir(join(root, ".gb", "forbin"))).toEqual([
			"run-task-88-4.journal",
		]);
	});

	it("survives process exit after fsync and leaves pre-write exit absent", async () => {
		for (const boundary of ["before", "after"] as const) {
			const { root } = await repository(boundary);
			const event = started(await identity(root), `run-crash-${boundary}`);
			const fixture = join(root, `crash-${boundary}.ts`);
			const storeModule = pathToFileURL(
				join(process.cwd(), "src/commands/forbin-run-store.ts"),
			).href;
			await writeFile(
				fixture,
				[
					`import { acquireForbinProductionRepositoryOwnership, appendForbinProductionRunEvent } from ${JSON.stringify(storeModule)};`,
					`const event = ${JSON.stringify(event)};`,
					"void (async () => {",
					"const root = process.argv[2];",
					"const acquired = await acquireForbinProductionRepositoryOwnership(root);",
					"if (!acquired.valid) process.exit(5);",
					`await appendForbinProductionRunEvent(root, event, null, acquired.value, { ${
						boundary === "before"
							? "beforeAppend: async () => process.exit(92)"
							: "afterSync: async () => process.exit(91)"
					} });`,
					"process.exit(3);",
					"})().catch(() => process.exit(4));",
				].join("\n"),
				"utf8",
			);
			const result = await run(
				process.execPath,
				["--import", "tsx", fixture, root],
				process.cwd(),
			);
			expect(result.code, result.stderr).toBe(boundary === "before" ? 92 : 91);
			const inspected = await inspectForbinProductionRun(
				root,
				`run-crash-${boundary}`,
			);
			expect(inspected.valid).toBe(boundary === "after");
			expect(inspected.issues[0]?.code).toBe(
				boundary === "before" ? "journal.missing" : undefined,
			);
		}
	});
});
