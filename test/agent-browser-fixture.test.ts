import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const roots: string[] = [];
const processes: ReturnType<typeof spawn>[] = [];

afterEach(async () => {
	for (const child of processes.splice(0)) {
		if (child.exitCode === null) child.kill("SIGTERM");
	}
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

describe("agent-browser loopback fixture", () => {
	it("serves its run marker, health check, and ephemeral interaction control only on loopback", async () => {
		const root = await mkdtemp(
			join(tmpdir(), "ghostbox-agent-browser-fixture-"),
		);
		roots.push(root);
		const port = await availablePort();
		const runId = "task-65-1-fixture-test";
		await writeFile(join(root, "agent-browser-fixture-run-id"), `${runId}\n`);
		const child = spawn(
			process.execPath,
			[
				"test/fixtures/agent-browser-app/server.mjs",
				"--host",
				"127.0.0.1",
				"--port",
				String(port),
			],
			{
				cwd: process.cwd(),
				env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: root },
			},
		);
		processes.push(child);
		await waitForHealth(port);

		const rootResponse = await fetch(`http://127.0.0.1:${port}/`);
		const html = await rootResponse.text();
		expect(rootResponse.status).toBe(200);
		expect(html).toContain(runId);
		expect(html).toContain('data-testid="fixture-interaction"');
		expect((await fetch(`http://127.0.0.1:${port}/health`)).status).toBe(200);
		expect((await fetch(`http://127.0.0.1:${port}/outside`)).status).toBe(404);
	});
});

async function availablePort(): Promise<number> {
	const server = createServer();
	await new Promise<void>((resolve, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", resolve);
	});
	const address = server.address();
	if (!address || typeof address === "string")
		throw new Error("No loopback port was allocated.");
	await new Promise<void>((resolve, reject) =>
		server.close((error) => (error ? reject(error) : resolve())),
	);
	return address.port;
}

async function waitForHealth(port: number): Promise<void> {
	const deadline = Date.now() + 5_000;
	while (Date.now() < deadline) {
		try {
			if ((await fetch(`http://127.0.0.1:${port}/health`)).status === 200)
				return;
		} catch {
			// The fixture process has not bound its owned loopback port yet.
		}
		await new Promise((resolve) => setTimeout(resolve, 25));
	}
	throw new Error("Fixture did not become healthy within five seconds.");
}
