import { spawn } from "node:child_process";
import {
	access,
	chmod,
	lstat,
	mkdir,
	mkdtemp,
	readFile,
	rename,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION,
	AGENT_BROWSER_SOCKET_PATH_LIMIT,
	AGENT_BROWSER_VERSION_POLICY,
	collectAgentBrowserPreflightInput,
	deriveAgentBrowserRunScopeIdentity,
	evaluateAgentBrowserPreflight,
	recoverStaleAgentBrowserRunScope,
	reserveAgentBrowserRunScope,
	runAgentBrowserPreflightDiagnostics,
} from "../src/commands/agent-browser-preflight.js";

vi.mock("node:fs/promises", async (importOriginal) => {
	const actual = await importOriginal<typeof import("node:fs/promises")>();
	return { ...actual, rename: vi.fn(actual.rename), rm: vi.fn(actual.rm) };
});

const compatibleHelp = `
  --session <name>
  --namespace <name>
  snapshot
  console
  network
  screenshot
  trace
  close
`;

async function runPreflightCommand(
	binaryDirectory: string,
	mode: "compatible" | "stderr-only-capability",
): Promise<{ exitCode: number | null; stdout: string; stderr: string }> {
	return new Promise((resolve, reject) => {
		const child = spawn(
			process.execPath,
			[
				join(process.cwd(), "node_modules", "tsx", "dist", "cli.mjs"),
				"src/main.ts",
				"ui-check",
				"preflight",
			],
			{
				cwd: process.cwd(),
				env: {
					...process.env,
					PATH: `${binaryDirectory}${delimiter}${process.env.PATH ?? ""}`,
					AGENT_BROWSER_FIXTURE_MODE: mode,
				},
			},
		);
		let stdout = "";
		let stderr = "";
		child.stdout.on("data", (chunk) => {
			stdout += chunk;
		});
		child.stderr.on("data", (chunk) => {
			stderr += chunk;
		});
		child.once("error", reject);
		child.once("close", (exitCode) => {
			resolve({ exitCode, stdout, stderr });
		});
	});
}

async function writeAgentBrowserFixture(directory: string): Promise<void> {
	const fixture = join(directory, "agent-browser");
	await writeFile(
		fixture,
		String.raw`#!/usr/bin/env node
const mode = process.env.AGENT_BROWSER_FIXTURE_MODE;
const command = process.argv[2];
const help = "--session --namespace snapshot console network screenshot trace close";
if (command === "--version") {
	process.stdout.write("agent-browser 0.1.4\n");
	process.stderr.write("fixture version diagnostic\n");
} else if (command === "--help") {
	process.stdout.write(mode === "compatible" ? help + "\n" : help.replace(" trace", "") + "\n");
	process.stderr.write(mode === "compatible" ? "fixture help diagnostic\n" : "trace\n");
}
`,
		"utf8",
	);
	await chmod(fixture, 0o755);
}

const temporaryDirectories: string[] = [];

afterEach(async () => {
	await Promise.all(
		temporaryDirectories
			.splice(0)
			.map((directory) => rm(directory, { recursive: true, force: true })),
	);
});

describe("agent-browser compatibility preflight", () => {
	it("emits only compatible JSON on stdout with a successful command exit", async () => {
		const binaryDirectory = await mkdtemp(
			join(tmpdir(), "ghostbox-browser-bin-"),
		);
		temporaryDirectories.push(binaryDirectory);
		await writeAgentBrowserFixture(binaryDirectory);

		const result = await runPreflightCommand(binaryDirectory, "compatible");

		expect(result.exitCode).toBe(0);
		expect(result.stderr).toBe("");
		expect(JSON.parse(result.stdout)).toMatchObject({
			compatible: true,
			failures: [],
		});
	});

	it("keeps agent-browser stderr out of JSON compatibility input and fails deterministically", async () => {
		const binaryDirectory = await mkdtemp(
			join(tmpdir(), "ghostbox-browser-bin-"),
		);
		temporaryDirectories.push(binaryDirectory);
		await writeAgentBrowserFixture(binaryDirectory);

		const result = await runPreflightCommand(
			binaryDirectory,
			"stderr-only-capability",
		);

		expect(result.exitCode).toBe(1);
		expect(result.stderr).toBe("");
		expect(JSON.parse(result.stdout)).toMatchObject({
			compatible: false,
			capabilities: { trace: { required: true, supported: false } },
			failures: [
				{
					code: "agent-browser.capability.missing",
					capabilities: ["trace"],
				},
			],
		});
	});

	it("collects only non-interactive compatibility inputs for the CLI adapter", async () => {
		const captureCommand = vi.fn(async (_command: string, args: string[]) =>
			args[0] === "--version" ? "agent-browser 0.1.4" : compatibleHelp,
		);

		await expect(
			collectAgentBrowserPreflightInput({
				commandExists: async () => true,
				captureCommand,
			}),
		).resolves.toEqual({
			binaryFound: true,
			versionOutput: "agent-browser 0.1.4",
			helpOutput: compatibleHelp,
		});
		expect(captureCommand).toHaveBeenCalledWith("agent-browser", ["--version"]);
		expect(captureCommand).toHaveBeenCalledWith("agent-browser", ["--help"]);
	});

	it("does not invoke agent-browser when it is unavailable", async () => {
		const captureCommand = vi.fn();

		await expect(
			collectAgentBrowserPreflightInput({
				commandExists: async () => false,
				captureCommand,
			}),
		).resolves.toEqual({ binaryFound: false });
		expect(captureCommand).not.toHaveBeenCalled();
	});

	it("returns a deterministic versioned compatible result", () => {
		const input = {
			binaryFound: true,
			versionOutput: "agent-browser v0.1.4\n",
			helpOutput: compatibleHelp,
		};

		expect(evaluateAgentBrowserPreflight(input)).toEqual(
			evaluateAgentBrowserPreflight(input),
		);
		expect(evaluateAgentBrowserPreflight(input)).toEqual({
			schemaVersion: AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION,
			tool: {
				name: "agent-browser",
				version: "0.1.4",
				versionPolicy: AGENT_BROWSER_VERSION_POLICY,
			},
			compatible: true,
			capabilities: {
				"--session": { required: true, supported: true },
				"--namespace": { required: true, supported: true },
				snapshot: { required: true, supported: true },
				console: { required: true, supported: true },
				network: { required: true, supported: true },
				screenshot: { required: true, supported: true },
				trace: { required: true, supported: true },
				close: { required: true, supported: true },
			},
			failures: [],
		});
	});

	it("rejects unavailable and unsupported CLIs with actionable failures", () => {
		expect(evaluateAgentBrowserPreflight({ binaryFound: false })).toMatchObject(
			{
				compatible: false,
				tool: { version: null },
				failures: [{ code: "agent-browser.unavailable" }],
			},
		);
		expect(
			evaluateAgentBrowserPreflight({
				binaryFound: true,
				versionOutput: "agent-browser 1.0.0",
				helpOutput: compatibleHelp,
			}),
		).toMatchObject({
			compatible: false,
			failures: [{ code: "agent-browser.version.incompatible" }],
		});
	});

	it("reports every required capability missing from help output", () => {
		const result = evaluateAgentBrowserPreflight({
			binaryFound: true,
			versionOutput: "0.1.0",
			helpOutput: "--session snapshot close",
		});

		expect(result.compatible).toBe(false);
		expect(result.capabilities.network).toEqual({
			required: true,
			supported: false,
		});
		expect(result.failures).toContainEqual({
			code: "agent-browser.capability.missing",
			message:
				"agent-browser is missing required capabilities: --namespace, console, network, screenshot, trace.",
			capabilities: [
				"--namespace",
				"console",
				"network",
				"screenshot",
				"trace",
			],
		});
	});

	it.each([
		{
			name: "an unreadable version",
			input: {
				binaryFound: true,
				versionOutput: "agent-browser development build",
				helpOutput: compatibleHelp,
			},
			failure: "agent-browser.version.unreadable",
		},
		{
			name: "missing help output",
			input: {
				binaryFound: true,
				versionOutput: "agent-browser 0.1.4",
			},
			failure: "agent-browser.help.unavailable",
		},
	])(
		"keeps compatibility diagnostics blocked for $name",
		async ({ input, failure }) => {
			const result = await runAgentBrowserPreflightDiagnostics(input, {
				inspectSandbox: async () => ({ state: "clean" }),
				cleanupStaleOwnedSandbox: async () => {
					throw new Error("clean sandbox must not be cleaned");
				},
			});

			expect(result).toMatchObject({
				classification: "incompatible",
				approval: "blocked-generic",
				sandbox: { state: "clean", cleanup: "not-required" },
				preflight: { failures: [{ code: failure }] },
			});
		},
	);

	it("classifies a clean compatible diagnostic as approved", async () => {
		const result = await runAgentBrowserPreflightDiagnostics(
			{
				binaryFound: true,
				versionOutput: "agent-browser 0.1.4",
				helpOutput: compatibleHelp,
			},
			{
				inspectSandbox: async () => ({ state: "clean" }),
				cleanupStaleOwnedSandbox: async () => {
					throw new Error("clean sandbox must not be cleaned");
				},
			},
		);

		expect(result).toMatchObject({
			classification: "compatible",
			approval: "approved",
			sandbox: { state: "clean", cleanup: "not-required" },
			failures: [],
		});
	});

	it("cleans only stale owned diagnostics before classifying an incompatible CLI", async () => {
		let cleanups = 0;
		const result = await runAgentBrowserPreflightDiagnostics(
			{
				binaryFound: true,
				versionOutput: "agent-browser 1.0.0",
				helpOutput: compatibleHelp,
			},
			{
				inspectSandbox: async () => ({ state: "stale-owned" }),
				cleanupStaleOwnedSandbox: async () => {
					cleanups += 1;
				},
			},
		);

		expect(cleanups).toBe(1);
		expect(result).toMatchObject({
			classification: "incompatible",
			approval: "blocked-generic",
			sandbox: { state: "stale-owned", cleanup: "completed" },
			preflight: {
				failures: [{ code: "agent-browser.version.incompatible" }],
			},
		});
	});

	it("approves a compatible retry after only stale owned sandbox cleanup", async () => {
		let cleanups = 0;
		const result = await runAgentBrowserPreflightDiagnostics(
			{
				binaryFound: true,
				versionOutput: "agent-browser 0.1.4",
				helpOutput: compatibleHelp,
			},
			{
				inspectSandbox: async () => ({ state: "stale-owned" }),
				cleanupStaleOwnedSandbox: async () => {
					cleanups += 1;
				},
			},
		);

		expect(cleanups).toBe(1);
		expect(result).toMatchObject({
			classification: "compatible",
			approval: "approved",
			sandbox: { state: "stale-owned", cleanup: "completed" },
			failures: [],
		});
	});

	it("blocks a clean retry when stale owned sandbox cleanup fails", async () => {
		const result = await runAgentBrowserPreflightDiagnostics(
			{
				binaryFound: true,
				versionOutput: "agent-browser 0.1.4",
				helpOutput: compatibleHelp,
			},
			{
				inspectSandbox: async () => ({ state: "stale-owned" }),
				cleanupStaleOwnedSandbox: async () => {
					throw new Error("fixture cleanup failure");
				},
			},
		);

		expect(result).toMatchObject({
			classification: "blocked",
			approval: "blocked-generic",
			sandbox: { state: "stale-owned", cleanup: "failed" },
			failures: [{ code: "agent-browser.sandbox.cleanup-failed" }],
		});
	});

	it("requires safety approval without touching foreign or unknown sandbox state", async () => {
		let cleanupAttempted = false;
		const result = await runAgentBrowserPreflightDiagnostics(
			{
				binaryFound: true,
				versionOutput: "agent-browser 0.1.4",
				helpOutput: compatibleHelp,
			},
			{
				inspectSandbox: async () => ({ state: "foreign-or-unknown" }),
				cleanupStaleOwnedSandbox: async () => {
					cleanupAttempted = true;
				},
			},
		);

		expect(cleanupAttempted).toBe(false);
		expect(result).toMatchObject({
			classification: "safety-sensitive",
			approval: "unsafe-safety-sensitive",
			sandbox: { state: "foreign-or-unknown", cleanup: "not-attempted" },
			failures: [{ code: "agent-browser.sandbox.foreign-or-unknown" }],
		});
	});

	it("requires safety approval when sandbox inspection fails before cleanup", async () => {
		let cleanupAttempted = false;
		const result = await runAgentBrowserPreflightDiagnostics(
			{
				binaryFound: true,
				versionOutput: "agent-browser 0.1.4",
				helpOutput: compatibleHelp,
			},
			{
				inspectSandbox: async () => {
					throw new Error("fixture inspection failure");
				},
				cleanupStaleOwnedSandbox: async () => {
					cleanupAttempted = true;
				},
			},
		);

		expect(cleanupAttempted).toBe(false);
		expect(result).toMatchObject({
			classification: "safety-sensitive",
			approval: "unsafe-safety-sensitive",
			sandbox: { state: "foreign-or-unknown", cleanup: "not-attempted" },
			failures: [{ code: "agent-browser.sandbox.inspection-failed" }],
		});
	});
});

describe("agent-browser run scope reservations", () => {
	it("derives deterministic fixed-width identities for long repository and artifact paths", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const longPath = join(
			"/workspace",
			...Array.from({ length: 30 }, () => "long-path-segment"),
		);
		const input = {
			repositoryPath: longPath,
			artifactPath: join(longPath, "artifacts"),
			taskId: "TASK-62.3",
			runLabel: "focused-preflight",
		};
		const identity = deriveAgentBrowserRunScopeIdentity(input);

		expect(identity).toEqual(deriveAgentBrowserRunScopeIdentity(input));
		expect(
			deriveAgentBrowserRunScopeIdentity({
				...input,
				artifactPath: `${input.artifactPath}-other`,
			}),
		).not.toEqual(identity);
		expect(identity).toEqual({
			run: expect.stringMatching(/^run-[a-f0-9]{24}$/),
			session: expect.stringMatching(/^session-[a-f0-9]{24}$/),
			namespace: expect.stringMatching(/^namespace-[a-f0-9]{24}$/),
			taskId: "TASK-62.3",
		});

		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		expect(
			Buffer.byteLength(reservation.paths.socket, "utf8"),
		).toBeLessThanOrEqual(AGENT_BROWSER_SOCKET_PATH_LIMIT);
		await expect(access(reservation.paths.profile)).resolves.toBeUndefined();
		await expect(access(reservation.paths.artifacts)).resolves.toBeUndefined();
		await reservation.release();
	});

	it("derives distinct identities for every run-scope input dimension", () => {
		const input = {
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.4",
			runLabel: "matrix",
		};
		const identity = deriveAgentBrowserRunScopeIdentity(input);

		for (const key of Object.keys(input) as Array<keyof typeof input>) {
			expect(
				deriveAgentBrowserRunScopeIdentity({
					...input,
					[key]: `${input[key]}-other`,
				}),
			).not.toEqual(identity);
		}
		expect(() =>
			deriveAgentBrowserRunScopeIdentity({ ...input, runLabel: " " }),
		).toThrow(/runLabel must be a non-empty string/);
	});

	it("creates a missing run-scope tree with private ownership and modes", async () => {
		const parent = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-parent-"));
		temporaryDirectories.push(parent);
		const root = join(parent, "private-root");
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "private-root",
		});

		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		const marker = join(reservation.paths.scope, ".ghostbox-run-scope.json");
		const [rootState, scopeState, profileState, artifactState, markerState] =
			await Promise.all([
				lstat(root),
				lstat(reservation.paths.scope),
				lstat(reservation.paths.profile),
				lstat(reservation.paths.artifacts),
				lstat(marker),
			]);
		const currentUid = process.geteuid?.();
		if (currentUid === undefined) {
			throw new Error("Private run-scope tests require a POSIX effective UID.");
		}

		for (const state of [rootState, scopeState, profileState, artifactState]) {
			expect(state.mode & 0o777).toBe(0o700);
			expect(state.uid).toBe(currentUid);
		}
		expect(markerState.mode & 0o777).toBe(0o600);
		expect(markerState.uid).toBe(currentUid);
		await reservation.release();
	});

	it("retains durable artifacts while releasing all temporary reservation state", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: "/repo",
				artifactPath: "/artifacts",
				taskId: "TASK-63.3",
				runLabel: "artifact-retention",
			}),
		});
		const artifact = join(reservation.paths.artifacts, "evidence.txt");
		await writeFile(artifact, "durable evidence", "utf8");

		await reservation.release();

		await expect(access(artifact)).resolves.toBeUndefined();
		await expect(access(reservation.paths.scope)).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(reservation.verifyReleased()).resolves.toBe(true);
	});

	it("rejects unsafe existing roots without repairing or mutating them", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const preserved = join(root, "preserved.txt");
		await writeFile(preserved, "preserved", "utf8");
		await chmod(root, 0o750);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "unsafe-root",
		});

		await expect(
			reserveAgentBrowserRunScope({ scopeRoot: root, identity }),
		).rejects.toMatchObject({ code: "agent-browser.run-scope.unsafe-root" });
		expect((await lstat(root)).mode & 0o777).toBe(0o750);
		await expect(access(preserved)).resolves.toBeUndefined();
	});

	it("rejects a symlinked run-scope root without touching its target", async () => {
		const parent = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-parent-"));
		const target = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-target-"));
		temporaryDirectories.push(parent, target);
		const root = join(parent, "linked-root");
		const preserved = join(target, "preserved.txt");
		await writeFile(preserved, "preserved", "utf8");
		await symlink(target, root, "dir");
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "symlink-root",
		});

		await expect(
			reserveAgentBrowserRunScope({ scopeRoot: root, identity }),
		).rejects.toMatchObject({ code: "agent-browser.run-scope.unsafe-root" });
		await expect(access(preserved)).resolves.toBeUndefined();
	});

	it("requires complete identities with one shared fingerprint", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "identity-validation",
		});

		await expect(
			reserveAgentBrowserRunScope({
				scopeRoot: root,
				identity: {
					...identity,
					namespace: "namespace-000000000000000000000000",
				},
			}),
		).rejects.toMatchObject({
			code: "agent-browser.run-scope.invalid-identity",
		});
		await expect(
			reserveAgentBrowserRunScope({
				scopeRoot: root,
				identity: {
					...identity,
					session: undefined,
				} as unknown as typeof identity,
			}),
		).rejects.toMatchObject({
			code: "agent-browser.run-scope.invalid-identity",
		});
	});

	it("allows different identities to share one concurrently created private root", async () => {
		const parent = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-parent-"));
		temporaryDirectories.push(parent);
		const root = join(parent, "private-root");
		const identities = ["first", "second"].map((runLabel) =>
			deriveAgentBrowserRunScopeIdentity({
				repositoryPath: "/repo",
				artifactPath: "/artifacts",
				taskId: "TASK-62.3",
				runLabel,
			}),
		);

		const reservations = await Promise.all(
			identities.map((identity) =>
				reserveAgentBrowserRunScope({ scopeRoot: root, identity }),
			),
		);
		expect(new Set(reservations.map(({ paths }) => paths.scope)).size).toBe(2);
		await Promise.all(reservations.map((reservation) => reservation.release()));
	});

	it("measures multibyte socket roots in UTF-8 filesystem bytes", async () => {
		const temporaryRoot = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(temporaryRoot);
		const root = join(temporaryRoot, "根".repeat(24));
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "multibyte-root",
		});
		const socketPath = join(root, identity.run, "socket");

		expect(Buffer.byteLength(socketPath, "utf8")).toBeGreaterThan(
			socketPath.length,
		);
		await expect(
			reserveAgentBrowserRunScope({
				scopeRoot: root,
				identity,
				socketPathLimit: socketPath.length,
			}),
		).rejects.toMatchObject({
			code: "agent-browser.run-scope.socket-path-too-long",
		});
	});

	it("keeps an existing reserved scope unchanged when identities collide", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "collision",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		const preservedArtifact = join(
			reservation.paths.artifacts,
			"preserved.txt",
		);
		await writeFile(preservedArtifact, "preserved", "utf8");

		await expect(
			reserveAgentBrowserRunScope({ scopeRoot: root, identity }),
		).rejects.toMatchObject({ code: "agent-browser.run-scope.collision" });
		await expect(access(preservedArtifact)).resolves.toBeUndefined();
	});

	it("atomically permits only one concurrent reservation for a scope", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "atomic",
		});

		const results = await Promise.allSettled([
			reserveAgentBrowserRunScope({ scopeRoot: root, identity }),
			reserveAgentBrowserRunScope({ scopeRoot: root, identity }),
		]);
		const reservation = results.find((result) => result.status === "fulfilled");
		const collision = results.find((result) => result.status === "rejected");

		expect(reservation).toMatchObject({ status: "fulfilled" });
		expect(collision).toMatchObject({ status: "rejected" });
		if (
			reservation?.status !== "fulfilled" ||
			collision?.status !== "rejected"
		) {
			throw new Error(
				"Expected exactly one successful reservation and one collision.",
			);
		}
		expect(collision.reason).toMatchObject({
			code: "agent-browser.run-scope.collision",
		});
		await reservation.value.release();
	});

	it("supports a clean retry only after the owned reservation is released", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "clean-retry",
		});
		const first = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		await first.release();

		const retry = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		await expect(access(retry.paths.profile)).resolves.toBeUndefined();
		await retry.release();
	});

	it("recovers only a proven stale exact scope while preserving concurrent scopes and artifacts", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const staleIdentity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-63.4",
			runLabel: "stale-recovery",
		});
		const concurrentIdentity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/other-artifacts",
			taskId: "TASK-63.4",
			runLabel: "concurrent-scope",
		});
		const stale = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity: staleIdentity,
		});
		const concurrent = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity: concurrentIdentity,
		});
		const staleArtifact = join(stale.paths.artifacts, "stale-evidence.txt");
		const concurrentArtifact = join(
			concurrent.paths.artifacts,
			"concurrent-evidence.txt",
		);
		await Promise.all([
			writeFile(staleArtifact, "preserve stale evidence", "utf8"),
			writeFile(concurrentArtifact, "preserve concurrent evidence", "utf8"),
		]);
		const inspectedScopes: string[] = [];
		const cleanedScopes: string[] = [];

		await expect(
			recoverStaleAgentBrowserRunScope({
				scopeRoot: root,
				identity: staleIdentity,
				async inspect(recorded) {
					inspectedScopes.push(recorded.scope);
					return "stale-owned";
				},
				async cleanup(recorded) {
					cleanedScopes.push(recorded.scope);
					await rm(recorded.scope, { recursive: true, force: false });
				},
			}),
		).resolves.toEqual({ status: "recovered" });

		expect(inspectedScopes).toEqual([stale.paths.scope]);
		expect(cleanedScopes).toHaveLength(1);
		expect(cleanedScopes[0]).toMatch(
			new RegExp(`^${root}/\\.${staleIdentity.run}\\.[0-9a-f-]+\\.releasing$`),
		);
		await expect(access(stale.paths.scope)).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(access(staleArtifact)).resolves.toBeUndefined();
		await expect(access(concurrent.paths.scope)).resolves.toBeUndefined();
		await expect(access(concurrentArtifact)).resolves.toBeUndefined();
		await concurrent.release();
	});

	it("rejects a same-scope replacement attempt immediately before stale isolation", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-63.4",
			runLabel: "isolation-boundary-replacement",
		});
		const stale = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		const originalRename = vi.mocked(rename).getMockImplementation();
		if (!originalRename)
			throw new Error("Expected the rename fixture delegate.");
		vi.mocked(rename).mockImplementationOnce(async (...args) => {
			await originalRename(...args);
			await expect(access(args[0])).rejects.toMatchObject({ code: "ENOENT" });
			await expect(
				reserveAgentBrowserRunScope({ scopeRoot: root, identity }),
			).rejects.toMatchObject({ code: "agent-browser.run-scope.collision" });
			await originalRename(args[1], args[0]);
			await expect(access(args[0])).resolves.toBeUndefined();
			return await originalRename(...args);
		});
		let cleanupCalled = false;

		await expect(
			recoverStaleAgentBrowserRunScope({
				scopeRoot: root,
				identity,
				async inspect() {
					return "stale-owned";
				},
				async cleanup(recorded) {
					cleanupCalled = true;
					await rm(recorded.scope, { recursive: true, force: false });
				},
			}),
		).resolves.toEqual({ status: "recovered" });

		expect(cleanupCalled).toBe(true);
		await expect(access(stale.paths.scope)).rejects.toMatchObject({
			code: "ENOENT",
		});
		const replacement = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		await replacement.release();
	});

	it("preserves a recorded scope when stale-state inspection is uncertain", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-63.4",
			runLabel: "uncertain-recovery",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		let cleanupCalled = false;

		await expect(
			recoverStaleAgentBrowserRunScope({
				scopeRoot: root,
				identity,
				async inspect() {
					return "active-or-unknown";
				},
				async cleanup() {
					cleanupCalled = true;
				},
			}),
		).resolves.toEqual({ status: "active-or-unknown" });

		expect(cleanupCalled).toBe(false);
		await expect(access(reservation.paths.scope)).resolves.toBeUndefined();
		await reservation.release();
	});

	it("preserves a replacement made while stale-state inspection is in progress", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-63.4",
			runLabel: "inspection-replacement",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		const replacement = join(reservation.paths.scope, "replacement.txt");
		let cleanupCalled = false;

		await expect(
			recoverStaleAgentBrowserRunScope({
				scopeRoot: root,
				identity,
				async inspect() {
					await rm(reservation.paths.scope, { recursive: true, force: true });
					await mkdir(reservation.paths.scope, { mode: 0o700 });
					await writeFile(replacement, "foreign replacement", "utf8");
					return "stale-owned";
				},
				async cleanup() {
					cleanupCalled = true;
				},
			}),
		).rejects.toMatchObject({
			code: "agent-browser.run-scope.ownership-unknown",
		});

		expect(cleanupCalled).toBe(false);
		await expect(readFile(replacement, "utf8")).resolves.toBe(
			"foreign replacement",
		);
	});

	it("rolls back a newly created scope when private-mode verification fails", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "mode-rollback",
		});
		const scope = join(root, identity.run);
		const previousUmask = process.umask(0o100);

		try {
			await expect(
				reserveAgentBrowserRunScope({ scopeRoot: root, identity }),
			).rejects.toMatchObject({
				code: "agent-browser.run-scope.ownership-unknown",
			});
		} finally {
			process.umask(previousUmask);
		}
		await expect(access(scope)).rejects.toMatchObject({ code: "ENOENT" });
		const retry = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		await retry.release();
	});

	it("serializes concurrent releases before a clean retry", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "concurrent-release",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});

		await expect(
			Promise.all([reservation.release(), reservation.release()]),
		).resolves.toEqual([undefined, undefined]);
		const retry = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		await expect(access(retry.paths.profile)).resolves.toBeUndefined();
		await retry.release();
	});

	it("preserves the owned scope when its releasing path already exists", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "release-collision",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		const marker = JSON.parse(
			await readFile(
				join(reservation.paths.scope, ".ghostbox-run-scope.json"),
				"utf8",
			),
		) as { ownershipToken: string };
		const releasing = join(
			root,
			`.${identity.run}.${marker.ownershipToken}.releasing`,
		);
		await mkdir(releasing, { mode: 0o700 });

		await expect(reservation.release()).rejects.toMatchObject({
			code: "agent-browser.run-scope.cleanup-failed",
		});
		await expect(access(reservation.paths.scope)).resolves.toBeUndefined();
		await rm(releasing, { recursive: true });
		await expect(reservation.release()).resolves.toBeUndefined();
	});

	it("retries cleanup from the exact owned releasing path after removal fails", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "post-rename-retry",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		const marker = JSON.parse(
			await readFile(
				join(reservation.paths.scope, ".ghostbox-run-scope.json"),
				"utf8",
			),
		) as { ownershipToken: string };
		const releasing = join(
			root,
			`.${identity.run}.${marker.ownershipToken}.releasing`,
		);
		vi.mocked(rm).mockRejectedValueOnce(
			Object.assign(new Error("fixture removal failure"), { code: "EIO" }),
		);

		await expect(reservation.release()).rejects.toMatchObject({
			code: "agent-browser.run-scope.cleanup-failed",
		});
		await expect(access(reservation.paths.scope)).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(access(releasing)).resolves.toBeUndefined();
		await expect(reservation.verifyReleased()).resolves.toBe(false);
		await expect(reservation.release()).resolves.toBeUndefined();
		await expect(access(releasing)).rejects.toMatchObject({ code: "ENOENT" });
		await expect(reservation.verifyReleased()).resolves.toBe(true);
	});

	it("refuses replaced reservation state without removing it", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		temporaryDirectories.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "replacement",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		await rm(reservation.paths.scope, { recursive: true, force: true });
		await mkdir(reservation.paths.scope);
		const preservedArtifact = join(reservation.paths.scope, "foreign.txt");
		await writeFile(preservedArtifact, "foreign", "utf8");

		await expect(reservation.release()).rejects.toMatchObject({
			code: "agent-browser.run-scope.ownership-unknown",
		});
		await expect(access(preservedArtifact)).resolves.toBeUndefined();
	});

	it("refuses a symlinked reservation path without touching its target", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-run-scope-"));
		const foreignRoot = await mkdtemp(
			join(tmpdir(), "ghostbox-run-scope-foreign-"),
		);
		temporaryDirectories.push(root, foreignRoot);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: "/repo",
			artifactPath: "/artifacts",
			taskId: "TASK-62.3",
			runLabel: "symlink-replacement",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		const preservedArtifact = join(foreignRoot, "foreign.txt");
		await writeFile(preservedArtifact, "foreign", "utf8");
		await rm(reservation.paths.scope, { recursive: true, force: true });
		await symlink(foreignRoot, reservation.paths.scope, "dir");

		await expect(reservation.release()).rejects.toMatchObject({
			code: "agent-browser.run-scope.ownership-unknown",
		});
		await expect(access(preservedArtifact)).resolves.toBeUndefined();
	});
});
