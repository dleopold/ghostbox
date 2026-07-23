// biome-ignore format: The explicit ordered lifecycle is kept readable for direct-check audit.
import { spawn } from "node:child_process";
import { access, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { Socket, createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
	hasOwnedApplicationExited,
	startOwnedApplication,
	stopOwnedApplication,
	waitForApplicationReadiness,
} from "../../../src/commands/agent-browser-application.js";
import {
	deriveAgentBrowserRunScopeIdentity,
	reserveAgentBrowserRunScope,
} from "../../../src/commands/agent-browser-preflight.js";
import { validateAgentBrowserResult } from "../../../src/commands/agent-browser-result.js";

const runId = option("--run-id");
if (!runId || !/^task-65-1-[a-z0-9-]+$/.test(runId)) {
	throw new Error("Pass a unique --run-id in the task-65-1-<suffix> form.");
}

const repositoryPath = resolve(process.cwd());
const artifactDirectory = join(
	repositoryPath,
	".artifacts",
	"ui-check",
	"agent-browser",
	runId,
);
const runtimeRoot = await mkdirTemporaryRoot(runId);
const runtimeTmp = join(runtimeRoot, "tmp");
const runtimeHome = join(runtimeRoot, "home");
const browserRoot = await mkdtemp(join(tmpdir(), "gb-"));
await Promise.all([
	mkdir(runtimeTmp, { mode: 0o700 }),
	mkdir(runtimeHome, { mode: 0o700 }),
]);
const applicationEnvironment = {
	PATH: process.env.PATH ?? "",
	HOME: runtimeHome,
	TMPDIR: runtimeTmp,
};
const browserEnvironment = {
	PATH: process.env.PATH ?? "",
	HOME: browserRoot,
	TMPDIR: browserRoot,
};
const markerPath = join(runtimeTmp, "agent-browser-fixture-run-id");
const configPath = join(browserRoot, "agent-browser.json");
await Promise.all([
	writeFile(markerPath, `${runId}\n`, { mode: 0o600 }),
	writeFile(configPath, "{}\n", { mode: 0o600 }),
	mkdir(join(repositoryPath, ".artifacts", "ui-check", "agent-browser"), {
		recursive: true,
		mode: 0o700,
	}),
]);
await mkdir(artifactDirectory, { mode: 0o700 });

const identity = deriveAgentBrowserRunScopeIdentity({
	repositoryPath,
	artifactPath: artifactDirectory,
	taskId: "TASK-65.1",
	runLabel: runId,
});
const scopeRoot = await nearLimitScopeRoot(runtimeRoot, identity.run);
const reservation = await reserveAgentBrowserRunScope({ scopeRoot, identity });
if (Buffer.byteLength(reservation.paths.socket, "utf8") !== 104) {
	throw new Error(
		"The fixture did not allocate the expected near-limit socket path.",
	);
}
const browserScopeSuffix = identity.run.slice(-16);
const browserSession = `s-${browserScopeSuffix}`;
const browserNamespace = `n-${browserScopeSuffix}`;
await writeFile(
	join(artifactDirectory, "scope.json"),
	JSON.stringify(
		{
			reservation: reservation.identity,
			browserSession,
			browserNamespace,
			socketPathBytes: Buffer.byteLength(reservation.paths.socket, "utf8"),
		},
		null,
		"\t",
	),
);
const port = await reservePort();
const baseUrl = `http://127.0.0.1:${port}`;
const approval = {
	id: "approval-current",
	decision: "approved" as const,
	source: "explicit-current-user" as const,
	taskId: "TASK-65.1",
	runId,
};
const browserBaseArgs = [
	"--session",
	browserSession,
	"--namespace",
	browserNamespace,
	"--profile",
	reservation.paths.profile,
	"--config",
	configPath,
	"--screenshot-dir",
	artifactDirectory,
];
let application: Awaited<ReturnType<typeof startOwnedApplication>> | undefined;
let browserStarted = false;
let browserClosed = false;
let cleanupError: unknown;
let operationError: unknown;

try {
	application = await startOwnedApplication({
		command: process.execPath,
		args: [
			"test/fixtures/agent-browser-app/server.mjs",
			"--host",
			"127.0.0.1",
			"--port",
			String(port),
		],
		cwd: repositoryPath,
		environment: applicationEnvironment,
		artifactDirectory,
	});
	const readiness = await waitForApplicationReadiness({
		timeoutMs: 15_000,
		intervalMs: 100,
		probe: async (signal) => {
			const response = await fetch(`${baseUrl}/health`, { signal });
			return {
				ready: response.status === 200,
				detail: `GET /health returned ${response.status}`,
			};
		},
	});
	if (readiness.status !== "ready")
		throw new Error("Fixture readiness timed out.");
	await writeFile(
		join(artifactDirectory, "readiness.json"),
		JSON.stringify(readiness, null, "\t"),
	);

	await run(
		"agent-browser",
		[...browserBaseArgs, "open", `${baseUrl}/`],
		browserEnvironment,
	);
	browserStarted = true;
	const initialSnapshot = await run(
		"agent-browser",
		[...browserBaseArgs, "snapshot"],
		browserEnvironment,
	);
	await writeFile(
		join(artifactDirectory, "snapshot-before.txt"),
		initialSnapshot,
	);
	if (!initialSnapshot.includes(runId)) {
		throw new Error(
			"The fresh fixture snapshot did not expose the run-unique marker.",
		);
	}
	await run(
		"agent-browser",
		[...browserBaseArgs, "screenshot", join(artifactDirectory, "outcome.png")],
		browserEnvironment,
	);
	await run(
		"agent-browser",
		[...browserBaseArgs, "click", '[data-testid="fixture-interaction"]'],
		browserEnvironment,
	);
	const refreshedSnapshot = await run(
		"agent-browser",
		[...browserBaseArgs, "snapshot"],
		browserEnvironment,
	);
	await writeFile(
		join(artifactDirectory, "snapshot-after.txt"),
		refreshedSnapshot,
	);
	if (!refreshedSnapshot.includes("Interaction count: 1")) {
		throw new Error(
			"The refreshed snapshot did not expose the one interaction result.",
		);
	}
	const consoleOutput = await run(
		"agent-browser",
		[...browserBaseArgs, "console"],
		browserEnvironment,
	);
	await writeFile(join(artifactDirectory, "console.txt"), consoleOutput);
	await run("agent-browser", [...browserBaseArgs, "close"], browserEnvironment);
	browserClosed = true;
} catch (error) {
	operationError = error;
} finally {
	const cleanupFailures: unknown[] = [];
	if (browserStarted && !browserClosed) {
		try {
			await run(
				"agent-browser",
				[...browserBaseArgs, "close"],
				browserEnvironment,
			);
			browserClosed = true;
		} catch (error) {
			cleanupFailures.push(error);
		}
	}
	if (application) {
		try {
			await stopOwnedApplication(application);
		} catch (error) {
			cleanupFailures.push(error);
		}
	}
	try {
		await reservation.release();
		if (await reservation.verifyReleased()) {
			await rm(runtimeRoot, { recursive: true, force: true });
		} else {
			cleanupFailures.push(new Error("The run reservation was not released."));
		}
	} catch (error) {
		cleanupFailures.push(error);
	}
	if (browserClosed) {
		try {
			await rm(browserRoot, { recursive: true, force: true });
		} catch (error) {
			cleanupFailures.push(error);
		}
	}
	cleanupError =
		cleanupFailures.length === 0
			? undefined
			: new AggregateError(cleanupFailures, "Owned cleanup failed.");
}

const cleanup = {
	browserSessionClosed: !browserStarted || browserClosed,
	browserDaemonClosed: !browserStarted || browserClosed,
	applicationExited: application
		? hasOwnedApplicationExited(application)
		: false,
	portClosed: await isPortClosed(port),
	reservationReleased: await reservation.verifyReleased(),
	runtimeRootRemoved: await isAbsent(runtimeRoot),
};
await writeFile(
	join(artifactDirectory, "cleanup.json"),
	JSON.stringify(cleanup, null, "\t"),
);
if (
	operationError ||
	cleanupError ||
	Object.values(cleanup).some((value) => !value)
) {
	throw (
		operationError ??
		cleanupError ??
		new Error("Owned-resource cleanup verification failed.")
	);
}

const result = {
	version: 1 as const,
	identity: { taskId: "TASK-65.1", runId },
	assertions: [
		{
			id: "assertion-fixture-outcome",
			path: "/",
			expected: `${runId}; Interaction count: 1`,
			actual: `${runId}; Interaction count: 1`,
			status: "passed" as const,
			evidenceIds: ["browser-snapshot", "diagnostic-console"],
		},
	],
	observations: [],
	evidence: [
		{
			id: "browser-snapshot",
			kind: "browser" as const,
			path: "snapshot-after.txt",
		},
		{
			id: "diagnostic-console",
			kind: "diagnostic" as const,
			path: "console.txt",
		},
		{ id: "cleanup-report", kind: "cleanup" as const, path: "cleanup.json" },
	],
	approvals: [approval],
	cleanup: {
		id: "cleanup-owned-resources",
		ownedResources: "released" as const,
		verified: true,
		evidenceIds: ["cleanup-report"],
	},
	outcome: {
		status: "passed" as const,
		finalization: "done" as const,
		path: "/",
		assertionId: "assertion-fixture-outcome",
		browserEvidenceIds: ["browser-snapshot"],
		diagnosticEvidenceIds: ["diagnostic-console"],
		approvalId: approval.id,
		cleanupId: "cleanup-owned-resources",
	},
};
const validation = validateAgentBrowserResult(result);
await writeFile(
	join(artifactDirectory, "result.json"),
	JSON.stringify(result, null, "\t"),
);
await writeFile(
	join(artifactDirectory, "result-validation.json"),
	JSON.stringify(validation, null, "\t"),
);
if (!validation.valid)
	throw new Error("The direct UI-check result envelope is invalid.");

function option(name: string): string | undefined {
	const index = process.argv.indexOf(name);
	return index === -1 ? undefined : process.argv[index + 1];
}

async function mkdirTemporaryRoot(run: string): Promise<string> {
	return await mkdtemp(join(tmpdir(), `ghostbox-${run}-`));
}

async function nearLimitScopeRoot(root: string, run: string): Promise<string> {
	const requiredRootBytes =
		104 - Buffer.byteLength(join(run, "socket"), "utf8") - 1;
	const padding = Math.max(
		1,
		requiredRootBytes - Buffer.byteLength(root, "utf8") - 1,
	);
	const scoped = join(root, "n".repeat(padding));
	await mkdir(scoped, { mode: 0o700 });
	return scoped;
}

async function reservePort(): Promise<number> {
	const server = createServer();
	await new Promise<void>((resolveReady, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", () => resolveReady());
	});
	const address = server.address();
	if (!address || typeof address === "string")
		throw new Error("Could not reserve a loopback port.");
	await new Promise<void>((resolveClosed, reject) =>
		server.close((error) => (error ? reject(error) : resolveClosed())),
	);
	return address.port;
}

async function run(
	command: string,
	args: string[],
	environment: NodeJS.ProcessEnv,
): Promise<string> {
	return await new Promise((resolveOutput, reject) => {
		const child = spawn(command, args, {
			cwd: repositoryPath,
			env: environment,
			shell: false,
			stdio: ["ignore", "pipe", "pipe"],
		});
		const output: Buffer[] = [];
		child.stdout.on("data", (chunk: Buffer) => output.push(chunk));
		child.stderr.on("data", (chunk: Buffer) => output.push(chunk));
		child.once("error", reject);
		child.once("close", (code) => {
			const text = Buffer.concat(output).toString("utf8");
			if (code === 0) resolveOutput(text);
			else
				reject(
					new Error(`${command} ${args.at(-1) ?? ""} exited ${code}: ${text}`),
				);
		});
	});
}

async function isPortClosed(port: number): Promise<boolean> {
	return await new Promise((resolveClosed) => {
		const socket = new Socket();
		socket.once("connect", () => {
			socket.destroy();
			resolveClosed(false);
		});
		socket.once("error", () => resolveClosed(true));
		socket.connect(port, "127.0.0.1");
	});
}

async function isAbsent(path: string): Promise<boolean> {
	try {
		await access(path);
		return false;
	} catch {
		return true;
	}
}
