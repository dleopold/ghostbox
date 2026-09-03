import {
	mkdir,
	mkdtemp,
	readFile,
	readdir,
	rm,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { installGlobalProfile } from "../src/commands/global-profile.js";
import {
	formatStartResult,
	inspectStartReadiness,
} from "../src/commands/start.js";
import { CONTEXT7_MCP_ENTRY } from "../src/lib/context7.js";
import { createProgram } from "../src/program.js";

const tempDirs: string[] = [];

afterEach(async () => {
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
});

describe("gb start", () => {
	it("reports ready in one concise line and omits unavailable optional CodeGraph", async () => {
		const fixture = await readyFixture();
		const result = await inspect(fixture, ["backlog"]);

		expect(result).toMatchObject({
			version: 1,
			status: "ready",
			ready: true,
			git: { status: "root" },
			globalProfile: { status: "ready" },
			repository: { status: "ready" },
			codegraph: { expected: false, status: "uninitialized" },
		});
		expect(formatStartResult(result)).toBe("Ghostbox ready.");
		expect(formatStartResult(result)).not.toContain("CodeGraph");
		expect(formatStartResult(result, { agent: true })).toBe("");
	});

	it("reports uninitialized and enrolled repositories within the output budget", async () => {
		const fixture = await readyFixture();
		await rm(join(fixture.projectDir, ".backlog"), { recursive: true });

		const uninitialized = await inspect(fixture, ["backlog"]);
		expect(uninitialized.repository.status).toBe("uninitialized");
		expect(formatStartResult(uninitialized).split("\n")).toHaveLength(1);
		expect(formatStartResult(uninitialized)).toContain("/gb-setup");
		expect(formatStartResult(uninitialized, { agent: true })).toBe(
			formatStartResult(uninitialized),
		);

		await mkdir(join(fixture.projectDir, ".backlog"));
		await mkdir(join(fixture.projectDir, ".opencode"));
		await writeFile(
			join(fixture.projectDir, ".opencode", "opencode.json"),
			JSON.stringify({ mcp: { context7: CONTEXT7_MCP_ENTRY } }),
			"utf8",
		);
		const partial = await inspect(fixture, ["backlog"]);
		expect(partial.repository.status).toBe("partial");
		await rm(join(fixture.projectDir, ".opencode"), { recursive: true });
		const enrolled = await inspect(fixture, ["backlog"]);
		expect(enrolled.repository.status).toBe("ready");
		expect(formatStartResult(enrolled).split("\n").length).toBeLessThanOrEqual(
			3,
		);

		const missingConfigDir = await tempDir();
		const nonRoot = await inspectStartReadiness({
			cwd: fixture.projectDir,
			configDir: missingConfigDir,
			getGitRoot: async () => join(fixture.projectDir, ".."),
			commandExists: async (command) => command === "backlog",
		});
		expect(nonRoot).toMatchObject({
			status: "action-required",
			ready: false,
			git: { status: "not-root" },
			globalProfile: { status: "missing" },
		});
		expect(nonRoot.actions[0]).toContain("Git root");
		expect(nonRoot.actions[1]).toContain("global-profile install");
		expect(formatStartResult(nonRoot).split("\n").length).toBeLessThanOrEqual(
			3,
		);
	});

	it("reports initialized Backlog and CodeGraph expectations when their CLIs are unavailable", async () => {
		const fixture = await readyFixture();
		await mkdir(join(fixture.projectDir, ".codegraph"));

		const result = await inspect(fixture, []);

		expect(result.repository.backlog.command).toBe("unavailable");
		expect(result.codegraph).toEqual({
			expected: true,
			status: "unavailable",
		});
		expect(result.actions).toContain(
			"Backlog is initialized but its CLI is unavailable; install Backlog.md CLI.",
		);
		expect(result.actions.at(-1)).toContain("CodeGraph index exists");
		expect(formatStartResult(result).split("\n").length).toBeLessThanOrEqual(3);
	});

	it("distinguishes stale, changed, and malformed global profiles", async () => {
		const stale = await readyFixture();
		const staleManifestPath = join(
			stale.configDir,
			".ghostbox",
			"global-profile.json",
		);
		const staleManifest = JSON.parse(await readFile(staleManifestPath, "utf8"));
		staleManifest.version = 0;
		await writeFile(staleManifestPath, JSON.stringify(staleManifest), "utf8");
		expect((await inspect(stale, ["backlog"])).globalProfile.status).toBe(
			"stale",
		);

		const changed = await readyFixture();
		await writeFile(join(changed.configDir, "agent", "forbin.md"), "changed");
		expect((await inspect(changed, ["backlog"])).globalProfile.status).toBe(
			"changed",
		);

		const malformed = await readyFixture();
		await writeFile(
			join(malformed.configDir, ".ghostbox", "global-profile.json"),
			"{",
		);
		expect((await inspect(malformed, ["backlog"])).globalProfile.status).toBe(
			"malformed",
		);
	});

	it("reports malformed repository configuration without modifying it", async () => {
		const fixture = await readyFixture();
		const configPath = join(fixture.projectDir, ".opencode", "opencode.json");
		await mkdir(join(fixture.projectDir, ".opencode"));
		await writeFile(configPath, '{ "mcp": }', "utf8");
		const before = await snapshot([fixture.projectDir, fixture.configDir]);

		const first = await inspect(fixture, ["backlog"]);
		const second = await inspect(fixture, ["backlog"]);

		expect(first.repository.status).toBe("malformed");
		expect(second).toEqual(first);
		expect(await snapshot([fixture.projectDir, fixture.configDir])).toEqual(
			before,
		);
	});

	it("provides bounded verbose diagnostics and stable CLI options", async () => {
		const fixture = await readyFixture();
		const result = await inspect(fixture, ["backlog"]);
		const verbose = formatStartResult(result, { verbose: true });
		const start = createProgram().commands.find(
			(command) => command.name() === "start",
		);

		expect(verbose.split("\n").length).toBeLessThanOrEqual(6);
		expect(verbose).toContain("Global profile: ready");
		expect(start?.helpInformation()).toContain("--json");
		expect(start?.helpInformation()).toContain("--verbose");
		expect(start?.helpInformation()).toContain("--agent");
	});
});

interface Fixture {
	projectDir: string;
	configDir: string;
}

async function readyFixture(): Promise<Fixture> {
	const projectDir = await tempDir();
	const configDir = await tempDir();
	await installGlobalProfile(configDir);
	await mkdir(join(projectDir, ".backlog"));
	return { projectDir, configDir };
}

async function inspect(fixture: Fixture, commands: string[]) {
	return inspectStartReadiness({
		cwd: fixture.projectDir,
		configDir: fixture.configDir,
		getGitRoot: async () => fixture.projectDir,
		commandExists: async (command) => commands.includes(command),
	});
}

async function tempDir(): Promise<string> {
	const dir = await mkdtemp(join(tmpdir(), "ghostbox-start-"));
	tempDirs.push(dir);
	return dir;
}

async function snapshot(roots: string[]): Promise<Record<string, string>> {
	const entries: Record<string, string> = {};
	for (const root of roots) {
		for (const path of await files(root)) {
			entries[`${root}:${relative(root, path)}`] = await readFile(path, "utf8");
		}
	}
	return entries;
}

async function files(root: string): Promise<string[]> {
	const output: string[] = [];
	for (const entry of await readdir(root, { withFileTypes: true })) {
		const path = join(root, entry.name);
		if (entry.isDirectory()) output.push(...(await files(path)));
		else output.push(path);
	}
	return output.sort();
}
