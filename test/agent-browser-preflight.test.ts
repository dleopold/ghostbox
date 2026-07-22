import {
	access,
	mkdir,
	mkdtemp,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION,
	AGENT_BROWSER_SOCKET_PATH_LIMIT,
	AGENT_BROWSER_VERSION_POLICY,
	deriveAgentBrowserRunScopeIdentity,
	evaluateAgentBrowserPreflight,
	reserveAgentBrowserRunScope,
	runAgentBrowserPreflightDiagnostics,
} from "../src/commands/agent-browser-preflight.js";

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

const temporaryDirectories: string[] = [];

afterEach(async () => {
	await Promise.all(
		temporaryDirectories
			.splice(0)
			.map((directory) => rm(directory, { recursive: true, force: true })),
	);
});

describe("agent-browser compatibility preflight", () => {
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
		});

		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: root,
			identity,
		});
		expect(reservation.paths.socket.length).toBeLessThanOrEqual(
			AGENT_BROWSER_SOCKET_PATH_LIMIT,
		);
		await expect(access(reservation.paths.profile)).resolves.toBeUndefined();
		await expect(access(reservation.paths.artifacts)).resolves.toBeUndefined();
		await reservation.release();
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
