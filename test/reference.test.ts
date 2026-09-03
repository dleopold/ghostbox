import { execFile as execFileCallback } from "node:child_process";
import {
	mkdir,
	mkdtemp,
	readFile,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import {
	REFERENCE_AGENT_NAMES,
	REFERENCE_EDIT_AGENT_NAMES,
	addReference,
	formatReferences,
	listReferences,
	removeReference,
} from "../src/commands/reference.js";
import { createProgram } from "../src/program.js";

const execFile = promisify(execFileCallback);
const tempDirs: string[] = [];

afterEach(async () => {
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
});

describe("reference CLI", () => {
	it("wires add, list, and remove commands into the CLI", () => {
		const reference = createProgram().commands.find(
			(command) => command.name() === "reference",
		);

		expect(reference?.commands.map((command) => command.name())).toEqual([
			"add",
			"list",
			"remove",
		]);
		expect(reference?.helpInformation()).toContain(
			"configure OpenCode access to related repositories",
		);
		expect(reference?.commands[0].helpInformation()).toContain(
			"--description <text>",
		);
	});
});

describe("reference configuration", () => {
	it("adds a portable reference and per-agent read/edit rules", async () => {
		const { frontend, api } = await repositoryPair();
		const configPath = join(frontend, ".opencode", "opencode.json");

		const result = await addReference(
			frontend,
			"api",
			"../api",
			"Associated API repository",
		);
		const config = JSON.parse(await readFile(configPath, "utf8"));
		const pattern = `${api.replaceAll("\\", "/")}/**`;

		expect(result.restartRequired).toBe(true);
		expect(config.$schema).toBe("https://opencode.ai/config.json");
		expect(config.references.api).toEqual({
			path: "../../api",
			description: "Associated API repository",
		});
		for (const name of REFERENCE_AGENT_NAMES) {
			const permission = config.agent[name].permission;
			expect(permission.external_directory[pattern]).toBe("allow");
			if ((REFERENCE_EDIT_AGENT_NAMES as readonly string[]).includes(name)) {
				expect(permission.edit["*"]).toBeUndefined();
				expect(permission.edit[pattern]).toBe("ask");
			} else {
				expect(permission.edit).toBeUndefined();
			}
		}
	});

	it("uses the default description and is idempotent", async () => {
		const { frontend } = await repositoryPair();
		const first = await addReference(frontend, "api", "../api");
		const path = join(frontend, ".opencode", "opencode.json");
		const before = await readFile(path, "utf8");

		const second = await addReference(frontend, "api", "../api");

		expect(first.restartRequired).toBe(true);
		expect(second.restartRequired).toBe(false);
		expect(await readFile(path, "utf8")).toBe(before);
		expect(JSON.parse(before).references.api.description).toBe(
			"Associated api repository for cross-repository context.",
		);
	});

	it("preserves unrelated configuration and merges existing agent policies", async () => {
		const { frontend, api } = await repositoryPair();
		await mkdir(join(frontend, ".opencode"), { recursive: true });
		const original = {
			username: "owner",
			agent: {
				build: {
					permission: {
						edit: { "*": "allow", "/other/**": "deny" },
						bash: { "*": "deny" },
					},
				},
				custom: { prompt: "keep me" },
			},
		};
		const configPath = join(frontend, ".opencode", "opencode.json");
		await writeFile(configPath, JSON.stringify(original), "utf8");

		await addReference(frontend, "api", "../api", "The API");

		const config = JSON.parse(await readFile(configPath, "utf8"));
		const pattern = `${api.replaceAll("\\", "/")}/**`;
		expect(config.username).toBe("owner");
		expect(config.agent.custom).toEqual({ prompt: "keep me" });
		expect(config.agent.build.permission.bash).toEqual({ "*": "deny" });
		expect(config.agent.build.permission.edit["/other/**"]).toBe("deny");
		expect(config.agent.build.permission.edit[pattern]).toBe("ask");
	});

	it("lists merged references in stable alias order", async () => {
		const { frontend } = await repositoryPair();
		await writeFile(
			join(frontend, "opencode.json"),
			JSON.stringify({
				references: {
					zeta: { path: "../zeta", description: "Zeta" },
				},
			}),
			"utf8",
		);
		await addReference(frontend, "api", "../api", "API");

		const references = await listReferences(frontend);

		expect(references.map(({ alias }) => alias)).toEqual(["api", "zeta"]);
		expect(formatReferences(references)).toContain("api");
		expect(formatReferences(references)).toContain("API");
	});

	it("refuses an alias owned by another configuration source", async () => {
		const { frontend } = await repositoryPair();
		await writeFile(
			join(frontend, "opencode.json"),
			JSON.stringify({ references: { api: "../api" } }),
			"utf8",
		);

		await expect(addReference(frontend, "api", "../api")).rejects.toThrow(
			"already exists",
		);
		await expect(
			readFile(join(frontend, ".opencode", "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("refuses a later JSONC permission source that could shadow the rules", async () => {
		const { frontend } = await repositoryPair();
		await mkdir(join(frontend, ".opencode"), { recursive: true });
		await writeFile(
			join(frontend, ".opencode", "opencode.jsonc"),
			'{ "agent": { "build": { "permission": { "edit": { "*": "allow" } } } } }',
			"utf8",
		);

		await expect(addReference(frontend, "api", "../api")).rejects.toThrow(
			"may shadow reference access",
		);
		await expect(
			readFile(join(frontend, ".opencode", "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("refuses changed target permission rules without writing", async () => {
		const { frontend, api } = await repositoryPair();
		await mkdir(join(frontend, ".opencode"), { recursive: true });
		const pattern = `${api.replaceAll("\\", "/")}/**`;
		const configPath = join(frontend, ".opencode", "opencode.json");
		await writeFile(
			configPath,
			JSON.stringify({
				agent: {
					build: { permission: { edit: { [pattern]: "deny" } } },
				},
			}),
			"utf8",
		);
		const before = await readFile(configPath, "utf8");

		await expect(addReference(frontend, "api", "../api")).rejects.toThrow(
			"not ask",
		);
		await expect(readFile(configPath, "utf8")).resolves.toBe(before);
	});

	it("removes the reference rules while preserving unrelated entries", async () => {
		const { frontend, api } = await repositoryPair();
		await mkdir(join(frontend, ".opencode"), { recursive: true });
		const configPath = join(frontend, ".opencode", "opencode.json");
		await writeFile(
			configPath,
			JSON.stringify({
				username: "owner",
				agent: { custom: { prompt: "keep" } },
			}),
			"utf8",
		);
		await addReference(frontend, "api", "../api", "API");

		const result = await removeReference(frontend, "api");
		const config = JSON.parse(await readFile(configPath, "utf8"));
		const pattern = `${api.replaceAll("\\", "/")}/**`;

		expect(result.restartRequired).toBe(true);
		expect(config.username).toBe("owner");
		expect(config.agent.custom).toEqual({ prompt: "keep" });
		expect(config.references).toBeUndefined();
		for (const name of REFERENCE_AGENT_NAMES) {
			const permission = config.agent[name]?.permission;
			expect(permission?.external_directory?.[pattern]).toBeUndefined();
			expect(permission?.edit?.[pattern]).toBeUndefined();
		}
	});

	it("does not remove shared access until the last alias is removed", async () => {
		const { frontend, api } = await repositoryPair();
		const configPath = join(frontend, ".opencode", "opencode.json");
		const pattern = `${api.replaceAll("\\", "/")}/**`;

		await addReference(frontend, "api", "../api");
		await addReference(frontend, "backend", "../api");
		await removeReference(frontend, "api");

		let config = JSON.parse(await readFile(configPath, "utf8"));
		expect(config.references.backend.path).toBe("../../api");
		expect(config.agent.build.permission.external_directory[pattern]).toBe(
			"allow",
		);

		await removeReference(frontend, "backend");
		config = JSON.parse(await readFile(configPath, "utf8"));
		expect(config.references).toBeUndefined();
		expect(config.agent).toBeUndefined();
	});

	it("preserves matching permission rules that predate the reference", async () => {
		const { frontend, api } = await repositoryPair();
		await mkdir(join(frontend, ".opencode"), { recursive: true });
		const pattern = `${api.replaceAll("\\", "/")}/**`;
		const configPath = join(frontend, ".opencode", "opencode.json");
		await writeFile(
			configPath,
			JSON.stringify({
				agent: {
					build: {
						permission: {
							external_directory: { [pattern]: "allow" },
							edit: { [pattern]: "ask" },
						},
					},
				},
			}),
			"utf8",
		);

		await addReference(frontend, "api", "../api");
		await removeReference(frontend, "api");

		const config = JSON.parse(await readFile(configPath, "utf8"));
		expect(config.agent.build.permission.external_directory[pattern]).toBe(
			"allow",
		);
		expect(config.agent.build.permission.edit[pattern]).toBe("ask");
	});

	it("refuses a same-name agent file permission shadow", async () => {
		const { frontend } = await repositoryPair();
		await mkdir(join(frontend, ".opencode", "agent"), { recursive: true });
		await writeFile(
			join(frontend, ".opencode", "agent", "build.md"),
			"---\npermission:\n  edit: allow\n---\n",
			"utf8",
		);

		await expect(addReference(frontend, "api", "../api")).rejects.toThrow(
			"later agent definition",
		);
		await expect(
			readFile(join(frontend, ".opencode", "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("refuses a symlinked project configuration path", async () => {
		const { frontend, api } = await repositoryPair();
		await mkdir(join(frontend, ".opencode"), { recursive: true });
		const target = join(frontend, "linked-config.json");
		const configPath = join(frontend, ".opencode", "opencode.json");
		await writeFile(target, "{}\n", "utf8");
		await symlink(target, configPath);

		await expect(addReference(frontend, "api", "../api")).rejects.toThrow(
			"symbolic link",
		);
		await expect(readFile(target, "utf8")).resolves.toBe("{}\n");
	});
});

async function repositoryPair(): Promise<{ frontend: string; api: string }> {
	const parent = await mkdtemp(join(tmpdir(), "ghostbox-reference-"));
	const frontend = join(parent, "frontend");
	const api = join(parent, "api");
	await mkdir(frontend);
	await mkdir(api);
	await Promise.all([initGit(frontend), initGit(api)]);
	tempDirs.push(parent);
	return { frontend, api };
}

async function initGit(path: string): Promise<void> {
	await execFile("git", ["init", "--quiet", path]);
}
