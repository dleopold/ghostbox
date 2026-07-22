import { type ChildProcess, spawn } from "node:child_process";
import { mkdir, open } from "node:fs/promises";
import { join } from "node:path";

export interface ApprovedOwnedApplicationStartup {
	command: string;
	args: readonly string[];
	cwd: string;
	environment: NodeJS.ProcessEnv;
	artifactDirectory: string;
}

export interface OwnedApplicationProcess {
	child: ChildProcess;
	pid: number;
	/** On supported POSIX hosts, the detached child is the leader of this group. */
	processGroupId: number;
	startedAt: string;
	startupLogs: {
		stdout: string;
		stderr: string;
	};
}

export interface ApplicationReadinessProbeResult {
	ready: boolean;
	detail?: string;
}

export interface BoundedApplicationReadinessInput {
	timeoutMs: number;
	intervalMs: number;
	probe(signal: AbortSignal): Promise<ApplicationReadinessProbeResult>;
}

export type BoundedApplicationReadinessResult =
	| {
			status: "ready";
			attempts: number;
			elapsedMs: number;
			detail?: string;
	  }
	| {
			status: "timed-out";
			attempts: number;
			elapsedMs: number;
			detail?: string;
	  };

/**
 * Starts only the already-approved command in a detached process group. It
 * deliberately does not choose commands, apply approval policy, or stop the
 * child: later lifecycle stages own those concerns.
 */
export async function startOwnedApplication(
	input: ApprovedOwnedApplicationStartup,
): Promise<OwnedApplicationProcess> {
	assertStartupInput(input);
	await mkdir(input.artifactDirectory, { recursive: true });
	const startupLogs = {
		stdout: join(input.artifactDirectory, "startup.stdout.log"),
		stderr: join(input.artifactDirectory, "startup.stderr.log"),
	};
	const [stdout, stderr] = await Promise.all([
		open(startupLogs.stdout, "a", 0o600),
		open(startupLogs.stderr, "a", 0o600),
	]);

	let child: ChildProcess;
	let spawned: Promise<Error | undefined>;
	try {
		child = spawn(input.command, [...input.args], {
			cwd: input.cwd,
			env: input.environment,
			detached: true,
			shell: false,
			stdio: ["ignore", stdout.fd, stderr.fd],
		});
		spawned = waitForSpawn(child, input.command);
	} finally {
		await Promise.all([stdout.close(), stderr.close()]);
	}

	const spawnError = await spawned;
	if (spawnError) throw spawnError;
	if (!child.pid) {
		throw new Error(
			`Approved application ${input.command} did not expose a PID.`,
		);
	}

	return {
		child,
		pid: child.pid,
		processGroupId: child.pid,
		startedAt: new Date().toISOString(),
		startupLogs,
	};
}

/**
 * Polls only the declared readiness probe. A non-ready result or probe error
 * is retried until the one bounded deadline expires; no port heuristic or
 * browser interaction is used as a readiness substitute.
 */
export async function waitForApplicationReadiness(
	input: BoundedApplicationReadinessInput,
): Promise<BoundedApplicationReadinessResult> {
	if (!Number.isFinite(input.timeoutMs) || input.timeoutMs <= 0) {
		throw new Error(
			"Readiness timeout must be a positive finite number of milliseconds.",
		);
	}
	if (!Number.isFinite(input.intervalMs) || input.intervalMs < 0) {
		throw new Error(
			"Readiness interval must be a non-negative finite number of milliseconds.",
		);
	}

	const startedAt = performance.now();
	const deadline = startedAt + input.timeoutMs;
	let attempts = 0;
	let detail: string | undefined;

	while (true) {
		const remainingMs = deadline - performance.now();
		if (remainingMs <= 0) {
			return timedOut(startedAt, input.timeoutMs, attempts, detail);
		}

		attempts += 1;
		const controller = new AbortController();
		const probeResult = await runProbeWithinDeadline(
			input.probe,
			controller,
			remainingMs,
		);
		if (probeResult === "timed-out") {
			return timedOut(startedAt, input.timeoutMs, attempts, detail);
		}
		if (probeResult instanceof Error) {
			detail = probeResult.message;
		} else if (probeResult.ready) {
			return {
				status: "ready",
				attempts,
				elapsedMs: elapsedMs(startedAt),
				detail: probeResult.detail,
			};
		} else {
			detail = probeResult.detail;
		}

		const delayMs = Math.min(
			input.intervalMs,
			Math.max(0, deadline - performance.now()),
		);
		await delay(delayMs);
	}
}

async function waitForSpawn(
	child: ChildProcess,
	command: string,
): Promise<Error | undefined> {
	return await new Promise<Error | undefined>((resolve) => {
		child.once("spawn", () => resolve(undefined));
		child.once("error", (error) =>
			resolve(
				new Error(
					`Could not start approved application ${command}: ${error.message}`,
				),
			),
		);
		if (child.pid) resolve(undefined);
	});
}

async function runProbeWithinDeadline(
	probe: BoundedApplicationReadinessInput["probe"],
	controller: AbortController,
	remainingMs: number,
): Promise<ApplicationReadinessProbeResult | Error | "timed-out"> {
	let timer: NodeJS.Timeout | undefined;
	try {
		return await Promise.race([
			Promise.resolve()
				.then(() => probe(controller.signal))
				.catch((error: unknown) =>
					error instanceof Error ? error : new Error(String(error)),
				),
			new Promise<"timed-out">((resolve) => {
				timer = setTimeout(() => {
					controller.abort();
					resolve("timed-out");
				}, remainingMs);
			}),
		]);
	} finally {
		if (timer) clearTimeout(timer);
	}
}

function timedOut(
	startedAt: number,
	timeoutMs: number,
	attempts: number,
	detail: string | undefined,
): BoundedApplicationReadinessResult {
	return {
		status: "timed-out",
		attempts,
		elapsedMs: Math.min(timeoutMs, elapsedMs(startedAt)),
		detail,
	};
}

function elapsedMs(startedAt: number): number {
	return Math.max(0, Math.round(performance.now() - startedAt));
}

function delay(milliseconds: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function assertStartupInput(input: ApprovedOwnedApplicationStartup): void {
	if (!input.command.trim()) {
		throw new Error("Approved application command must be non-empty.");
	}
	if (!input.cwd.trim()) {
		throw new Error("Approved application cwd must be non-empty.");
	}
	if (!input.artifactDirectory.trim()) {
		throw new Error(
			"Approved application artifact directory must be non-empty.",
		);
	}
}
