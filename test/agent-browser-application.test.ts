import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	type OwnedApplicationProcess,
	startOwnedApplication,
	waitForApplicationReadiness,
} from "../src/commands/agent-browser-application.js";

const temporaryDirectories: string[] = [];
const ownedApplications: OwnedApplicationProcess[] = [];

afterEach(async () => {
	await Promise.all(
		ownedApplications.splice(0).map(async ({ child, processGroupId }) => {
			if (child.exitCode === null) {
				process.kill(-processGroupId, "SIGTERM");
				await once(child, "exit");
			}
		}),
	);
	await Promise.all(
		temporaryDirectories
			.splice(0)
			.map((directory) => rm(directory, { recursive: true, force: true })),
	);
});

describe("owned application startup and readiness", () => {
	it("starts the approved command in its own tracked process group with scoped logs", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-owned-app-"));
		temporaryDirectories.push(root);
		const application = await startOwnedApplication({
			command: process.execPath,
			args: [
				"-e",
				'console.log("owned application started"); setInterval(() => {}, 1000);',
			],
			cwd: root,
			environment: process.env,
			artifactDirectory: join(root, "artifacts"),
		});
		ownedApplications.push(application);

		expect(application.processGroupId).toBe(application.pid);
		await expect(
			waitForApplicationReadiness({
				timeoutMs: 500,
				intervalMs: 10,
				probe: async () => {
					const log = await readFile(application.startupLogs.stdout, "utf8");
					return {
						ready: log.includes("owned application started"),
						detail: log,
					};
				},
			}),
		).resolves.toMatchObject({ status: "ready", attempts: expect.any(Number) });
	});

	it("reports a failed spawn after installing its error listener", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-owned-app-"));
		temporaryDirectories.push(root);

		await expect(
			startOwnedApplication({
				command: join(root, "missing-approved-application"),
				args: [],
				cwd: root,
				environment: process.env,
				artifactDirectory: join(root, "artifacts"),
			}),
		).rejects.toThrow("Could not start approved application");
	});

	it("bounds a never-ready probe and aborts its final attempt", async () => {
		let aborted = false;
		const result = await waitForApplicationReadiness({
			timeoutMs: 30,
			intervalMs: 0,
			probe: (signal) =>
				new Promise((resolve) => {
					signal.addEventListener("abort", () => {
						aborted = true;
						resolve({
							ready: false,
							detail: "application did not become ready",
						});
					});
				}),
		});

		expect(result).toMatchObject({ status: "timed-out", attempts: 1 });
		expect(aborted).toBe(true);
	});

	it("retries a synchronously throwing probe until the bounded timeout", async () => {
		let attempts = 0;
		const result = await waitForApplicationReadiness({
			timeoutMs: 30,
			intervalMs: 0,
			probe: () => {
				attempts += 1;
				throw new Error("readiness probe is temporarily unavailable");
			},
		});

		expect(result).toMatchObject({
			status: "timed-out",
			detail: "readiness probe is temporarily unavailable",
		});
		expect(result.attempts).toBe(attempts);
		expect(result.attempts).toBeGreaterThan(1);
		expect(result.elapsedMs).toBeLessThanOrEqual(30);
	});
});
