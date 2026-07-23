import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	startOwnedApplication,
	waitForApplicationReadiness,
} from "../src/commands/agent-browser-application.js";
import {
	cleanupOwnedResources,
	ownedBrowserResource,
	runOwnedResourceLifecycle,
} from "../src/commands/agent-browser-operation.js";
import {
	deriveAgentBrowserRunScopeIdentity,
	reserveAgentBrowserRunScope,
	runAgentBrowserPreflightDiagnostics,
} from "../src/commands/agent-browser-preflight.js";
import {
	type AgentBrowserResultEnvelope,
	validateAgentBrowserResult,
} from "../src/commands/agent-browser-result.js";

const tempDirs: string[] = [];

afterEach(async () => {
	await Promise.all(
		tempDirs
			.splice(0)
			.map((path) => rm(path, { recursive: true, force: true })),
	);
});

const appFixture = String.raw`
import { createServer } from "node:http";

const mode = process.argv[2];
if (mode === "timeout") {
	setInterval(() => {}, 1_000);
} else {
	const server = createServer((request, response) => {
		if (request.url === "/ready") return response.end("ready");
		if (request.url === "/expected") return response.end("<main data-outcome=\"passed\">expected outcome</main>");
		response.statusCode = 404;
		response.end("not found");
	});
	server.listen(0, "127.0.0.1", () => {
		const address = server.address();
		console.log(JSON.stringify({ url: "http://127.0.0.1:" + address.port }));
	});
	const stop = () => server.close(() => process.exit(0));
	process.once("SIGTERM", stop);
	process.once("SIGINT", stop);
}
`;

const browserFixture = String.raw`
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [command, ...args] = process.argv.slice(2);
const option = (name) => args[args.indexOf(name) + 1];
const namespace = option("--namespace");
const session = option("--session");
const stateRoot = option("--state-root");
const artifactDir = option("--artifact-dir");
const sessionDir = join(stateRoot, namespace, session);

if (command === "open") {
	const response = await fetch(args.at(-1));
	const body = await response.text();
	await mkdir(sessionDir, { recursive: true });
	await writeFile(join(sessionDir, "page.json"), JSON.stringify({ status: response.status, body }));
	console.log("opened");
} else if (command === "snapshot") {
	const page = JSON.parse(await readFile(join(sessionDir, "page.json"), "utf8"));
	const outcome = page.status === 200 && page.body.includes("expected outcome") ? "passed" : "failed";
	await mkdir(artifactDir, { recursive: true });
	await writeFile(join(artifactDir, "snapshot.json"), JSON.stringify({ outcome, status: page.status }));
	console.log(outcome);
} else if (command === "close") {
	await rm(sessionDir, { recursive: true, force: true });
	await mkdir(artifactDir, { recursive: true });
	await writeFile(join(artifactDir, "browser-close.json"), JSON.stringify({ namespace, session }));
	console.log("closed");
} else {
	process.exitCode = 1;
}
`;

function runNode(script: string, args: string[]): Promise<string> {
	return new Promise((resolve, reject) => {
		const child = spawn(process.execPath, [script, ...args]);
		let output = "";
		child.stdout.on("data", (chunk) => {
			output += chunk;
		});
		child.stderr.on("data", (chunk) => {
			output += chunk;
		});
		child.once("error", reject);
		child.once("close", (code) => {
			if (code === 0) resolve(output);
			else reject(new Error(`fixture exited with ${code}: ${output}`));
		});
	});
}

function startApp(script: string, mode: "ready" | "timeout") {
	const child = spawn(process.execPath, [script, mode]);
	let logs = "";
	let resolveReady: (url: string) => void;
	let rejectReady: (error: Error) => void;
	const ready = new Promise<string>((resolve, reject) => {
		resolveReady = resolve;
		rejectReady = reject;
	});
	const timeout = setTimeout(() => {
		rejectReady(new Error("readiness timeout after 500ms"));
	}, 500);

	child.stdout.on("data", (chunk) => {
		logs += chunk;
		try {
			const { url } = JSON.parse(logs);
			clearTimeout(timeout);
			resolveReady(url);
		} catch {
			// Keep buffering until the bounded readiness probe produces JSON.
		}
	});
	child.stderr.on("data", (chunk) => {
		logs += chunk;
	});
	child.once("error", (error) => {
		clearTimeout(timeout);
		rejectReady(error);
	});

	return { child, logs: () => logs, ready };
}

async function stopOwnedApp(child: ChildProcess): Promise<void> {
	if (child.exitCode === null) {
		child.kill("SIGTERM");
		await once(child, "exit");
	}
}

const compatibleHelp =
	"--session --namespace snapshot console network screenshot trace close";

function failedAssertionResult(): AgentBrowserResultEnvelope {
	return {
		version: 1,
		identity: { taskId: "TASK-65.2", runId: "failure-simulation" },
		assertions: [
			{
				id: "assertion-expected-outcome",
				path: "/expected",
				expected: "expected outcome",
				actual: "missing outcome",
				status: "failed",
				evidenceIds: ["browser-snapshot", "diagnostic-log"],
			},
		],
		observations: [],
		evidence: [
			{ id: "browser-snapshot", kind: "browser", path: "snapshot.json" },
			{ id: "diagnostic-log", kind: "diagnostic", path: "console.json" },
			{ id: "cleanup-report", kind: "cleanup", path: "cleanup.json" },
		],
		approvals: [
			{
				id: "approval-current",
				decision: "approved",
				source: "explicit-current-user",
				taskId: "TASK-65.2",
				runId: "failure-simulation",
			},
		],
		cleanup: {
			id: "cleanup-owned-resources",
			ownedResources: "released",
			verified: true,
			evidenceIds: ["cleanup-report"],
		},
		outcome: {
			status: "failed",
			finalization: "not-eligible",
			path: "/expected",
			assertionId: "assertion-expected-outcome",
			browserEvidenceIds: ["browser-snapshot"],
			diagnosticEvidenceIds: ["diagnostic-log"],
			approvalId: "approval-current",
			cleanupId: "cleanup-owned-resources",
		},
	};
}

async function reserveFailureScope(root: string, runLabel: string) {
	return await reserveAgentBrowserRunScope({
		scopeRoot: join(root, "scopes"),
		identity: deriveAgentBrowserRunScopeIdentity({
			repositoryPath: root,
			artifactPath: join(root, "evidence"),
			taskId: "TASK-65.2",
			runLabel,
		}),
	});
}

function closeApproval(
	reservation: Awaited<ReturnType<typeof reserveFailureScope>>,
) {
	return {
		interactionBoundary: "close browser session",
		approval: {
			source: "explicit-current-user" as const,
			taskId: reservation.identity.taskId,
			runId: reservation.identity.run,
			interactionBoundaries: ["close browser session"],
			safetySensitiveWorkarounds: [],
		},
	};
}

describe("agent-browser direct-check fixture", () => {
	it("proves the scoped successful lifecycle with explicit evidence and cleanup", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-agent-browser-"));
		tempDirs.push(root);
		const appScript = join(root, "fixture-app.mjs");
		const browserScript = join(root, "agent-browser.mjs");
		const artifactDir = join(
			root,
			"artifacts",
			"agent-browser",
			"task-46-fixture",
		);
		const stateRoot = join(root, "browser-state");
		const marker = join(root, "owned-app.marker");
		const namespace = "task-46-fixture";
		const session = "task-46-fixture-session";
		await writeFile(appScript, appFixture, "utf8");
		await writeFile(browserScript, browserFixture, "utf8");
		await writeFile(marker, "owned", "utf8");

		const app = startApp(appScript, "ready");
		try {
			const url = await app.ready;
			await runNode(browserScript, [
				"open",
				"--namespace",
				namespace,
				"--session",
				session,
				"--state-root",
				stateRoot,
				"--artifact-dir",
				artifactDir,
				`${url}/expected`,
			]);
			await runNode(browserScript, [
				"snapshot",
				"--namespace",
				namespace,
				"--session",
				session,
				"--state-root",
				stateRoot,
				"--artifact-dir",
				artifactDir,
			]);
			await expect(
				readFile(join(artifactDir, "snapshot.json"), "utf8"),
			).resolves.toContain('"outcome":"passed"');
		} finally {
			await runNode(browserScript, [
				"close",
				"--namespace",
				namespace,
				"--session",
				session,
				"--state-root",
				stateRoot,
				"--artifact-dir",
				artifactDir,
			]);
			await stopOwnedApp(app.child);
			await rm(marker, { force: true });
		}

		await expect(
			readFile(join(artifactDir, "browser-close.json"), "utf8"),
		).resolves.toContain(session);
		await expect(
			readFile(join(stateRoot, namespace, session, "page.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(readFile(marker, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("captures bounded readiness failure evidence and cleans the owned app without browser state", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-agent-browser-"));
		tempDirs.push(root);
		const appScript = join(root, "fixture-app.mjs");
		const artifactDir = join(
			root,
			"artifacts",
			"agent-browser",
			"task-46-timeout",
		);
		const marker = join(root, "owned-app.marker");
		await mkdir(artifactDir, { recursive: true });
		await writeFile(appScript, appFixture, "utf8");
		await writeFile(marker, "owned", "utf8");

		const app = startApp(appScript, "timeout");
		try {
			await expect(app.ready).rejects.toThrow("readiness timeout after 500ms");
			await writeFile(
				join(artifactDir, "startup.log"),
				`readiness timeout after 500ms\n${app.logs()}`,
				"utf8",
			);
		} finally {
			await stopOwnedApp(app.child);
			await rm(marker, { force: true });
		}

		await expect(
			readFile(join(artifactDir, "startup.log"), "utf8"),
		).resolves.toContain("readiness timeout");
		await expect(readFile(marker, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});
});

describe("agent-browser deterministic failure simulations", () => {
	it("blocks an incompatible tool without attempting cleanup", async () => {
		let cleanupAttempted = false;
		const result = await runAgentBrowserPreflightDiagnostics(
			{
				binaryFound: true,
				versionOutput: "agent-browser 1.0.0",
				helpOutput: compatibleHelp,
			},
			{
				inspectSandbox: async () => ({ state: "clean" }),
				cleanupStaleOwnedSandbox: async () => {
					cleanupAttempted = true;
				},
			},
		);

		expect(result).toMatchObject({
			classification: "incompatible",
			approval: "blocked-generic",
			preflight: {
				failures: [{ code: "agent-browser.version.incompatible" }],
			},
		});
		expect(cleanupAttempted).toBe(false);
	});

	it("records an owned application startup failure in scoped artifacts", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-agent-browser-"));
		tempDirs.push(root);

		await expect(
			startOwnedApplication({
				command: join(root, "missing-approved-application"),
				args: [],
				cwd: root,
				environment: process.env,
				artifactDirectory: join(root, "artifacts"),
			}),
		).rejects.toThrow("Could not start approved application");
		await expect(
			readFile(join(root, "artifacts", "startup.stderr.log"), "utf8"),
		).resolves.toBeDefined();
	});

	it("bounds a readiness failure without browser interaction", async () => {
		const result = await waitForApplicationReadiness({
			timeoutMs: 30,
			intervalMs: 0,
			probe: async () => ({
				ready: false,
				detail: "fixture did not become ready",
			}),
		});

		expect(result).toMatchObject({
			status: "timed-out",
			detail: "fixture did not become ready",
		});
	});

	it("keeps a failed assertion non-finalizable with linked evidence", () => {
		expect(validateAgentBrowserResult(failedAssertionResult())).toEqual({
			version: 1,
			valid: true,
			errors: [],
		});
	});

	it("reports an application safety stop without touching unknown state", async () => {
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

		expect(result).toMatchObject({
			classification: "safety-sensitive",
			approval: "unsafe-safety-sensitive",
			failures: [{ code: "agent-browser.sandbox.foreign-or-unknown" }],
		});
		expect(cleanupAttempted).toBe(false);
		const outcome = failedAssertionResult();
		outcome.outcome = {
			...outcome.outcome,
			status: "application-safety-stop",
			finalization: "not-eligible",
		};
		expect(validateAgentBrowserResult(outcome).valid).toBe(true);
	});

	it("cleans the exact reservation after an interruption", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-agent-browser-"));
		tempDirs.push(root);
		const reservation = await reserveFailureScope(root, "interruption");
		let closeCalls = 0;

		await expect(
			runOwnedResourceLifecycle({
				terminalOutcome: "interruption",
				cleanup: {
					reservation,
					browserOperationApproval: closeApproval(reservation),
					browser: ownedBrowserResource(reservation, {
						async run() {
							closeCalls += 1;
							return { sessionClosed: true, daemonClosed: true };
						},
					}),
				},
				run: async () => {
					throw new Error("simulated interruption");
				},
			}),
		).rejects.toThrow("simulated interruption");
		expect(closeCalls).toBe(1);
		await expect(reservation.verifyReleased()).resolves.toBe(true);
	});

	it("reports a cleanup failure while releasing the remaining owned scope", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-agent-browser-"));
		tempDirs.push(root);
		const reservation = await reserveFailureScope(root, "cleanup-failure");
		const report = await cleanupOwnedResources({
			reservation,
			browserOperationApproval: closeApproval(reservation),
			browser: ownedBrowserResource(reservation, {
				async run() {
					throw new Error("simulated browser close failure");
				},
			}),
		});

		expect(report.browserClosed).toBe(false);
		expect(report.ownershipStateRemoved).toBe(true);
		expect(report.failures).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ operation: "close-session" }),
			]),
		);
		await expect(reservation.verifyReleased()).resolves.toBe(true);
	});
});
