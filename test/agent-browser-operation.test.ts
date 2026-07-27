import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { lstat, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createConnection, createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OwnedApplicationProcess } from "../src/commands/agent-browser-application.js";
import {
	canCleanOwnedApplicationResource,
	cleanupOwnedResources,
	evaluateAgentBrowserApproval,
	ownedApplicationResource,
	ownedBrowserResource,
	ownedPortResource,
	reusableApplicationResource,
	runOwnedResourceLifecycle,
	runScopedAgentBrowserOperation,
} from "../src/commands/agent-browser-operation.js";
import {
	type AgentBrowserRunScopeReservation,
	deriveAgentBrowserRunScopeIdentity,
	reserveAgentBrowserRunScope,
} from "../src/commands/agent-browser-preflight.js";

const roots: string[] = [];
const reservations: AgentBrowserRunScopeReservation[] = [];

afterEach(async () => {
	vi.useRealTimers();
	vi.restoreAllMocks();
	await Promise.all(
		reservations.splice(0).map((reservation) => reservation.release()),
	);
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

describe("scoped agent-browser operations and application ownership", () => {
	it("derives and passes every browser operation location from its exact reservation", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-"),
		);
		roots.push(root);
		const identity = deriveAgentBrowserRunScopeIdentity({
			repositoryPath: root,
			artifactPath: join(root, "evidence"),
			taskId: "TASK-63.2",
			runLabel: "focused-test",
		});
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity,
		});
		reservations.push(reservation);

		const received: string[][] = [];
		await expect(
			runScopedAgentBrowserOperation(
				reservation,
				{
					command: "snapshot",
					args: ["--format", "json"],
					approval: operationApproval(reservation, "GET /safe"),
				},
				{
					async run(args) {
						received.push([...args]);
						return "captured";
					},
				},
			),
		).resolves.toBe("captured");
		expect(received).toEqual([
			[
				"snapshot",
				"--session",
				identity.session,
				"--namespace",
				identity.namespace,
				"--socket",
				reservation.paths.socket,
				"--profile",
				reservation.paths.profile,
				"--artifact-dir",
				reservation.paths.artifacts,
				"--format",
				"json",
			],
		]);
	});

	it("rejects caller-supplied scoped browser arguments", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-"),
		);
		roots.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.2",
				runLabel: "rejection-test",
			}),
		});
		reservations.push(reservation);

		for (const scopedArgument of [
			"--session=ambient-session",
			"--namespace=ambient-namespace",
			"--socket=/tmp/ambient.socket",
			"--profile=/tmp/ambient-profile",
			"--artifact-dir=/tmp/ambient-artifacts",
		]) {
			await expect(
				runScopedAgentBrowserOperation(
					reservation,
					{
						command: "snapshot",
						args: [scopedArgument],
						approval: operationApproval(reservation, "GET /safe"),
					},
					{ async run() {} },
				),
			).rejects.toThrow("must not supply reserved scope option");
		}
	});

	it("rejects non-subcommand operation command tokens", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-"),
		);
		roots.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.2",
				runLabel: "command-token-test",
			}),
		});
		reservations.push(reservation);

		for (const command of ["--", "--session=ambient"]) {
			await expect(
				runScopedAgentBrowserOperation(
					reservation,
					{
						command,
						approval: operationApproval(reservation, "GET /safe"),
					},
					{ async run() {} },
				),
			).rejects.toThrow("must be a lowercase subcommand token");
		}
	});

	it("fails closed before adapter dispatch without a reservation-bound current approval", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-"),
		);
		roots.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.4",
				runLabel: "approval-dispatch",
			}),
		});
		reservations.push(reservation);
		const adapter = { run: vi.fn(async () => "dispatched") };
		const approved = operationApproval(reservation, "GET /safe", "ignore-tls");

		for (const approval of [
			{ interactionBoundary: "GET /safe" },
			{
				...approved,
				approval: { ...approved.approval, source: "persisted-default" },
			},
			{
				...approved,
				approval: { ...approved.approval, runId: "run-prior" },
			},
			{ ...approved, interactionBoundary: "POST /outside" },
			{
				...approved,
				safetySensitiveWorkaround: "bypass-content-warning",
			},
		]) {
			await expect(
				runScopedAgentBrowserOperation(
					reservation,
					{ command: "snapshot", approval: approval as never },
					adapter,
				),
			).rejects.toThrow("Agent-browser operation blocked");
		}
		expect(adapter.run).not.toHaveBeenCalled();
	});

	it("requires exact reservation provenance before an owned application is cleanup-eligible", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-"),
		);
		roots.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.2",
				runLabel: "ownership-one",
			}),
		});
		const otherReservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.2",
				runLabel: "ownership-two",
			}),
		});
		reservations.push(reservation, otherReservation);
		const ownedProcess = {
			child: {} as ChildProcess,
			pid: 123,
			processGroupId: 123,
			startedAt: "2026-07-22T00:00:00.000Z",
			startupLogs: { stdout: "/tmp/stdout", stderr: "/tmp/stderr" },
		} satisfies OwnedApplicationProcess;
		const owned = ownedApplicationResource(reservation, ownedProcess);

		expect(owned).toMatchObject({
			ownership: "owned",
			process: ownedProcess,
			scope: {
				run: reservation.identity.run,
				session: reservation.identity.session,
				namespace: reservation.identity.namespace,
			},
		});
		expect(canCleanOwnedApplicationResource(owned, reservation)).toBe(true);
		expect(canCleanOwnedApplicationResource(owned, otherReservation)).toBe(
			false,
		);
		expect(canCleanOwnedApplicationResource({ ...owned }, reservation)).toBe(
			false,
		);
		expect(() =>
			ownedApplicationResource(otherReservation, ownedProcess),
		).toThrow("already bound to a different reservation");
		expect(canCleanOwnedApplicationResource(owned, reservation)).toBe(true);
		expect(reusableApplicationResource("http://127.0.0.1:3000")).toEqual({
			ownership: "reusable",
			baseUrl: "http://127.0.0.1:3000",
		});
		expect(() => reusableApplicationResource(" ")).toThrow(
			"Reusable application base URL must be non-empty.",
		);
	});

	it.each([
		"success",
		"browser-failure",
		"application-failure",
		"readiness-timeout",
		"command-timeout",
		"interruption",
		"cancellation",
	] as const)(
		"cleans every owned resource after %s",
		async (terminalOutcome) => {
			const root = await mkdtemp(
				join(tmpdir(), "ghostbox-agent-browser-operation-"),
			);
			roots.push(root);
			const reservation = await reserveAgentBrowserRunScope({
				scopeRoot: join(root, "scopes"),
				identity: deriveAgentBrowserRunScopeIdentity({
					repositoryPath: root,
					artifactPath: join(root, "evidence"),
					taskId: "TASK-63.3",
					runLabel: terminalOutcome,
				}),
			});
			reservations.push(reservation);
			const state = {
				browserClosed: false,
				applicationExited: false,
				portClosed: false,
			};
			const browser = ownedBrowserResource(reservation, {
				async run() {
					state.browserClosed = true;
					return { sessionClosed: true, daemonClosed: true };
				},
			});
			const application = ownedApplicationResource(reservation, fakeProcess());
			const cleanup = {
				reservation,
				browser,
				browserOperationApproval: operationApproval(
					reservation,
					"close browser session",
				),
				application,
				ports: [ownedPortResource(reservation, 4310)],
				applicationCleanup: {
					async terminate() {
						state.applicationExited = true;
					},
					async hasExited() {
						return state.applicationExited;
					},
					async isPortClosed() {
						state.portClosed = true;
						return state.portClosed;
					},
				},
			};

			const lifecycle = runOwnedResourceLifecycle({
				terminalOutcome,
				cleanup,
				run: async () => {
					if (terminalOutcome !== "success") throw new Error(terminalOutcome);
					return "completed";
				},
			});
			if (terminalOutcome === "success") {
				await expect(lifecycle).resolves.toBe("completed");
			} else {
				await expect(lifecycle).rejects.toThrow(terminalOutcome);
			}
			expect(state).toEqual({
				browserClosed: true,
				applicationExited: true,
				portClosed: true,
			});
			await expect(lstat(reservation.paths.scope)).rejects.toMatchObject({
				code: "ENOENT",
			});
		},
	);

	it("continues scoped cleanup and reports a partial cleanup failure", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-"),
		);
		roots.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.3",
				runLabel: "partial-cleanup",
			}),
		});
		reservations.push(reservation);
		const state = { applicationExited: false, portChecked: false };
		const report = await cleanupOwnedResources({
			reservation,
			browserOperationApproval: operationApproval(
				reservation,
				"close browser session",
			),
			browser: ownedBrowserResource(reservation, {
				async run() {
					throw new Error("browser close failed");
				},
			}),
			application: ownedApplicationResource(reservation, fakeProcess()),
			ports: [ownedPortResource(reservation, 4311)],
			applicationCleanup: {
				async terminate() {
					state.applicationExited = true;
				},
				async hasExited() {
					return state.applicationExited;
				},
				async isPortClosed() {
					state.portChecked = true;
					return true;
				},
			},
		});

		expect(report.browserClosed).toBe(false);
		expect(report.browserSessionClosed).toBe(false);
		expect(report.applicationExited).toBe(true);
		expect(report.closedPorts).toEqual([4311]);
		expect(report.ownershipStateRemoved).toBe(true);
		expect(report.failures).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ operation: "close-session" }),
				expect.objectContaining({ operation: "verify-session-closed" }),
			]),
		);
		expect(state).toEqual({ applicationExited: true, portChecked: true });
		await expect(lstat(reservation.paths.scope)).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("uses only the exact browser adapter and independently verifies its live scoped daemon", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-"),
		);
		roots.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.3",
				runLabel: "browser-provenance",
			}),
		});
		const unrelatedReservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "other-evidence"),
				taskId: "TASK-63.3",
				runLabel: "unrelated-browser",
			}),
		});
		reservations.push(reservation, unrelatedReservation);
		const daemon = createServer();
		await listen(daemon, reservation.paths.socket);
		await expect(connect(reservation.paths.socket)).resolves.toBeUndefined();
		let unrelatedCalled = false;
		const browser = ownedBrowserResource(reservation, {
			async run(args) {
				expect(args).toEqual(
					expect.arrayContaining([
						"close",
						"--session",
						reservation.identity.session,
						"--socket",
						reservation.paths.socket,
					]),
				);
				await close(daemon);
				return { sessionClosed: true, daemonClosed: true };
			},
		});
		ownedBrowserResource(unrelatedReservation, {
			async run() {
				unrelatedCalled = true;
				return { sessionClosed: true, daemonClosed: true };
			},
		});

		const report = await cleanupOwnedResources({
			reservation,
			browser,
			browserOperationApproval: operationApproval(
				reservation,
				"close browser session",
			),
		});

		expect(report).toMatchObject({
			browserClosed: true,
			browserSessionClosed: true,
			browserDaemonClosed: true,
			failures: [],
		});
		expect(unrelatedCalled).toBe(false);
		await expect(connect(reservation.paths.socket)).rejects.toBeDefined();
	});

	it("cleans owned resources before preserving a host SIGTERM in a child process", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-signal-"),
		);
		roots.push(root);
		const fixture = join(root, "signal-child.ts");
		const cleaned = join(root, "cleaned.txt");
		const operationModule = new URL(
			"../src/commands/agent-browser-operation.ts",
			import.meta.url,
		).href;
		await writeFile(
			fixture,
			[
				'import { mkdir, rm, writeFile } from "node:fs/promises";',
				`import { ownedBrowserResource, runOwnedResourceLifecycle } from ${JSON.stringify(operationModule)};`,
				"void (async () => {",
				"const root = process.argv[2];",
				"const scope = `${root}/scope`;",
				"await mkdir(scope, { recursive: true });",
				"const reservation = { identity: { run: 'run-000000000000000000000000', session: 'session-000000000000000000000000', namespace: 'namespace-000000000000000000000000', taskId: 'TASK-63.3' }, paths: { scope, socket: `${scope}/socket`, profile: `${scope}/profile`, artifacts: `${root}/artifacts` }, async release() { await rm(scope, { recursive: true, force: true }); }, async verifyReleased() { try { await rm(scope, { recursive: false }); return true; } catch { return true; } } };",
				"const browser = ownedBrowserResource(reservation, { async run() { await new Promise((resolve) => setTimeout(resolve, 200)); await writeFile(`${root}/cleaned.txt`, 'closed'); return { sessionClosed: true, daemonClosed: true }; } });",
				"process.removeAllListeners('SIGTERM');",
				"setInterval(() => {}, 1_000);",
				"await runOwnedResourceLifecycle({ terminalOutcome: 'interruption', cleanup: { reservation, browser, browserOperationApproval: { interactionBoundary: 'close browser session', approval: { source: 'explicit-current-user', taskId: 'TASK-63.3', runId: 'run-000000000000000000000000', interactionBoundaries: ['close browser session'], safetySensitiveWorkarounds: [] } } }, run: async () => { process.stdout.write('ready\\n'); return await new Promise(() => {}); } });",
				"})().catch((error) => { console.error(error); process.exitCode = 1; });",
			].join("\n"),
			"utf8",
		);
		const child = spawn(process.execPath, ["--import", "tsx", fixture, root], {
			cwd: process.cwd(),
			stdio: ["ignore", "pipe", "pipe"],
		});
		const stderr: Buffer[] = [];
		child.stderr?.on("data", (chunk: Buffer) => stderr.push(chunk));
		if (!child.stdout) throw new Error("Signal fixture did not expose stdout.");
		await Promise.race([
			once(child.stdout, "data"),
			once(child, "exit").then(([code, signal]) => {
				throw new Error(
					`Signal fixture exited before readiness (${code}/${signal}): ${Buffer.concat(stderr).toString("utf8")}`,
				);
			}),
		]);
		const exit = once(child, "exit");
		child.kill("SIGTERM");
		await delay(50);
		child.kill("SIGTERM");
		const [code, signal] = await exit;

		expect({ code, signal }).toEqual({ code: null, signal: "SIGTERM" });
		await expect(lstat(cleaned)).resolves.toBeDefined();
	});

	it("keeps signal cleanup pending past the former outer timeout", async () => {
		vi.useFakeTimers();
		const kill = vi.spyOn(process, "kill").mockImplementation(() => true);
		vi.spyOn(global, "setImmediate").mockImplementation(
			immediately as unknown as typeof setImmediate,
		);
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-signal-timeout-"),
		);
		roots.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.3",
				runLabel: "signal-cleanup-timeout",
			}),
		});
		reservations.push(reservation);
		let resolveRun: ((value: string) => void) | undefined;
		let browserClosed = false;
		const lifecycle = runOwnedResourceLifecycle({
			terminalOutcome: "interruption",
			cleanup: {
				reservation,
				browserOperationApproval: operationApproval(
					reservation,
					"close browser session",
				),
				browser: ownedBrowserResource(reservation, {
					async run() {
						await delay(5_001);
						browserClosed = true;
						return { sessionClosed: true, daemonClosed: true };
					},
				}),
			},
			run: () =>
				new Promise<string>((resolve) => {
					resolveRun = resolve;
				}),
		});
		await vi.advanceTimersByTimeAsync(0);

		process.emit("SIGTERM");
		await vi.advanceTimersByTimeAsync(5_000);
		expect(kill).not.toHaveBeenCalled();
		expect(process.listeners("SIGTERM")).toHaveLength(1);

		await vi.advanceTimersByTimeAsync(1);
		if (!resolveRun) throw new Error("Lifecycle run did not start.");
		resolveRun("completed");
		await expect(lifecycle).resolves.toBe("completed");
		await Promise.resolve();
		expect(browserClosed).toBe(true);
		expect(kill).toHaveBeenCalledWith(process.pid, "SIGTERM");
		expect(process.listeners("SIGTERM")).toHaveLength(0);
	});

	it("does not stop a declared reusable application", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-operation-"),
		);
		roots.push(root);
		const reservation = await reserveAgentBrowserRunScope({
			scopeRoot: join(root, "scopes"),
			identity: deriveAgentBrowserRunScopeIdentity({
				repositoryPath: root,
				artifactPath: join(root, "evidence"),
				taskId: "TASK-63.3",
				runLabel: "reusable-application",
			}),
		});
		reservations.push(reservation);
		const report = await cleanupOwnedResources({
			reservation,
			application: reusableApplicationResource("http://127.0.0.1:4312"),
			applicationCleanup: {
				async terminate() {
					throw new Error("Reusable applications must not be terminated.");
				},
				hasExited() {
					throw new Error("Reusable applications must not be inspected.");
				},
				isPortClosed() {
					throw new Error(
						"Reusable applications must not have ports inspected.",
					);
				},
			},
		});

		expect(report).toMatchObject({
			applicationExited: null,
			ownershipStateRemoved: true,
			failures: [],
		});
	});
});

describe("agent-browser current approval boundaries", () => {
	const currentApproval = {
		source: "explicit-current-user" as const,
		taskId: "TASK-63.4",
		runId: "run-current",
		interactionBoundaries: ["GET /safe"],
		safetySensitiveWorkarounds: ["ignore-certificate-error"],
	};

	it("requires a task and run bound explicit approval for each interaction", () => {
		expect(
			evaluateAgentBrowserApproval({
				taskId: "TASK-63.4",
				runId: "run-current",
				interactionBoundary: "GET /safe",
				approval: currentApproval,
			}),
		).toEqual({ classification: "approved" });
		expect(
			evaluateAgentBrowserApproval({
				taskId: "TASK-63.4",
				runId: "run-current",
				interactionBoundary: "POST /outside-boundary",
				approval: currentApproval,
			}),
		).toMatchObject({ classification: "blocked-generic" });
	});

	it("does not infer safety-sensitive approval from defaults or a prior run", () => {
		for (const approval of [
			undefined,
			{ ...currentApproval, runId: "prior-run" },
			{ ...currentApproval, source: "persisted-default" },
		] as const) {
			expect(
				evaluateAgentBrowserApproval({
					taskId: "TASK-63.4",
					runId: "run-current",
					interactionBoundary: "GET /safe",
					safetySensitiveWorkaround: "ignore-certificate-error",
					approval: approval as typeof currentApproval | undefined,
				}),
			).toMatchObject({ classification: "unsafe-safety-sensitive" });
		}
	});

	it("requires a separately named current approval for each safety workaround", () => {
		expect(
			evaluateAgentBrowserApproval({
				taskId: "TASK-63.4",
				runId: "run-current",
				interactionBoundary: "GET /safe",
				safetySensitiveWorkaround: "bypass-content-warning",
				approval: currentApproval,
			}),
		).toMatchObject({ classification: "unsafe-safety-sensitive" });
	});
});

function fakeProcess(): OwnedApplicationProcess {
	return {
		child: {} as ChildProcess,
		pid: 123,
		processGroupId: 123,
		startedAt: "2026-07-22T00:00:00.000Z",
		startupLogs: { stdout: "/tmp/stdout", stderr: "/tmp/stderr" },
	};
}

function operationApproval(
	reservation: AgentBrowserRunScopeReservation,
	interactionBoundary: string,
	safetySensitiveWorkaround?: string,
) {
	return {
		interactionBoundary,
		safetySensitiveWorkaround,
		approval: {
			source: "explicit-current-user" as const,
			taskId: reservation.identity.taskId,
			runId: reservation.identity.run,
			interactionBoundaries: [interactionBoundary],
			safetySensitiveWorkarounds: safetySensitiveWorkaround
				? [safetySensitiveWorkaround]
				: [],
		},
	};
}

async function listen(
	server: ReturnType<typeof createServer>,
	path: string,
): Promise<void> {
	await new Promise<void>((resolve, reject) => {
		server.once("error", reject);
		server.listen(path, () => {
			server.removeListener("error", reject);
			resolve();
		});
	});
}

async function close(server: ReturnType<typeof createServer>): Promise<void> {
	await new Promise<void>((resolve, reject) => {
		server.close((error) => (error ? reject(error) : resolve()));
	});
}

async function connect(path: string): Promise<void> {
	const socket = createConnection(path);
	await once(socket, "connect");
	socket.end();
	await once(socket, "close");
}

async function delay(milliseconds: number): Promise<void> {
	await new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

function immediately(
	callback: (...args: unknown[]) => void,
	...args: unknown[]
): NodeJS.Immediate {
	callback(...args);
	return {} as NodeJS.Immediate;
}
