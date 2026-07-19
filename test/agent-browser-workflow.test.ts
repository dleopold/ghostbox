import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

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
