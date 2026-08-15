import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type LoopState,
	loopStatePath,
	readLoopState,
} from "../src/commands/loop.js";
import { runCli } from "../src/program.js";

/**
 * CLI-level coverage of the charter-loop seams that only exist in the command
 * wiring: note-file input, the note requirement, driver-session scoping, and the
 * injection cap. Each test runs `gb loop ...` in a throwaway directory that owns
 * its own `.gb/loop/state.json`.
 */

const tempDirs: string[] = [];
let originalCwd: string;

beforeEach(() => {
	originalCwd = process.cwd();
});

afterEach(async () => {
	process.chdir(originalCwd);
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
	vi.restoreAllMocks();
});

async function loopRoot(): Promise<string> {
	const dir = await mkdtemp(join(tmpdir(), "gb-loop-cli-"));
	tempDirs.push(dir);
	process.chdir(dir);
	await gb(
		"loop",
		"init",
		"--tasks",
		"task-1,task-2",
		"--branch",
		"workflow/loop",
		"--max-iterations",
		"3",
		"--max-review-cycles",
		"2",
	);
	return dir;
}

/** Runs one gb invocation, returning its stdout, stderr, and exit code. */
async function gb(...args: string[]): Promise<{
	stdout: string;
	stderr: string;
	code: number | undefined;
}> {
	const out = vi.spyOn(console, "log").mockImplementation(() => undefined);
	const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
	const originalExitCode = process.exitCode;
	process.exitCode = undefined;
	try {
		await runCli(["node", "gb", ...args]);
		return {
			stdout: out.mock.calls.map((call) => String(call[0])).join("\n"),
			stderr: err.mock.calls.map((call) => String(call[0])).join("\n"),
			code: process.exitCode,
		};
	} finally {
		process.exitCode = originalExitCode;
		out.mockRestore();
		err.mockRestore();
	}
}

function activeTask(state: LoopState) {
	return state.tasks.find((task) => task.status === "active");
}

describe("observer commands without a ledger", () => {
	it("treats a missing ledger as a clean empty continuation", async () => {
		const root = await mkdtemp(join(tmpdir(), "gb-loop-cli-empty-"));
		tempDirs.push(root);
		process.chdir(root);

		const result = await gb(
			"loop",
			"continuation",
			"--session",
			"session-without-loop",
		);
		expect(result).toEqual({ stdout: "", stderr: "", code: undefined });
	});
});

describe("checkpoint note input", () => {
	it("reads the note from a file so note text never reaches the command line", async () => {
		const root = await loopRoot();
		const notePath = join(root, "note.md");
		// The content that makes inline notes hazardous: shell metacharacters.
		const note = "STATE: ran `pnpm test` && `pnpm build`; both green | done";
		await writeFile(notePath, `${note}\n`, "utf8");

		const result = await gb("loop", "checkpoint", "--note-file", notePath);
		expect(result.code).toBeUndefined();

		const state = await readLoopState(root);
		expect(activeTask(state)?.checkpoints.at(-1)?.note).toBe(note);
	});

	it("rejects a progress or review checkpoint with no note", async () => {
		await loopRoot();
		expect((await gb("loop", "checkpoint")).stderr).toMatch(/needs a note/i);
		expect((await gb("loop", "checkpoint", "--review")).stderr).toMatch(
			/needs a note/i,
		);
	});

	it("rejects both note sources at once and an unreadable or empty file", async () => {
		const root = await loopRoot();
		const empty = join(root, "empty.md");
		await writeFile(empty, "   \n", "utf8");

		expect(
			(await gb("loop", "checkpoint", "--note", "a", "--note-file", empty))
				.stderr,
		).toMatch(/not both/i);
		expect(
			(await gb("loop", "checkpoint", "--note-file", join(root, "nope.md")))
				.stderr,
		).toMatch(/cannot read/i);
		expect(
			(await gb("loop", "checkpoint", "--note-file", empty)).stderr,
		).toMatch(/empty/i);
	});

	it("lets finalize omit a note after a recorded review pass", async () => {
		const root = await loopRoot();
		await gb("loop", "checkpoint", "--note", "slice 1");
		await gb("loop", "checkpoint", "--review", "--passed", "--note", "clean");
		expect((await gb("loop", "checkpoint", "--finalize")).code).toBeUndefined();

		const state = await readLoopState(root);
		expect(activeTask(state)?.phase).toBe("finalized");
	});
});

describe("resume", () => {
	it("unparks a parked loop from the CLI with its counters intact", async () => {
		const root = await loopRoot();
		await gb("loop", "checkpoint", "--note", "slice 1");
		await gb("loop", "park", "--reason", "ask gate fired");

		const status = await gb("loop", "resume", "--note", "user approved");
		expect(status.code).toBeUndefined();
		expect(status.stdout).toContain("task-1 (active)");

		const state = await readLoopState(root);
		expect(activeTask(state)).toMatchObject({ iteration: 1 });
		expect(activeTask(state)?.note).toContain("ask gate fired");
	});

	it("reports the resume command in the status of a parked loop", async () => {
		await loopRoot();
		await gb("loop", "park", "--reason", "needs-split: two seams");
		expect((await gb("loop", "status")).stdout).toContain("gb loop resume");
	});
});

describe("continuation session scoping", () => {
	it("binds the first driver session and ignores every other session", async () => {
		const root = await loopRoot();

		const first = await gb("loop", "continuation", "--session", "ses_a");
		expect(first.stdout).toContain("Loop continuation — task-1");
		expect((await readLoopState(root)).driverSessionID).toBe("ses_a");

		// A second session in the same directory is not pulled into the loop.
		const foreign = await gb("loop", "continuation", "--session", "ses_b");
		expect(foreign.stdout).toBe("");
		// And its idle event did not consume an injection.
		expect((await readLoopState(root)).injectionsSinceTransition).toBe(1);
	});

	it("ignores an ask-gate park from a session that is not the driver", async () => {
		const root = await loopRoot();
		await gb("loop", "continuation", "--session", "ses_a");

		await gb("loop", "park", "--reason", "ask gate", "--session", "ses_b");
		expect(activeTask(await readLoopState(root))?.status).toBe("active");

		await gb("loop", "park", "--reason", "ask gate", "--session", "ses_a");
		expect((await readLoopState(root)).tasks[0].status).toBe("parked");
	});
});

describe("injection cap", () => {
	it("parks the loop after repeated injections with no recorded transition", async () => {
		const root = await loopRoot();
		for (let index = 0; index < 3; index += 1) {
			const result = await gb("loop", "continuation", "--session", "ses_a");
			expect(result.stdout).toContain("Loop continuation — task-1");
		}

		const capped = await gb("loop", "continuation", "--session", "ses_a");
		expect(capped.stdout).toContain("Loop parked");
		expect(capped.stdout).toContain("gb loop resume");

		const state = await readLoopState(root);
		expect(state.tasks[0]).toMatchObject({ status: "parked", iteration: 0 });
		// The park is terminal for continuation: no further prompts are injected.
		expect(
			(await gb("loop", "continuation", "--session", "ses_a")).stdout,
		).toBe("");
	});

	it("clears the count on a recorded transition", async () => {
		const root = await loopRoot();
		await gb("loop", "continuation", "--session", "ses_a");
		await gb("loop", "continuation", "--session", "ses_a");
		await gb("loop", "checkpoint", "--note", "real progress");
		expect((await readLoopState(root)).injectionsSinceTransition).toBe(0);

		const next = await gb("loop", "continuation", "--session", "ses_a");
		expect(next.stdout).toContain("Loop continuation — task-1");
	});
});

describe("finalize directive after a passed review", () => {
	it("asks for a finalize instead of a budget report in the kill window", async () => {
		const root = await loopRoot();
		// Exhaust the review budget, with the final review recorded as passed.
		await gb("loop", "checkpoint", "--note", "slice 1");
		await gb("loop", "checkpoint", "--review", "--note", "findings");
		await gb("loop", "checkpoint", "--review", "--passed", "--note", "clean");

		const state = await readLoopState(root);
		expect(activeTask(state)?.reviewCycle).toBe(2);

		const prompt = await gb("loop", "continuation", "--session", "ses_a");
		expect(prompt.stdout).toContain("Loop review passed");
		expect(prompt.stdout).toContain("gb loop checkpoint --finalize");
		expect(prompt.stdout).not.toContain("budget exhausted");
	});
});

describe("state file", () => {
	it("keeps a hand-written pre-hardening ledger valid and resumable", async () => {
		const root = await loopRoot();
		await gb("loop", "checkpoint", "--note", "slice 1");
		// A ledger written by an older gb carries history but neither new field.
		const legacy = JSON.parse(
			JSON.stringify(await readLoopState(root)),
		) as Record<string, unknown>;
		legacy.injectionsSinceTransition = undefined;
		legacy.driverSessionID = undefined;
		await writeFile(
			loopStatePath(root),
			`${JSON.stringify(legacy, null, 2)}\n`,
			"utf8",
		);

		const result = await gb("loop", "continuation", "--session", "ses_a");
		expect(result.stdout).toContain("Loop continuation — task-1");
		expect((await readLoopState(root)).injectionsSinceTransition).toBe(1);
	});
});
