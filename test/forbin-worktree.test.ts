import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
	chmod,
	mkdir,
	mkdtemp,
	readFile,
	readdir,
	rename,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	collectGitWorktreeSnapshot,
	evaluateForbinWorktreeInput,
	initializeForbinWorktreeInput,
} from "../src/commands/forbin-worktree.js";
import { createProgram, runCli } from "../src/program.js";

const execFileAsync = promisify(execFile);
const temporaryDirectories: string[] = [];

async function git(cwd: string, ...args: string[]): Promise<string> {
	const result = await execFileAsync("git", args, {
		cwd,
		env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
	});
	return result.stdout;
}

async function repository(): Promise<string> {
	const directory = await mkdtemp(join(tmpdir(), "ghostbox-worktree-"));
	temporaryDirectories.push(directory);
	await git(directory, "init", "-b", "main");
	await git(directory, "config", "user.name", "Ghostbox Test");
	await git(directory, "config", "user.email", "ghostbox@example.test");
	await writeFile(join(directory, "README.md"), "baseline\n", "utf8");
	await git(directory, "add", "README.md");
	await git(directory, "commit", "-m", "baseline");
	return directory;
}

function request(
	phase: "startup" | "worker-start" | "worker-end" | "pre-transition",
	acceptedStateToken?: string,
	taskEffectPaths: string[] = [],
	extra: Record<string, unknown> = {},
): string {
	return JSON.stringify({
		version: 1,
		phase,
		acceptedStateToken,
		taskEffectPaths,
		...extra,
	});
}

function phaseFreeRequest(
	acceptedStateToken?: string,
	taskEffectPaths: string[] = [],
	extra: Record<string, unknown> = {},
): string {
	return JSON.stringify({
		version: 1,
		acceptedStateToken,
		taskEffectPaths,
		...extra,
	});
}

function rewriteToken(
	token: string,
	mutate: (payload: Record<string, unknown>) => void,
): string {
	const [prefix, encoded] = token.split(".");
	const payload = JSON.parse(
		Buffer.from(encoded, "base64url").toString("utf8"),
	) as Record<string, unknown>;
	mutate(payload);
	const rewritten = Buffer.from(JSON.stringify(payload)).toString("base64url");
	const checksum = createHash("sha256").update(rewritten).digest("hex");
	return `${prefix}.${rewritten}.${checksum}`;
}

async function startup(cwd: string) {
	const result = await initializeForbinWorktreeInput(phaseFreeRequest(), cwd);
	expect(result.valid).toBe(true);
	expect(result.action).toBe("accept");
	expect(result.nextAcceptedStateToken).toBeTruthy();
	return result.nextAcceptedStateToken as string;
}

afterEach(async () => {
	vi.restoreAllMocks();
	for (const directory of temporaryDirectories.splice(0))
		await rm(directory, { recursive: true, force: true });
});

describe("Forbin deterministic worktree policy", () => {
	it.each(["queue-evaluation", "pre-dispatch"])(
		"ignores legacy phase text %s for token-backed evaluation",
		async (phase) => {
			const cwd = await repository();
			const token = await startup(cwd);
			const result = await evaluateForbinWorktreeInput(
				JSON.stringify({
					version: 1,
					phase,
					acceptedStateToken: token,
					taskEffectPaths: [],
				}),
				cwd,
			);

			expect(result).toMatchObject({ valid: true, action: "accept" });
		},
	);

	it("requires a token even when a caller invents a phase", async () => {
		const collectSnapshot = vi.fn(async () => {
			throw new Error("validation must precede collection");
		});
		const result = await evaluateForbinWorktreeInput(
			phaseFreeRequest(undefined, [], { phase: "before-worker" }),
			process.cwd(),
			{ collectSnapshot },
		);

		expect(result.valid).toBe(false);
		expect(result.reasons[0]).toEqual({
			code: "token.required",
			message: "evaluate-worktree requires acceptedStateToken.",
		});
		expect(collectSnapshot).not.toHaveBeenCalled();
	});

	it("rejects an accepted token on explicit initialization", async () => {
		const collectSnapshot = vi.fn(async () => {
			throw new Error("validation must precede collection");
		});
		const result = await initializeForbinWorktreeInput(
			phaseFreeRequest("unexpected"),
			process.cwd(),
			{ collectSnapshot },
		);

		expect(result.valid).toBe(false);
		expect(result.reasons[0].code).toBe("token.unexpected");
		expect(collectSnapshot).not.toHaveBeenCalled();
	});

	it("creates a stable bounded token for a clean repository", async () => {
		const cwd = await repository();
		const first = await initializeForbinWorktreeInput(phaseFreeRequest(), cwd);
		const second = await initializeForbinWorktreeInput(phaseFreeRequest(), cwd);

		expect(first).toMatchObject({ valid: true, action: "accept" });
		expect(second.observedDigest).toBe(first.observedDigest);
		expect(second.nextAcceptedStateToken).toBe(first.nextAcceptedStateToken);
		expect(first.limitations.join(" ")).toContain("not which human");
	});

	it("preserves stable dirty startup state including control-plane paths", async () => {
		const cwd = await repository();
		await mkdir(join(cwd, ".opencode"));
		await writeFile(join(cwd, ".opencode", "agent.md"), "local\n", "utf8");
		await writeFile(join(cwd, "notes.txt"), "mine\n", "utf8");

		const token = await startup(cwd);
		const accepted = await evaluateForbinWorktreeInput(
			request("worker-start", token),
			cwd,
		);

		expect(accepted.action).toBe("accept");
	});

	it("preserves disjoint external drift and accepts its candidate token", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await writeFile(join(cwd, "notes.txt"), "external\n", "utf8");

		const drift = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);
		expect(drift.action).toBe("preserve-external-drift");
		expect(drift.changes.preservedExternalEffects).toHaveLength(1);
		expect(drift.candidateStateToken).toBeTruthy();

		const accepted = await evaluateForbinWorktreeInput(
			request("worker-start", drift.candidateStateToken as string),
			cwd,
		);
		expect(accepted.action).toBe("accept");
	});

	it("accepts exact declared task effects as task-owned", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await writeFile(join(cwd, "feature.ts"), "export const feature = true;\n");

		const result = await evaluateForbinWorktreeInput(
			request("worker-end", token, ["feature.ts"]),
			cwd,
		);

		expect(result.action).toBe("accept");
		expect(result.changes.taskEffects.map((effect) => effect.path)).toEqual([
			"feature.ts",
		]);
	});

	it("does not let a task declaration absorb preserved startup edits", async () => {
		const cwd = await repository();
		await writeFile(join(cwd, "notes.txt"), "user baseline\n");
		const token = await startup(cwd);
		await writeFile(join(cwd, "notes.txt"), "task overwrite\n");

		const result = await evaluateForbinWorktreeInput(
			request("worker-end", token, ["notes.txt"]),
			cwd,
		);

		expect(result.action).toBe("worktree-attribution-review");
		expect(result.changes.unexplainedEffects).toHaveLength(1);
	});

	it("protects both endpoints of a preserved startup rename", async () => {
		const cwd = await repository();
		await git(cwd, "mv", "README.md", "moved.md");
		const token = await startup(cwd);
		await writeFile(join(cwd, "README.md"), "task recreation\n");

		const result = await evaluateForbinWorktreeInput(
			request("worker-end", token, ["README.md"]),
			cwd,
		);

		expect(result.action).toBe("worktree-attribution-review");
		expect(result.changes.unexplainedEffects[0].path).toBe("README.md");
	});

	it("blocks later unowned changes to control-plane paths", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await mkdir(join(cwd, ".opencode"));
		await writeFile(join(cwd, ".opencode", "agent.md"), "changed\n");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);

		expect(result.action).toBe("block-sensitive-drift");
		expect(result.changes.sensitiveEffects[0].path).toBe(".opencode/agent.md");
	});

	it("blocks external changes to a prior task-owned path", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await writeFile(join(cwd, "feature.ts"), "first\n");
		const taskResult = await evaluateForbinWorktreeInput(
			request("worker-end", token, ["feature.ts"]),
			cwd,
		);
		await writeFile(join(cwd, "feature.ts"), "external second\n");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", taskResult.nextAcceptedStateToken as string),
			cwd,
		);

		expect(result.action).toBe("block-sensitive-drift");
		expect(result.reasons[0].code).toBe("effects.sensitive");
	});

	it("retains prior task ownership after the path returns clean", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await writeFile(join(cwd, "README.md"), "task change\n");
		const changed = await evaluateForbinWorktreeInput(
			request("worker-end", token, ["README.md"]),
			cwd,
		);
		await writeFile(join(cwd, "README.md"), "baseline\n");
		const restored = await evaluateForbinWorktreeInput(
			request("worker-end", changed.nextAcceptedStateToken as string, [
				"README.md",
			]),
			cwd,
		);
		const stable = await evaluateForbinWorktreeInput(
			request("pre-transition", restored.nextAcceptedStateToken as string),
			cwd,
		);
		await writeFile(join(cwd, "README.md"), "later external\n");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", stable.nextAcceptedStateToken as string),
			cwd,
		);

		expect(result.action).toBe("block-sensitive-drift");
		expect(result.changes.sensitiveEffects[0].path).toBe("README.md");
	});

	it("models both endpoints of a task rename and protects the source", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await git(cwd, "mv", "README.md", "moved.md");

		const renamed = await evaluateForbinWorktreeInput(
			request("worker-end", token, ["README.md", "moved.md"]),
			cwd,
		);
		expect(renamed.action).toBe("accept");
		expect(renamed.changes.taskEffects.map((effect) => effect.path)).toEqual([
			"README.md",
			"moved.md",
		]);

		await writeFile(join(cwd, "moved.md"), "later task change\n");
		const modified = await evaluateForbinWorktreeInput(
			request("worker-end", renamed.nextAcceptedStateToken as string, [
				"moved.md",
			]),
			cwd,
		);
		expect(modified.action).toBe("accept");

		await writeFile(join(cwd, "README.md"), "external recreation\n");
		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", modified.nextAcceptedStateToken as string),
			cwd,
		);
		expect(result.action).toBe("block-sensitive-drift");
		expect(result.changes.sensitiveEffects[0].path).toBe("README.md");
	});

	it("requires a semantic reread for Backlog worktree changes", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await mkdir(join(cwd, ".backlog"));
		await writeFile(join(cwd, ".backlog", "task.md"), "task\n");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);

		expect(result.action).toBe("semantic-reread-required");
		expect(result.changes.metadataEffects[0].path).toBe(".backlog/task.md");
		expect(result.candidateStateToken).toBeTruthy();
	});

	it("accepts only linear Backlog-only HEAD movement for semantic reread", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await mkdir(join(cwd, ".backlog"));
		await writeFile(join(cwd, ".backlog", "task.md"), "task\n");
		await git(cwd, "add", ".backlog/task.md");
		await git(cwd, "commit", "-m", "backlog metadata");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);

		expect(result.action).toBe("semantic-reread-required");
		expect(result.reasons[0].code).toBe("metadata.semantic-reread");
	});

	it("reviews non-Backlog HEAD movement instead of adopting it", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await writeFile(join(cwd, "source.ts"), "committed\n");
		await git(cwd, "add", "source.ts");
		await git(cwd, "commit", "-m", "unrelated source");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);

		expect(result.action).toBe("worktree-attribution-review");
		expect(result.reasons[0].code).toBe("head.non-metadata-commit");
	});

	it("reviews mixed Backlog and source commits", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await mkdir(join(cwd, ".backlog"));
		await mkdir(join(cwd, "src"));
		await writeFile(join(cwd, ".backlog", "task.md"), "task\n");
		await writeFile(join(cwd, "src", "change.ts"), "source\n");
		await git(cwd, "add", ".backlog/task.md", "src/change.ts");
		await git(cwd, "commit", "-m", "mixed commit");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);

		expect(result.action).toBe("worktree-attribution-review");
		expect(result.reasons[0].code).toBe("head.non-metadata-commit");
	});

	it("reviews branch switches even when HEAD is unchanged", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await git(cwd, "checkout", "-b", "other");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);

		expect(result.action).toBe("worktree-attribution-review");
		expect(result.reasons[0].code).toBe("head.ref-changed");
	});

	it("rejects caller attempts to classify source paths as metadata", async () => {
		const cwd = await repository();
		const invalidStartup = await evaluateForbinWorktreeInput(
			request("startup", undefined, [], { metadataPrefixes: ["src/"] }),
			cwd,
		);
		expect(invalidStartup.valid).toBe(false);
		expect(invalidStartup.reasons[0].code).toBe("input.metadata-prefixes");

		const token = await startup(cwd);
		await mkdir(join(cwd, "src"));
		await writeFile(join(cwd, "src", "change.ts"), "committed\n");
		await git(cwd, "add", "src/change.ts");
		await git(cwd, "commit", "-m", "source commit");
		const invalidCommit = await evaluateForbinWorktreeInput(
			request("pre-transition", token, [], { metadataPrefixes: ["src/"] }),
			cwd,
		);
		expect(invalidCommit.valid).toBe(false);
		expect(invalidCommit.reasons[0].code).toBe("input.metadata-prefixes");
	});

	it("reviews Backlog-only HEAD movement while detached", async () => {
		const cwd = await repository();
		await git(cwd, "checkout", "--detach", "HEAD");
		const token = await startup(cwd);
		await mkdir(join(cwd, ".backlog"));
		await writeFile(join(cwd, ".backlog", "task.md"), "task\n");
		await git(cwd, "add", ".backlog/task.md");
		await git(cwd, "commit", "-m", "detached backlog commit");

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);

		expect(result.action).toBe("worktree-attribution-review");
		expect(result.reasons[0].code).toBe("head.detached-movement");
	});

	it("fails closed for in-progress Git operations", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		await mkdir(join(cwd, ".git", "rebase-apply"));

		const result = await evaluateForbinWorktreeInput(
			request("pre-transition", token),
			cwd,
		);

		expect(result.action).toBe("block-sensitive-drift");
		expect(result.reasons[0].code).toBe("git.operation-in-progress");
	});

	it("fails closed for merge conflicts", async () => {
		const cwd = await repository();
		await git(cwd, "checkout", "-b", "other");
		await writeFile(join(cwd, "README.md"), "other\n");
		await git(cwd, "commit", "-am", "other change");
		await git(cwd, "checkout", "main");
		await writeFile(join(cwd, "README.md"), "main\n");
		await git(cwd, "commit", "-am", "main change");
		try {
			await git(cwd, "merge", "other");
		} catch {
			// The expected conflict leaves deterministic operation and index evidence.
		}

		const result = await evaluateForbinWorktreeInput(request("startup"), cwd);

		expect(result.action).toBe("block-sensitive-drift");
		expect(result.reasons.map((item) => item.code)).toEqual(
			expect.arrayContaining(["git.operation-in-progress", "git.conflict"]),
		);
	});

	it("fails closed for dirty submodules", async () => {
		const child = await repository();
		const cwd = await repository();
		await git(
			cwd,
			"-c",
			"protocol.file.allow=always",
			"submodule",
			"add",
			child,
			"vendor/child",
		);
		await git(cwd, "commit", "-am", "add submodule");
		await writeFile(join(cwd, "vendor", "child", "README.md"), "dirty\n");

		const result = await evaluateForbinWorktreeInput(request("startup"), cwd);

		expect(result.action).toBe("block-sensitive-drift");
		expect(result.reasons[0].code).toBe("git.submodule-dirty");
	});

	it("reviews cross-provenance renames", async () => {
		const cwd = await repository();
		await writeFile(join(cwd, "README.md"), "preserved edit\n");
		const token = await startup(cwd);
		await rename(join(cwd, "README.md"), join(cwd, "moved.md"));
		await git(cwd, "add", "-A");

		const result = await evaluateForbinWorktreeInput(
			request("worker-end", token, ["moved.md"]),
			cwd,
		);

		expect(result.action).toBe("worktree-attribution-review");
		expect(result.changes.unexplainedEffects.length).toBeGreaterThan(0);
	});

	it("detects an unstable double capture", async () => {
		const cwd = await repository();
		const snapshot = await collectGitWorktreeSnapshot(cwd);
		let captures = 0;

		const result = await evaluateForbinWorktreeInput(request("startup"), cwd, {
			collectSnapshot: async () => {
				captures += 1;
				return captures === 1
					? snapshot
					: { ...snapshot, operations: ["MERGE_HEAD"] };
			},
		});

		expect(result.action).toBe("worktree-attribution-review");
		expect(result.reasons[0].code).toBe("snapshot.unstable");
	});

	it("rejects tokens from another worktree and oversized token transport", async () => {
		const first = await repository();
		const second = await repository();
		const token = await startup(first);

		const mismatch = await evaluateForbinWorktreeInput(
			request("worker-start", token),
			second,
		);
		expect(mismatch.valid).toBe(false);
		expect(mismatch.reasons[0].code).toBe("token.repository-mismatch");

		const oversized = await evaluateForbinWorktreeInput(
			request("worker-start", `gbw1.${"a".repeat(600_000)}.checksum`),
			first,
		);
		expect(oversized.valid).toBe(false);
		expect(oversized.reasons[0].code).toBe("token.oversized");
	});

	it("captures staged, unstaged, deleted, symlink, mode, and unusual paths", async () => {
		const cwd = await repository();
		await writeFile(join(cwd, "delete.txt"), "delete\n");
		await git(cwd, "add", "delete.txt");
		await git(cwd, "commit", "-m", "add deletion fixture");
		await writeFile(join(cwd, "staged.txt"), "staged\n");
		await git(cwd, "add", "staged.txt");
		await writeFile(join(cwd, "README.md"), "unstaged\n");
		await rm(join(cwd, "delete.txt"));
		await symlink("README.md", join(cwd, "link"));
		await writeFile(join(cwd, "unicode space Ω\n.txt"), "odd\n");
		await chmod(join(cwd, "README.md"), 0o755);

		const snapshot = await collectGitWorktreeSnapshot(cwd);
		const paths = snapshot.entries.map((entry) => entry.path);

		expect(paths).toEqual(
			expect.arrayContaining([
				"README.md",
				"delete.txt",
				"link",
				"staged.txt",
				"unicode space Ω\n.txt",
			]),
		);
		expect(
			snapshot.entries.find((entry) => entry.path === "link"),
		).toMatchObject({ worktreeFingerprint: expect.any(String) });
	});

	it("rejects malformed and corrupted tokens with stable errors", async () => {
		const cwd = await repository();
		const malformed = await evaluateForbinWorktreeInput("{", cwd);
		expect(malformed).toMatchObject({
			valid: false,
			action: null,
			reasons: [{ code: "input.malformed-json" }],
		});

		const token = await startup(cwd);
		const corrupted = await evaluateForbinWorktreeInput(
			request("worker-start", `${token.slice(0, -1)}0`),
			cwd,
		);
		expect(corrupted.valid).toBe(false);
		expect(corrupted.reasons[0].code).toBe("token.checksum");
	});

	it("rejects deeply malformed tokens even with a recomputed checksum", async () => {
		const cwd = await repository();
		await writeFile(join(cwd, "notes.txt"), "preserved\n");
		const token = await startup(cwd);
		const malformed = rewriteToken(token, (payload) => {
			const provenance = payload.provenance as unknown[];
			provenance.push(provenance[0]);
		});

		const result = await evaluateForbinWorktreeInput(
			request("worker-start", malformed),
			cwd,
		);

		expect(result.valid).toBe(false);
		expect(result.reasons[0].code).toBe("token.schema");
	});

	it("never emits a token beyond the cumulative provenance limit", async () => {
		const cwd = await repository();
		const token = await startup(cwd);
		const full = rewriteToken(token, (payload) => {
			payload.provenance = Array.from({ length: 2_000 }, (_, index) => ({
				kind: "task-owned",
				path: `p${String(index).padStart(4, "0")}`,
			}));
		});
		await writeFile(join(cwd, "z-new"), "new task effect\n");

		const result = await evaluateForbinWorktreeInput(
			request("worker-end", full, ["z-new"]),
			cwd,
		);

		expect(result.valid).toBe(false);
		expect(result.nextAcceptedStateToken).toBeNull();
		expect(result.reasons[0].code).toBe("token.path-limit");
	});

	it("bounds aggregate rename endpoints before returning a token", async () => {
		const cwd = await repository();
		const snapshot = await collectGitWorktreeSnapshot(cwd);
		const entries = Array.from({ length: 1_001 }, (_, index) => {
			const suffix = String(index).padStart(4, "0");
			return {
				path: `destination-${suffix}`,
				originalPath: `source-${suffix}`,
				indexStatus: "R",
				worktreeStatus: ".",
				submodule: "N...",
				headMode: "100644",
				indexMode: "100644",
				worktreeMode: "100644",
				headOid: "1".repeat(40),
				indexOid: "2".repeat(40),
				worktreeFingerprint: "3".repeat(64),
			};
		});
		const oversized = { ...snapshot, entries };

		const result = await evaluateForbinWorktreeInput(request("startup"), cwd, {
			collectSnapshot: async () => oversized,
		});

		expect(result.valid).toBe(false);
		expect(result.nextAcceptedStateToken).toBeNull();
		expect(result.reasons[0].code).toBe("token.path-limit");
	});

	it("fails closed when a Git path cannot be represented as UTF-8", async () => {
		if (process.platform === "win32") return;
		const cwd = await repository();
		const invalidPath = Buffer.concat([
			Buffer.from(`${cwd}/`, "utf8"),
			Buffer.from([0xff]),
		]);
		await writeFile(invalidPath, "invalid path\n");

		const result = await evaluateForbinWorktreeInput(request("startup"), cwd);

		expect(result.valid).toBe(false);
		expect(result.reasons[0]).toMatchObject({ code: "collection.failed" });
		expect(result.reasons[0].message).toContain("not valid UTF-8");
	});

	it("exposes one JSON CLI result, stable exits, help, and no state files", async () => {
		const cwd = await repository();
		const originalCwd = process.cwd();
		const originalExitCode = process.exitCode;
		const before = await readdir(join(cwd, ".git"));
		const output = vi.spyOn(console, "log").mockImplementation(() => undefined);
		try {
			process.chdir(cwd);
			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"loop",
				"initialize-worktree",
				"--input",
				phaseFreeRequest(),
			]);
			expect(process.exitCode).toBeUndefined();
			expect(output).toHaveBeenCalledTimes(1);
			expect(JSON.parse(output.mock.calls[0][0] as string)).toMatchObject({
				version: 1,
				valid: true,
				action: "accept",
			});
			expect(await readdir(join(cwd, ".git"))).toEqual(before);
		} finally {
			process.chdir(originalCwd);
			process.exitCode = originalExitCode;
		}

		const loopHelp = createProgram()
			.commands.find((command) => command.name() === "loop")
			?.helpInformation();
		expect(loopHelp).toContain("evaluate-worktree");
		expect(loopHelp).toContain("initialize-worktree");
		const worktreeHelp = createProgram()
			.commands.find((command) => command.name() === "loop")
			?.commands.find((command) => command.name() === "evaluate-worktree")
			?.helpInformation();
		expect(worktreeHelp).toContain("acceptedStateToken");
	});

	it("does not change tracked content while evaluating", async () => {
		const cwd = await repository();
		const before = await readFile(join(cwd, "README.md"), "utf8");
		await startup(cwd);
		expect(await readFile(join(cwd, "README.md"), "utf8")).toBe(before);
	});
});
