import { EventEmitter } from "node:events";
import {
	mkdir,
	mkdtemp,
	readFile,
	rm,
	stat,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	type InitFeature,
	initCommand,
	parseInitTargets,
	preflight,
} from "../src/commands/init.js";
import {
	discoverOpencodeModelOptions,
	parseOpencodeModelMetadataOutput,
	parseOpencodeModelsOutput,
} from "../src/commands/model-discovery.js";
import {
	createModelTuiState,
	groupModelsByProvider,
	mergeModelOptions,
	modelChangesFromState,
	modelTuiCompletionMessage,
	optionWindow,
	renderModelTui,
	runModelTuiSession,
	updateModelTuiState,
} from "../src/commands/model-tui.js";
import {
	agentIdentityFromRelativePath,
	applyModelChanges,
	deriveEffectiveModelTableRows,
	deriveModelRows,
	deriveModelTableRows,
	formatModelRows,
	listModelRows,
	listModelTableRows,
	setAgentModel,
	setAgentModelVariant,
	setDefaultModel,
	setSmallModel,
	unsetAgentModel,
	unsetAgentVariant,
} from "../src/commands/model.js";
import {
	PRIMARY_COMMUNICATION_GUIDANCE,
	SIMPLICITY_CALIBRATION_GUIDANCE,
	TEST_SCOPE_CALIBRATION_GUIDANCE,
	TEST_WORK_OWNERSHIP_GUIDANCE,
} from "../src/features/agent-guidance.js";
import { ensureAgentGuidance } from "../src/features/agents.js";
import {
	backlogAutoCommitArgs,
	backlogInitArgs,
} from "../src/features/backlog.js";
import {
	commitCommandTemplate,
	commitPushCommandTemplate,
	curateTestsCommandTemplate,
	forbinAgentTemplate,
	gbBuilderTemplate,
	gbCommitPusherTemplate,
	gbCommitterTemplate,
	gbLibrarianTemplate,
	gbOracleTemplate,
	gbReviewerTemplate,
	gbScoutTemplate,
	gbTesterTemplate,
	gbUiCheckSkillTemplate,
	harpuaAgentTemplate,
	harpuaCommandTemplate,
	migrateForbinProject,
} from "../src/features/forbin.js";
import {
	gbFrontendDesignSkillTemplate,
	migrateFrontendProject,
	telaAgentTemplate,
} from "../src/features/frontend.js";
import {
	icculusAgentTemplate,
	interrogateCommandTemplate,
	migrateIcculusProject,
} from "../src/features/icculus.js";
import {
	EXECUTION_BASH_GUARDRAIL_GUIDANCE,
	EXECUTION_BASH_PERMISSIONS,
} from "../src/features/permissions.js";
import {
	mapRepoCommandTemplate,
	migrateScribeProject,
	scribeAgentTemplate,
} from "../src/features/scribe.js";
import {
	installTools,
	migrateOpencodeToolsConfig,
	removeRetiredModelRouterToolPermissions,
	removeStandardAgentTaskPolicy,
	standardAgentTaskPolicy,
} from "../src/features/tools.js";
import { CONTEXT7_MCP_ENTRY } from "../src/lib/context7.js";
import { assertGitRoot } from "../src/lib/git.js";
import { upsertManagedBlock } from "../src/lib/managed-block.js";
import {
	removeManagedTemplate,
	writeManagedTemplate as writeManagedTemplateFile,
} from "../src/lib/managed-template.js";
import { createProgram } from "../src/program.js";

const tempDirs: string[] = [];

afterEach(async () => {
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
});

describe("parseInitTargets", () => {
	it("defaults to the full Ghostbox workflow", () => {
		expect(parseInitTargets([])).toEqual([
			"codegraph",
			"backlog",
			"tools",
			"frontend",
			"icculus",
			"forbin",
			"scribe",
		]);
	});

	it("deduplicates positional targets", () => {
		expect(parseInitTargets(["backlog", "codegraph", "backlog"])).toEqual([
			"backlog",
			"codegraph",
		]);
	});

	it("accepts the icculus target", () => {
		expect(parseInitTargets(["icculus"])).toEqual(["icculus"]);
	});

	it("accepts the tools and forbin targets", () => {
		expect(parseInitTargets(["tools", "forbin"])).toEqual(["tools", "forbin"]);
	});

	it("accepts the frontend target", () => {
		expect(parseInitTargets(["frontend"])).toEqual(["frontend"]);
	});

	it("accepts the scribe target", () => {
		expect(parseInitTargets(["scribe"])).toEqual(["scribe"]);
	});

	it("rejects unknown targets", () => {
		expect(() => parseInitTargets(["agents"])).toThrow("Unknown init target");
	});

	it("rejects the old steward target", () => {
		expect(() => parseInitTargets(["steward"])).toThrow("Unknown init target");
	});
});

describe("assertGitRoot", () => {
	it("requires a git repository", () => {
		expect(() => assertGitRoot("/repo", null)).toThrow(
			"No Git repository was found",
		);
	});

	it("requires cwd to equal the git root", () => {
		expect(() => assertGitRoot("/repo/packages/api", "/repo")).toThrow(
			"Git repository root: /repo",
		);
	});

	it("allows the repository root", () => {
		expect(() => assertGitRoot("/repo", "/repo")).not.toThrow();
	});
});

describe("preflight", () => {
	const features: InitFeature[] = [
		{
			target: "codegraph",
			command: null,
			description: "CodeGraph",
			run: vi.fn(),
		},
		{
			target: "backlog",
			command: "backlog",
			description: "Backlog",
			run: vi.fn(),
		},
	];

	it("fails when a selected required command is missing", async () => {
		await expect(
			preflight(features, async (command) => command === "codegraph"),
		).rejects.toThrow(
			"Missing required command: backlog\nInstall the Backlog.md CLI or rerun without the backlog target",
		);
	});
});

describe("feature commands", () => {
	it("uses agreed backlog defaults", () => {
		expect(backlogInitArgs("/tmp/my-project")).toEqual([
			"init",
			"my-project",
			"--defaults",
			"--integration-mode",
			"cli",
			"--agent-instructions",
			"none",
			"--backlog-dir",
			".backlog",
			"--config-location",
			"folder",
		]);
	});

	it("can omit fixed init flags when reinitializing an existing Backlog project", () => {
		expect(
			backlogInitArgs("/tmp/my-project", {
				includeBacklogDir: false,
				includeConfigLocation: false,
			}),
		).toEqual([
			"init",
			"my-project",
			"--defaults",
			"--integration-mode",
			"cli",
			"--agent-instructions",
			"none",
		]);
	});

	it("enables backlog auto-commit by config", () => {
		expect(backlogAutoCommitArgs()).toEqual([
			"config",
			"set",
			"autoCommit",
			"true",
		]);
		expect(backlogAutoCommitArgs(false)).toEqual([
			"config",
			"set",
			"autoCommit",
			"false",
		]);
	});
});

describe("model config commands", () => {
	it("derives default, small, and sorted agent model rows", () => {
		expect(
			deriveModelRows({
				model: "openai/gpt-5.5",
				small_model: "openai/gpt-5.4-mini",
				agent: {
					forbin: { model: "openai/gpt-5.5" },
					"gb-scout": { model: "openai/gpt-5.4-mini" },
				},
			}),
		).toEqual([
			{ name: "default", kind: "default", model: "openai/gpt-5.5" },
			{ name: "small_model", kind: "small", model: "openai/gpt-5.4-mini" },
			{ name: "forbin", kind: "agent", model: "openai/gpt-5.5" },
			{ name: "gb-scout", kind: "agent", model: "openai/gpt-5.4-mini" },
		]);
	});

	it("formats unset model rows for list output", () => {
		expect(
			formatModelRows([
				{ name: "default", kind: "default", model: null },
				{ name: "gb-scout", kind: "agent", model: "openai/gpt-5.4-mini" },
			]),
		).toContain("(unset)");
	});

	it("derives repository, agent-file, and global effective sources", () => {
		expect(
			deriveEffectiveModelTableRows(
				{
					model: "openai/global",
					agent: { global: { model: "openai/agent" } },
				},
				{
					model: "openai/repository",
					agent: { repo: { model: "openai/override", variant: "high" } },
				},
				[
					{
						name: "file",
						kind: "agent",
						mode: "subagent",
						model: "openai/file",
						source: "agent-file",
					},
				],
			),
		).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					name: "repo",
					effectiveModel: "openai/override",
					effectiveSource: "repository",
					effectiveVariant: "high",
				}),
				expect.objectContaining({
					name: "file",
					effectiveModel: "openai/file",
					effectiveSource: "agent-file",
				}),
				expect.objectContaining({
					name: "global",
					effectiveModel: "openai/agent",
					effectiveSource: "global",
				}),
			]),
		);
	});

	it("gives same-name agent frontmatter precedence over repository config", () => {
		expect(
			deriveEffectiveModelTableRows(
				{ agent: { "gb-scout": { model: "global/scout", variant: "low" } } },
				{
					agent: {
						"gb-scout": { model: "repository/scout", variant: "custom" },
					},
				},
				[
					{
						name: "gb-scout",
						kind: "agent",
						mode: "subagent",
						model: "agent-file/scout",
						variant: "file-variant",
						source: "agent-file",
					},
				],
			),
		).toContainEqual(
			expect.objectContaining({
				name: "gb-scout",
				overrideModel: "repository/scout",
				effectiveModel: "agent-file/scout",
				effectiveVariant: "file-variant",
				effectiveSource: "agent-file",
				inheritedModel: "agent-file/scout",
				inheritedVariant: "file-variant",
			}),
		);
	});

	it("lists rows from .opencode/opencode.json", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			join(cwd, ".opencode", "opencode.json"),
			JSON.stringify({ model: "openai/gpt-5.5" }),
			"utf8",
		);

		await expect(listModelRows(cwd)).resolves.toContainEqual({
			name: "default",
			kind: "default",
			model: "openai/gpt-5.5",
		});
	});

	it("merges supported global and repository configuration sources in precedence order", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		const xdg = await mkdtemp(join(tmpdir(), "ghostbox-xdg-"));
		tempDirs.push(cwd, xdg);
		const globalDir = join(xdg, "opencode");
		await mkdir(globalDir, { recursive: true });
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			join(globalDir, "config.json"),
			JSON.stringify({ agent: { forbin: { model: "global/legacy" } } }),
			"utf8",
		);
		await writeFile(
			join(globalDir, "opencode.jsonc"),
			'{ // managed global policy\n "agent": { "forbin": { "model": "global/default", "variant": "high" } } }',
			"utf8",
		);
		await writeFile(
			join(cwd, "opencode.json"),
			JSON.stringify({ agent: { forbin: { model: "repository/root" } } }),
			"utf8",
		);
		await writeFile(
			join(cwd, ".opencode", "opencode.jsonc"),
			'{ "agent": { "forbin": { "model": "repository/local", "variant": "custom" } } }',
			"utf8",
		);
		const previous = process.env.XDG_CONFIG_HOME;
		process.env.XDG_CONFIG_HOME = xdg;
		try {
			const rows = await listModelTableRows(cwd);
			expect(rows).toContainEqual(
				expect.objectContaining({
					name: "forbin",
					effectiveModel: "repository/local",
					effectiveVariant: "custom",
					effectiveSource: "repository",
					inheritedModel: "global/default",
				}),
			);
			expect(formatModelRows(rows)).toContain(
				"Configured sources are not runtime attestation",
			);
		} finally {
			if (previous === undefined) process.env.XDG_CONFIG_HOME = undefined;
			else process.env.XDG_CONFIG_HOME = previous;
		}
	});

	it("sets an agent model while preserving unrelated config", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			join(cwd, ".opencode", "opencode.json"),
			JSON.stringify({
				username: "mockingbird",
				agent: {
					"gb-scout": { mode: "subagent", model: "openai/old" },
				},
			}),
			"utf8",
		);

		await setAgentModel(cwd, "gb-scout", "openai/gpt-5.4-mini");

		const config = JSON.parse(
			await readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		);
		expect(config.username).toBe("mockingbird");
		expect(config.agent["gb-scout"]).toEqual({
			mode: "subagent",
			model: "openai/gpt-5.4-mini",
		});
		expect(config.$schema).toBe("https://opencode.ai/config.json");
	});

	it("reveals inherited global policy after removing a repository override", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		const xdg = await mkdtemp(join(tmpdir(), "ghostbox-xdg-"));
		tempDirs.push(cwd, xdg);
		await mkdir(join(xdg, "opencode"), { recursive: true });
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			join(xdg, "opencode", "opencode.json"),
			JSON.stringify({
				agent: {
					"gb-scout": { model: "global/scout", variant: "low" },
				},
			}),
			"utf8",
		);
		const repositoryPath = join(cwd, ".opencode", "opencode.json");
		await writeFile(
			repositoryPath,
			JSON.stringify({
				agent: {
					"gb-scout": {
						model: "repository/scout",
						variant: "custom",
						permission: { edit: "deny" },
					},
				},
			}),
			"utf8",
		);
		const previous = process.env.XDG_CONFIG_HOME;
		process.env.XDG_CONFIG_HOME = xdg;
		try {
			await unsetAgentModel(cwd, "gb-scout");
			expect(JSON.parse(await readFile(repositoryPath, "utf8"))).toEqual({
				agent: { "gb-scout": { permission: { edit: "deny" } } },
			});
			expect(await listModelTableRows(cwd)).toContainEqual(
				expect.objectContaining({
					name: "gb-scout",
					effectiveModel: "global/scout",
					effectiveVariant: "low",
					effectiveSource: "global",
					overrideModel: null,
				}),
			);
		} finally {
			if (previous === undefined) process.env.XDG_CONFIG_HOME = undefined;
			else process.env.XDG_CONFIG_HOME = previous;
		}
	});

	it("refuses model mutations shadowed by later repository JSONC", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		const path = join(cwd, ".opencode", "opencode.json");
		const original = JSON.stringify({
			model: "repository/default",
			agent: {
				"gb-scout": { model: "repository/scout", variant: "custom" },
			},
		});
		await writeFile(path, original, "utf8");
		await writeFile(
			join(cwd, ".opencode", "opencode.jsonc"),
			'{ // later source\n "model": "later/default", "agent": { "gb-scout": { "model": "later/scout", "variant": "later" } } }',
			"utf8",
		);

		await expect(setAgentModel(cwd, "gb-scout", "openai/new")).rejects.toThrow(
			"would shadow this override",
		);
		await expect(
			setAgentModelVariant(cwd, "gb-scout", "openai/new", "high", null),
		).rejects.toThrow("would shadow this override");
		await expect(unsetAgentModel(cwd, "gb-scout")).rejects.toThrow(
			"would shadow this override",
		);
		await expect(unsetAgentVariant(cwd, "gb-scout")).rejects.toThrow(
			"would shadow this override",
		);
		await expect(
			applyModelChanges(cwd, [
				{ name: "default", kind: "default", model: null },
			]),
		).rejects.toThrow("would shadow this override");
		await expect(readFile(path, "utf8")).resolves.toBe(original);
	});

	it("reports and rejects same-name agent frontmatter that shadows JSON overrides", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode", "agents", "team"), {
			recursive: true,
		});
		const path = join(cwd, ".opencode", "opencode.json");
		const original = JSON.stringify({
			agent: {
				"gb-scout": { model: "repository/scout", variant: "custom" },
			},
		});
		await writeFile(path, original, "utf8");
		await writeFile(
			join(cwd, ".opencode", "agents", "team", "gb-scout.md"),
			"---\nmode: subagent\nmodel: agent-file/scout\nvariant: file-variant\n---\nAgent prompt.\n",
			"utf8",
		);

		expect(await listModelTableRows(cwd)).toContainEqual(
			expect.objectContaining({
				name: "team/gb-scout",
				effectiveModel: "agent-file/scout",
				effectiveVariant: "file-variant",
				effectiveSource: "agent-file",
				overrideModel: null,
			}),
		);
		await expect(
			setAgentModel(cwd, "gb-scout", "openai/new"),
		).resolves.toMatchObject({ restartRequired: true });
		const afterDirectWrite = await readFile(path, "utf8");
		await expect(
			setAgentModel(cwd, "team/gb-scout", "openai/new"),
		).rejects.toThrow("later agent definition");
		await expect(unsetAgentModel(cwd, "team/gb-scout")).rejects.toThrow(
			"later agent definition",
		);
		await expect(unsetAgentVariant(cwd, "team/gb-scout")).rejects.toThrow(
			"later agent definition",
		);
		await expect(readFile(path, "utf8")).resolves.toBe(afterDirectWrite);
	});

	it("uses direct agent identities and rejects ambiguous singular/plural definitions", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await mkdir(join(cwd, ".opencode", "agents"), { recursive: true });
		const direct =
			"---\nmode: subagent\nmodel: agent-file/direct\n---\nPrompt.\n";
		await writeFile(
			join(cwd, ".opencode", "agent", "direct.md"),
			direct,
			"utf8",
		);
		await expect(setAgentModel(cwd, "direct", "openai/new")).rejects.toThrow(
			"later agent definition",
		);

		const duplicate = "---\nmode: subagent\n---\nDuplicate.\n";
		await writeFile(
			join(cwd, ".opencode", "agent", "duplicate.md"),
			duplicate,
			"utf8",
		);
		await writeFile(
			join(cwd, ".opencode", "agents", "duplicate.md"),
			duplicate,
			"utf8",
		);
		await expect(listModelTableRows(cwd)).rejects.toThrow(
			"ambiguous OpenCode agent definitions",
		);
		await expect(setAgentModel(cwd, "duplicate", "openai/new")).rejects.toThrow(
			"ambiguous OpenCode agent definitions",
		);
		await expect(
			setAgentModel(cwd, "unrelated", "openai/new"),
		).resolves.toMatchObject({ restartRequired: true });
	});

	it("normalizes nested agent identities without collapsing path segments", () => {
		expect(agentIdentityFromRelativePath("team/gb-scout.md")).toBe(
			"team/gb-scout",
		);
		expect(agentIdentityFromRelativePath("team\\gb-scout.md")).toBe(
			"team/gb-scout",
		);
	});

	it("sets default and small model values without touching agent models", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			join(cwd, ".opencode", "opencode.json"),
			JSON.stringify({ agent: { forbin: { model: "openai/gpt-5.5" } } }),
			"utf8",
		);

		await setDefaultModel(cwd, "anthropic/claude-sonnet-4-6");
		await setSmallModel(cwd, "openai/gpt-5.4-mini");

		const config = JSON.parse(
			await readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		);
		expect(config.model).toBe("anthropic/claude-sonnet-4-6");
		expect(config.small_model).toBe("openai/gpt-5.4-mini");
		expect(config.agent.forbin.model).toBe("openai/gpt-5.5");
	});

	it("removes only an agent's repository model and reasoning overrides", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		const path = join(cwd, ".opencode", "opencode.json");
		await writeFile(
			path,
			JSON.stringify({
				agent: {
					"gb-scout": {
						model: "openai/gpt-5.6-luna",
						variant: "low",
						reasoningEffort: "low",
						permission: { edit: "deny" },
					},
				},
			}),
			"utf8",
		);

		await unsetAgentModel(cwd, "gb-scout");
		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.agent["gb-scout"]).toEqual({
			permission: { edit: "deny" },
		});
	});

	it("persists and clears an agent variant without changing unrelated fields", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		const path = join(cwd, ".opencode", "opencode.json");
		await writeFile(
			path,
			JSON.stringify({
				agent: {
					"gb-scout": {
						mode: "subagent",
						permission: { edit: "deny" },
					},
				},
			}),
			"utf8",
		);

		const set = await setAgentModelVariant(
			cwd,
			"gb-scout",
			"openai/gpt-5.5",
			"high",
			{ "openai/gpt-5.5": ["high", "low"] },
		);
		expect(set.message).toContain("Restart OpenCode");
		expect(set.message).toContain("does not prove an active session");
		expect(set.restartRequired).toBe(true);
		expect(JSON.parse(await readFile(path, "utf8")).agent["gb-scout"]).toEqual({
			mode: "subagent",
			permission: { edit: "deny" },
			model: "openai/gpt-5.5",
			variant: "high",
		});

		const cleared = await unsetAgentVariant(cwd, "gb-scout");
		expect(cleared.message).toContain("Restart OpenCode");
		expect(cleared.restartRequired).toBe(true);
		expect(JSON.parse(await readFile(path, "utf8")).agent["gb-scout"]).toEqual({
			mode: "subagent",
			permission: { edit: "deny" },
			model: "openai/gpt-5.5",
		});
	});

	it("rejects unsupported variants but labels opaque persistence as unverified", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await expect(
			setAgentModelVariant(cwd, "gb-scout", "openai/gpt-5.5", "high", {
				"openai/gpt-5.5": [],
			}),
		).rejects.toThrow("has no supported variants");
		await expect(
			setAgentModelVariant(cwd, "gb-scout", "unknown/model", "high", {
				"openai/gpt-5.5": ["high"],
			}),
		).rejects.toThrow("Unknown model");

		const result = await setAgentModelVariant(
			cwd,
			"gb-scout",
			"unknown/model",
			"opaque-variant",
			null,
		);
		expect(result.message).toContain("without compatibility verification");
		await expect(
			setAgentModelVariant(
				cwd,
				"gb-scout",
				"openai/gpt-5.5",
				"exact catalog key with spaces",
				{ "openai/gpt-5.5": ["exact catalog key with spaces"] },
			),
		).resolves.toMatchObject({ restartRequired: true });
		await expect(
			setAgentModelVariant(cwd, "gb-scout", "openai/gpt-5.5", "  ", null),
		).rejects.toThrow("non-empty opaque variant");
	});

	it("rejects invalid model strings without writing partial changes", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		const path = join(cwd, ".opencode", "opencode.json");
		await writeFile(path, JSON.stringify({ username: "mockingbird" }), "utf8");

		await expect(
			setAgentModel(cwd, "gb-scout", "gpt-5.4-mini"),
		).rejects.toThrow("Invalid model");
		await expect(readFile(path, "utf8")).resolves.toBe(
			JSON.stringify({ username: "mockingbird" }),
		);
	});

	it("rejects malformed and unexpected config shapes", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		const path = join(cwd, ".opencode", "opencode.json");
		await writeFile(path, "{", "utf8");

		await expect(listModelRows(cwd)).rejects.toThrow("Could not parse");

		await writeFile(path, JSON.stringify({ agent: [] }), "utf8");
		await expect(
			setAgentModel(cwd, "gb-scout", "openai/gpt-5.4-mini"),
		).rejects.toThrow('expected "agent" to be an object');
	});

	it("wires model subcommands into the CLI", () => {
		const help = createProgram().helpInformation();
		expect(help).toContain("model");
		const model = createProgram().commands.find(
			(command) => command.name() === "model",
		);
		expect(model?.helpInformation()).toContain("set-variant");
		expect(model?.helpInformation()).toContain("clear-variant");
		expect(model?.helpInformation()).toContain("--server-url");
		expect(model?.helpInformation()).toContain("--session");
		const list = model?.commands.find((command) => command.name() === "list");
		expect(list?.helpInformation()).toContain("--server-url");
		expect(list?.helpInformation()).toContain("--session");
	});

	it("wires the explicit non-launching preflight command into the CLI", () => {
		const uiCheck = createProgram().commands.find(
			(command) => command.name() === "ui-check",
		);
		expect(uiCheck?.helpInformation()).toContain("preflight");
	});

	it("wires the fresh-project Backlog auto-commit opt-out into init", () => {
		const init = createProgram().commands.find(
			(command) => command.name() === "init",
		);
		const help = init?.helpInformation();
		expect(help).toContain("--no-backlog-auto-commit");
		expect(help).toContain("--force");
		expect(help).toMatch(
			/retire matching\s+Ghostbox-managed local artifacts even when their\s+contents changed/,
		);
		expect(help).not.toContain("--update-model-policy");
		expect(help).toContain("frontend");
		expect(help).toMatch(/fresh Backlog\s+project/);
		expect(help).toMatch(/existing projects preserve their current\s+setting/);
		expect(help).not.toContain("--backlog-auto-commit");
		expect(help).not.toContain("Playwright");
		expect(help).not.toContain("agent-browser");

		init?.parseOptions(["--no-backlog-auto-commit"]);
		expect(init?.opts()).toMatchObject({ backlogAutoCommit: false });

		const compatibleInit = createProgram().commands.find(
			(command) => command.name() === "init",
		);
		compatibleInit?.parseOptions(["--backlog-auto-commit"]);
		expect(compatibleInit?.opts()).toMatchObject({ backlogAutoCommit: true });
	});
});

describe("model TUI", () => {
	it("parses opencode model output", () => {
		expect(
			parseOpencodeModelsOutput(
				[
					"opencode/claude-sonnet-4-6",
					"openai/gpt-5.5",
					"  anthropic/claude-opus-4-1  ",
					"not-a-model",
					"openai/gpt-5.5",
				].join("\n"),
			),
		).toEqual([
			"anthropic/claude-opus-4-1",
			"openai/gpt-5.5",
			"opencode/claude-sonnet-4-6",
		]);
	});

	it("retains valid verbose variant metadata when another model entry is malformed", () => {
		const output = [
			"openai/gpt-5.5",
			'{"variants":{"high":{},"low":{}}}',
			"anthropic/claude-sonnet-4-6",
			'{"variants":{}}',
		].join("\n");
		expect(parseOpencodeModelMetadataOutput(output)).toEqual({
			"anthropic/claude-sonnet-4-6": [],
			"openai/gpt-5.5": ["high", "low"],
		});
		expect(
			parseOpencodeModelMetadataOutput(
				`${output}\nopenai/gpt-5.4-mini\nnot-json`,
			),
		).toEqual({
			"anthropic/claude-sonnet-4-6": [],
			"openai/gpt-5.5": ["high", "low"],
		});
	});

	it("recovers complete verbose metadata with a bounded retry", async () => {
		const calls: string[][] = [];
		const output = [
			"openai/gpt-5.5",
			'{"variants":{"high":{}}}',
			"anthropic/claude-sonnet-4-6",
			'{"variants":{}}',
		].join("\n");
		const result = await discoverOpencodeModelOptions(async (args = []) => {
			calls.push([...args]);
			return {
				stdout:
					calls.length === 1
						? "openai/gpt-5.5\nanthropic/claude-sonnet-4-6\n"
						: output,
			};
		});

		expect(calls).toEqual([
			["models", "--verbose"],
			["models", "--verbose"],
		]);
		expect(result).toEqual({
			models: ["anthropic/claude-sonnet-4-6", "openai/gpt-5.5"],
			variantsByModel: {
				"anthropic/claude-sonnet-4-6": [],
				"openai/gpt-5.5": ["high"],
			},
			message: "Loaded variant metadata for 2 models from OpenCode.",
		});
	});

	it("recovers verbose metadata after a transient discovery error", async () => {
		const calls: string[][] = [];
		const result = await discoverOpencodeModelOptions(async (args = []) => {
			calls.push([...args]);
			if (calls.length === 1) throw new Error("starting");
			return { stdout: 'openai/gpt-5.5\n{"variants":{"high":{}}}\n' };
		});

		expect(calls).toEqual([
			["models", "--verbose"],
			["models", "--verbose"],
		]);
		expect(result.variantsByModel).toEqual({ "openai/gpt-5.5": ["high"] });
	});

	it("reports partial metadata without treating unverified models as unsupported", async () => {
		const result = await discoverOpencodeModelOptions(async () => ({
			stdout: [
				"openai/verified",
				'{"variants":{"high":{}}}',
				"openai/unverified",
				"not-json",
			].join("\n"),
		}));
		expect(result).toEqual({
			models: ["openai/unverified", "openai/verified"],
			variantsByModel: { "openai/verified": ["high"] },
			message:
				"Loaded variant metadata for 1 of 2 models from OpenCode; remaining model compatibility is unverified.",
		});
	});

	it("discovers opencode model options without requiring opencode in tests", async () => {
		await expect(
			discoverOpencodeModelOptions(async () => ({
				stdout: "openai/gpt-5.5\nanthropic/claude-sonnet-4-6\n",
			})),
		).resolves.toEqual({
			models: ["anthropic/claude-sonnet-4-6", "openai/gpt-5.5"],
			variantsByModel: null,
			message:
				"Loaded 2 model options from OpenCode; variant compatibility is unavailable.",
		});
	});

	it("falls back to the basic OpenCode model list when verbose discovery fails", async () => {
		const calls: string[][] = [];
		await expect(
			discoverOpencodeModelOptions(async (args = []) => {
				calls.push([...args]);
				if (args.includes("--verbose")) throw new Error("unsupported option");
				return { stdout: "openai/gpt-5.5\n" };
			}),
		).resolves.toEqual({
			models: ["openai/gpt-5.5"],
			variantsByModel: null,
			message:
				"Loaded 1 model option from OpenCode; variant compatibility is unavailable.",
		});
		expect(calls).toEqual([
			["models", "--verbose"],
			["models", "--verbose"],
			["models"],
		]);
	});

	it("falls back clearly when opencode model discovery fails", async () => {
		const result = await discoverOpencodeModelOptions(async () => {
			throw new Error("opencode not found");
		});

		expect(result.models).toEqual([]);
		expect(result.message).toContain("using local model values");
		expect(result.message).toContain("Press Tab");
	});

	it("merges and deduplicates local and discovered model options", () => {
		expect(
			mergeModelOptions(
				["openai/gpt-5.5", "openai/gpt-5.4-mini"],
				["anthropic/claude-sonnet-4-6", "openai/gpt-5.5"],
			),
		).toEqual([
			"anthropic/claude-sonnet-4-6",
			"openai/gpt-5.4-mini",
			"openai/gpt-5.5",
		]);
	});

	it("uses discovered options and status message in TUI state", () => {
		const state = createModelTuiState(
			[
				{
					name: "default",
					kind: "default",
					mode: "primary",
					model: "openai/gpt-5.5",
					source: "system",
				},
			],
			["anthropic/claude-sonnet-4-6"],
			"Loaded 1 model option from opencode.",
		);

		expect(state.options).toEqual([
			"anthropic/claude-sonnet-4-6",
			"openai/gpt-5.5",
		]);
		expect(state.message).toBe("Loaded 1 model option from opencode.");
	});

	it("groups model options by provider", () => {
		expect(
			groupModelsByProvider([
				"openai/gpt-5.5",
				"anthropic/claude-sonnet-4-6",
				"openai/gpt-5.4-mini",
			]),
		).toEqual({
			anthropic: ["anthropic/claude-sonnet-4-6"],
			openai: ["openai/gpt-5.4-mini", "openai/gpt-5.5"],
		});
	});

	it("computes a scrolling window around the selected option", () => {
		expect(optionWindow(["a", "b", "c", "d", "e"], 3, 3)).toEqual({
			start: 2,
			end: 5,
			items: [
				{ item: "c", index: 2 },
				{ item: "d", index: 3 },
				{ item: "e", index: 4 },
			],
		});
	});

	it("uses provider-first filtering and then scoped model selection", () => {
		let state = createModelTuiState(
			[
				{
					name: "gb-scout",
					kind: "agent",
					mode: "subagent",
					model: "openai/gpt-5.4-mini",
					source: "agent-file",
				},
			],
			["anthropic/claude-sonnet-4-6", "openai/gpt-5.4-mini", "openai/gpt-5.5"],
		);
		state = updateModelTuiState(state, "", { name: "return" });
		expect(state.mode).toBe("provider-picker");
		state = updateModelTuiState(state, "a", { name: "a" });
		state = updateModelTuiState(state, "", { name: "return" });
		expect(state.mode).toBe("model-picker");
		expect(state.selectedProvider).toBe("anthropic");
		for (const char of "sonnet") {
			state = updateModelTuiState(state, char, { name: char });
		}
		state = updateModelTuiState(state, "", { name: "return" });

		expect(modelChangesFromState(state)).toEqual([
			{
				name: "gb-scout",
				kind: "agent",
				model: "anthropic/claude-sonnet-4-6",
			},
		]);
	});

	it("limits variant selection to agents and labels unavailable metadata", () => {
		let state = createModelTuiState(
			[
				{
					name: "default",
					kind: "default",
					mode: "primary",
					model: null,
					source: "system",
				},
				{
					name: "gb-scout",
					kind: "agent",
					mode: "subagent",
					model: null,
					source: "agent-file",
				},
			],
			["openai/gpt-5.5"],
			undefined,
			{ "openai/gpt-5.5": ["high", "low"] },
		);
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "down" });
		state = updateModelTuiState(state, "", { name: "return" });
		expect(state.mode).toBe("table");
		expect(modelChangesFromState(state)).toEqual([
			{ name: "default", kind: "default", model: "openai/gpt-5.5" },
		]);

		state = updateModelTuiState(state, "", { name: "down" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });
		expect(state.mode).toBe("variant-picker");
		state = updateModelTuiState(state, "", { name: "down" });
		state = updateModelTuiState(state, "", { name: "return" });
		expect(modelChangesFromState(state)).toContainEqual({
			name: "gb-scout",
			kind: "agent",
			model: "openai/gpt-5.5",
			variant: "low",
		});
		let clearState = createModelTuiState(
			[
				{
					name: "gb-scout",
					kind: "agent",
					mode: "subagent",
					model: "openai/gpt-5.5",
					source: "config",
					overrideModel: "openai/gpt-5.5",
					effectiveModel: "openai/gpt-5.5",
					variant: "high",
					effectiveVariant: "high",
					effectiveSource: "repository",
				},
			],
			["openai/gpt-5.5"],
			undefined,
			{ "openai/gpt-5.5": ["high", "low"] },
		);
		clearState = updateModelTuiState(clearState, "", { name: "return" });
		clearState = updateModelTuiState(clearState, "", { name: "return" });
		clearState = updateModelTuiState(clearState, "", { name: "return" });
		expect(clearState.mode).toBe("variant-picker");
		clearState = updateModelTuiState(clearState, "u");
		expect(modelChangesFromState(clearState)).toContainEqual({
			name: "gb-scout",
			kind: "agent",
			variant: null,
		});

		let unavailable = createModelTuiState(
			[state.rows[1]],
			["openai/gpt-5.5"],
			undefined,
			null,
		);
		unavailable = updateModelTuiState(unavailable, "", { name: "return" });
		unavailable = updateModelTuiState(unavailable, "", { name: "return" });
		unavailable = updateModelTuiState(unavailable, "", { name: "return" });
		expect(unavailable.mode).toBe("table");
		expect(unavailable.message).toContain("compatibility is unverified");
	});

	it("keeps locally configured models selectable when variant metadata is unavailable", () => {
		let state = createModelTuiState([
			{
				name: "gb-scout",
				kind: "agent",
				mode: "subagent",
				model: "local/configured",
				source: "config",
			},
		]);
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });

		expect(state.mode).toBe("table");
		expect(modelChangesFromState(state)).toEqual([]);
		expect(renderModelTui(state, 120)).toContain("metadata unavailable");
	});

	it("uses no-variant metadata directly and resets variant drafts", () => {
		let state = createModelTuiState(
			[
				{
					name: "gb-scout",
					kind: "agent",
					mode: "subagent",
					model: "openai/gpt-5.4",
					source: "config",
					overrideModel: "openai/gpt-5.4",
					effectiveModel: "openai/gpt-5.4",
					variant: "low",
					effectiveVariant: "low",
					effectiveSource: "repository",
				},
			],
			["openai/gpt-5.5"],
			undefined,
			{ "openai/gpt-5.5": [] },
		);
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "down" });
		state = updateModelTuiState(state, "", { name: "return" });
		expect(state.mode).toBe("table");
		expect(state.message).toContain("no supported variants");
		expect(modelChangesFromState(state)).toEqual([
			{
				name: "gb-scout",
				kind: "agent",
				model: "openai/gpt-5.5",
				variant: null,
			},
		]);
		state = updateModelTuiState(state, "r");
		expect(modelChangesFromState(state)).toEqual([]);
	});

	it("renders effective details and clears a repository override", () => {
		let state = createModelTuiState([
			{
				name: "gb-scout",
				kind: "agent",
				mode: "subagent",
				model: "openai/gpt-5.6-luna",
				source: "config",
				overrideModel: "openai/gpt-5.6-luna",
				effectiveModel: "openai/gpt-5.6-luna",
				variant: "low",
				effectiveVariant: "low",
				effectiveSource: "repository",
			},
		]);
		expect(renderModelTui(state, 120)).toContain("Compatibility");
		state = updateModelTuiState(state, "u");
		expect(modelChangesFromState(state)).toEqual([
			{ name: "gb-scout", kind: "agent", model: null },
		]);
	});

	it("preserves inherited models for variant-only TUI changes and renders drafts", async () => {
		const row = {
			name: "gb-scout",
			kind: "agent" as const,
			mode: "subagent",
			model: "openai/inherited",
			source: "agent-file" as const,
			overrideModel: null,
			effectiveModel: "openai/inherited",
			inheritedModel: "openai/inherited",
			variant: "high",
			effectiveVariant: "high",
			inheritedVariant: "low",
			effectiveSource: "agent-file" as const,
			inheritedSource: "agent-file" as const,
		};
		let selectedState = createModelTuiState(
			[row],
			["openai/inherited"],
			undefined,
			{ "openai/inherited": ["high", "low"] },
		);
		selectedState = updateModelTuiState(selectedState, "", { name: "return" });
		selectedState = updateModelTuiState(selectedState, "", { name: "return" });
		selectedState = updateModelTuiState(selectedState, "", { name: "return" });
		selectedState = updateModelTuiState(selectedState, "", { name: "down" });
		selectedState = updateModelTuiState(selectedState, "", { name: "return" });
		expect(modelChangesFromState(selectedState)).toEqual([
			{
				name: "gb-scout",
				kind: "agent",
				model: "openai/inherited",
				variant: "low",
			},
		]);
		let state = createModelTuiState([row], ["openai/inherited"], undefined, {
			"openai/inherited": ["high", "low"],
		});
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "u");
		expect(modelChangesFromState(state)).toEqual([
			{ name: "gb-scout", kind: "agent", variant: null },
		]);
		for (const width of [120, 40]) {
			const output = renderModelTui(state, width);
			expect(output).toContain("openai/inherited");
			expect(output).toContain("low");
			expect(output).toContain("supported");
		}

		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		const path = join(cwd, ".opencode", "opencode.json");
		await writeFile(
			path,
			JSON.stringify({ agent: { "gb-scout": { variant: "high" } } }),
		);
		await applyModelChanges(cwd, modelChangesFromState(state));
		expect(JSON.parse(await readFile(path, "utf8")).agent["gb-scout"]).toEqual(
			{},
		);
	});

	it("renders inherited model, variant, and source after clearing repository overrides", () => {
		let state = createModelTuiState(
			[
				{
					name: "gb-scout",
					kind: "agent",
					mode: "subagent",
					model: "openai/repository",
					source: "config",
					overrideModel: "openai/repository",
					effectiveModel: "openai/repository",
					inheritedModel: "openai/inherited",
					variant: "high",
					effectiveVariant: "high",
					inheritedVariant: "low",
					effectiveSource: "repository",
					inheritedSource: "agent-file",
				},
			],
			[],
			undefined,
			{ "openai/inherited": ["low"] },
		);
		state = updateModelTuiState(state, "u");
		for (const width of [120, 40]) {
			const output = renderModelTui(state, width);
			expect(output).toContain("openai/inherited");
			expect(output).toContain("low");
			expect(output).toContain("supported");
			if (width >= 72) expect(output).toContain("agent-file");
		}
	});

	it("renders each variant compatibility state and preserves the save message", () => {
		const base = {
			name: "gb-scout",
			kind: "agent" as const,
			mode: "subagent",
			model: "openai/model",
			source: "config" as const,
			overrideModel: "openai/model",
			effectiveModel: "openai/model",
			variant: "unsupported",
			effectiveVariant: "unsupported",
			effectiveSource: "repository" as const,
		};
		const compatibilityCases: Array<[Record<string, string[]> | null, string]> =
			[
				[null, "metadata unavailable"],
				[{ "openai/other": ["high"] }, "metadata unverified"],
				[{ "openai/model": [] }, "no variants"],
				[{ "openai/model": ["high"] }, "unsupported variant"],
			];
		for (const [catalog, label] of compatibilityCases) {
			for (const width of [120, 40])
				expect(
					renderModelTui(
						createModelTuiState([base], [], undefined, catalog),
						width,
					),
				).toContain(label);
		}
		expect(
			modelTuiCompletionMessage({
				message: "Saved 1 model change. Restart opencode.",
				restartRequired: true,
			}),
		).toBe("Saved 1 model change. Restart opencode.");
	});

	it("renders provider and model picker counts for long lists", () => {
		let state = createModelTuiState(
			[
				{
					name: "default",
					kind: "default",
					mode: "primary",
					model: null,
					source: "system",
				},
			],
			Array.from({ length: 20 }, (_, index) => `p${index}/model`),
		);
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "down" });
		const providerOutput = renderModelTui(state, 100);

		expect(providerOutput).toContain("Select provider");
		expect(providerOutput).toContain("Showing");

		state = updateModelTuiState(state, "", { name: "return" });
		const modelOutput = renderModelTui(state, 100);
		expect(modelOutput).toContain("Select model for");
	});

	it("escape returns from model picker to provider picker", () => {
		let state = createModelTuiState(
			[
				{
					name: "default",
					kind: "default",
					mode: "primary",
					model: null,
					source: "system",
				},
			],
			["openai/gpt-5.5"],
		);
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "escape" });

		expect(state.mode).toBe("provider-picker");
	});

	it("derives table rows from config and agent files without duplicating configured agents", () => {
		expect(
			deriveModelTableRows(
				{
					model: "openai/gpt-5.5",
					agent: { forbin: { mode: "primary", model: "openai/config" } },
				},
				[
					{
						name: "forbin",
						kind: "agent",
						mode: "primary",
						model: "openai/file",
						source: "agent-file",
					},
					{
						name: "gb-scout",
						kind: "agent",
						mode: "subagent",
						model: "openai/gpt-5.4-mini",
						source: "agent-file",
					},
				],
			),
		).toEqual([
			{
				name: "default",
				kind: "default",
				model: "openai/gpt-5.5",
				mode: "primary",
				source: "system",
			},
			{
				name: "small_model",
				kind: "small",
				model: null,
				mode: "system",
				source: "system",
			},
			{
				name: "forbin",
				kind: "agent",
				model: "openai/config",
				mode: "primary",
				source: "config",
			},
			{
				name: "gb-scout",
				kind: "agent",
				mode: "subagent",
				model: "openai/gpt-5.4-mini",
				source: "agent-file",
			},
		]);
	});

	it("discovers Ghostbox-installed agent files for table rows", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await writeFile(
			join(cwd, ".opencode", "agent", "gb-scout.md"),
			[
				"---",
				"mode: subagent",
				"model: openai/gpt-5.4-mini",
				"---",
				"body",
			].join("\n"),
			"utf8",
		);

		const rows = await listModelTableRows(cwd);
		expect(rows.find((row) => row.name === "gb-scout")).toMatchObject({
			kind: "agent",
			mode: "subagent",
			model: "openai/gpt-5.4-mini",
			source: "agent-file",
			effectiveSource: "agent-file",
		});
	});

	it("updates TUI edit state and save changes", () => {
		let state = createModelTuiState([
			{
				name: "default",
				kind: "default",
				mode: "primary",
				model: "openai/gpt-5.5",
				source: "system",
			},
			{
				name: "gb-scout",
				kind: "agent",
				mode: "subagent",
				model: "openai/gpt-5.4-mini",
				source: "agent-file",
			},
		]);
		state = updateModelTuiState(state, "", { name: "down" });
		state = updateModelTuiState(state, "", { name: "return" });
		state = updateModelTuiState(state, "", { name: "tab" });
		for (const char of "anthropic/claude-sonnet-4-6") {
			state = updateModelTuiState(state, char, { name: char });
		}
		state = updateModelTuiState(state, "", { name: "return" });

		expect(modelChangesFromState(state)).toEqual([
			{
				name: "gb-scout",
				kind: "agent",
				model: "anthropic/claude-sonnet-4-6",
			},
		]);
		expect(updateModelTuiState(state, "s", { name: "s" }).saved).toBe(true);
	});

	it("renders a compact table for narrow terminals and empty model options", () => {
		const state = createModelTuiState([
			{
				name: "default",
				kind: "default",
				mode: "primary",
				model: null,
				source: "system",
			},
		]);
		const picker = updateModelTuiState(state, "", { name: "return" });
		const output = renderModelTui(picker, 40);

		expect(output).toContain("Agent / configured model");
		expect(output).toContain("Session evidence: not requested");
		expect(output).toContain("No matching providers");
	});

	it("renders observed session evidence separately from configured rows", () => {
		const state = createModelTuiState(
			[
				{
					name: "default",
					kind: "default",
					mode: "primary",
					model: "configured/default",
					source: "system",
				},
			],
			[],
			undefined,
			null,
			{
				status: "observed",
				serverVersion: "1.18.18",
				sessionId: "session-1",
				providerId: "openai",
				modelId: "runtime-model",
				variant: null,
			},
		);
		const output = renderModelTui(state, 100);

		expect(output).toContain("configured/default");
		expect(output).toContain("Observed session session-1");
		expect(output).toContain("openai/runtime-model; variant unavailable");
	});

	it("re-renders current state on resize and cleans terminal listeners", async () => {
		class Input extends EventEmitter {
			isTTY = true;
			rawMode: boolean[] = [];
			resumes = 0;
			pauses = 0;

			setRawMode(enabled: boolean): void {
				this.rawMode.push(enabled);
			}

			resume(): void {
				this.resumes += 1;
			}

			pause(): void {
				this.pauses += 1;
			}
		}
		class Output extends EventEmitter {
			columns = 120;
			writes: string[] = [];

			write(value: string): void {
				this.writes.push(value);
			}
		}
		const input = new Input();
		const output = new Output();
		let state = createModelTuiState([
			{
				name: "default",
				kind: "default",
				mode: "primary",
				model: "openai/initial",
				source: "system",
			},
		]);
		state = {
			...updateModelTuiState(state, "", { name: "return" }),
			providerFilter: "open",
			draftModels: { "default:default": "openai/draft" },
		};
		const runtime = {
			input,
			output,
			initializeInput: vi.fn(),
			applyChanges: vi.fn(),
		};
		const run = runModelTuiSession("/unused", state, runtime);

		expect(input.listenerCount("keypress")).toBe(1);
		expect(output.listenerCount("resize")).toBe(1);
		output.columns = 40;
		output.emit("resize");
		output.columns = 120;
		output.emit("resize");
		const rendered = output.writes.join("");
		expect(rendered).toContain("Select provider");
		expect(rendered).toContain("Filter: open");
		expect(rendered).toContain("openai/draft");
		expect(rendered).toContain("Agent / configured model");
		expect(rendered).toContain("Compatibility");

		input.emit("keypress", "q", { name: "q" });
		input.emit("keypress", "q", { name: "q" });
		await run;
		expect(input.listenerCount("keypress")).toBe(0);
		expect(output.listenerCount("resize")).toBe(0);
		expect(input.rawMode).toEqual([true, false]);
		expect(input.pauses).toBe(1);
		expect(output.writes).toContain("\x1b[?1049l");
	});

	it("cleans terminal listeners after save errors", async () => {
		class Input extends EventEmitter {
			isTTY = true;
			setRawMode(): void {}
			resume(): void {}
			pause(): void {}
		}
		class Output extends EventEmitter {
			write(): void {}
		}
		const input = new Input();
		const output = new Output();
		const initial = createModelTuiState([
			{
				name: "default",
				kind: "default",
				mode: "primary",
				model: "openai/initial",
				source: "system",
			},
		]);
		const state = {
			...initial,
			draftModels: { "default:default": "openai/draft" },
		};
		const run = runModelTuiSession("/unused", state, {
			input,
			output,
			initializeInput: vi.fn(),
			applyChanges: async () => {
				throw new Error("write failed");
			},
		});

		input.emit("keypress", "s", { name: "s" });
		await expect(run).rejects.toThrow("write failed");
		expect(input.listenerCount("keypress")).toBe(0);
		expect(output.listenerCount("resize")).toBe(0);
	});

	it("cleans terminal listeners after saving", async () => {
		class Input extends EventEmitter {
			isTTY = true;
			setRawMode(): void {}
			resume(): void {}
			pause(): void {}
		}
		class Output extends EventEmitter {
			write(): void {}
		}
		const input = new Input();
		const output = new Output();
		const initial = createModelTuiState([
			{
				name: "default",
				kind: "default",
				mode: "primary",
				model: "openai/initial",
				source: "system",
			},
		]);
		const applyChanges = vi.fn(async () => ({
			message: "Saved 1 model change.",
			restartRequired: true,
		}));
		const run = runModelTuiSession(
			"/unused",
			{ ...initial, draftModels: { "default:default": "openai/draft" } },
			{ input, output, initializeInput: vi.fn(), applyChanges },
		);

		input.emit("keypress", "s", { name: "s" });
		await run;
		expect(applyChanges).toHaveBeenCalledOnce();
		expect(input.listenerCount("keypress")).toBe(0);
		expect(output.listenerCount("resize")).toBe(0);
	});

	it("applies TUI model changes through the shared config layer", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			join(cwd, ".opencode", "opencode.json"),
			JSON.stringify({ username: "mockingbird" }),
			"utf8",
		);

		await applyModelChanges(cwd, [
			{ name: "default", kind: "default", model: "openai/gpt-5.5" },
			{ name: "small_model", kind: "small", model: "openai/gpt-5.4-mini" },
			{ name: "gb-scout", kind: "agent", model: "openai/gpt-5.4-mini" },
		]);

		const config = JSON.parse(
			await readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		);
		expect(config.username).toBe("mockingbird");
		expect(config.model).toBe("openai/gpt-5.5");
		expect(config.small_model).toBe("openai/gpt-5.4-mini");
		expect(config.agent["gb-scout"].model).toBe("openai/gpt-5.4-mini");

		await applyModelChanges(cwd, [
			{ name: "default", kind: "default", model: null },
			{ name: "small_model", kind: "small", model: null },
		]);
		const cleared = JSON.parse(
			await readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		);
		expect(cleared.model).toBeUndefined();
		expect(cleared.small_model).toBeUndefined();
		expect(cleared.username).toBe("mockingbird");
	});
});

describe("managed blocks", () => {
	it("appends a new block without changing existing content", () => {
		expect(
			upsertManagedBlock("# Existing\n", "codegraph", "Use CodeGraph."),
		).toBe(
			"# Existing\n\n<!-- ghostbox:start codegraph -->\nUse CodeGraph.\n<!-- ghostbox:end codegraph -->\n",
		);
	});

	it("replaces an existing block", () => {
		const content =
			"before\n<!-- ghostbox:start codegraph -->\nold\n<!-- ghostbox:end codegraph -->\nafter\n";
		expect(upsertManagedBlock(content, "codegraph", "new")).toBe(
			"before\n<!-- ghostbox:start codegraph -->\nnew\n<!-- ghostbox:end codegraph -->\nafter\n",
		);
	});

	it("retires duplicate selected operational blocks and unwraps every project block in one byte-idempotent pass", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await writeFile(
			join(cwd, "AGENTS.md"),
			[
				"# Human guidance",
				"<!-- foreign:start preserve -->",
				"Foreign guidance",
				"<!-- foreign:end preserve -->",
				"<!-- ghostbox:start project -->",
				"## Native project guidance",
				"Use the repository's verification command.",
				"<!-- ghostbox:end project -->",
				"<!-- ghostbox:start project -->",
				"## Native project guidance",
				"Use the repository's verification command.",
				"<!-- ghostbox:end project -->",
				"<!-- ghostbox:start backlog -->",
				"old backlog guidance",
				"<!-- ghostbox:end backlog -->",
				"<!-- ghostbox:start backlog -->",
				"old backlog guidance",
				"<!-- ghostbox:end backlog -->",
				"<!-- ghostbox:start forbin -->",
				"old forbin guidance",
				"<!-- ghostbox:end forbin -->",
				"<!-- ghostbox:start forbin -->",
				"old forbin guidance",
				"<!-- ghostbox:end forbin -->",
				"<!-- ghostbox:start scribe -->",
				"old scribe guidance",
				"<!-- ghostbox:end scribe -->",
				"<!-- ghostbox:start steward -->",
				"old steward guidance",
				"<!-- ghostbox:end steward -->",
				"<!-- ghostbox:start steward -->",
				"old steward guidance",
				"<!-- ghostbox:end steward -->",
				"<!-- ghostbox:start scribe -->",
				"old scribe guidance",
				"<!-- ghostbox:end scribe -->",
				"<!-- BACKLOG.MD GUIDELINES START -->",
				"Foreign default guidance",
				"<!-- BACKLOG.MD GUIDELINES END -->",
			].join("\n"),
			"utf8",
		);

		await ensureAgentGuidance(cwd, ["backlog", "forbin", "scribe"]);

		const agents = await readFile(join(cwd, "AGENTS.md"), "utf8");
		expect(agents).toContain("# Human guidance");
		expect(agents).toContain("Foreign guidance");
		expect(agents).toContain("## Native project guidance");
		expect(agents).toContain("Use the repository's verification command.");
		expect(agents.match(/## Native project guidance/g)).toHaveLength(2);
		expect(
			agents.match(/Use the repository's verification command\./g),
		).toHaveLength(2);
		expect(agents).toContain("Foreign default guidance");
		expect(agents).not.toMatch(
			/ghostbox:(?:start|end) (?:project|backlog|forbin|scribe)/,
		);
		expect(agents).not.toContain("old backlog guidance");
		expect(agents).not.toContain("old forbin guidance");
		expect(agents).not.toContain("old scribe guidance");
		expect(agents).not.toContain("old steward guidance");

		await ensureAgentGuidance(cwd, ["backlog", "forbin", "scribe"]);
		expect(await readFile(join(cwd, "AGENTS.md"), "utf8")).toBe(agents);
	});

	it("removes old Ghostbox CodeGraph AGENTS guidance", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await writeFile(
			join(cwd, "AGENTS.md"),
			[
				"# Existing",
				"<!-- ghostbox:start codegraph -->",
				'For code exploration, try `codegraph explore "..."` before grep/read.',
				"<!-- ghostbox:end codegraph -->",
				"after",
			].join("\n"),
			"utf8",
		);

		await ensureAgentGuidance(cwd, ["codegraph"]);

		await expect(readFile(join(cwd, "AGENTS.md"), "utf8")).resolves.toBe(
			"# Existing\nafter",
		);
	});

	it("retires the old steward operational block without creating scribe guidance", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await writeFile(
			join(cwd, "AGENTS.md"),
			[
				"# Existing",
				"<!-- ghostbox:start steward -->",
				"Use Scribe for repo documentation curation, project charter reviews, and grilling plans against Backlog docs and decisions.",
				"<!-- ghostbox:end steward -->",
			].join("\n"),
			"utf8",
		);

		await ensureAgentGuidance(cwd, ["scribe"]);

		const agents = await readFile(join(cwd, "AGENTS.md"), "utf8");
		expect(agents).not.toContain("ghostbox:start steward");
		expect(agents).not.toContain("project charter reviews");
		expect(agents).not.toContain("ghostbox:start scribe");
	});
});

describe("icculus templates", () => {
	it("keeps global-profile icculus templates managed", () => {
		expectManagedFrontmatter(icculusAgentTemplate(), "icculus");
		expectManagedFrontmatter(interrogateCommandTemplate(), "icculus");
	});

	it("removes managed stale icculus command shims", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const commandDir = join(cwd, ".opencode", "command");
		const managedShim = join(commandDir, "icculus.md");
		await mkdir(commandDir, { recursive: true });
		await writeFile(
			managedShim,
			"<!-- ghostbox:managed icculus -->\nstale",
			"utf8",
		);

		await migrateIcculusProject(cwd);

		await expect(readFile(managedShim, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("force retires changed managed current artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const agentPath = join(cwd, ".opencode", "agent", "icculus.md");
		await mkdir(dirname(agentPath), { recursive: true });
		await writeFile(
			agentPath,
			`${icculusAgentTemplate()}\nuser customization\n`,
			"utf8",
		);

		await migrateIcculusProject(cwd, true);

		await expect(readFile(agentPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves unmanaged stale icculus command shims", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const commandDir = join(cwd, ".opencode", "command");
		const unmanagedShim = join(commandDir, "icculus.md");
		await mkdir(commandDir, { recursive: true });
		await writeFile(unmanagedShim, "user command", "utf8");

		await migrateIcculusProject(cwd);

		await expect(readFile(unmanagedShim, "utf8")).resolves.toBe("user command");
	});

	it("does not overwrite unmanaged existing files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, "icculus.md");
		await writeFile(path, "user content", "utf8");

		await expect(
			writeManagedTemplateFile(
				path,
				icculusAgentTemplate(),
				"<!-- ghostbox:managed icculus -->",
			),
		).rejects.toThrow("Refusing to overwrite unmanaged file");
	});

	it("updates managed existing files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, "icculus.md");
		await writeFile(path, "<!-- ghostbox:managed icculus -->\nold", "utf8");

		await writeManagedTemplateFile(
			path,
			interrogateCommandTemplate(),
			"<!-- ghostbox:managed icculus -->",
		);

		await expect(readFile(path, "utf8")).resolves.toBe(
			interrogateCommandTemplate(),
		);
	});

	it("updates frontmatter-managed existing files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, "icculus.md");
		await writeFile(
			path,
			"---\nghostbox:\n  managed: icculus\n---\nold",
			"utf8",
		);

		await writeManagedTemplateFile(
			path,
			interrogateCommandTemplate(),
			"<!-- ghostbox:managed icculus -->",
		);

		await expect(readFile(path, "utf8")).resolves.toBe(
			interrogateCommandTemplate(),
		);
	});

	it("refreshes and retires exact legacy and frontmatter-managed files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const marker = "<!-- ghostbox:managed icculus -->";
		const managedFiles = [
			["legacy.md", `${marker}\nold`],
			["frontmatter.md", '---\nghostbox:\n  managed: "icculus"\n---\nold'],
			["legacy-crlf.md", `${marker}\r\nold`],
			[
				"frontmatter-crlf.md",
				'---\r\nghostbox:\r\n  managed: "icculus"\r\n---\r\nold',
			],
		] as const;

		for (const [filename, content] of managedFiles) {
			const path = join(cwd, filename);
			await writeFile(path, content, "utf8");
			await writeManagedTemplateFile(path, "refreshed", marker);
			await expect(readFile(path, "utf8")).resolves.toBe("refreshed");
			await writeFile(path, content, "utf8");
			await expect(removeManagedTemplate(path, marker)).resolves.toBe(true);
			await expect(readFile(path, "utf8")).rejects.toMatchObject({
				code: "ENOENT",
			});
		}
	});

	it("refuses false-positive managed ownership markers for writes and removal", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const marker = "<!-- ghostbox:managed icculus -->";
		const falsePositives = [
			["nested-frontmatter", "---\nother:\n  managed: icculus\n---\nuser"],
			[
				"nested-ghostbox-frontmatter",
				"---\nghostbox:\n  metadata:\n    managed: icculus\n---\nuser",
			],
			[
				"duplicate-direct-managed-frontmatter",
				"---\nghostbox:\n  managed: icculus\n  managed: scribe\n---\nuser",
			],
			[
				"mismatched-frontmatter-owner",
				"---\nghostbox:\n  managed: scribe\n---\nuser",
			],
			[
				"malformed-frontmatter-boundary",
				"---\nghostbox:\n  managed: icculus\n--- not a boundary\nuser",
			],
			["embedded-frontmatter", "user\n---\nghostbox:\n  managed: icculus\n---"],
			["prose-marker", `User documentation mentions ${marker}.`],
			["quoted-marker", `const marker = \"${marker}\";`],
			["code-example-marker", `\`\`\`html\n${marker}\n\`\`\``],
			["backtick-fence-with-tilde-line", `\`\`\`html\n~~~\n${marker}\n\`\`\``],
			["tilde-fence-with-backtick-line", `~~~html\n\`\`\`\n${marker}\n~~~`],
		] as const;

		for (const [name, content] of falsePositives) {
			const path = join(cwd, `${name}.md`);
			await writeFile(path, content, "utf8");
			await expect(
				writeManagedTemplateFile(path, "replacement", marker),
			).rejects.toThrow("Refusing to overwrite unmanaged file");
			await expect(readFile(path, "utf8")).resolves.toBe(content);
			await expect(removeManagedTemplate(path, marker)).resolves.toBe(false);
			await expect(readFile(path, "utf8")).resolves.toBe(content);
		}
	});

	it("keeps the icculus template structurally complete", () => {
		const template = icculusAgentTemplate();

		expectSections(template, [
			"Start and scope",
			"Backlog context lookup",
			"Plan",
			"Approval gate",
			"Git workflow",
			"Task quality bar",
			"When finished, report",
		]);
		expect(template).not.toContain(
			"CONTEXT, BACKLOG CONTEXT, GOAL, REQUEST, OUTPUT, and MUST NOT",
		);
		expect(template).not.toMatch(/\bCLEAR means\b|\bUNCLEAR means\b/);
		expect(template).toContain(
			"Parallelize read-only research only when at least two independent questions",
		);
		expect(template).toContain(
			"observable outcomes, not prescribed test counts or cases",
		);
		expect(template).toContain(
			"do not create test-only tasks without a distinct substantial testing outcome",
		);
		expect(countOccurrences(template, "advisory Draft Plan")).toBe(1);
		expectBodyLineBudget(template, 65);
	});

	it("keeps icculus model-neutral", () => {
		expect(icculusAgentTemplate()).toContain("mode: primary");
		expect(icculusAgentTemplate()).toContain("question: allow");
		expectAgentDefaults(icculusAgentTemplate(), {
			textVerbosity: "low",
		});
	});

	it("keeps icculus safety gates", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain("edit: deny");
		expect(template).toContain('external_directory:\n    "*": ask');
		expect(template).toContain('"*": deny');
		expect(template).toContain('"backlog task create *": allow');
		expect(template).toContain('"backlog task edit *": allow');
		expect(template).toContain('"git status": allow');
		expect(template).toContain('task:\n    "*": deny');
		expectSafeGitReadPermissions(template);
		expect(template).toContain("gb-scout: allow");
		expect(template).toContain("gb-librarian: allow");
		expect(template).toContain("gb-oracle: allow");
		expect(template).toContain("scribe: ask");
		expect(template).not.toContain("gb-builder: allow");
		expect(template).not.toContain("gb-tester: allow");
		expect(template).toContain("planning-only Backlog.md workflow agent");
		expect(template).toContain(
			"On a non-zero result, report its bounded action and stop",
		);
		expect(template).toContain(
			"Convert a plan into tasks only when the user explicitly asks",
		);
		expect(template).toContain(
			"Never assign an executor, change execution status, complete or archive tasks",
		);
		expect(template).toContain(
			"invoke Scribe only with explicit user approval",
		);
		expect(template).toContain("Icculus never stages, commits, or pushes");
		expect(template).toContain(
			"Backlog automatic commits are separate workflow records",
		);
		expect(template).toContain("backlog task complete <id>");
		expect(template).toContain("Archive is for obsolete unfinished work");
		expectBacklogContextLookup(template);
		expectBacklogCommandHygiene(template);
		const permissions = templateFrontmatter(template);
		for (const command of [
			"backlog task create Planned task",
			"backlog task edit TASK-1 --description Updated",
		]) {
			expect(resolveOpenCodeBashPermission(permissions, command)).toBe("allow");
		}
		for (const command of [
			"backlog task complete TASK-1",
			"backlog doc update doc-1 --content Updated",
			"git commit -m plan",
		]) {
			expect(resolveOpenCodeBashPermission(permissions, command)).toBe("deny");
		}
	});

	it("targets the interrogate command at icculus", () => {
		const command = interrogateCommandTemplate();

		expect(command).toContain("agent: icculus");
		expect(command).not.toContain("subtask:");
		expect(command).toContain("Request: $ARGUMENTS");
	});

	it("carries the interrogation workflow in the command body only", () => {
		const command = interrogateCommandTemplate();
		const agent = icculusAgentTemplate();

		expectSections(command, ["Interrogation workflow"]);
		expect(command).toContain("one conceptual question per turn");
		expect(command).toContain(
			"Never write task, doc, or decision changes silently during interrogation",
		);
		expect(command).not.toContain("Backlog instructions");
		expect(command).toContain("backlog <command> --help");
		expect(command).toContain(
			"recommend recording it through approval-gated Scribe",
		);
		expect(command).toContain("Invoke Scribe only with explicit user approval");
		expect(agent).not.toContain("\nInterrogation workflow:\n");
		expect(agent).toContain(
			"Reserve one-question-at-a-time interviewing for `/interrogate`",
		);
	});
});

describe("tools feature", () => {
	it("removes only enabled retired model-router tool permissions", () => {
		expect(
			removeRetiredModelRouterToolPermissions({
				agent: {
					"gb-scout": {
						tools: {
							gb_models_list: true,
							gb_model_set_session: true,
							gb_model_clear_session: true,
							question: true,
						},
					},
					custom: {
						tools: { gb_models_list: false, user_tool: true },
					},
				},
			}),
		).toEqual({
			agent: {
				"gb-scout": { tools: { question: true } },
				custom: { tools: { gb_models_list: false, user_tool: true } },
			},
		});
	});

	it("does not create repository config while retiring globally owned artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await installTools(cwd);

		await expect(
			readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "tools", "gb_loop_runtime.ts"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "plugin", "gb-model-router.ts"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "command", "gb-models.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("removes managed retired model-router artifacts idempotently", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const plugin = join(cwd, ".opencode", "plugin", "gb-model-router.ts");
		const command = join(cwd, ".opencode", "command", "gb-models.md");

		await mkdir(join(cwd, ".opencode", "plugin"), { recursive: true });
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(
			plugin,
			"<!-- ghostbox:managed model-router -->\nold",
			"utf8",
		);
		await writeFile(
			command,
			"---\nghostbox:\n  managed: tools\n---\nold",
			"utf8",
		);
		await installTools(cwd);
		await installTools(cwd);

		await expect(readFile(plugin, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(command, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves unmanaged retired model-router artifacts and reports the conflict", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const plugin = join(cwd, ".opencode", "plugin", "gb-model-router.ts");
		const command = join(cwd, ".opencode", "command", "gb-models.md");
		await mkdir(join(cwd, ".opencode", "plugin"), { recursive: true });
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(plugin, "export default async () => ({})", "utf8");
		await writeFile(command, "user command", "utf8");

		await expect(installTools(cwd)).rejects.toThrow(
			"Refusing to remove unmanaged retired model-router artifact",
		);
		await expect(readFile(plugin, "utf8")).resolves.toBe(
			"export default async () => ({})",
		);
		await expect(readFile(command, "utf8")).resolves.toBe("user command");
	});

	it("removes the exact repository Context7 and legacy browser MCP entries", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");

		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({
				$schema: "https://opencode.ai/config.json",
				mcp: {
					context7: CONTEXT7_MCP_ENTRY,
					playwright: {
						type: "local",
						command: ["npx", "-y", "@playwright/mcp@latest", "--isolated"],
						enabled: true,
					},
				},
			}),
			"utf8",
		);

		await migrateOpencodeToolsConfig(path);

		const content = await readFile(path, "utf8");
		const config = JSON.parse(content);
		expect(config.$schema).toBe("https://opencode.ai/config.json");
		expect(config.mcp).toBeUndefined();
		expect(config.agent).toBeUndefined();
		expect(standardAgentTaskPolicy()).toMatchObject({ scribe: "deny" });
		expect(standardAgentTaskPolicy()).not.toHaveProperty("gb-steward");
	});

	it("preserves unrelated opencode config", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({
				model: "custom/model",
				mcp: { codegraph: { enabled: true } },
			}),
			"utf8",
		);

		await migrateOpencodeToolsConfig(path);

		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.model).toBe("custom/model");
		expect(config.mcp.codegraph).toEqual({ enabled: true });
		expect(config.mcp).toEqual({ codegraph: { enabled: true } });
	});

	it("removes only the exact legacy Ghostbox Playwright MCP entry", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		const legacyPlaywright = {
			type: "local",
			command: ["npx", "-y", "@playwright/mcp@latest", "--isolated"],
			enabled: true,
		};
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({
				model: "custom/model",
				mcp: {
					playwright: legacyPlaywright,
					context7: CONTEXT7_MCP_ENTRY,
					unrelated: { enabled: false },
				},
			}),
			"utf8",
		);

		await migrateOpencodeToolsConfig(path);

		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.model).toBe("custom/model");
		expect(config.mcp).not.toHaveProperty("playwright");
		expect(config.mcp.unrelated).toEqual({ enabled: false });
		expect(config.mcp).not.toHaveProperty("context7");
	});

	it("preserves customized and differently named Playwright MCP entries", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		const customizedPlaywright = { command: ["custom-playwright"] };
		const differentlyNamedPlaywright = {
			type: "local",
			command: ["npx", "-y", "@playwright/mcp@latest", "--isolated"],
			enabled: true,
		};
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({
				mcp: {
					playwright: customizedPlaywright,
					"user-playwright": differentlyNamedPlaywright,
				},
			}),
			"utf8",
		);

		await migrateOpencodeToolsConfig(path);

		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.mcp.playwright).toEqual(customizedPlaywright);
		expect(config.mcp["user-playwright"]).toEqual(differentlyNamedPlaywright);
	});

	it("is idempotent after removing a legacy Playwright MCP entry", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({
				mcp: {
					playwright: {
						type: "local",
						command: ["npx", "-y", "@playwright/mcp@latest", "--isolated"],
						enabled: true,
					},
				},
			}),
			"utf8",
		);

		await migrateOpencodeToolsConfig(path);
		const once = await readFile(path, "utf8");
		await migrateOpencodeToolsConfig(path);
		await expect(readFile(path, "utf8")).resolves.toBe(once);
	});

	it("removes only a complete recognizable local standard-agent policy", () => {
		const config = removeStandardAgentTaskPolicy({
			agent: {
				build: {
					permission: {
						edit: "ask",
						task: { general: "ask", ...standardAgentTaskPolicy() },
					},
				},
				plan: { permission: { task: standardAgentTaskPolicy() } },
				custom: { model: "custom/model" },
			},
		});

		expect(config.agent).toMatchObject({
			build: {
				permission: {
					edit: "ask",
					task: { general: "ask" },
				},
			},
			custom: { model: "custom/model" },
		});
		expect(config.agent).not.toHaveProperty("plan");
	});

	it("preserves partial or conflicting standard-agent policy as ambiguous", () => {
		const input = {
			agent: {
				build: {
					permission: { task: { "gb-*": "ask", scribe: "deny" } },
				},
			},
		};
		expect(removeStandardAgentTaskPolicy(input)).toEqual(input);
	});

	it("preserves customized Playwright entries without treating them as conflicts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({ mcp: { playwright: { command: ["custom"] } } }),
			"utf8",
		);

		await migrateOpencodeToolsConfig(path);

		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.mcp.playwright).toEqual({ command: ["custom"] });
	});

	it("preserves customized Context7 MCP entries", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({ mcp: { context7: { command: ["custom"] } } }),
			"utf8",
		);

		await migrateOpencodeToolsConfig(path);
		expect(JSON.parse(await readFile(path, "utf8")).mcp.context7).toEqual({
			command: ["custom"],
		});
	});

	it("retains malformed MCP configuration refusal", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(path, JSON.stringify({ mcp: [] }), "utf8");

		await expect(migrateOpencodeToolsConfig(path)).rejects.toThrow(
			'expected "mcp" to be an object',
		);
	});

	it("fails clearly on invalid JSON", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(path, "{", "utf8");

		await expect(migrateOpencodeToolsConfig(path)).rejects.toThrow(
			"Could not parse",
		);
	});
});

// Single source of truth for every forbin-installed subagent template, so
// safety tests fail closed when a new subagent is added without coverage.
const FORBIN_SUBAGENT_TEMPLATES: ReadonlyArray<
	[name: string, template: () => string]
> = [
	["gb-reviewer", gbReviewerTemplate],
	["gb-scout", gbScoutTemplate],
	["gb-librarian", gbLibrarianTemplate],
	["gb-oracle", gbOracleTemplate],
	["gb-builder", gbBuilderTemplate],
	["gb-tester", gbTesterTemplate],
	["gb-committer", gbCommitterTemplate],
	["gb-commit-pusher", gbCommitPusherTemplate],
];

const TACTICAL_WORKER_NAMES: readonly string[] = [
	"gb-reviewer",
	"gb-scout",
	"gb-librarian",
	"gb-oracle",
	"gb-builder",
	"gb-tester",
];

const READ_ONLY_WORKER_NAMES: readonly string[] = [
	"gb-reviewer",
	"gb-scout",
	"gb-librarian",
	"gb-oracle",
];

const EDITING_WORKER_NAMES: readonly string[] = ["gb-builder", "gb-tester"];

// Subagents whose task permissions include explicit allow entries; every
// other subagent must deny all task spawning outright.
const TASK_ALLOWLISTED_SUBAGENTS: readonly string[] = [];

function subagentTemplates(names: readonly string[]): string[] {
	return FORBIN_SUBAGENT_TEMPLATES.filter(([name]) => names.includes(name)).map(
		([, template]) => template(),
	);
}

describe("frontend templates", () => {
	it("keeps global-profile frontend templates managed", () => {
		expectManagedFrontmatter(telaAgentTemplate(), "frontend");
		expectManagedFrontmatter(gbFrontendDesignSkillTemplate(), "frontend");
	});

	it("removes current and retired managed frontend artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const managedFiles: Array<[string, string]> = [
			[
				join(cwd, ".opencode", "agent", "designer.md"),
				"---\nghostbox:\n  managed: frontend\n---\nlegacy designer\n",
			],
			[join(cwd, ".opencode", "agent", "tela.md"), telaAgentTemplate()],
			[
				join(cwd, ".opencode", "skills", "gb-frontend-design", "SKILL.md"),
				gbFrontendDesignSkillTemplate(),
			],
		];
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await mkdir(join(cwd, ".opencode", "skills", "gb-frontend-design"), {
			recursive: true,
		});
		for (const [path, content] of managedFiles)
			await writeFile(path, content, "utf8");

		await migrateFrontendProject(cwd);

		for (const [path] of managedFiles)
			await expect(readFile(path, "utf8")).rejects.toMatchObject({
				code: "ENOENT",
			});
	});

	it("fails safely on a changed Ghostbox-managed current artifact", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const telaPath = join(cwd, ".opencode", "agent", "tela.md");
		const content = `${telaAgentTemplate()}\nuser customization\n`;
		await mkdir(dirname(telaPath), { recursive: true });
		await writeFile(telaPath, content, "utf8");

		await expect(migrateFrontendProject(cwd)).rejects.toThrow(
			"Refusing to remove changed Ghostbox-managed file",
		);
		await expect(readFile(telaPath, "utf8")).resolves.toBe(content);
	});

	it("preflights every current artifact before normal migration removes any", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const telaPath = join(cwd, ".opencode", "agent", "tela.md");
		const skillPath = join(
			cwd,
			".opencode",
			"skills",
			"gb-frontend-design",
			"SKILL.md",
		);
		await mkdir(dirname(telaPath), { recursive: true });
		await mkdir(dirname(skillPath), { recursive: true });
		await writeFile(telaPath, telaAgentTemplate(), "utf8");
		await writeFile(
			skillPath,
			`${gbFrontendDesignSkillTemplate()}\nuser customization\n`,
			"utf8",
		);

		await expect(migrateFrontendProject(cwd)).rejects.toThrow(
			"Refusing to remove changed Ghostbox-managed file",
		);
		await expect(readFile(telaPath, "utf8")).resolves.toBe(telaAgentTemplate());
		await expect(readFile(skillPath, "utf8")).resolves.toContain(
			"user customization",
		);
	});

	it("force preserves unmanaged and foreign-managed current artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const telaPath = join(cwd, ".opencode", "agent", "tela.md");
		const skillPath = join(
			cwd,
			".opencode",
			"skills",
			"gb-frontend-design",
			"SKILL.md",
		);
		await mkdir(dirname(telaPath), { recursive: true });
		await mkdir(dirname(skillPath), { recursive: true });
		await writeFile(telaPath, "user Tela", "utf8");
		await writeFile(
			skillPath,
			"---\nghostbox:\n  managed: another-tool\n---\nforeign skill\n",
			"utf8",
		);

		await migrateFrontendProject(cwd, true);

		await expect(readFile(telaPath, "utf8")).resolves.toBe("user Tela");
		await expect(readFile(skillPath, "utf8")).resolves.toContain(
			"managed: another-tool",
		);
	});

	it("preserves an unmanaged designer agent during migration", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const designerPath = join(cwd, ".opencode", "agent", "designer.md");
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await writeFile(designerPath, "user designer", "utf8");

		await migrateFrontendProject(cwd);

		await expect(readFile(designerPath, "utf8")).resolves.toBe("user designer");
	});

	it("preserves an unmanaged Tela override", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const telaPath = join(cwd, ".opencode", "agent", "tela.md");
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await writeFile(telaPath, "user Tela", "utf8");

		await migrateFrontendProject(cwd);
		await expect(readFile(telaPath, "utf8")).resolves.toBe("user Tela");
	});

	it("preserves a foreign-managed Tela override", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const telaPath = join(cwd, ".opencode", "agent", "tela.md");
		const content =
			"---\nghostbox:\n  managed: another-tool\n---\nforeign Tela\n";
		await mkdir(dirname(telaPath), { recursive: true });
		await writeFile(telaPath, content, "utf8");

		await migrateFrontendProject(cwd);

		await expect(readFile(telaPath, "utf8")).resolves.toBe(content);
	});

	it("preserves an unmanaged frontend design skill", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode", "skills", "gb-frontend-design"), {
			recursive: true,
		});
		await writeFile(
			join(cwd, ".opencode", "skills", "gb-frontend-design", "SKILL.md"),
			"user skill",
			"utf8",
		);

		await migrateFrontendProject(cwd);
		await expect(
			readFile(
				join(cwd, ".opencode", "skills", "gb-frontend-design", "SKILL.md"),
				"utf8",
			),
		).resolves.toBe("user skill");
	});

	it("defines Tela identity, model neutrality, permissions, and browser boundary", () => {
		const agent = telaAgentTemplate();
		const skill = gbFrontendDesignSkillTemplate();

		expectAgentDefaults(agent, {
			textVerbosity: "low",
		});
		expect(skill).not.toMatch(/\nmodel: /);
		expect(agent).toContain("mode: primary");
		expect(agent).toContain(
			"You are Tela, Ghostbox's product design and frontend craft agent",
		);
		expect(agent).toContain("Load the `gb-frontend-design` skill");
		expect(agent).toContain("Load `gb-ui-check` only for explicitly requested");
		expect(agent).toContain("Ask before launching dev servers");
		expect(agent).toContain("gb model set tela <provider/model>");
		expect(agent).toContain('task:\n    "*": deny\n    scribe: allow');
		expectSafeGitReadPermissions(agent);
		expect(agent).not.toContain("gb-librarian:");
		expect(agent).not.toMatch(/\nmodel: /);
		expect(skill).toContain(
			"Pair it with `gb-ui-check` only for explicitly requested or required browser work",
		);
		expect(skill).toContain("Ask before launching dev servers");
		expect(skill).toContain("gb model set tela <provider/model>");
	});

	it("uses approved style-guide direction without reopening bounded work", () => {
		const agent = telaAgentTemplate();

		expect(agent).toContain(
			'backlog search "Project UI Style Guide" --type document --plain',
		);
		expect(agent).toContain(
			"Follow approved guidance without repeatedly reopening settled choices",
		);
		expect(agent).toContain("Identify missing top-level direction");
		expect(agent).toContain(
			"Skip this exercise for bounded work under an established guide",
		);
	});

	it("requires comparable style tiles and approval for unresolved direction", () => {
		const agent = telaAgentTemplate();
		const skill = gbFrontendDesignSkillTemplate();

		expect(agent).toContain(
			"new product, major redesign, or unresolved project direction",
		);
		expect(agent).toContain("two or three coherent style tiles");
		expect(agent).toContain("using comparable content");
		expect(agent).toContain("obtain explicit user approval");
		expect(skill).toContain("same representative content and state");
		expect(skill).toContain("For bounded work under established guidance");
	});

	it("defines optional direction lenses and purpose-led craft doctrine", () => {
		const skill = gbFrontendDesignSkillTemplate();

		for (const lens of [
			"Precise Product Minimalism",
			"Premium Dimensional",
			"Warm Editorial",
			"Expressive Tech",
		]) {
			expect(skill).toContain(lens);
		}
		expect(skill).toContain("is the default recommendation");
		expect(skill).toContain(
			"optional starting vocabularies, not fixed themes, palettes, component kits, or restrictions",
		);
		expect(skill).toContain("Blend lenses");
		expect(skill).toContain("purposeful visual devices");
		expect(skill).toContain(
			"Gradients, rounded surfaces, cards, borders, depth, animation",
		);
		expect(skill).toContain("useful information density");
		expect(skill).toContain("intentional recomposition");
		expect(skill).toContain("accessibility as design quality");
		expect(skill).toContain("project-specific distinctiveness");
	});

	it("governs revisions, Scribe handoff, and unavailable persistence", () => {
		const agent = telaAgentTemplate();
		const skill = gbFrontendDesignSkillTemplate();

		expect(agent).toContain("use creative latitude");
		expect(agent).toContain(
			"request explicit user approval before a project-wide direction change",
		);
		expect(agent).toContain(
			"`extension`, `project-wide revision`, or `local exception`",
		);
		expect(agent).toContain("Delegate to Scribe only for approved direction");
		expect(agent).toContain(
			"Task-local choices and incidental deviations stay in code and the task",
		);
		expect(agent).toContain("do not edit Backlog Markdown directly");
		expect(agent).toContain(
			"If Backlog or Scribe support is unavailable, continue the design task safely",
		);
		expect(agent).toContain("durable persistence is unavailable");
		expect(agent).toContain("structured style-guide handoff");
		for (const field of [
			"Decision",
			"rationale",
			"status",
			"affected screens or components",
			"implementation source references",
			"superseded guidance",
			"remaining questions",
		]) {
			expect(agent).toContain(field);
		}
		expect(skill).toContain("Persist only approved, reusable direction");
	});
});

describe("forbin templates", () => {
	it("keeps retained workflow artifacts managed", () => {
		for (const template of [
			forbinAgentTemplate(),
			gbReviewerTemplate(),
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbBuilderTemplate(),
			gbTesterTemplate(),
			gbCommitterTemplate(),
			gbCommitPusherTemplate(),
			curateTestsCommandTemplate(),
			commitCommandTemplate(),
			commitPushCommandTemplate(),
			gbUiCheckSkillTemplate(),
		]) {
			expectManagedFrontmatter(template, "forbin");
		}
	});

	it("keeps read-only specialists bounded and actionable", () => {
		for (const template of subagentTemplates(READ_ONLY_WORKER_NAMES)) {
			const frontmatter = templateFrontmatter(template);
			expect(frontmatter).toContain("edit: deny");
			expect(frontmatter).toContain('task:\n    "*": deny');
			for (const command of [
				"pwd",
				"git status --short --branch",
				'backlog search "topic" --plain',
			]) {
				expect(resolveOpenCodeBashPermission(frontmatter, command)).toBe(
					"allow",
				);
			}
			for (const command of [
				"pnpm test",
				"git add -- file.ts",
				"backlog task edit task-1 --status Done",
			]) {
				expect(resolveOpenCodeBashPermission(frontmatter, command)).toBe(
					"deny",
				);
			}
		}

		const reviewer = gbReviewerTemplate();
		expect(reviewer).toContain("authority conformance");
		expect(reviewer).toContain("type safety and source-of-truth integrity");
		expect(reviewer).toContain("overengineering or simplification");
		expect(reviewer).toContain("validation at actual untrusted boundaries");
		expect(reviewer).toContain("needless helpers, wrappers, factories");
		expect(reviewer).toContain("`must-fix` for acceptance");
		expect(reviewer).toContain(
			"Return `changes-requested` only for a `must-fix`",
		);
		expect(reviewer).toContain(
			"`needs-more-evidence` only when missing evidence prevents judgment",
		);
		expect(gbLibrarianTemplate()).toContain(
			"exact source URL or local path and section",
		);
		expect(gbLibrarianTemplate()).toContain(
			"distinguish documented facts from inference",
		);
		expect(harpuaAgentTemplate()).toContain(
			"only when that specialty materially reduces uncertainty",
		);
		expect(scribeAgentTemplate()).toContain(
			"delegating bounded local exploration to `gb-scout`",
		);
	});

	it("routes one task, bounded direct work, and multi-task requests", () => {
		const agent = forbinAgentTemplate();
		expect(agent).toContain("Execute one explicitly assigned existing task");
		expect(agent).toContain("without one unambiguous ID");
		expect(agent).toContain(
			"Route multiple tasks or loop-style work to Harpua",
		);
		expect(agent).toContain("Outside-task work is exceptional");
		expect(agent).toContain(
			"normally an adjacent issue surfaced during task execution",
		);
		expect(agent).toContain("rarely an unmistakably trivial unrelated request");
		expect(agent).toContain("explicit approval at a safe boundary");
		expect(agent).toContain("required for acceptance, stop and ask the owner");
		expect(agent).not.toMatch(
			/production-v2|gb_loop_runtime|gb-task-runner|gb-split-reviser|gb-loop|loop permission/,
		);
	});

	it("keeps Forbin sequential and lean", () => {
		const agent = forbinAgentTemplate();
		const body = templateBody(agent);
		let previous = -1;
		for (const section of [
			"Start and route",
			"Activate the task",
			"Plan and delegate",
			"Implement and integrate",
			"Verify and review",
			"Finalize",
			"Git requests",
		]) {
			const index = body.indexOf(`\n${section}:\n`);
			expect(index).toBeGreaterThan(previous);
			previous = index;
		}
		expectAgentDefaults(agent, { textVerbosity: "low" });
		expectBodyLineBudget(agent, 60);
		expect(body).not.toContain("Execute directly by default");
		expect(body).not.toContain("about five files or two subsystems");
		expect(body).not.toContain(
			"CONTEXT, BACKLOG CONTEXT, GOAL, REQUEST, OUTPUT, and MUST NOT",
		);
		expect(body).not.toMatch(/`light`|`ready`|`needs-split`/);
		expect(body).not.toContain("Communication:");
	});

	it("assigns enough steps to read-only specialist workflows", () => {
		for (const [name, template, steps] of [
			["gb-reviewer", gbReviewerTemplate, 48],
			["gb-scout", gbScoutTemplate, 48],
			["gb-librarian", gbLibrarianTemplate, 32],
			["gb-oracle", gbOracleTemplate, 32],
		] as const) {
			expect([name, template().includes(`steps: ${steps}`)]).toEqual([
				name,
				true,
			]);
		}
	});

	it("delegates substantive edits and constrains solution and test volume", () => {
		const agent = forbinAgentTemplate();
		const builder = gbBuilderTemplate();
		const tester = gbTesterTemplate();
		const curate = curateTestsCommandTemplate();

		expect(agent).toContain(
			"Delegate non-trivial code modifications to `gb-builder`",
		);
		expect(agent).toContain(
			"Forbin edits directly only for trivial localized changes",
		);
		expect(agent).toContain(
			"prefer fewer lines when equally clear and correct",
		);
		expect(agent).toContain("at least two meaningful slices");
		expect(agent).toContain("dispatch the builders together");
		expect(agent).toContain("Serialize shared files, tests, public contracts");
		expect(agent).toContain("an unassigned or shared path must stop");
		expect(agent).toContain(TEST_WORK_OWNERSHIP_GUIDANCE);
		expect(agent).toContain(
			"Assign routine regression tests with the production slice to `gb-builder`",
		);
		expect(agent).toContain(
			"Use `gb-tester` as the sole owner of a test surface",
		);
		expect(agent).toContain(
			"Do not invoke `gb-tester` after implementation for routine verification or an open-ended coverage search",
		);
		expect(agent).toContain(
			"resume the responsible `gb-builder` or `gb-tester` session using its returned `task_id`",
		);
		expect(agent).toContain("Start with one reviewer across all vectors");
		expect(agent).toContain("parallel vector-specific reviewers only");
		expect(agent).toContain("accepted fixes, justified rejections");
		expect(agent).toContain("obtain fresh review after any implementation");
		expect(builder).toContain(
			"inspect assigned files and their relevant existing diff",
		);
		expect(builder).toContain(
			"Preserve unrelated changes and hunks even inside owned files",
		);
		expect(builder).toContain(
			"In a resumed session, treat concrete feedback as continuation",
		);
		expect(builder).toContain(
			"Implement explicitly assigned routine regression tests with the production change",
		);
		expect(builder).toContain("Review the final diff before returning");
		expect(tester).toContain(
			"inspect assigned tests and fixtures, their relevant existing diff",
		);
		expect(tester).toContain("Do not edit production code to make a test pass");
		expect(tester).toContain(
			"work only toward the caller's concrete test objective and named test surface",
		);
		expect(tester).toContain(
			"Do not perform an open-ended second-pass coverage search after implementation",
		);
		expect(tester).toContain(
			"In a resumed session, treat concrete feedback as continuation",
		);
		expect(tester).toContain("invocation authorizes assessment only");
		expect(tester).toContain("one exact bounded batch");
		expect(tester).toContain(
			"uncertain or destructive findings cannot ride on blanket approval",
		);
		expect(tester).toContain("Review the final diff before returning");
		expect(curate).toContain("agent: gb-tester");
		expect(curate).toContain("subtask: true");
		expect(curate).toContain(
			"Invocation authorizes assessment only, not edits",
		);
		for (const template of [
			agent,
			harpuaAgentTemplate(),
			telaAgentTemplate(),
			gbReviewerTemplate(),
			builder,
			tester,
		]) {
			expect(template).toContain(TEST_SCOPE_CALIBRATION_GUIDANCE);
		}
		expect(TEST_SCOPE_CALIBRATION_GUIDANCE).toContain(
			"require every added or changed case to protect a distinct plausible regression",
		);
		expect(TEST_SCOPE_CALIBRATION_GUIDANCE).toContain(
			"fewest cases for distinct risks",
		);
		expect(TEST_SCOPE_CALIBRATION_GUIDANCE).toContain(
			"reject or consolidate cases that mirror implementation branches",
		);
		expect(TEST_SCOPE_CALIBRATION_GUIDANCE).toContain(
			"`No test change` is a valid outcome with a reason",
		);
		expect(TEST_SCOPE_CALIBRATION_GUIDANCE).toContain(
			"safety-critical behavior still needs direct coverage",
		);
	});

	it("gives Harpua a preflighted sequential control loop", () => {
		const agent = harpuaAgentTemplate();
		const body = templateBody(agent);
		const frontmatter = templateFrontmatter(agent);
		expectManagedFrontmatter(agent, "forbin");
		expect(frontmatter).toContain("edit: deny");
		expect(frontmatter).toContain("todowrite: allow");
		expect(agent).toContain(
			"Before checklist or Backlog mutation, read every supplied task",
		);
		expect(agent).toContain("dependencies are satisfied or ordered earlier");
		expect(agent).toContain("one item per task in exact order");
		expect(agent).toContain("only the first remaining item `in_progress`");
		expect(agent).toContain("Keep task order serial");
		expect(agent).toContain(
			"Backlog owns durable scope and workflow records, and Git owns repository state and commits",
		);
		let previous = -1;
		for (const section of [
			"Start and preflight",
			"Continuation and recovery",
			"Ordered workflow receipt",
			"Execute the active task",
			"Recovery checkpoints",
			"Review, commit, and finalize",
		]) {
			const index = body.indexOf(`\n${section}:\n`);
			expect(index).toBeGreaterThan(previous);
			previous = index;
		}
		expectBodyLineBudget(agent, 60);
		expect(agent).toContain(
			"Delegate substantive production changes and remediation to `gb-builder`",
		);
		expect(agent).toContain(TEST_WORK_OWNERSHIP_GUIDANCE);
		expect(agent).toContain(
			"Within the active task, dispatch proven-independent builders together",
		);
		expect(agent).toContain("an unassigned or shared path to stop");
		expect(agent).toContain(
			"resume the responsible `gb-builder` or `gb-tester` session using its returned `task_id`",
		);
		expect(agent).toContain(
			"delegates source-level integration edits to one bounded builder",
		);
		expect(agent).toContain(
			"independently run acceptance-critical and integrated checks",
		);
		expect(agent).toContain("fresh independent `gb-reviewer` review");
		expect(agent).toContain("one fresh independent `gb-reviewer`");
		expect(agent).toContain("parallel vector-specific reviewers only");
		expect(agent).toContain("accepted fixes, justified rejections");
		expect(agent).toContain("obtain fresh review whenever implementation");
		expect(agent).toContain("When implementation changes exist");
		expect(agent).toContain("one bounded no-push commit to `gb-committer`");
		expect(agent).toContain("Harpua never stages, commits, or pushes directly");
		expect(body).not.toContain(
			"CONTEXT, BACKLOG CONTEXT, GOAL, REQUEST, OUTPUT, MUST NOT",
		);
		expect(body).not.toContain("rerun every named check yourself");
		const executionPermissions = frontmatter.indexOf('"git status *": allow');
		for (const command of [
			'"git add": deny',
			'"git stage": deny',
			'"git commit": deny',
			'"git push": deny',
		]) {
			expect(frontmatter.indexOf(command)).toBeGreaterThan(
				executionPermissions,
			);
		}
		expect(frontmatter).not.toContain("gb-commit-pusher: allow");
		expect(frontmatter).not.toContain('"gb loop');
		expect(
			resolveOpenCodeBashPermission(
				frontmatter,
				"backlog task edit TASK-1 --status Done",
			),
		).toBe("allow");
		expect(
			resolveOpenCodeBashPermission(
				frontmatter,
				"backlog task complete TASK-1",
			),
		).toBe("allow");
		expect(
			resolveOpenCodeBashPermission(frontmatter, "backlog task create Extra"),
		).toBe("deny");
		expect(harpuaCommandTemplate()).toContain("agent: harpua");
	});

	it("gates durable and direct document writes after task work", () => {
		const forbin = forbinAgentTemplate();
		expect(forbin).toContain("Durable documentation defaults to no write");
		expect(forbin).toContain("invoke Scribe at most once only when");
		expect(forbin).toContain(
			"Outside-task work never mutates or completes a task",
		);
		expect(forbin).toContain("does not invoke Scribe");
		expect(forbin).toContain(
			"the only Backlog document Forbin may create or update directly",
		);
		expect(forbin).toContain("route every other durable write through Scribe");

		const harpua = harpuaAgentTemplate();
		expect(harpua).toContain("Durable documentation defaults to no write");
		expect(harpua).toContain("invoke Scribe at most once only when");
		expect(harpua).toContain(
			"never promote task narration, checkpoints, test results, review logs, or summaries",
		);

		for (const agent of [forbin, harpua]) {
			expect(agent).toContain("backlog task complete <id>");
			expect(templateFrontmatter(agent)).toContain(
				'"backlog task complete *": allow',
			);
		}
	});

	it("gives Harpua recovery-focused checkpoints and one workflow receipt", () => {
		const agent = harpuaAgentTemplate();
		expect(agent).toContain("Recovery checkpoints:");
		expect(agent).toContain("--append-notes <checkpoint> --plain");
		expect(agent).toContain("Preserve existing notes");
		expect(agent).toContain("`WORKFLOW POSITION`");
		expect(agent).toContain("`RECEIPT TASK`");
		expect(agent).toContain("after a verified worker wave when work remains");
		expect(agent).toContain(
			"Include surprises or review detail only when relevant",
		);
		expect(agent).toContain("never checkpoint per tool call");
		expect(agent).toContain(
			"reconcile the claim with child provenance, command exits",
		);
		expect(agent).toContain(
			"current Git branch, status, diff, and relevant commits",
		);
		expect(agent).toContain("Backlog automatic commit");
		expect(agent).not.toContain("after every meaningful boundary");
		expect(agent).not.toContain("exactly these headings in this order");
		expect(agent).toContain("WORKFLOW RECEIPT");
		for (const field of [
			"ORDERED TASKS",
			"BRANCH",
			"PUSH",
			"REVIEW",
			"COMMIT",
		]) {
			expect(agent).toContain(`\`${field}\``);
		}
		expect(agent).toContain("first task's existing implementation notes");
		expect(agent).toContain("Preserve it unchanged");
		expect(agent).toContain("not a state machine");
	});

	it("gives Harpua bounded same-session and replacement-session continuation", () => {
		const agent = harpuaAgentTemplate();
		expect(agent).toContain(
			"plain current-user `continue` authorizes only the already approved workflow",
		);
		expect(agent).toContain("In the same OpenCode session");
		expect(agent).toContain(
			"reconcile the current checklist with the active task",
		);
		expect(agent).toContain("In a replacement session");
		expect(agent).toContain("unique Harpua-assigned In Progress task");
		expect(agent).toContain("unique current-branch receipt");
		expect(agent).toContain(
			"Rebuild the exact remaining checklist in receipt order",
		);
		expect(agent).toContain(
			"Stop before mutation for one precise owner decision",
		);
		expect(agent).toContain("cannot be reconciled uniquely");
		expect(agent).toContain("implementation changes invalidate prior review");
	});

	it("keeps Harpua continuation free of retired runtime machinery", () => {
		const agent = harpuaAgentTemplate();
		expect(agent).toContain("Never read or write `.gb/loop` state");
		expect(agent).toContain("invoke a `gb loop` transition");
		expect(agent).toContain("introduce `/loop-resume`");
		expect(agent).toContain("hidden resumer");
		expect(agent).toContain("driver-handoff machinery");
		expect(agent).toContain("Never reset history");
		expect(agent).toContain("repeat a recorded dead end without new evidence");
		expect(agent).toContain("continuation never extends it");
	});

	it("documents Harpua continuation without reviving loop state", async () => {
		for (const path of ["README.md", "AGENTS.md"]) {
			const content = await readFile(join(process.cwd(), path), "utf8");
			expect(content).toContain("plain current-user `continue`");
			expect(content).toMatch(/replacement.session/i);
			expect(content).toContain("receipt");
			expect(content).toContain("before mutation");
			expect(content).toMatch(/retired (?:custom )?loop runtime/);
		}
	});

	it("separates committer and commit-pusher authorization routes", () => {
		const committer = gbCommitterTemplate();
		const committerPermissions = templateFrontmatter(committer);
		expect(committer).toContain("explicit /commit invocation");
		expect(committer).toContain("bounded Harpua per-task handoff");
		expect(committer).toContain("task identity and intended paths");
		expect(committer).toContain("Never push");
		for (const command of [
			"git status --short --branch",
			"git diff",
			"git log --oneline -10",
			"git add -- file.ts",
			"git diff --cached",
			"git commit -m test",
			"git show --stat --oneline HEAD",
			"git branch -vv --show-current",
		]) {
			expect([
				command,
				resolveOpenCodeBashPermission(committerPermissions, command),
			]).toEqual([command, "allow"]);
		}
		for (const command of [
			"git add",
			"git commit",
			"git branch -D old",
			"git fetch",
			"git diff --output=patch",
			"git push",
		]) {
			expect([
				command,
				resolveOpenCodeBashPermission(committerPermissions, command),
			]).toEqual([command, "deny"]);
		}
		expect(
			resolveOpenCodeBashPermission(committerPermissions, "git commit --amend"),
		).toBe("ask");

		const commitPusher = gbCommitPusherTemplate();
		const pusherPermissions = templateFrontmatter(commitPusher);
		expect(commitPusher).toContain("explicit /commit-push invocation");
		expect(commitPusher).toContain(
			"A Harpua handoff never authorizes this agent",
		);
		expect(commitPusher).not.toContain("bounded Harpua per-task handoff");
		for (const command of [
			"git status --short --branch",
			"git diff",
			"git log --oneline -10",
			"git add -- file.ts",
			"git diff --cached",
			"git commit -m test",
			"git show --stat --oneline HEAD",
			"git push",
		]) {
			expect([
				command,
				resolveOpenCodeBashPermission(pusherPermissions, command),
			]).toEqual([command, "allow"]);
		}
		for (const command of [
			"git branch -D old",
			"git fetch",
			"git push origin main",
		]) {
			expect([
				command,
				resolveOpenCodeBashPermission(pusherPermissions, command),
			]).toEqual([command, "deny"]);
		}
		expect(
			resolveOpenCodeBashPermission(pusherPermissions, "git push --force"),
		).toBe("ask");
	});

	it("keeps paired-promotion documentation safe", async () => {
		for (const path of ["README.md", "AGENTS.md"]) {
			const content = await readFile(join(process.cwd(), path), "utf8");
			expect(content).not.toContain("pnpm dev --");
			expect(content).toContain(
				"GHOSTBOX_RETIRE_LOOP_STATE=abandon pnpm local:install",
			);
			expect(content).toContain(
				"GHOSTBOX_RETIRE_LOOP_STATE=reconstruct pnpm local:install",
			);
		}
	});

	it("routes Icculus output to Forbin for one task and Harpua for ordered multi-task work", () => {
		const agent = icculusAgentTemplate();
		expect(agent).toContain(
			"implementation happens through Forbin for one task",
		);
		expect(agent).toContain(
			"Harpua or `/harpua` for an exact ordered multi-task request",
		);
	});

	it("permits direct Backlog help and document search without opening mutations", () => {
		const permissions = templateFrontmatter(forbinAgentTemplate());
		for (const command of [
			"backlog --help",
			"backlog task --help",
			"backlog document --help",
			"backlog help document",
			'backlog doc search "permission flow" --plain',
		]) {
			expect(resolveOpenCodeBashPermission(permissions, command)).toBe("allow");
		}
		expect(resolveOpenCodeBashPermission(permissions, "backlog cleanup")).toBe(
			"deny",
		);
		expect(
			resolveOpenCodeBashPermission(
				permissions,
				"backlog document --help && backlog cleanup",
			),
		).toBe("deny");
	});

	it("retains focused workers without task-spawning authority", () => {
		for (const [, template] of FORBIN_SUBAGENT_TEMPLATES) {
			const frontmatter = templateFrontmatter(template());
			expect(frontmatter).toContain('task:\n    "*": deny');
		}
		expect(forbinAgentTemplate()).toContain("gb-builder: allow");
		expect(forbinAgentTemplate()).toContain("gb-tester: allow");
	});

	it("keeps commit commands delegated and self-contained", () => {
		const commit = commitCommandTemplate();
		const commitPush = commitPushCommandTemplate();
		for (const command of [commit, commitPush]) {
			expect(templateFrontmatter(command)).toContain("subtask: true");
		}
		expect(commit).toContain(
			"Authorization: explicit current-user `/commit` invocation.",
		);
		expect(commit).not.toContain("current-user `/commit-push` invocation");
		expect(commitPush).toContain(
			"Authorization: explicit current-user `/commit-push` invocation.",
		);
		expect(gbCommitterTemplate()).toContain(
			"Return only the requested git report",
		);
		for (const agent of [gbCommitterTemplate(), gbCommitPusherTemplate()]) {
			expect(agent).toContain("git status --short --branch");
			expect(agent).toContain("one command per shell call");
			expect(agent).toContain("must not request permission");
			expect(agent).toContain("`git add -- <paths...>`");
			expect(agent).toContain("`git diff --cached`");
			expect(agent).toContain("inseparable unrelated hunks");
			expect(agent).toContain("Do not run verification or bypass hooks");
			expect(agent).toContain("If a commit hook fails");
			expect(agent).toContain("`git show --stat --oneline HEAD`");
		}
		expect(gbCommitPusherTemplate()).toContain("configured upstream");
		expect(gbCommitPusherTemplate()).toContain(
			"the user must configure it and stop",
		);
		expect(gbCommitPusherTemplate()).toContain("never select or set one");
		expect(gbCommitPusherTemplate()).toContain(
			"run exactly `git push` with no arguments",
		);
	});

	it("keeps direct UI checks explicitly opt-in", () => {
		const skill = gbUiCheckSkillTemplate();
		expect(skill).toContain("explicit current-user request");
		expect(skill).toContain("Never infer opt-in");
		expect(skill).toContain("verified cleanup");
	});

	it("retires only managed local execution artifacts and preserves loop state and ignore rules", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const retained = join(cwd, ".opencode", "agent", "forbin.md");
		const retired = join(cwd, ".opencode", "command", "loop.md");
		await mkdir(dirname(retained), { recursive: true });
		await mkdir(dirname(retired), { recursive: true });
		await writeFile(retained, forbinAgentTemplate(), "utf8");
		await writeFile(
			retired,
			"---\nghostbox:\n  managed: forbin\n---\nretired\n",
			"utf8",
		);
		await writeFile(
			join(cwd, ".gitignore"),
			"node_modules/\n.gb/forbin/\n.gb/loop/\nuser-owned/\n",
			"utf8",
		);
		const statePath = join(cwd, ".gb", "loop", "state.json");
		await mkdir(dirname(statePath), { recursive: true });
		await writeFile(statePath, "legacy state", "utf8");

		await migrateForbinProject(cwd);

		await expect(readFile(retained, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(retired, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(join(cwd, ".gitignore"), "utf8")).resolves.toBe(
			"node_modules/\n.gb/loop/\nuser-owned/\n",
		);
		await expect(readFile(statePath, "utf8")).resolves.toBe("legacy state");
	});

	it("preserves an existing .gb/loop ignore rule without adding one", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const gitignore = join(cwd, ".gitignore");
		await writeFile(
			gitignore,
			"node_modules/\n.gb/loop/\nuser-owned/\n",
			"utf8",
		);

		await migrateForbinProject(cwd);

		await expect(readFile(gitignore, "utf8")).resolves.toBe(
			"node_modules/\n.gb/loop/\nuser-owned/\n",
		);
	});

	it("does not create a .gitignore solely for the retired loop runtime", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await migrateForbinProject(cwd);

		await expect(
			readFile(join(cwd, ".gitignore"), "utf8"),
		).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("reclaims empty retired skill directories but keeps non-empty ones", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const emptyDir = join(cwd, ".opencode", "skills", "gb-forbin-loop");
		const retiredSkill = join(
			cwd,
			".opencode",
			"skills",
			"gb-forbin-remediation",
			"SKILL.md",
		);
		const retiredParallel = join(
			cwd,
			".opencode",
			"skills",
			"gb-parallel-waves",
			"SKILL.md",
		);
		const keptFile = join(
			cwd,
			".opencode",
			"skills",
			"gb-ui-debug",
			"user-note.md",
		);
		await mkdir(emptyDir, { recursive: true });
		await mkdir(dirname(retiredSkill), { recursive: true });
		await mkdir(dirname(retiredParallel), { recursive: true });
		await mkdir(dirname(keptFile), { recursive: true });
		await writeFile(
			retiredSkill,
			"---\nghostbox:\n  managed: forbin\n---\nretired\n",
			"utf8",
		);
		await writeFile(
			retiredParallel,
			"---\nghostbox:\n  managed: forbin\n---\nretired\n",
			"utf8",
		);
		await writeFile(keptFile, "user note\n", "utf8");

		await migrateForbinProject(cwd);

		await expect(readFile(retiredSkill, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(retiredParallel, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(stat(emptyDir)).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			stat(join(cwd, ".opencode", "skills", "gb-forbin-remediation")),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			stat(join(cwd, ".opencode", "skills", "gb-parallel-waves")),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(readFile(keptFile, "utf8")).resolves.toBe("user note\n");
	});

	it("preserves unmanaged files at retired local paths", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const paths = [
			join(cwd, ".opencode", "command", "loop.md"),
			join(cwd, ".opencode", "skills", "gb-parallel-waves", "SKILL.md"),
		];
		for (const path of paths) {
			await mkdir(dirname(path), { recursive: true });
			await writeFile(path, "user content\n", "utf8");
		}

		await migrateForbinProject(cwd);

		for (const path of paths) {
			await expect(readFile(path, "utf8")).resolves.toBe("user content\n");
		}
	});
});

describe("scribe templates", () => {
	it("retires managed repository copies of Scribe and map-repo", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const agentPath = join(cwd, ".opencode", "agent", "scribe.md");
		const commandPath = join(cwd, ".opencode", "command", "map-repo.md");
		await mkdir(dirname(agentPath), { recursive: true });
		await mkdir(dirname(commandPath), { recursive: true });
		await writeFile(agentPath, scribeAgentTemplate(), "utf8");
		await writeFile(commandPath, mapRepoCommandTemplate(), "utf8");

		await migrateScribeProject(cwd);

		await expect(readFile(agentPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(commandPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		const template = scribeAgentTemplate();
		const installedPermissions = templateFrontmatter(template);
		for (const command of [
			"backlog doc create Guide --type guide",
			"backlog doc update doc-1 --content update",
			"backlog doc update doc-1 --content $'Use \\x60runtime.R\\x60.'",
			"backlog decision create Choice --status proposed",
			"backlog decision update dec-1 --status accepted",
		]) {
			expect(resolveOpenCodeBashPermission(installedPermissions, command)).toBe(
				"allow",
			);
		}
		expect(template).toContain("restarting OpenCode");
		expect(template).toContain("encode each backtick as `\\x60`");
		await expect(
			readFile(join(cwd, ".opencode", "agent", "gb-init.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "command", "init-gb.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "command", "init.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "command", "project-charter.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		expectManagedFrontmatter(scribeAgentTemplate(), "scribe");
		expectManagedFrontmatter(mapRepoCommandTemplate(), "scribe");
		await expect(stat(join(cwd, ".backlog"))).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("force retires changed managed current artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const agentPath = join(cwd, ".opencode", "agent", "scribe.md");
		await mkdir(dirname(agentPath), { recursive: true });
		await writeFile(
			agentPath,
			`${scribeAgentTemplate()}\nuser customization\n`,
			"utf8",
		);

		await migrateScribeProject(cwd, true);

		await expect(readFile(agentPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("removes a managed retired init-gb command during migration", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const initGbPath = join(cwd, ".opencode", "command", "init-gb.md");
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(
			initGbPath,
			"<!-- ghostbox:managed scribe -->\nretired init-gb",
			"utf8",
		);

		await migrateScribeProject(cwd);

		await expect(readFile(initGbPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves an unmanaged retired init-gb command during migration", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const initGbPath = join(cwd, ".opencode", "command", "init-gb.md");
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(initGbPath, "user init workflow", "utf8");

		await migrateScribeProject(cwd);

		await expect(readFile(initGbPath, "utf8")).resolves.toBe(
			"user init workflow",
		);
	});

	it("preserves an unmanaged repository Scribe override", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const agentPath = join(cwd, ".opencode", "agent", "scribe.md");
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await writeFile(agentPath, "user content", "utf8");

		await migrateScribeProject(cwd);
		await expect(readFile(agentPath, "utf8")).resolves.toBe("user content");
	});

	it("removes the retired managed /init override", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const initPath = join(cwd, ".opencode", "command", "init.md");
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(initPath, "<!-- ghostbox:managed scribe -->\nold", "utf8");

		await migrateScribeProject(cwd);

		await expect(readFile(initPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves unmanaged /init commands", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const initPath = join(cwd, ".opencode", "command", "init.md");
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(initPath, "user content", "utf8");

		await migrateScribeProject(cwd);

		await expect(readFile(initPath, "utf8")).resolves.toBe("user content");
	});

	it("removes retired managed project-charter command", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const retiredCommandPath = join(
			cwd,
			".opencode",
			"command",
			"project-charter.md",
		);
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(
			retiredCommandPath,
			"<!-- ghostbox:managed scribe -->\nold",
			"utf8",
		);

		await migrateScribeProject(cwd);

		await expect(readFile(retiredCommandPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves unmanaged retired project-charter command", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const retiredCommandPath = join(
			cwd,
			".opencode",
			"command",
			"project-charter.md",
		);
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(retiredCommandPath, "user content", "utf8");

		await migrateScribeProject(cwd);

		await expect(readFile(retiredCommandPath, "utf8")).resolves.toBe(
			"user content",
		);
	});

	it("removes old managed steward artifacts during rename", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const oldPath = join(cwd, ".opencode", "agent", "gb-steward.md");
		const oldCommandPath = join(cwd, ".opencode", "command", "grill-docs.md");
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(oldPath, "<!-- ghostbox:managed steward -->\nold", "utf8");
		await writeFile(
			oldCommandPath,
			"<!-- ghostbox:managed steward -->\nold",
			"utf8",
		);

		await migrateScribeProject(cwd);

		await expect(readFile(oldPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(oldCommandPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("removes the retired managed gb-init agent", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const gbInitPath = join(cwd, ".opencode", "agent", "gb-init.md");
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await writeFile(
			gbInitPath,
			"<!-- ghostbox:managed scribe -->\nold gb-init",
			"utf8",
		);

		await migrateScribeProject(cwd);

		await expect(readFile(gbInitPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves unmanaged retired gb-init agents", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const gbInitPath = join(cwd, ".opencode", "agent", "gb-init.md");
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await writeFile(gbInitPath, "user content", "utf8");

		await migrateScribeProject(cwd);

		await expect(readFile(gbInitPath, "utf8")).resolves.toBe("user content");
	});

	it("preserves unmanaged old files during rename", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const oldPath = join(cwd, ".opencode", "agent", "gb-steward.md");
		const oldCommandPath = join(cwd, ".opencode", "command", "grill-docs.md");
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(oldPath, "user content", "utf8");
		await writeFile(oldCommandPath, "user content", "utf8");

		await migrateScribeProject(cwd);

		await expect(readFile(oldPath, "utf8")).resolves.toBe("user content");
		await expect(readFile(oldCommandPath, "utf8")).resolves.toBe(
			"user content",
		);
	});

	it("keeps the scribe template structurally complete", () => {
		const template = scribeAgentTemplate();

		expectSections(template, [
			"Core rules",
			"Documentation lenses",
			"Project UI Style Guide workflow",
			"Durable documentation workflow",
			"Existing documentation migration",
			"Backlog docs and decisions API",
			"Repo-native documentation rules",
			"Git workflow",
			"Communication",
			"Quality bar",
			"Approval gates",
			"AGENTS.md rules for /map-repo",
			"Recommended AGENTS.md shape",
			"Command workflows",
			"/map-repo write sequence",
			"When finished, report",
		]);
		expect(template).toContain("mode: all");
		expect(template).not.toContain("hidden: true");
		expect(template).toContain("edit: allow");
		expectAgentDefaults(template, {
			textVerbosity: "low",
		});
		// The doubled Backlog doc workflow / Durable documentation workflow header
		// is gone and every policy is stated once, so the budget tightens with it.
		expectBodyLineBudget(template, 150);
	});

	it("defines the lazy canonical Project UI Style Guide contract", () => {
		const template = scribeAgentTemplate();

		expect(template).toContain(
			"canonical guide is a user-owned Backlog guide titled exactly `Project UI Style Guide`",
		);
		expect(template).toContain(
			'backlog search "Project UI Style Guide" --type document --plain',
		);
		expect(template).toContain(
			'backlog doc create "Project UI Style Guide" --type guide',
		);
		expect(template).toContain(
			"If multiple exact matches exist, ask which is canonical",
		);
		expect(template).toContain(
			"If none exists, create it lazily only when durable design guidance needs persistence",
		);
		expect(template).toContain(
			"Do not create it during ordinary init or repo mapping",
		);
		expect(template).toContain(
			"never prepopulate or install it as a generic or managed project file",
		);
	});

	it("defines style-guide schema, governance, and Tela handoffs", () => {
		const template = scribeAgentTemplate();

		for (const field of [
			"Design thesis",
			"Approved direction",
			"Intended qualities and anti-goals",
			"References",
			"Palette roles",
			"Typography",
			"Density and layout",
			"Geometry and surfaces",
			"Imagery or iconography",
			"Motion",
			"Responsive guidance",
			"Accessibility guidance",
			"Implementation source references",
			"Exceptions",
			"Open questions",
			"Change log",
		]) {
			expect(template).toContain(field);
		}
		expect(template).toContain("do not duplicate component APIs");
		expect(template).toContain(
			"status as `provisional` or `approved` and class as `extension`, `project-wide revision`, or `local exception`",
		);
		expect(template).toContain(
			"Provisional guidance cannot override approved guidance",
		);
		expect(template).toContain(
			"project-wide revisions require explicit user approval",
		);
		expect(template).toContain(
			"preserve prior guidance or identify superseded guidance in the change log",
		);
		expect(template).toContain(
			"local exceptions stay scoped to named screens or components",
		);
		for (const field of [
			"approved decision",
			"rationale",
			"status",
			"affected screens or components",
			"implementation source references",
			"superseded guidance",
			"remaining questions",
		]) {
			expect(template).toContain(field);
		}
		expect(template).toContain(
			"report its document ID and a concise update summary",
		);
		expect(template).toContain(
			"For `approved` status, include the approved decision and explicit user approval",
		);
	});

	it("keeps style-guide persistence inside the Backlog CLI", () => {
		const template = scribeAgentTemplate();

		expect(template).toContain(
			"If the Backlog CLI is unavailable, report that durable persistence is unavailable",
		);
		expect(template).toContain(
			"return a structured handoff containing the required Tela fields",
		);
		expect(template).toContain("Do not create an unmanaged substitute file");
	});

	it("defines evidence-based core and conditional documentation lenses", () => {
		const template = scribeAgentTemplate();

		for (const lens of [
			"Project Frame (core):",
			"Domain Model (core):",
			"Architecture (core):",
			"Decisions (core):",
			"Operational Model (conditional):",
			"Verification Strategy (conditional):",
			"Risk Register (conditional):",
			"Glossary (conditional):",
			"Project UI Style Guide (conditional):",
		]) {
			expect(template).toContain(lens);
		}
		expect(template).toContain(
			"Use lenses to evaluate durable knowledge, not as a mandatory folder tree",
		);
		expect(template).toContain(
			"Preserve intent and rationale that code cannot reliably answer",
		);
		expect(template).toContain(
			"Keep it separate from conceptual Architecture because inventories are re-derivable",
		);
		expect(template).toContain(
			"otherwise keep definitions in the Domain Model",
		);
		expect(template).toContain("It is not a bug list or completed-work log");
		expect(template).toContain(
			"Optimize durable docs for information density and future value",
		);
		expect(template).toContain(
			"Every paragraph, table, and list item must preserve non-derivable context",
		);
		expect(template).toContain(
			"Prefer updating, consolidating, or pruning an existing durable doc",
		);
		expect(template).toContain("Curate rather than append");
		expect(template).toContain("Do not let durable docs become task logs");
		expect(template).toContain(
			"chronological implementation narration, exhaustive file or command inventories",
		);
		expect(template).toContain("omit the prose instead of duplicating it");
		expect(template).toContain("Default to no durable write");
		expect(template).toContain(
			"difficult to recover reliably from code or materially reduces repeated future work",
		);
		expect(template).toContain("Completed tasks are not durable authority");
		expect(template).toContain(
			"Task summaries, checkpoints, review results, command output, test counts, and chronological history stay in cold task history",
		);
		expect(template).toContain(
			"Treat only current accepted decisions as binding",
		);
	});

	it("defines a bounded migration contract for existing documentation", () => {
		const template = scribeAgentTemplate();

		expect(template).toContain(
			"Repository-native sources outside Backlog are read-only migration inputs",
		);
		expect(template).toContain("produce a migration matrix");
		for (const action of [
			"`preserve`",
			"`update`",
			"`consolidate`",
			"`split`",
			"`convert-to-decision`",
			"`omit`",
		]) {
			expect(template).toContain(action);
		}
		expect(template).toContain(
			"Never create empty lens documents to complete a taxonomy",
		);
		expect(template).toContain(
			"Preserve source material until the destination is written and verified",
		);
		expect(template).toContain("Report every core and conditional lens");
		expect(template).toContain(
			"Report the migration matrix, per-lens disposition",
		);
	});

	it("keeps scribe documentation safety gates", () => {
		const template = scribeAgentTemplate();

		expect(template).toContain("Do not edit `.backlog/**/*.md` files directly");
		expect(template).toContain(
			"Never create Backlog decisions unless explicitly requested or approved",
		);
		expect(template).toContain(
			"Never create implementation tasks unless explicitly requested",
		);
		expect(template).toContain(
			"Only an explicit `/map-repo` may create or reconcile the complete `AGENTS.md`",
		);
		expect(template).toContain("If the request says `dry run` or `dry-run`");
		expect(template).toContain('"sudo *": deny');
		expect(template).toContain('task:\n    "*": deny');
		expect(template).toContain("gb-scout: allow");
		expect(template).toContain("gb-librarian: allow");
		expect(template).not.toContain("gb-builder: allow");
		expectSafeGitReadPermissions(template);
		expectGitSafety(template);
		expectBacklogCommandHygiene(template);
	});

	it("makes map-repo the sole scribe documentation command", () => {
		const mapRepo = mapRepoCommandTemplate();
		const scribe = scribeAgentTemplate();

		expect(mapRepo).toContain("agent: scribe");
		expect(mapRepo).toContain("This is an explicit invocation of `/map-repo`");
		expect(mapRepo).toContain("Request: $ARGUMENTS");
		expect(mapRepo).not.toContain("sole Scribe context refresh");
		expectBodyLineBudget(mapRepo, 3);
		expect(scribe).toContain("sole repository context refresh");
		expect(scribe).toContain(
			"Only an explicit `/map-repo` may create or reconcile the complete `AGENTS.md`, and only when verified evidence warrants it",
		);
		expect(scribe).toContain(
			"including `/map-repo dry run`, do not write files, docs, tasks, or decisions",
		);
		expect(scribe).not.toContain("/init-gb");
		expect(mapRepo).not.toContain("/init-gb");
	});

	it("defines evidence-bound whole-file AGENTS reconciliation", () => {
		const template = scribeAgentTemplate();

		expect(template).toContain(
			"Reconcile evidence once for the lens assessment, migration matrix, and compact agent guidance",
		);
		expect(template).toContain(
			"Only an explicit `/map-repo` may create or reconcile the complete `AGENTS.md`",
		);
		expect(template).toContain(
			"Preserve verified current human-authored guidance",
		);
		expect(template).toContain(
			"Preserve explicitly foreign-managed sections exactly",
		);
		expect(template).toContain(
			"evidence shows it is stale, duplicated, contradictory, or misplaced",
		);
		expect(template).toContain(
			"ambiguous ownership, conflicting authorities, or unresolved owner decisions must leave the content unchanged and fail safely",
		);
		expect(template).toContain(
			"Do not require or add Ghostbox markers for ordinary project guidance",
		);
		expect(template).toContain(
			"Material removals, policy changes, unresolved contradictions, and content declined",
		);
		expect(template).toContain("do not write files, docs, tasks, or decisions");
		expect(template).toContain("proposed `AGENTS.md` changes");
		expect(template).toContain("migration matrix");
		expect(template).not.toContain("`gb instructions");
	});

	it("keeps portable AGENTS reconciliation repeatable and bounded", () => {
		const template = scribeAgentTemplate();

		for (const contract of [
			"Inspect the complete existing file and gather repository and durable-context evidence before editing",
			"Preserve verified current human-authored guidance",
			"Preserve explicitly foreign-managed sections exactly",
			"stale, duplicated, contradictory, or misplaced",
			"ambiguous ownership, conflicting authorities, or unresolved owner decisions must leave the content unchanged and fail safely",
			"do not update `AGENTS.md` when the complete file already reflects the verified evidence",
			"Material removals, policy changes, unresolved contradictions, and content declined",
		]) {
			expect(template).toContain(contract);
		}
	});

	it("bounds authorized task-finalization AGENTS updates", () => {
		const scribe = scribeAgentTemplate();

		for (const contract of [
			"exact bounded `AGENTS.md` update named in `requestedOutputs`",
			"For an authorized task-finalization handoff that names `AGENTS.md`, make only its exact authorized factual update",
			"it is not `/map-repo`, so do not reconcile, clean up, restructure, or otherwise change unrelated parts of the complete file",
		]) {
			expect(scribe).toContain(contract);
		}
		expect(scribe).toContain(
			"If the requested output or factual update is not exact, return `blocked` without writing",
		);
		expect(scribe).toContain(
			"Accept it only after implementation, verification, and any review or remediation are complete",
		);
		expect(scribe).toContain(
			"only when the user requested the write, an acceptance criterion names the surface, or a current accepted decision requires it",
		);
		expect(scribe).toContain("otherwise return the candidate without writing");
	});
});

describe("agent instruction calibration", () => {
	const PRIMARY_TEMPLATES: ReadonlyArray<[string, () => string]> = [
		["forbin", forbinAgentTemplate],
		["icculus", icculusAgentTemplate],
		["tela", telaAgentTemplate],
		["scribe", scribeAgentTemplate],
	];
	const WORKER_TEMPLATES: ReadonlyArray<[string, () => string]> = [
		["gb-builder", gbBuilderTemplate],
		["gb-tester", gbTesterTemplate],
		["gb-scout", gbScoutTemplate],
		["gb-librarian", gbLibrarianTemplate],
		["gb-oracle", gbOracleTemplate],
		["gb-reviewer", gbReviewerTemplate],
	];

	it("states each deduplicated scribe policy exactly once", () => {
		const body = templateBody(scribeAgentTemplate());

		for (const policy of [
			"Do not edit `.backlog/**/*.md` files directly",
			"Never create Backlog decisions unless explicitly requested or approved",
			"Never create implementation tasks unless explicitly requested",
			"Repository inventory (explicit request only)",
			"Use lenses to evaluate durable knowledge",
			"do not write files, docs, tasks, or decisions",
			"Do not mention Ghostbox",
			"Only an explicit `/map-repo` may create or reconcile the complete `AGENTS.md`",
		]) {
			expect([policy, countOccurrences(body, policy)]).toEqual([policy, 1]);
		}
		// The doubled header that fronted two overlapping bullet lists is gone.
		expect(body).not.toContain("Backlog doc workflow:");
		expect(body).toContain("Durable documentation workflow:");
	});

	it("carries only the actionable core of the bash guardrail preamble", () => {
		expect(EXECUTION_BASH_GUARDRAIL_GUIDANCE).toContain(
			"Run one mutation per command",
		);
		expect(EXECUTION_BASH_GUARDRAIL_GUIDANCE).toContain(
			"only after restarting OpenCode",
		);
		// Audit commentary about what the rules do not guarantee is not agent
		// instruction; it lives in the permissions source comments instead.
		expect(EXECUTION_BASH_GUARDRAIL_GUIDANCE).not.toMatch(
			/containment|sandbox guarantee|auto mode may approve/,
		);
		expect(EXECUTION_BASH_GUARDRAIL_GUIDANCE.split(/\s+/).length).toBeLessThan(
			60,
		);

		for (const [name, template] of [
			["forbin", forbinAgentTemplate],
			["scribe", scribeAgentTemplate],
			["tela", telaAgentTemplate],
			["gb-builder", gbBuilderTemplate],
			["gb-tester", gbTesterTemplate],
		] as const) {
			expect([
				name,
				template().includes(EXECUTION_BASH_GUARDRAIL_GUIDANCE),
			]).toEqual([name, true]);
		}
	});

	it("keeps shared communication guidance only where it adds policy", () => {
		for (const [name, template] of PRIMARY_TEMPLATES.filter(
			([name]) => name !== "forbin",
		)) {
			const body = templateBody(template());
			expect([name, countOccurrences(body, "Communication:")]).toEqual([
				name,
				1,
			]);
			expect([name, body.includes(PRIMARY_COMMUNICATION_GUIDANCE)]).toEqual([
				name,
				true,
			]);
			// The lever is the instruction block, not the verbosity setting:
			// low verbosity still governs working narration.
			expectAgentDefaults(template(), { textVerbosity: "low" });
		}
		expect(templateBody(forbinAgentTemplate())).not.toContain("Communication:");
		expectAgentDefaults(forbinAgentTemplate(), { textVerbosity: "low" });
		for (const [name, template] of WORKER_TEMPLATES) {
			expect([name, template().includes("Communication:")]).toEqual([
				name,
				false,
			]);
		}
	});

	it("calibrates solution shape and test volume where they are decided", () => {
		expect(icculusAgentTemplate()).toContain(SIMPLICITY_CALIBRATION_GUIDANCE);
		expect(forbinAgentTemplate()).not.toContain(
			SIMPLICITY_CALIBRATION_GUIDANCE,
		);
		expect(forbinAgentTemplate()).toContain(
			"Prefer deletion, reuse, or one local change over new machinery",
		);
		for (const [name, template] of [
			["forbin", forbinAgentTemplate],
			["gb-builder", gbBuilderTemplate],
			["gb-tester", gbTesterTemplate],
		] as const) {
			expect([
				name,
				template().includes(TEST_SCOPE_CALIBRATION_GUIDANCE),
			]).toEqual([name, true]);
		}
		// Restraint is not prohibition: safety-critical code keeps direct coverage.
		expect(TEST_SCOPE_CALIBRATION_GUIDANCE).toContain(
			"still needs direct coverage",
		);
	});
});

describe("initCommand", () => {
	it("checks all default commands before running any init command", async () => {
		const runCommand = vi.fn();
		await expect(
			initCommand({
				targets: [],
				options: {},
				cwd: "/repo",
				commandExists: async (command) => command === "codegraph",
				runCommand,
				getGitRoot: async () => "/repo",
				ui: fakeUi(),
			}),
		).rejects.toThrow(
			"Missing required command: backlog\nInstall the Backlog.md CLI or rerun without the backlog target",
		);
		expect(runCommand).not.toHaveBeenCalled();
	});

	it("initializes a fresh repository without project-local workflow copies", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await initCommand({
			targets: [],
			options: {},
			cwd,
			commandExists: async () => true,
			runCommand: vi.fn().mockResolvedValue(undefined),
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		for (const artifact of [
			"agent/tela.md",
			"agent/icculus.md",
			"agent/forbin.md",
			"agent/scribe.md",
			"command/loop.md",
			"command/map-repo.md",
			"skills/gb-ui-check/SKILL.md",
			"tools/gb_loop_runtime.ts",
		]) {
			await expect(
				readFile(join(cwd, ".opencode", artifact), "utf8"),
			).rejects.toMatchObject({ code: "ENOENT" });
		}
		await expect(
			readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("passes force only to selected managed-artifact migrations", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const telaPath = join(cwd, ".opencode", "agent", "tela.md");
		const icculusPath = join(cwd, ".opencode", "agent", "icculus.md");
		await mkdir(dirname(telaPath), { recursive: true });
		await writeFile(
			telaPath,
			`${telaAgentTemplate()}\nuser customization\n`,
			"utf8",
		);
		await writeFile(
			icculusPath,
			`${icculusAgentTemplate()}\nuser customization\n`,
			"utf8",
		);

		await initCommand({
			targets: ["frontend"],
			options: { force: true },
			cwd,
			commandExists: async () => true,
			runCommand: vi.fn(),
			getGitRoot: async () => null,
			ui: fakeUi(),
		});

		await expect(readFile(telaPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(icculusPath, "utf8")).resolves.toContain(
			"user customization",
		);
	});

	it("stops the active feature spinner before propagating migration errors", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const telaPath = join(cwd, ".opencode", "agent", "tela.md");
		await mkdir(dirname(telaPath), { recursive: true });
		await writeFile(
			telaPath,
			`${telaAgentTemplate()}\nuser customization\n`,
			"utf8",
		);
		const start = vi.fn();
		const stop = vi.fn();
		const ui = { ...fakeUi(), spinner: () => ({ start, stop }) };

		await expect(
			initCommand({
				targets: ["frontend"],
				options: {},
				cwd,
				commandExists: async () => true,
				runCommand: vi.fn(),
				getGitRoot: async () => cwd,
				ui,
			}),
		).rejects.toThrow("Refusing to remove changed Ghostbox-managed file");
		expect(start).toHaveBeenCalledWith(
			"Migrating frontend design workflow to the global profile",
		);
		expect(stop).toHaveBeenCalledWith("frontend failed");
	});

	it("does not require an external command or install a local icculus copy", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);
		const commandExists = vi.fn().mockResolvedValue(false);

		await initCommand({
			targets: ["icculus"],
			options: {},
			cwd,
			commandExists,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		expect(commandExists).not.toHaveBeenCalled();
		expect(runCommand).not.toHaveBeenCalled();
		await expect(
			readFile(join(cwd, ".opencode", "agent", "icculus.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("does not install repository copies for the frontend target", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);
		const commandExists = vi.fn().mockResolvedValue(false);

		await initCommand({
			targets: ["frontend"],
			options: {},
			cwd,
			commandExists,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		expect(commandExists).not.toHaveBeenCalled();
		expect(runCommand).not.toHaveBeenCalled();
		await expect(
			readFile(join(cwd, ".opencode", "agent", "tela.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(
				join(cwd, ".opencode", "skills", "gb-frontend-design", "SKILL.md"),
				"utf8",
			),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("limits workflow retirement to selected targets", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const telaPath = join(cwd, ".opencode", "agent", "tela.md");
		const forbinPath = join(cwd, ".opencode", "agent", "forbin.md");
		await mkdir(dirname(telaPath), { recursive: true });
		await writeFile(telaPath, telaAgentTemplate(), "utf8");
		await writeFile(forbinPath, forbinAgentTemplate(), "utf8");

		await initCommand({
			targets: ["frontend"],
			options: {},
			cwd,
			commandExists: async () => false,
			runCommand: vi.fn(),
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		await expect(readFile(telaPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(forbinPath, "utf8")).resolves.toBe(
			forbinAgentTemplate(),
		);
	});

	it("does not install a repository forbin copy or model policy", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);
		const commandExists = vi.fn().mockResolvedValue(false);

		await initCommand({
			targets: ["forbin"],
			options: {},
			cwd,
			commandExists,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		expect(commandExists).not.toHaveBeenCalled();
		expect(runCommand).not.toHaveBeenCalled();
		await expect(
			readFile(join(cwd, ".opencode", "agent", "forbin.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, "AGENTS.md"), "utf8"),
		).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("does not install a repository Scribe copy or AGENTS.md guidance", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);
		const commandExists = vi.fn().mockResolvedValue(false);

		await initCommand({
			targets: ["scribe"],
			options: {},
			cwd,
			commandExists,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		expect(commandExists).not.toHaveBeenCalled();
		expect(runCommand).not.toHaveBeenCalled();
		await expect(
			readFile(join(cwd, ".opencode", "agent", "scribe.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, "AGENTS.md"), "utf8"),
		).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves existing non-Ghostbox Backlog guidance", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await writeFile(
			join(cwd, "AGENTS.md"),
			[
				"# Existing",
				"<!-- BACKLOG.MD GUIDELINES START -->",
				"For every user request in this project, run `backlog instructions overview` before answering or taking action.",
				"<!-- BACKLOG.MD GUIDELINES END -->",
			].join("\n"),
			"utf8",
		);
		const runCommand = vi.fn().mockResolvedValue(undefined);

		await initCommand({
			targets: ["backlog"],
			options: {},
			cwd,
			commandExists: async () => true,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		const agents = await readFile(join(cwd, "AGENTS.md"), "utf8");
		expect(agents).toContain("BACKLOG.MD GUIDELINES START");
		expect(agents).toContain(
			"For every user request in this project, run `backlog instructions overview`",
		);
		expect(agents).not.toContain("ghostbox:start backlog");
	});

	it("enables Backlog auto-commit for a fresh project by default", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);

		await initCommand({
			targets: ["backlog"],
			options: {},
			cwd,
			commandExists: async () => true,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		expect(runCommand).toHaveBeenCalledWith("backlog", backlogInitArgs(cwd), {
			cwd,
			stdio: "inherit",
		});
		expect(runCommand).toHaveBeenCalledTimes(2);
		expect(runCommand).toHaveBeenCalledWith(
			"backlog",
			backlogAutoCommitArgs(),
			{
				cwd,
				stdio: "inherit",
			},
		);
	});

	it("can disable Backlog auto-commit for a fresh project", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);

		await initCommand({
			targets: ["backlog"],
			options: { backlogAutoCommit: false },
			cwd,
			commandExists: async () => true,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		expect(runCommand).toHaveBeenCalledWith("backlog", backlogInitArgs(cwd), {
			cwd,
			stdio: "inherit",
		});
		expect(runCommand).toHaveBeenCalledWith(
			"backlog",
			backlogAutoCommitArgs(false),
			{
				cwd,
				stdio: "inherit",
			},
		);
	});

	it.each([true, false])(
		"preserves an existing Backlog autoCommit=%s setting",
		async (autoCommit) => {
			const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
			tempDirs.push(cwd);
			await mkdir(join(cwd, ".backlog"));
			const configPath = join(cwd, ".backlog", "config.yml");
			const config = `autoCommit: ${autoCommit}\n`;
			await writeFile(configPath, config, "utf8");
			const runCommand = vi.fn().mockResolvedValue(undefined);

			await initCommand({
				targets: ["backlog"],
				options: {},
				cwd,
				commandExists: async () => true,
				runCommand,
				getGitRoot: async () => cwd,
				ui: fakeUi(),
			});

			expect(runCommand).toHaveBeenCalledWith(
				"backlog",
				backlogInitArgs(cwd, {
					includeBacklogDir: false,
					includeConfigLocation: false,
				}),
				{ cwd, stdio: "inherit" },
			);
			expect(runCommand).toHaveBeenCalledTimes(1);
			expect(await readFile(configPath, "utf8")).toBe(config);
		},
	);

	it("configures auto-commit only during the first of repeated initializations", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn(async (_command: string, args: string[]) => {
			if (args[0] === "init")
				await mkdir(join(cwd, ".backlog"), { recursive: true });
		});
		const deps = {
			targets: ["backlog"],
			options: {},
			cwd,
			commandExists: async () => true,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		};

		await initCommand(deps);
		await initCommand(deps);

		expect(runCommand).toHaveBeenCalledTimes(3);
		expect(
			runCommand.mock.calls.filter(([, args]) => args[0] === "config"),
		).toEqual([
			["backlog", backlogAutoCommitArgs(), { cwd, stdio: "inherit" }],
		]);
	});

	it("reports a fresh-project auto-commit configuration failure", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const failure = new Error("backlog config failed");
		const runCommand = vi
			.fn()
			.mockResolvedValueOnce(undefined)
			.mockRejectedValueOnce(failure);

		await expect(
			initCommand({
				targets: ["backlog"],
				options: {},
				cwd,
				commandExists: async () => true,
				runCommand,
				getGitRoot: async () => cwd,
				ui: fakeUi(),
			}),
		).rejects.toBe(failure);
		expect(runCommand).toHaveBeenCalledTimes(2);
	});

	it("initializes optional CodeGraph without patching AGENTS.md", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await writeFile(
			join(cwd, "AGENTS.md"),
			[
				"# Agent Notes",
				"<!-- ghostbox:start codegraph -->",
				"old codegraph guidance",
				"<!-- ghostbox:end codegraph -->",
			].join("\n"),
			"utf8",
		);
		const runCommand = vi.fn().mockResolvedValue(undefined);

		await initCommand({
			targets: ["codegraph"],
			options: {},
			cwd,
			commandExists: async () => true,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		expect(runCommand).toHaveBeenCalledWith("codegraph", ["init", "."], {
			cwd,
			stdio: "inherit",
		});
		const agents = await readFile(join(cwd, "AGENTS.md"), "utf8");
		expect(agents).not.toContain("ghostbox:start codegraph");
		expect(agents).not.toContain("old codegraph guidance");
		expect(agents).not.toContain("ghostbox:start backlog");
	});

	it("syncs an existing optional CodeGraph index", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".codegraph"));
		const runCommand = vi.fn().mockResolvedValue(undefined);

		await initCommand({
			targets: ["codegraph"],
			options: {},
			cwd,
			commandExists: async () => true,
			runCommand,
			getGitRoot: async () => cwd,
			ui: fakeUi(),
		});

		expect(runCommand).toHaveBeenCalledWith("codegraph", ["sync", "."], {
			cwd,
			stdio: "inherit",
		});
	});

	it("skips optional CodeGraph when it is not installed", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);
		const ui = fakeUi();

		await initCommand({
			targets: ["codegraph"],
			options: {},
			cwd,
			commandExists: async () => false,
			runCommand,
			getGitRoot: async () => cwd,
			ui,
		});

		expect(runCommand).not.toHaveBeenCalled();
		expect(ui.log.info).toHaveBeenCalledWith(
			"CodeGraph is optional and was not found on PATH; install it and rerun `gb init codegraph` to initialize code intelligence.",
		);
	});

	it("allows --force without a git root", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);

		await initCommand({
			targets: ["backlog"],
			options: { force: true },
			cwd,
			commandExists: async () => true,
			runCommand,
			getGitRoot: async () => null,
			ui: fakeUi(),
		});

		expect(runCommand).toHaveBeenCalledWith("backlog", backlogInitArgs(cwd), {
			cwd,
			stdio: "inherit",
		});
		expect(runCommand).toHaveBeenCalledWith(
			"backlog",
			backlogAutoCommitArgs(),
			{ cwd, stdio: "inherit" },
		);
		expect(runCommand).toHaveBeenCalledTimes(2);
	});
});

function fakeUi() {
	return {
		log: {
			info: vi.fn(),
			success: vi.fn(),
		},
		note: vi.fn(),
		outro: vi.fn(),
		spinner: () => ({
			start: vi.fn(),
			stop: vi.fn(),
		}),
	};
}

function expectAgentDefaults(
	template: string,
	defaults: {
		textVerbosity: string;
		steps?: number;
	},
) {
	expect(template).not.toMatch(/\nmodel: /);
	expect(template).not.toMatch(/\nreasoningEffort: /);
	expect(template).toContain(`textVerbosity: ${defaults.textVerbosity}`);
	if (defaults.steps !== undefined) {
		expect(template).toContain(`steps: ${defaults.steps}`);
	}
}

function expectManagedFrontmatter(template: string, owner: string) {
	expect(template).toContain(`ghostbox:\n  managed: ${owner}`);
	expect(template).not.toContain(`<!-- ghostbox:managed ${owner} -->`);
}

function expectBacklogContextLookup(template: string) {
	// Mandated upstream-guide fetches are gone; mechanics come from `--help` and
	// the upstream guides are optional reference this doctrine supersedes.
	expect(template).not.toContain("backlog instructions task-");
	expect(template).toContain("backlog <command> --help");
	expect(template).toContain(
		"upstream `backlog instructions` guides are optional reference only",
	);
	expect(template).toMatch(
		/(Do not|Never) (edit|modify) `\.backlog\/\*\*\/\*\.md`/,
	);
	expect(template).toContain("If the `backlog` CLI is unavailable");
	expect(template).toContain(
		'backlog search "<topic>" --type task --exclude-status Done --plain',
	);
	expect(template).toContain("Completed tasks are cold history");
	expect(template).toContain(
		"Do not use an unfiltered shared search for routine context",
	);
	expect(template).toContain(
		"rejected or superseded decisions are historical only",
	);
}

function expectTacticalWorkerBacklogBoundary(template: string) {
	expect(template).toContain("Backlog access boundary");
	expect(template).toContain("Never mutate Backlog");
	expect(template).not.toContain('backlog search "<topic>" --plain');
}

function expectBacklogCommandHygiene(template: string) {
	expect(template).toContain("Backlog command permission hygiene");
	expect(template).toContain("text starts with `backlog `");
}

function expectSections(template: string, sections: string[]) {
	for (const section of sections) {
		expect(template).toContain(`\n${section}:\n`);
	}
}

function templateLines(template: string): number {
	return template.trimEnd().split("\n").length;
}

function expectLineBudget(template: string, budget: number) {
	expect(templateLines(template)).toBeLessThanOrEqual(budget);
}

function templateBody(template: string): string {
	const closing = template.indexOf("\n---\n", template.indexOf("---\n"));
	expect(closing).toBeGreaterThan(-1);
	return template.slice(closing + "\n---\n".length);
}

function templateFrontmatter(template: string): string {
	const closing = template.indexOf("\n---\n", template.indexOf("---\n"));
	expect(closing).toBeGreaterThan(-1);
	return template.slice(0, closing);
}

function countOccurrences(haystack: string, needle: string): number {
	let count = 0;
	let index = haystack.indexOf(needle);
	while (index !== -1) {
		count += 1;
		index = haystack.indexOf(needle, index + needle.length);
	}
	return count;
}

function expectBodyLineBudget(template: string, budget: number) {
	expect(templateBody(template).trim().split("\n").length).toBeLessThanOrEqual(
		budget,
	);
}

function expectGitSafety(template: string) {
	expect(template).toMatch(/Do not amend[^\n]*rewrite history/);
	expect(template).toContain("Never include unrelated user or agent changes");
}

function expectSafeGitReadPermissions(template: string) {
	const fallback = Math.max(
		template.indexOf('    "git *": ask'),
		template.indexOf('    "*": ask'),
		template.indexOf('    "*": deny'),
	);
	expect(fallback).toBeGreaterThan(-1);

	for (const rule of [
		'"git show *": allow',
		'"git rev-list *": allow',
		'"git range-diff *": allow',
		'"git ls-files *": allow',
		'"git check-ignore *": allow',
		'"git verify-commit *": allow',
		'"git verify-tag *": allow',
		'"git branch --list *": allow',
		'"git stash list *": allow',
		'"git worktree list *": allow',
		'"git remote get-url *": allow',
		'"git ls-remote *": allow',
	]) {
		expect(template.indexOf(rule)).toBeGreaterThan(fallback);
	}

	expect(template).not.toContain('"git remote*": allow');
	expect(template).not.toContain('"git symbolic-ref*": allow');
	expect(template).not.toContain('"git branch -vv *": allow');
	expect(template).not.toContain('"git switch*": allow');
	expect(template).not.toContain('"git restore*": allow');
	expect(template).not.toContain('"git reset*": allow');
}

function expectDefaultDenyReadOnlyBashPermissions(
	template: string,
	{ askTaskWrites = false }: { askTaskWrites?: boolean } = {},
) {
	const permissions = templateFrontmatter(template);
	const fallback = permissions.indexOf('  bash:\n    "*": deny');

	expect(fallback).toBeGreaterThan(-1);
	for (const rule of [
		'"git status *": allow',
		'"codegraph explore *": allow',
		'"backlog task view *": allow',
		'"* | *": deny',
		'"* && *": deny',
	]) {
		expect(permissions.indexOf(rule)).toBeGreaterThan(fallback);
	}
	// OpenCode evaluates matching wildcards in order, with the last match
	// winning. Direct Git redirects receive terminal guards, while other trusted
	// wildcard commands still demonstrate why this is not redirect containment.
	expect(resolveOpenCodeBashPermission(permissions, "cat source>target")).toBe(
		"allow",
	);
	for (const rule of [
		'"backlog task create *": ask',
		'"backlog task edit *": ask',
	]) {
		expect(permissions.includes(rule)).toBe(askTaskWrites);
	}
	for (const deniedWrite of [
		"touch generated-file",
		"git commit -m update",
		"backlog doc update doc-1 --content update",
		"backlog decision create decision",
		"backlog milestone create milestone",
		"pnpm install",
		"bash -c 'touch generated-file'",
		"node -e 'process.exit()'",
		"python -c 'print()'",
	]) {
		expect(resolveOpenCodeBashPermission(permissions, deniedWrite)).toBe(
			"deny",
		);
	}
}

function resolveOpenCodeBashPermission(
	permissions: string,
	command: string,
): "allow" | "ask" | "deny" | undefined {
	let result: "allow" | "ask" | "deny" | undefined;
	for (const match of permissions.matchAll(/^\s+"(.+)": (allow|ask|deny)$/gm)) {
		const [, pattern, action] = match;
		if (simpleWildcardMatches(pattern, command)) {
			result = action as "allow" | "ask" | "deny";
		}
	}
	return result;
}

function simpleWildcardMatches(pattern: string, value: string): boolean {
	const normalized = value.replaceAll("\\", "/");
	let escaped = pattern
		.replaceAll("\\", "/")
		.replace(/[.+^${}()|[\]\\]/g, "\\$&")
		.replaceAll("*", ".*")
		.replaceAll("?", ".");
	if (escaped.endsWith(" .*")) {
		escaped = `${escaped.slice(0, -3)}( .*)?`;
	}
	return new RegExp(`^${escaped}$`, "s").test(normalized);
}
