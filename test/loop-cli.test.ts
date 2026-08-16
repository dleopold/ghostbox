import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type LoopState,
	loopStatePath,
	readLoopState,
} from "../src/commands/loop.js";
import { captureCommand, runCommand } from "../src/lib/exec.js";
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
	const dir = await gitRoot();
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

async function gitRoot(): Promise<string> {
	const dir = await mkdtemp(join(tmpdir(), "gb-loop-cli-"));
	tempDirs.push(dir);
	process.chdir(dir);
	await git(dir, "init", "--initial-branch=main");
	await writeFile(join(dir, "README.md"), "initial\n", "utf8");
	await git(dir, "add", "README.md");
	await git(
		dir,
		"-c",
		"user.name=Ghostbox Tests",
		"-c",
		"user.email=ghostbox@example.invalid",
		"commit",
		"-m",
		"initial",
	);
	return dir;
}

async function git(root: string, ...args: string[]): Promise<void> {
	await runCommand("git", args, { cwd: root, stdio: "pipe" });
}

async function gitOutput(root: string, ...args: string[]): Promise<string> {
	return (await captureCommand("git", args, { cwd: root })).trim();
}

async function expectNoLoopState(root: string): Promise<void> {
	await expect(readLoopState(root)).rejects.toMatchObject({
		code: "state.missing",
	});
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

describe("init branch bootstrap", () => {
	it("creates the absent approved branch at pre-init HEAD with no upstream", async () => {
		const root = await gitRoot();
		const startHead = await gitOutput(root, "rev-parse", "HEAD");

		const result = await gb(
			"loop",
			"init",
			"--tasks",
			"task-1,task-2",
			"--branch",
			"workflow/loop",
		);

		expect(result.code).toBeUndefined();
		expect(await gitOutput(root, "branch", "--show-current")).toBe(
			"workflow/loop",
		);
		expect(await gitOutput(root, "rev-parse", "HEAD")).toBe(startHead);
		await expect(
			gitOutput(root, "rev-parse", "--abbrev-ref", "@{upstream}"),
		).rejects.toThrow();
		expect((await readLoopState(root)).charter.gitPolicy.branch).toBe(
			"workflow/loop",
		);
	});

	it("initializes safely when the exact approved branch is already current", async () => {
		const root = await gitRoot();
		await git(root, "switch", "--no-track", "-c", "workflow/loop");

		const result = await gb(
			"loop",
			"init",
			"--tasks",
			"task-1",
			"--branch",
			"workflow/loop",
		);

		expect(result.code).toBeUndefined();
		expect(await gitOutput(root, "branch", "--show-current")).toBe(
			"workflow/loop",
		);
		expect((await readLoopState(root)).tasks[0].id).toBe("task-1");
	});

	it("rejects an existing non-current target without writing state", async () => {
		const root = await gitRoot();
		await git(root, "branch", "workflow/loop");

		const result = await gb(
			"loop",
			"init",
			"--tasks",
			"task-1",
			"--branch",
			"workflow/loop",
		);

		expect(result.stderr).toMatch(/already exists but is not current/i);
		expect(await gitOutput(root, "branch", "--show-current")).toBe("main");
		await expectNoLoopState(root);
	});

	it("rejects malformed refs and non-Git or detached contexts without state", async () => {
		const malformedRoot = await gitRoot();
		expect(
			(
				await gb(
					"loop",
					"init",
					"--tasks",
					"task-1",
					"--branch",
					"workflow/bad..ref",
				)
			).stderr,
		).toMatch(/not a valid Git branch name/i);
		await expectNoLoopState(malformedRoot);

		const detachedRoot = await gitRoot();
		await git(detachedRoot, "checkout", "--detach");
		expect(
			(
				await gb(
					"loop",
					"init",
					"--tasks",
					"task-1",
					"--branch",
					"workflow/loop",
				)
			).stderr,
		).toMatch(/HEAD is detached/i);
		await expectNoLoopState(detachedRoot);

		const nonGitRoot = await mkdtemp(join(tmpdir(), "gb-loop-cli-nongit-"));
		tempDirs.push(nonGitRoot);
		process.chdir(nonGitRoot);
		expect(
			(
				await gb(
					"loop",
					"init",
					"--tasks",
					"task-1",
					"--branch",
					"workflow/loop",
				)
			).stderr,
		).toMatch(/requires a Git repository/i);
		await expectNoLoopState(nonGitRoot);
	});

	it("reports branch creation failure before writing state", async () => {
		const root = await gitRoot();
		const refs = join(root, ".git", "refs", "heads", "workflow");
		await mkdir(refs, { recursive: true });
		await writeFile(join(refs, "loop.lock"), "locked\n", "utf8");

		const result = await gb(
			"loop",
			"init",
			"--tasks",
			"task-1",
			"--branch",
			"workflow/loop",
		);

		expect(result.stderr).toMatch(/Could not create and switch/i);
		expect(await gitOutput(root, "branch", "--show-current")).toBe("main");
		await expectNoLoopState(root);
	});

	it("can retry from the current branch after ledger persistence fails", async () => {
		const root = await gitRoot();
		await writeFile(join(root, ".gb"), "blocks directory creation\n", "utf8");

		const failed = await gb(
			"loop",
			"init",
			"--tasks",
			"task-1",
			"--branch",
			"workflow/loop",
		);
		expect(failed.code).toBe(1);
		expect(await gitOutput(root, "branch", "--show-current")).toBe(
			"workflow/loop",
		);
		await expectNoLoopState(root);

		await rm(join(root, ".gb"));
		const retried = await gb(
			"loop",
			"init",
			"--tasks",
			"task-1",
			"--branch",
			"workflow/loop",
		);
		expect(retried.code).toBeUndefined();
		expect((await readLoopState(root)).tasks[0].id).toBe("task-1");
	});

	it("lets force replace state without bypassing branch safety", async () => {
		const root = await loopRoot();
		const original = await readLoopState(root);
		await git(root, "branch", "workflow/existing");

		const malformed = await gb(
			"loop",
			"init",
			"--tasks",
			"replacement",
			"--branch",
			"workflow/bad..ref",
			"--force",
		);
		expect(malformed.stderr).toMatch(/not a valid Git branch name/i);
		expect(await readLoopState(root)).toEqual(original);

		const rejected = await gb(
			"loop",
			"init",
			"--tasks",
			"replacement",
			"--branch",
			"workflow/existing",
			"--force",
		);
		expect(rejected.stderr).toMatch(/already exists but is not current/i);
		expect(await readLoopState(root)).toEqual(original);

		await git(root, "checkout", "--detach");
		const detached = await gb(
			"loop",
			"init",
			"--tasks",
			"replacement",
			"--branch",
			"workflow/loop",
			"--force",
		);
		expect(detached.stderr).toMatch(/HEAD is detached/i);
		expect(await readLoopState(root)).toEqual(original);
		await git(root, "switch", "workflow/loop");

		const replaced = await gb(
			"loop",
			"init",
			"--tasks",
			"replacement",
			"--branch",
			"workflow/loop",
			"--force",
		);
		expect(replaced.code).toBeUndefined();
		expect((await readLoopState(root)).tasks.map((task) => task.id)).toEqual([
			"replacement",
		]);
	});
});

describe("charter-scoped permission policy", () => {
	it("binds and auto-approves only the opted-in driver session", async () => {
		const root = await gitRoot();
		const initialized = await gb(
			"loop",
			"init",
			"--tasks",
			"task-1",
			"--branch",
			"workflow/auto",
			"--auto-approve",
		);
		expect(initialized.stdout).toContain("Permissions: auto-approve asks");
		expect((await readLoopState(root)).charter.autoApprove).toBe(true);

		expect(
			(await gb("loop", "permission-policy", "--session", "ses_driver")).stdout,
		).toBe("auto-approve");
		expect((await readLoopState(root)).driverSessionID).toBe("ses_driver");
		expect(
			(await gb("loop", "permission-policy", "--session", "ses_other")).stdout,
		).toBe("prompt");
	});

	it("keeps normal charters on prompts without binding the caller", async () => {
		const root = await loopRoot();
		expect(
			(await gb("loop", "permission-policy", "--session", "ses_driver")).stdout,
		).toBe("prompt");
		expect((await readLoopState(root)).driverSessionID).toBeUndefined();
	});
});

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
		await gb("loop", "park", "--reason", "required operation rejected");

		const status = await gb("loop", "resume", "--note", "user approved");
		expect(status.code).toBeUndefined();
		expect(status.stdout).toContain("task-1 (active)");

		const state = await readLoopState(root);
		expect(activeTask(state)).toMatchObject({ iteration: 1 });
		expect(activeTask(state)?.note).toContain("required operation rejected");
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

	it("ignores a session-scoped park from a session that is not the driver", async () => {
		const root = await loopRoot();
		await gb("loop", "continuation", "--session", "ses_a");

		await gb("loop", "park", "--reason", "blocker", "--session", "ses_b");
		expect(activeTask(await readLoopState(root))?.status).toBe("active");

		await gb("loop", "park", "--reason", "blocker", "--session", "ses_a");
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
