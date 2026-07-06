import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	type InitFeature,
	initCommand,
	parseInitTargets,
	preflight,
} from "../src/commands/init.js";
import {
	discoverOpencodeModelOptions,
	parseOpencodeModelsOutput,
} from "../src/commands/model-discovery.js";
import {
	createModelTuiState,
	groupModelsByProvider,
	mergeModelOptions,
	modelChangesFromState,
	optionWindow,
	renderModelTui,
	updateModelTuiState,
} from "../src/commands/model-tui.js";
import {
	applyModelChanges,
	deriveModelRows,
	deriveModelTableRows,
	formatModelRows,
	listModelRows,
	listModelTableRows,
	setAgentModel,
	setDefaultModel,
	setSmallModel,
} from "../src/commands/model.js";
import {
	ensureAgentGuidance,
	removeDefaultBacklogGuidelines,
} from "../src/features/agents.js";
import {
	backlogAutoCommitArgs,
	backlogInitArgs,
} from "../src/features/backlog.js";
import {
	commitCommandTemplate,
	commitPushCommandTemplate,
	forbinAgentTemplate,
	forbinLoopCommandTemplate,
	gbBuilderTemplate,
	gbCommitPusherTemplate,
	gbCommitterTemplate,
	gbForbinLoopTemplate,
	gbLibrarianTemplate,
	gbOracleTemplate,
	gbReviewerTemplate,
	gbScoutTemplate,
	gbTaskRunnerTemplate,
	gbTesterTemplate,
	gbUiDebugSkillTemplate,
	installForbin,
} from "../src/features/forbin.js";
import {
	icculusAgentTemplate,
	installIcculus,
	interrogateCommandTemplate,
	writeManagedTemplate,
} from "../src/features/icculus.js";
import {
	clearSessionOverride,
	modelRouterPluginTemplate,
	parseModelRef,
	setSessionOverride,
	validateModelRefAgainstCatalog,
} from "../src/features/model-router.js";
import {
	initGbCommandTemplate,
	installScribe,
	mapRepoCommandTemplate,
	scribeAgentTemplate,
} from "../src/features/scribe.js";
import {
	ghostboxMcpTools,
	installTools,
	standardAgentTaskPolicy,
	upsertOpencodeMcpConfig,
	withStandardAgentTaskPolicy,
} from "../src/features/tools.js";
import { assertGitRoot } from "../src/lib/git.js";
import { upsertManagedBlock } from "../src/lib/managed-block.js";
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
	});

	it("wires backlog auto-commit opt-in into init help", () => {
		const help = createProgram()
			.commands.find((command) => command.name() === "init")
			?.helpInformation();
		expect(help).toContain("--backlog-auto-commit");
		expect(help).toContain("preserves the existing setting");
		expect(help).not.toContain("--no-backlog-auto-commit");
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

	it("discovers opencode model options without requiring opencode in tests", async () => {
		await expect(
			discoverOpencodeModelOptions(async () => ({
				stdout: "openai/gpt-5.5\nanthropic/claude-sonnet-4-6\n",
			})),
		).resolves.toEqual({
			models: ["anthropic/claude-sonnet-4-6", "openai/gpt-5.5"],
			message: "Loaded 2 model options from opencode.",
		});
	});

	it("falls back clearly when opencode model discovery fails", async () => {
		const result = await discoverOpencodeModelOptions(async () => {
			throw new Error("opencode not found");
		});

		expect(result.models).toEqual([]);
		expect(result.message).toContain("using local model values");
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

		await expect(listModelTableRows(cwd)).resolves.toContainEqual({
			name: "gb-scout",
			kind: "agent",
			mode: "subagent",
			model: "openai/gpt-5.4-mini",
			source: "agent-file",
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

		expect(output).toContain("Agent / model");
		expect(output).toContain("No matching providers");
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
			{ name: "gb-scout", kind: "agent", model: "openai/gpt-5.4-mini" },
		]);

		const config = JSON.parse(
			await readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		);
		expect(config.username).toBe("mockingbird");
		expect(config.model).toBe("openai/gpt-5.5");
		expect(config.agent["gb-scout"].model).toBe("openai/gpt-5.4-mini");
	});
});

describe("model router plugin", () => {
	it("parses provider/model references", () => {
		expect(parseModelRef("openai/gpt-5.5")).toEqual({
			providerID: "openai",
			modelID: "gpt-5.5",
		});
		expect(() => parseModelRef("gpt-5.5")).toThrow("Invalid model");
	});

	it("validates model references against provider catalog data", () => {
		expect(
			validateModelRefAgainstCatalog("openai/gpt-5.5", {
				providers: [{ id: "openai", models: { "gpt-5.5": {} } }],
			}),
		).toEqual({ providerID: "openai", modelID: "gpt-5.5" });
		expect(() =>
			validateModelRefAgainstCatalog("anthropic/claude", {
				providers: [{ id: "openai", models: { "gpt-5.5": {} } }],
			}),
		).toThrow("Unknown provider");
		expect(() =>
			validateModelRefAgainstCatalog("openai/unknown", {
				providers: [{ id: "openai", models: { "gpt-5.5": {} } }],
			}),
		).toThrow("Unknown model");
	});

	it("sets and clears temporary override state without persistent config", () => {
		const state = setSessionOverride(
			{ overrides: {} },
			"gb-scout",
			"openai/gpt-5.4-mini",
		);
		expect(state.overrides["gb-scout"]).toBe("openai/gpt-5.4-mini");
		expect(clearSessionOverride(state, "gb-scout")).toEqual({ overrides: {} });
	});

	it("generates a managed opencode plugin with model tools and hooks", () => {
		const template = modelRouterPluginTemplate();

		expect(template).toContain("<!-- ghostbox:managed model-router -->");
		expect(template).toContain("gb_models_list");
		expect(template).toContain("gb_model_set_session");
		expect(template).toContain("gb_model_clear_session");
		expect(template).toContain('"chat.message"');
		expect(template).toContain('"chat.params"');
		expect(template).toContain("does not edit .opencode/opencode.json");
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

	it("removes the default Backlog AGENTS block without touching surrounding content", () => {
		const content = [
			"before",
			"<!-- BACKLOG.MD GUIDELINES START -->",
			"default backlog instructions",
			"<!-- BACKLOG.MD GUIDELINES END -->",
			"after",
		].join("\n");

		expect(removeDefaultBacklogGuidelines(content)).toBe("before\nafter");
	});

	it("refreshes existing Ghostbox AGENTS managed blocks", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await writeFile(
			join(cwd, "AGENTS.md"),
			[
				"# Existing",
				"<!-- ghostbox:start backlog -->",
				"old backlog guidance",
				"<!-- ghostbox:end backlog -->",
			].join("\n"),
			"utf8",
		);

		await ensureAgentGuidance(cwd, ["backlog"]);

		const agents = await readFile(join(cwd, "AGENTS.md"), "utf8");
		expect(agents).not.toContain("old backlog guidance");
		expectBacklogContextLookup(agents);
		expect(agents).toContain("Treat Scribe dry-run output");
		expect(agents).toContain("do not convert it into Backlog tasks");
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

	it("migrates old steward AGENTS guidance to scribe", async () => {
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
		expect(agents).toContain("ghostbox:start scribe");
		expect(agents).toContain("project charter reviews");
		expect(agents).not.toContain("grilling plans");
	});
});

describe("icculus templates", () => {
	it("installs managed opencode agent and interrogation command files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await installIcculus(cwd);

		await expect(
			readFile(join(cwd, ".opencode", "agent", "icculus.md"), "utf8"),
		).resolves.toBe(icculusAgentTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "command", "interrogate.md"), "utf8"),
		).resolves.toBe(interrogateCommandTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "command", "icculus.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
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

		await installIcculus(cwd);

		await expect(readFile(managedShim, "utf8")).rejects.toMatchObject({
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

		await installIcculus(cwd);

		await expect(readFile(unmanagedShim, "utf8")).resolves.toBe("user command");
	});

	it("does not overwrite unmanaged existing files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, "icculus.md");
		await writeFile(path, "user content", "utf8");

		await expect(
			writeManagedTemplate(path, icculusAgentTemplate()),
		).rejects.toThrow("Refusing to overwrite unmanaged file");
	});

	it("updates managed existing files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, "icculus.md");
		await writeFile(path, "<!-- ghostbox:managed icculus -->\nold", "utf8");

		await writeManagedTemplate(path, interrogateCommandTemplate());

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

		await writeManagedTemplate(path, interrogateCommandTemplate());

		await expect(readFile(path, "utf8")).resolves.toBe(
			interrogateCommandTemplate(),
		);
	});

	it("requires lightweight exploration before task creation", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain('external_directory:\n    "*": ask');
		expect(template).toContain('"*": allow');
		expect(template).toContain('"rm *": deny');
		expect(template).toContain('"sudo *": deny');
		expect(template).toContain('"git *": ask');
		expect(template).toContain('"git status*": allow');
		expect(template).toContain(
			"Do lightweight exploration before creating tasks",
		);
		expect(template).toContain(
			"Use the repository's available exploration tools",
		);
		expect(template).toContain("do not require optional CodeGraph support");
		expect(template).toContain("Keep planning conversational");
		expectBacklogContextLookup(template);
		expectBacklogCommandHygiene(template);
	});

	it("routes clear and unclear planning intent", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain(
			"CLEAR means the user knows the desired outcome",
		);
		expect(template).toContain("behave like a relaxed planning agent");
		expect(template).toContain("avoid forcing an interview");
		expect(template).toContain("UNCLEAR means the outcome itself is fuzzy");
		expect(template).toContain("adopt reversible best-practice defaults");
		expect(template).toContain("If you are on the fence");
		expect(template).toContain(
			"Ask more than one planning question only when the user asks",
		);
	});

	it("prefers the question UI for planning decisions", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain("User input and decisions");
		expect(template).toContain(
			"prefer the opencode `question` tool when the choices are clear",
		);
		expect(template).toContain('label it "Recommended"');
		expect(template).toContain("Use multiple selectable options");
		expect(template).toContain("Always allow a free typed answer");
		expect(template).toContain(
			"fall back to concise prose or numbered choices",
		);
	});

	it("sharpens planning decisions before task creation", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain("Decision refinement");
		expect(template).toContain(
			"upstream decisions before downstream task details",
		);
		expect(template).toContain("propose a precise canonical term");
		expect(template).toContain("concrete scenarios and edge cases");
		expect(template).toContain("verify it against code or Backlog docs");
		expect(template).toContain("recommend a Scribe handoff");
		expect(template).toContain("instead of editing docs directly");
	});

	it("uses approval gates before task writes", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain(
			"Do not create or change Backlog tasks just because a request is substantial",
		);
		expect(template).toContain(
			"Convert a plan into Backlog tasks only when the user explicitly asks",
		);
		expect(template).toContain("approves your proposed task conversion");
		expect(template).toContain("wait for explicit approval");
		expect(template).not.toContain("create the task directly");
	});

	it("documents parallel wave planning without implementation", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain("Parallel wave planning");
		expect(template).toContain(
			"Parallelize read-only planning research aggressively",
		);
		expect(template).toContain("parallel-safe execution waves");
		expect(template).toContain("fan-out tasks");
		expect(template).toContain("fan-in or integration point");
		expect(template).toContain("owned files/modules");
		expect(template).toContain(
			"Do not mark work parallelizable just because it is large",
		);
		expect(template).toContain("dependencies and parallel wave grouping");
	});

	it("does not convert documentation workflow output into tasks", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain("Documentation workflow boundary");
		expect(template).toContain("/map-repo");
		expect(template).toContain(
			"not as an implicit request to create implementation tasks",
		);
		expect(template).toContain(
			"Do not create Backlog tasks unless the user explicitly asks",
		);
		expect(template).not.toContain("/grill-docs");
	});

	it("interrogates plans one decision at a time", () => {
		const agent = icculusAgentTemplate();
		const command = interrogateCommandTemplate();

		expect(agent).toContain("Interrogation workflow");
		expect(agent).toContain("one decision at a time");
		expect(agent).toContain(
			"Use this deeper interview workflow only when the user invokes `/interrogate`",
		);
		expect(agent).toContain("Ask exactly one conceptual question per turn");
		expect(agent).toContain("Provide your recommended answer");
		expect(agent).toContain("question: allow");
		expect(agent).toContain(
			"Use the general question UI guidance for interrogation questions",
		);
		expect(agent).toContain("multiple selectable options");
		expect(agent).toContain("Always allow a free typed answer");
		expect(agent).toContain("fall back to concise prose or numbered choices");
		expect(agent).toContain(
			"Never write task, doc, or decision changes silently",
		);
		expect(agent).toContain("recommend a Scribe handoff");
		expect(command).toContain("agent: icculus");
		expect(command).not.toContain("subtask:");
		expect(command).toContain("Interrogate this plan or Backlog task");
		expect(command).toContain("Request: $ARGUMENTS");
	});

	it("requires agent-executable verification and forbin handoff", () => {
		const agent = icculusAgentTemplate();

		expect(agent).toContain("agent-executable verification");
		expect(agent).toContain('Do not rely on "user manually tests"');
		expect(agent).toContain("Task completion and maintenance");
		expect(agent).toContain("Ask Scribe to assess");
		expect(agent).toContain("require explicit approval before Scribe writes");
		expect(agent).toContain("check Definition of Done items");
		expect(agent).toContain("move the task to the configured terminal status");
		expect(agent).toContain("Do not instruct agents to archive completed work");
		expect(agent).toContain("implementation should happen through forbin");
		expect(agent).toContain("direct icculus interactions");
		expect(agent).not.toContain("For normal `/icculus` interactions");
	});

	it("sets icculus OpenAI planning defaults", () => {
		expect(icculusAgentTemplate()).toContain("mode: primary");
		expectAgentDefaults(icculusAgentTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "high",
			textVerbosity: "low",
		});
	});

	it("keeps icculus git publication behind normal agent prompts", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain('"git *": ask');
		expect(template).toContain('"git status*": allow');
		expect(template).toContain('"git diff*": allow');
		expect(template).toContain("Git workflow");
		expect(template).toContain(
			'Prefer the dedicated "/commit" and "/commit-push" commands',
		);
		expect(template).toContain("docs: update backlog context");
	});

	it("documents planner subagent routing boundaries", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain("Soft delegation checkpoint");
		expect(template).toContain("delegation is encouraged but not mandatory");
		expect(template).toContain("Planner subagent routing");
		expect(template).toContain(
			"files, symbols, task boundaries, blast radius, or code-behavior evidence are unclear",
		);
		expect(template).toContain(
			"external documentation, framework behavior, API contracts, version-specific details, provider semantics, or CLI semantics",
		);
		expect(template).toContain("Use `gb-oracle` to challenge high-risk plans");
		expect(template).toContain(
			"Do not use `gb-builder` or `gb-tester` for planning or implementation",
		);
		expect(template).toContain(
			"they are Forbin-side implementation and test agents",
		);
		expect(template).toContain("browser/UI debugging belongs to Forbin");
		expect(template).toContain(
			"Do not use `gb-builder` or `gb-tester` for normal planning or implementation",
		);
		expect(template).toContain(
			"Direct planning is fine when the request is simple",
		);
		expect(template).toContain("already evidenced");
		expect(template).toContain("Delegation scope discipline");
		expect(template).toContain(
			"Worker prompts must stay inside the explicit planning question",
		);
		expect(template).toContain(
			"Treat adjacent discoveries, possible extra files/docs/tasks",
		);
		expect(template).toContain(
			"Icculus owns the next planning question or task-boundary update",
		);
	});

	it("allows advisory implementation approaches while preserving forbin plan ownership", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain("suggested implementation approach");
		expect(template).toContain("when it improves handoff or user review");
		expect(template).toContain("that approach is advisory");
		expect(template).toContain(
			"Forbin must validate or revise it against current code",
		);
		expect(template).toContain(
			"owns the executable Backlog Implementation Plan before non-trivial edits or worker delegation",
		);
	});

	it("documents planner delegation prompt contracts", () => {
		const template = icculusAgentTemplate();

		expect(template).toContain("Delegation prompt contract");
		expect(template).toContain("CONTEXT: user request");
		expect(template).toContain(
			"Include any needed Backlog task excerpts, docs, decisions, or planning constraints directly in worker prompts",
		);
		expect(template).toContain("BACKLOG CONTEXT: only the task excerpts");
		expect(template).toContain("GOAL: the task-boundary");
		expect(template).toContain("MUST NOT: no implementation");
	});
});

describe("tools feature", () => {
	it("installs managed opencode model router plugin", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await installTools(cwd);

		const plugin = await readFile(
			join(cwd, ".opencode", "plugin", "gb-model-router.ts"),
			"utf8",
		);
		expect(plugin).toContain("<!-- ghostbox:managed model-router -->");
		expect(plugin).toContain("gb_model_set_session");
		expect(plugin).toContain("Use gb model for persistent repo defaults");
	});

	it("refreshes managed model router plugin content", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode", "plugin"), { recursive: true });
		await writeFile(
			join(cwd, ".opencode", "plugin", "gb-model-router.ts"),
			"<!-- ghostbox:managed model-router -->\nold",
			"utf8",
		);

		await installTools(cwd);

		await expect(
			readFile(join(cwd, ".opencode", "plugin", "gb-model-router.ts"), "utf8"),
		).resolves.toContain("gb_models_list");
	});

	it("does not overwrite unmanaged model router plugin files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode", "plugin"), { recursive: true });
		await writeFile(
			join(cwd, ".opencode", "plugin", "gb-model-router.ts"),
			"export default async () => ({})",
			"utf8",
		);

		await expect(installTools(cwd)).rejects.toThrow(
			"Refusing to overwrite unmanaged file",
		);
	});

	it("creates opencode MCP config with Playwright and Context7", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");

		await upsertOpencodeMcpConfig(path);

		const content = await readFile(path, "utf8");
		expect(content).toContain('\n\t"mcp"');
		expect(content).not.toContain('\n  "mcp"');

		const config = JSON.parse(content);
		expect(config.$schema).toBe("https://opencode.ai/config.json");
		expect(config.mcp).toMatchObject(ghostboxMcpTools());
		expect(config.agent.build.permission.task).toEqual(
			standardAgentTaskPolicy(),
		);
		expect(config.agent.plan.permission.task).toEqual(
			standardAgentTaskPolicy(),
		);
		expect(standardAgentTaskPolicy()).toMatchObject({ scribe: "ask" });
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

		await upsertOpencodeMcpConfig(path);

		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.model).toBe("custom/model");
		expect(config.mcp.codegraph).toEqual({ enabled: true });
		expect(config.mcp.playwright).toEqual(ghostboxMcpTools().playwright);
		expect(config.mcp.context7).toEqual(ghostboxMcpTools().context7);
	});

	it("preserves unrelated standard agent permissions and appends Ghostbox task rules", () => {
		const config = withStandardAgentTaskPolicy({
			agent: {
				build: {
					permission: {
						edit: "ask",
						task: { general: "ask" },
					},
				},
				custom: { model: "custom/model" },
			},
		});

		expect(config.agent).toMatchObject({
			build: {
				permission: {
					edit: "ask",
					task: { general: "ask", ...standardAgentTaskPolicy() },
				},
			},
			plan: { permission: { task: standardAgentTaskPolicy() } },
			custom: { model: "custom/model" },
		});
	});

	it("migrates the old gb-steward standard agent task permission", () => {
		const config = withStandardAgentTaskPolicy({
			agent: {
				build: {
					permission: {
						task: { "gb-steward": "ask" },
					},
				},
			},
		});

		expect(
			(config.agent as { build: { permission: { task: unknown } } }).build
				.permission.task,
		).toEqual(standardAgentTaskPolicy());
	});

	it("does not overwrite conflicting standard agent task permissions", () => {
		expect(() =>
			withStandardAgentTaskPolicy({
				agent: { build: { permission: { task: { "gb-*": "ask" } } } },
			}),
		).toThrow("Refusing to overwrite existing task permission");
	});

	it("does not overwrite conflicting MCP entries", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({ mcp: { playwright: { command: ["custom"] } } }),
			"utf8",
		);

		await expect(upsertOpencodeMcpConfig(path)).rejects.toThrow(
			"Refusing to overwrite existing MCP entry",
		);
	});

	it("fails clearly on invalid JSON", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(path, "{", "utf8");

		await expect(upsertOpencodeMcpConfig(path)).rejects.toThrow(
			"Could not parse",
		);
	});
});

describe("forbin templates", () => {
	it("installs managed orchestrator, reviewer, git command agents, worker agents, and UI debug skill", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await installForbin(cwd);

		await expect(
			readFile(join(cwd, ".opencode", "agent", "forbin.md"), "utf8"),
		).resolves.toBe(forbinAgentTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "command", "forbin.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "agent", "gb-builder.md"), "utf8"),
		).resolves.toContain("You are gb-builder");
		await expect(
			readFile(join(cwd, ".opencode", "agent", "gb-forbin-loop.md"), "utf8"),
		).resolves.toBe(gbForbinLoopTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "agent", "gb-task-runner.md"), "utf8"),
		).resolves.toBe(gbTaskRunnerTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "agent", "gb-reviewer.md"), "utf8"),
		).resolves.toBe(gbReviewerTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "command", "forbin-loop.md"), "utf8"),
		).resolves.toBe(forbinLoopCommandTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "agent", "gb-committer.md"), "utf8"),
		).resolves.toBe(gbCommitterTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "agent", "gb-commit-pusher.md"), "utf8"),
		).resolves.toBe(gbCommitPusherTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "command", "commit.md"), "utf8"),
		).resolves.toBe(commitCommandTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "command", "commit-push.md"), "utf8"),
		).resolves.toBe(commitPushCommandTemplate());
		await expect(
			readFile(
				join(cwd, ".opencode", "skills", "gb-ui-debug", "SKILL.md"),
				"utf8",
			),
		).resolves.toBe(gbUiDebugSkillTemplate());
		expectManagedFrontmatter(forbinAgentTemplate(), "forbin");
		expectManagedFrontmatter(forbinLoopCommandTemplate(), "forbin");
		expectManagedFrontmatter(gbUiDebugSkillTemplate(), "forbin");
	});

	it("documents gb-reviewer task and standalone review modes", () => {
		const template = gbReviewerTemplate();

		expect(template).toContain("You are gb-reviewer");
		expect(template).toContain("edit: deny");
		expect(template).toContain("hidden: true");
		expect(template).toContain("Context modes");
		expect(template).toContain("Task mode");
		expect(template).toContain("backlog task view <id> --plain");
		expect(template).toContain("Standalone mode");
		expect(template).toContain(
			"Do not require, invent, or force a Backlog task",
		);
		expect(template).toContain("diff, branch, commit, files");
		expectTacticalWorkerBacklogBoundary(template);
	});

	it("documents gb-reviewer severity, verdict, and output contract", () => {
		const template = gbReviewerTemplate();

		expect(template).toContain("Severity model");
		expect(template).toContain("`must-fix`: concrete evidence");
		expect(template).toContain("`should-fix`");
		expect(template).toContain("`nit`");
		expect(template).toContain("`question`");
		expect(template).toContain("`no finding`");
		expect(template).toContain("Verdicts");
		expect(template).toContain("`pass`");
		expect(template).toContain("`pass-with-nits`");
		expect(template).toContain("`changes-requested`");
		expect(template).toContain("`needs-more-evidence`");
		expect(template).toContain("Context mode:");
		expect(template).toContain("Reviewed scope:");
		expect(template).toContain("Must-fix findings:");
		expect(template).toContain("Should-fix findings:");
		expect(template).toContain("Useful nits or questions:");
		expect(template).toContain("Acceptance criteria or intent check:");
		expect(template).toContain("Verification gaps:");
		expect(template).toContain("Final recommendation:");
	});

	it("keeps gb-reviewer blocker-focused and verdict-oriented", () => {
		const template = gbReviewerTemplate();

		expect(template).toContain("steps: 18");
		expect(template).toContain("blocker-focused finalization review");
		expect(template).toContain("rather than an exhaustive broad audit");
		expect(template).toContain(
			"task-owned or caller-supplied files/diffs, acceptance criteria or stated intent, supplied verification evidence",
		);
		expect(template).toContain(
			"Preserve enough response budget to produce the required verdict and final recommendation",
		);
		expect(template).toContain(
			"Once material evidence is sufficient for a reliable verdict, stop expanding inspection",
		);
		expect(template).toContain(
			"do not review unrelated dirty files unless the caller includes them or they materially affect the verdict",
		);
		expect(template).toContain("Do not rerun tests by default");
		expect(template).toContain(
			"requested, missing, failed, contradictory, or materially insufficient for the verdict",
		);
	});

	it("guides Forbin to invoke gb-reviewer with a bounded prompt", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain("blocker-focused review prompt");
		expect(template).toContain("owned files or diff scope");
		expect(template).toContain("verification already run");
		expect(template).toContain("unrelated dirty files or areas to ignore");
		expect(template).toContain(
			"specific acceptance criteria or risks that need judgment",
		);
	});

	it("does not overwrite unmanaged forbin files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await writeFile(
			join(cwd, ".opencode", "agent", "forbin.md"),
			"user content",
			"utf8",
		);

		await expect(installForbin(cwd)).rejects.toThrow(
			"Refusing to overwrite unmanaged file",
		);
	});

	it("removes managed stale forbin command shims", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const commandDir = join(cwd, ".opencode", "command");
		const managedShim = join(commandDir, "forbin.md");
		await mkdir(commandDir, { recursive: true });
		await writeFile(
			managedShim,
			"<!-- ghostbox:managed forbin -->\nstale",
			"utf8",
		);

		await installForbin(cwd);

		await expect(readFile(managedShim, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves unmanaged stale forbin command shims", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const commandDir = join(cwd, ".opencode", "command");
		const unmanagedShim = join(commandDir, "forbin.md");
		await mkdir(commandDir, { recursive: true });
		await writeFile(unmanagedShim, "user command", "utf8");

		await installForbin(cwd);

		await expect(readFile(unmanagedShim, "utf8")).resolves.toBe("user command");
	});

	it("documents forbin delegation prompt contracts", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain("Delegation prompt contract");
		expect(template).toContain("CONTEXT: task ID");
		expect(template).toContain("REQUEST: exactly what to find");
		expect(template).toContain(
			"Worker prompts must carry only tactical slice instructions",
		);
		expect(template).toContain(
			"must not redefine acceptance criteria, durable what/why/constraints, or task scope",
		);
		expect(template).toContain("For parallel implementation delegations");
		expect(template).toContain("Treat subagent output as a claim");
	});

	it("documents selective pre-implementation delegation and direct execution escape hatches", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain("Pre-implementation delegation checkpoint");
		expect(template).toContain(
			"Before non-trivial edits or worker delegation, record the current executable how in the Backlog Implementation Plan",
		);
		expect(template).toContain(
			"Icculus-created tasks define durable what, why, and constraints",
		);
		expect(template).toContain(
			"may include a suggested implementation approach when it improves handoff or user review",
		);
		expect(template).toContain(
			"Forbin must validate or revise that approach against current code",
		);
		expect(template).toContain("owns the executable plan for the active task");
		expect(template).toContain(
			"direct execution is fine for small obvious one-file edits, already-known changes",
		);
		expect(template).toContain("delegation overhead would exceed the benefit");
		expect(template).toContain(
			"Ask `gb-scout` for read-only exploration before editing when relevant files, blast radius, multi-module behavior, generated workflow or config changes, or prior failed attempts make direct editing less reliable",
		);
		expect(template).toContain(
			"Ask `gb-builder` for clear non-trivial implementation slices with owned files/modules, forbidden or shared areas",
		);
		expect(template).toContain(
			"Ask `gb-tester` for focused test additions or repair with owned test files/modules",
		);
		expect(template).toContain(
			"Forbin remains the parent owner: verify worker changes, diagnostics, acceptance criteria, scope boundaries, and any integration or fan-in work",
		);
		expect(template).toContain(
			"Primary/orchestrator accountability stays with Forbin",
		);
		expect(template).toContain(
			"Forbin owns plan updates, Backlog scope changes, follow-up task decisions, integration/fan-in verification, and acceptance-criteria completion",
		);
	});

	it("documents shared subagent scope discipline guardrails", () => {
		for (const template of [
			gbTaskRunnerTemplate(),
			gbReviewerTemplate(),
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbBuilderTemplate(),
			gbTesterTemplate(),
		]) {
			expect(template).toContain("Subagent scope discipline");
			expect(template).toContain(
				"Work only within the explicit prompt scope and this agent's stated purpose",
			);
			expect(template).toContain(
				"do not turn adjacent discoveries into unapproved research, implementation, tests, documentation, or task work",
			);
			expect(template).toContain(
				"Stop and report back when the work reveals scope expansion, ambiguous ownership",
			);
			expect(template).toContain(
				"Do not update Backlog scope, acceptance criteria, implementation plans",
			);
		}
	});

	it("limits gb-reviewer documentation inspection to reviewed scope and material risk", () => {
		const template = gbReviewerTemplate();

		expect(template).toContain("Documentation review scope");
		expect(template).toContain(
			"docs are inside the reviewed files or stated scope",
		);
		expect(template).toContain(
			"the task acceptance criteria or Definition of Done references docs",
		);
		expect(template).toContain(
			"docs are cited as verification or review evidence",
		);
		expect(template).toContain(
			"stale docs could materially invalidate the reviewed change",
		);
		expect(template).toContain(
			"do not turn possible documentation drift into a broad documentation audit",
		);
		expect(template).toContain("report it as a non-blocking follow-up");
		expect(template).toContain(
			"outside-scope documentation drift is not a blocker by default",
		);
	});

	it("keeps builder and tester inside delegated owned slices", () => {
		const builder = gbBuilderTemplate();
		const tester = gbTesterTemplate();

		for (const template of [builder, tester]) {
			expect(template).toContain("Owned-scope boundaries");
			expect(template).toContain(
				"Treat the caller prompt as the source of truth",
			);
			expect(template).toContain("forbidden/shared areas");
			expect(template).toContain("stop and report the conflict to Forbin");
			expect(template).toContain(
				"Do not complete acceptance criteria, change Backlog plans, or decide follow-up tasks",
			);
		}

		expect(builder).toContain(
			"Edit only the assigned slice and directly necessary owned files/modules",
		);
		expect(builder).toContain("instead of editing beyond the delegated slice");
		expect(tester).toContain(
			"Edit only the assigned tests or directly necessary test fixtures",
		);
		expect(tester).toContain("instead of widening the test slice");
	});

	it("keeps read-only worker recommendations within requested evidence", () => {
		for (const template of [
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbReviewerTemplate(),
		]) {
			expect(template).toContain("Read-only boundary");
			expect(template).toContain(
				"Keep findings scoped to the requested evidence, research, or critique",
			);
			expect(template).toContain(
				"without redefining implementation scope, acceptance criteria, or task ownership",
			);
			expect(template).toContain(
				"Do not make edits, mutate Backlog, or convert follow-up ideas into new work",
			);
		}

		expect(gbScoutTemplate()).toContain(
			"do not redefine the implementation plan or acceptance criteria",
		);
		expect(gbLibrarianTemplate()).toContain(
			"Keep research focused on the requested library/API/tool behavior",
		);
		expect(gbOracleTemplate()).toContain(
			"do not rewrite the task, acceptance criteria, or implementation plan yourself",
		);
	});

	it("documents strengthened forbin execution orchestration", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain(
			"Default to exactly one focused implementation slice in progress",
		);
		expect(template).toContain("Parallelize read-only research aggressively");
		expect(template).toContain(
			"Record execution learnings, decisions, issues, failed attempts, and verification results",
		);
		expect(template).toContain(
			"do not create unmanaged plan, notepad, or wisdom files",
		);
		expect(template).toContain(
			"Accept worker output only after checking the changed files",
		);
		expect(template).toContain(
			"verify worker changes, diagnostics, acceptance criteria, scope boundaries",
		);
		expect(template).toContain("Stop before expanding scope beyond the task");
		expect(template).toContain(
			"Do not mark an acceptance criterion complete until implementation and verification evidence support it",
		);
		expect(template).toContain(
			"Include any needed Backlog task excerpts, acceptance criteria, docs, decisions, or constraints directly in worker prompts",
		);
		expect(template).toContain("BACKLOG CONTEXT: only the task excerpts");
		expectBacklogContextLookup(template);
		expectBacklogCommandHygiene(template);
	});

	it("documents forbin task finalization and maintenance", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain("Task finalization and maintenance");
		expect(template).toContain("ask Scribe to assess");
		expect(template).toContain(
			"require explicit approval before Scribe writes",
		);
		expect(template).toContain("backlog instructions task-finalization");
		expect(template).toContain("check Definition of Done items");
		expect(template).toContain(
			"move the task to the configured terminal status",
		);
		expect(template).toContain("Do not archive completed work");
	});

	it("documents single-task ask-before-review behavior", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain("Review before finalization");
		expect(template).toContain(
			"Single-task Forbin should ask the user before invoking `gb-reviewer`",
		);
		expect(template).toContain(
			"unless the task or user explicitly requires review",
		);
		expect(template).toContain(
			"hard and soft triggers are evidence for asking, not permission to auto-review",
		);
		expect(template).toContain("Review trigger model");
		expect(template).toContain("objective trigger evidence");
		expect(template).toContain("If the user declines an optional review");
	});

	it("keeps normal forbin execution single-task", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain(
			"Normal/main Forbin execution is single-task execution",
		);
		expect(template).toContain(
			"work on exactly one assigned Backlog task, finalize it or report another terminal state, then stop",
		);
		expect(template).toContain(
			"Default to exactly one Backlog task per normal Forbin run",
		);
		expect(template).toContain(
			"including direct conversations with the primary Forbin agent",
		);
		expect(template).toContain("Terminal task states");
		expect(template).toContain("`done`");
		expect(template).toContain("`blocked`");
		expect(template).toContain("`failed`");
		expect(template).toContain("`needs-split`");
		expect(template).toContain("`unsafe`");
		expect(template).toContain(
			"After reporting any terminal state in normal/main Forbin execution, stop",
		);
		expect(template).toContain(
			"Scribe assessment or documentation-write approval authorizes only the documentation maintenance",
		);
		expect(template).not.toContain("instead of invoking `/forbin`");
	});

	it("documents forbin task-size preflight and split policy", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain("Task-size preflight");
		expect(template).toContain(
			"Before implementation file edits begin, classify the current Backlog task as `ready`, `needs-split`, `blocked`, or `unsafe`",
		);
		expect(template).toContain(
			"`ready`: the task is bounded enough for one focused execution context and may proceed to implementation",
		);
		expect(template).toContain(
			"`needs-split`: the task is oversized, ambiguous, spans multiple subsystems",
		);
		expect(template).toContain(
			"Do not implement it in this pass; report why it needs subdivision",
		);
		expect(template).toContain("ask before creating or changing Backlog tasks");
		expect(template).toContain(
			"`blocked`: required information, dependency completion, tool access, or approval is missing",
		);
		expect(template).toContain(
			"`unsafe`: continuing risks user data, repository state, secrets",
		);
		expect(template).toContain(
			"Internal execution slices are allowed without creating Backlog tasks",
		);
		expect(template).toContain("Any auto-split behavior is opt-in");
		expect(template).toContain(
			"Do not silently create and execute new Backlog tasks",
		);
		expect(template).toContain("split-and-run mode");
		expect(template).toContain(
			"Apply this preflight policy in normal single-task Forbin execution and in any focused task runner used by `/forbin-loop`",
		);
		expect(template).toContain(
			"`needs-split` is terminal for that task and must participate in downstream dependency skip propagation",
		);
	});

	it("documents dependency-aware forbin loop orchestration", () => {
		const controller = gbForbinLoopTemplate();
		const runner = gbTaskRunnerTemplate();
		const command = forbinLoopCommandTemplate();

		expect(command).toContain("agent: gb-forbin-loop");
		expect(command).toContain("subtask: false");
		expect(command).toContain("dependency-aware Forbin loop");
		expect(command).toContain("only intended user entry point");
		expect(command).toContain("hidden `gb-forbin-loop` controller");
		expect(command).toContain(
			"keeps queue-level progress visible in the parent/current session",
		);
		expect(command).toContain(
			"Run the loop controller visibly in the parent session",
		);
		expect(command).toContain("fresh per-task workers");
		expect(command).toContain("propagate skips to downstream dependent tasks");
		expect(controller).toContain("mode: subagent");
		expect(controller).toContain("hidden: true");
		expect(controller).toContain("edit: deny");
		expect(controller).toContain("gb-task-runner: allow");
		expect(controller).toContain("gb-reviewer: allow");
		expect(controller).toContain("You are gb-forbin-loop");
		expect(controller).toContain("Hidden controller contract");
		expect(controller).toContain("not a directly selectable primary agent");
		expect(controller).toContain("not a general subagent autocomplete target");
		expect(controller).toContain("`subtask: false`");
		expect(controller).toContain(
			"queue-level controller progress remains visible in the parent/current session",
		);
		expect(controller).toContain("user-visible controller context");
		expect(controller).toContain("fresh focused task-runner subagent");
		expect(controller).toContain("Initial loop mode is serial-only");
		expect(controller).toContain("Do not create parallel waves");
		expect(controller).toContain(
			"parallel loop execution requires a future explicit opt-in mode or task",
		);
		expect(controller).toContain("Review policy defaults to `review=auto`");
		expect(controller).toContain("`review=ask`");
		expect(controller).toContain("`review=off`");
		expect(controller).toContain("`review=always`");
		expect(controller).toContain(
			"any hard trigger, or two or more soft triggers",
		);
		expect(controller).toContain(
			"Do not invoke automatic review for low-risk changes",
		);
		expect(command).toContain("Review policy: default to `review=auto`");
		expect(command).toContain(
			"objective hard triggers or two or more soft triggers",
		);
		expect(controller).toContain(
			"Before each task, check worktree cleanliness",
		);
		expect(controller).toContain("Check again after each worker returns");
		expect(controller).toContain("through opencode's task/subagent mechanism");
		expect(controller).toContain(
			"Build the task queue and dependency graph from the requested tasks",
		);
		expect(controller).toContain(
			"skipped, blocked, failed, left unfinalized, marked `needs-split`, or marked `unsafe`",
		);
		expect(controller).toContain(
			"skip every downstream task that depends on it",
		);
		expect(controller).toContain(
			"If a dependency is outside the requested queue, proceed only when that dependency is already `Done`",
		);
		expect(controller).toContain(
			"Skip reports must include the skipped task ID, the upstream cause",
		);
		expect(controller).toContain("split-and-run requires an explicit mode");
		expect(controller).toContain(
			"Own queue ordering, dependency graph evaluation, skip/pause decisions, worktree safety checks, and the final loop report",
		);
		expect(controller).toContain(
			"Preserve normal Forbin single-task semantics: `/forbin-loop` is the explicit multi-task entry point",
		);
		expect(controller).toContain("not behavior implied by direct Forbin use");
		expect(controller).toContain("Worker prompt contract");
		expect(runner).toContain("You are gb-task-runner");
		expect(runner).toContain("execute exactly one assigned Backlog task");
		expect(runner).toContain("fresh focused context for `/forbin-loop`");
		expect(runner).toContain("visible worker checkpoints");
		expect(runner).toContain("Structured summary required");
		expect(runner).toContain("Task ID");
		expect(runner).toContain("Terminal status");
		expect(runner).toContain("Files changed");
		expect(runner).toContain("Validation run and results");
		expect(runner).toContain(
			"Acceptance criteria checked and finalization status",
		);
		expect(runner).toContain(
			"Dependency or split implications for downstream tasks",
		);
	});

	it("documents forbin loop progress and worker spawning guardrails", () => {
		const controller = gbForbinLoopTemplate();
		const runner = gbTaskRunnerTemplate();
		const command = forbinLoopCommandTemplate();

		expect(controller).toContain("Progress reporting");
		expect(controller).toContain(
			"send concise visible progress updates before and after major loop steps",
		);
		expect(controller).toContain("queue loaded");
		expect(controller).toContain("dependency graph evaluated");
		expect(controller).toContain("worker returned terminal status");
		expect(controller).toContain("skip propagation decision");
		expect(controller).toContain("validation/finalization summary");
		expect(controller).toContain("Do not paste worker scratch reasoning");
		expect(controller).toContain("Use durable Backlog notes only");
		expect(controller).toContain("loop start, task start, task completion");
		expect(controller).toContain("task block/failure/skip");

		expect(controller).toContain("Worker spawning contract");
		expect(controller).toContain(
			"Do not spawn `gb-task-runner` with shell commands such as `opencode run --agent gb-task-runner`",
		);
		expect(controller).toContain(
			"Use the task/subagent tool mechanism to invoke `gb-task-runner` whenever it is available",
		);
		expect(controller).toContain(
			"pause and report the limitation, or explicitly report a degraded equivalent fresh one-task child-context fallback",
		);
		expect(controller).toContain(
			"Do not silently fall back to a primary `forbin` worker",
		);
		expect(controller).toContain("structured summary contract");

		expect(command).toContain("Do not stream worker scratch context");
		expect(command).toContain(
			"Do not shell out to `opencode run --agent gb-task-runner`",
		);
		expect(command).toContain("pause or explicitly report a degraded");
		expect(runner).toContain("task loaded, preflight classified");
		expect(runner).toContain("verification started/completed");
		expect(runner).toContain("structured summary returned");
	});

	it("documents review trigger rules and low-risk exclusions", () => {
		const singleTask = forbinAgentTemplate();
		const loop = gbForbinLoopTemplate();

		for (const template of [singleTask, loop]) {
			expect(template).toContain(
				"generated Ghostbox workflow templates changed",
			);
			expect(template).toContain("permissions, safety rules");
			expect(template).toContain("public CLI behavior, command flags");
			expect(template).toContain("dependency or config changes");
			expect(template).toContain("security, secrets, auth");
			expect(template).toContain("filesystem writes, or data-loss risk");
			expect(template).toContain("broad cross-subsystem changes");
			expect(template).toContain("parallel worker fan-in");
			expect(template).toContain("verification could not be run");
			expect(template).toContain("repeated failed implementation attempts");
			expect(template).toContain(
				"Low-risk changes should not trigger automatic review",
			);
			expect(template).toContain(
				"In explicit auto review policy, such as `/forbin-loop review=auto`, invoke `gb-reviewer`",
			);
			expect(template).toContain("small docs-only updates");
			expect(template).toContain("narrow test-only additions");
			expect(template).toContain(
				"simple one-file internal implementation changes",
			);
		}
	});

	it("controls parallel execution waves conservatively", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain("Parallel execution waves");
		expect(template).toContain("bounded fan-out and fan-in");
		expect(template).toContain("non-overlapping owned files/modules");
		expect(template).toContain("Serialize instead of parallelizing");
		expect(template).toContain("shared, forbidden, or unassigned file");
		expect(template).toContain("Forbin owns re-planning");
		expect(template).toContain("run integrated checks");
		expect(template).toContain(
			"Stop and re-plan if parallel execution reveals shared-file ownership",
		);
	});

	it("keeps documentation dry-run output outside task execution", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain("Documentation workflow boundary");
		expect(template).toContain("/map-repo");
		expect(template).toContain("not as implicit task execution");
		expect(template).toContain(
			"Do not update task notes, create Backlog tasks, or implement the proposal",
		);
	});

	it("sets forbin and worker OpenAI model defaults", () => {
		expect(forbinAgentTemplate()).toContain("mode: primary");
		for (const template of [
			gbForbinLoopTemplate(),
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbReviewerTemplate(),
			gbBuilderTemplate(),
			gbTaskRunnerTemplate(),
			gbTesterTemplate(),
		]) {
			expect(template).toContain("mode: subagent");
			expect(template).toContain("hidden: true");
		}
		expectAgentDefaults(forbinAgentTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "high",
			textVerbosity: "low",
		});
		expectAgentDefaults(gbScoutTemplate(), {
			model: "openai/gpt-5.4-mini",
			reasoningEffort: "low",
			textVerbosity: "low",
			steps: 8,
		});
		expectAgentDefaults(gbLibrarianTemplate(), {
			model: "openai/gpt-5.4-mini",
			reasoningEffort: "medium",
			textVerbosity: "low",
			steps: 8,
		});
		expectAgentDefaults(gbOracleTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "high",
			textVerbosity: "low",
			steps: 8,
		});
		expectAgentDefaults(gbForbinLoopTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "high",
			textVerbosity: "low",
			steps: 20,
		});
		expectAgentDefaults(gbReviewerTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "high",
			textVerbosity: "low",
			steps: 18,
		});
		expectAgentDefaults(gbBuilderTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "medium",
			textVerbosity: "low",
			steps: 16,
		});
		expectAgentDefaults(gbTaskRunnerTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "high",
			textVerbosity: "low",
			steps: 24,
		});
		expectAgentDefaults(gbTesterTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "medium",
			textVerbosity: "low",
			steps: 16,
		});
	});

	it("uses native-build-style bash permissions with critical guardrails", () => {
		for (const template of [
			forbinAgentTemplate(),
			gbBuilderTemplate(),
			gbTaskRunnerTemplate(),
			gbTesterTemplate(),
		]) {
			expect(template).toContain("edit: allow");
			expect(template).toContain('external_directory:\n    "*": ask');
			expect(template).toContain('"*": allow');
			expect(template).toContain('"git *": ask');
			expect(template).toContain('"git status*": allow');
			expect(template).toContain('"git diff*": allow');
			expect(template).toContain('"git log*": allow');
			expect(template).not.toContain('"git add*": ask');
			expect(template).toContain('"rm *": ask');
			expect(template).toContain('"sudo *": deny');
			expect(template).toContain('"su *": deny');
			expect(template).toContain('"pnpm install*": ask');
			expect(template).toContain('"pnpm add*": ask');
			expect(template).toContain('"pnpm remove*": ask');
			expect(template).toContain('"go get*": ask');
			expect(template).toContain('"npx *": ask');
			expect(template).toContain('"zsh -c*": ask');
			expect(template).toContain('"node -e*": ask');
			expect(template).toContain('"python3 -c*": ask');
			expect(template).not.toContain('"git diff*": ask');
			expect(template).not.toContain('"gofmt *": ask');
		}

		for (const template of [
			gbForbinLoopTemplate(),
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbReviewerTemplate(),
		]) {
			expect(template).toContain("edit: deny");
			expect(template).toContain('external_directory:\n    "*": ask');
			expect(template).toContain('"*": allow');
			expect(template).toContain('"git *": ask');
			expect(template).toContain('"git status*": allow');
			expect(template).toContain('"git diff*": allow');
			expect(template).not.toContain('"git add*": ask');
			expect(template).toContain('"rm *": deny');
			expect(template).toContain('"sudo *": deny');
			expect(template).toContain('"su *": deny');
			expect(template).toContain('"zsh -c*": ask');
		}
	});

	it("adds explicit commit commands with elevated git permissions", () => {
		const committer = gbCommitterTemplate();
		const pusher = gbCommitPusherTemplate();

		expect(commitCommandTemplate()).toContain("agent: gb-committer");
		expect(commitCommandTemplate()).toContain("subtask: true");
		expect(commitPushCommandTemplate()).toContain("agent: gb-commit-pusher");
		expect(commitPushCommandTemplate()).toContain("subtask: true");
		expect(committer).toContain("mode: subagent");
		expect(committer).toContain("hidden: true");
		expectAgentDefaults(committer, {
			model: "openai/gpt-5.4-mini",
			reasoningEffort: "low",
			textVerbosity: "low",
		});
		expect(committer).toContain('external_directory:\n    "*": ask');
		expect(committer).toContain("You are gb-committer");
		expect(committer).toContain('"git rev-parse*": allow');
		expect(committer).toContain('"git branch --show-current*": allow');
		expect(committer).toContain('"git symbolic-ref*": allow');
		expect(committer).toContain('"git remote*": allow');
		expect(committer).toContain('"git config --get*": allow');
		expect(committer).toContain('"git commit *": allow');
		expect(committer).toContain('"git push*": deny');
		expect(committer).toContain("Never push");
		expect(committer).toContain(
			"Do not run tests, builds, linters, formatters, or other verification commands unless the user explicitly asks",
		);
		expect(committer).toContain(
			"no tests were run because this command is commit-only",
		);
		expect(pusher).toContain("mode: subagent");
		expect(pusher).toContain("hidden: true");
		expectAgentDefaults(pusher, {
			model: "openai/gpt-5.4-mini",
			reasoningEffort: "low",
			textVerbosity: "low",
		});
		expect(pusher).toContain('external_directory:\n    "*": ask');
		expect(pusher).toContain("You are gb-commit-pusher");
		expect(pusher).toContain('"git rev-parse*": allow');
		expect(pusher).toContain('"git branch --show-current*": allow');
		expect(pusher).toContain('"git symbolic-ref*": allow');
		expect(pusher).toContain('"git remote*": allow');
		expect(pusher).toContain('"git config --get*": allow');
		expect(pusher).toContain('"git commit *": allow');
		expect(pusher).toContain('"git push *": allow');
		expect(pusher).toContain('"git push --force*": ask');
		expect(pusher).toContain(
			"Do not run tests, builds, linters, formatters, or other verification commands unless the user explicitly asks",
		);
		expect(pusher).toContain(
			"no tests were run because this command is commit-only",
		);
		expect(pusher).toContain(
			"push the current branch to its configured upstream",
		);
	});

	it("documents commit message defaults without requiring history reads", () => {
		for (const template of [
			forbinAgentTemplate(),
			gbForbinLoopTemplate(),
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbReviewerTemplate(),
			gbBuilderTemplate(),
			gbTaskRunnerTemplate(),
			gbTesterTemplate(),
			gbCommitterTemplate(),
			gbCommitPusherTemplate(),
		]) {
			expect(template).toContain("Git workflow");
			expect(template).toContain(
				"recent commits only when repo-specific style is unclear",
			);
			expect(template).toContain("type: summary");
			expect(template).toContain("docs: update backlog context");
			expect(template).toContain(
				"Never include unrelated user or agent changes",
			);
		}
	});

	it("documents gb-scout exploration contract", () => {
		const template = gbScoutTemplate();

		expect(template).toContain("Use when:");
		expect(template).toContain("Avoid when:");
		expect(template).toContain(
			"Choose the cheapest useful local exploration path",
		);
		expect(template).toContain("do not require optional CodeGraph support");
		expect(template).toContain("Output format:");
		expect(template).toContain("Blast radius");
		expectTacticalWorkerBacklogBoundary(template);
	});

	it("documents gb-librarian research contract", () => {
		const template = gbLibrarianTemplate();

		expect(template).toContain("Version-specific behavior");
		expect(template).toContain("Prefer official docs");
		expect(template).toContain("Version context");
		expect(template).toContain("Recommended default");
		expectTacticalWorkerBacklogBoundary(template);
	});

	it("documents gb-oracle advisor and pre-planning critic contract", () => {
		const template = gbOracleTemplate();

		expect(template).toContain("Metis-style pre-planning critique");
		expect(template).toContain("hidden intent");
		expect(template).toContain("Effort and confidence");
		expect(template).toContain("Do not delegate or implement");
		expectTacticalWorkerBacklogBoundary(template);
	});

	it("documents gb-builder focused execution contract", () => {
		const template = gbBuilderTemplate();

		expect(template).toContain(
			"The task is scoped, approved, and ready to implement",
		);
		expect(template).toContain("smallest correct change");
		expect(template).toContain("Do not suppress type errors");
		expect(template).toContain("Not verified");
		expectTacticalWorkerBacklogBoundary(template);
	});

	it("documents gb-tester verification contract", () => {
		const template = gbTesterTemplate();

		expect(template).toContain(
			"acceptance criteria translated into executable checks",
		);
		expect(template).toContain(
			"happy path and at least one failure or edge case",
		);
		expect(template).toContain(
			'Do not write vague checks like "verify it works"',
		);
		expect(template).toContain("Pre-existing failures");
		expectTacticalWorkerBacklogBoundary(template);
	});

	it("keeps gb-ui-debug opt-in with evidence output", () => {
		const template = gbUiDebugSkillTemplate();

		expect(template).toContain("Use only when the user explicitly asks");
		expect(template).toContain(
			"Evidence: console/network/screenshot/accessibility findings",
		);
		expect(template).toContain(
			"Compare observed behavior against expected behavior",
		);
		expect(template).toContain("Next fix: smallest recommended change");
	});
});

describe("scribe templates", () => {
	it("installs managed repo documentation and init-gb workflow files", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await installScribe(cwd);

		await expect(
			readFile(join(cwd, ".opencode", "agent", "scribe.md"), "utf8"),
		).resolves.toBe(scribeAgentTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "agent", "gb-init.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "command", "init-gb.md"), "utf8"),
		).resolves.toBe(initGbCommandTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "command", "init.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "command", "map-repo.md"), "utf8"),
		).resolves.toBe(mapRepoCommandTemplate());
		await expect(
			readFile(join(cwd, ".opencode", "command", "project-charter.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		expectManagedFrontmatter(scribeAgentTemplate(), "scribe");
		expectManagedFrontmatter(initGbCommandTemplate(), "scribe");
		expectManagedFrontmatter(mapRepoCommandTemplate(), "scribe");
	});

	it("removes the retired managed /init override", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const initPath = join(cwd, ".opencode", "command", "init.md");
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(initPath, "<!-- ghostbox:managed scribe -->\nold", "utf8");

		await installScribe(cwd);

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

		await installScribe(cwd);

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

		await installScribe(cwd);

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

		await installScribe(cwd);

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

		await installScribe(cwd);

		await expect(readFile(oldPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(oldCommandPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(
			readFile(join(cwd, ".opencode", "agent", "scribe.md"), "utf8"),
		).resolves.toBe(scribeAgentTemplate());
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

		await installScribe(cwd);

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

		await installScribe(cwd);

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

		await installScribe(cwd);

		await expect(readFile(oldPath, "utf8")).resolves.toBe("user content");
		await expect(readFile(oldCommandPath, "utf8")).resolves.toBe(
			"user content",
		);
	});

	it("documents Backlog-native repo knowledge boundaries", () => {
		const agent = scribeAgentTemplate();
		const mapRepo = mapRepoCommandTemplate();

		expect(agent).toContain("Use the `backlog` CLI");
		expect(agent).toContain("Do not edit `.backlog/**/*.md` files directly");
		expect(agent).toContain("Keep `AGENTS.md` operational");
		expect(agent).toContain("Backlog docs and durable decisions");
		expect(agent).toContain("Doc IDs and suggested search terms");
		expect(agent).toContain("backlog doc list --plain");
		expectBacklogCommandHygiene(agent);
		expect(mapRepo).toContain("agent: scribe");
		expect(mapRepo).toContain("Request: $ARGUMENTS");
		expect(mapRepo).not.toContain("architecture, entry points");
		expect(agent).not.toContain("CONTEXT.md");
		expect(agent).not.toContain("grill-docs");
		expect(agent).not.toContain("/project-charter");
	});

	it("keeps scribe git publication behind normal agent prompts", () => {
		const template = scribeAgentTemplate();

		expect(template).toContain('external_directory:\n    "*": ask');
		expect(template).toContain('"*": allow');
		expect(template).toContain('"git *": ask');
		expect(template).toContain('"git status*": allow');
		expect(template).toContain('"git diff*": allow');
		expect(template).toContain('"rm *": ask');
		expect(template).toContain('"sudo *": deny');
		expect(template).toContain('"zsh -c*": ask');
		expect(template).toContain("Git workflow");
		expect(template).toContain(
			'Prefer the dedicated "/commit" and "/commit-push" commands',
		);
		expect(template).toContain("docs: update backlog context");
	});

	it("keeps detailed documentation workflow behavior in Scribe", () => {
		const scribe = scribeAgentTemplate();
		const mapRepo = mapRepoCommandTemplate();

		expect(scribe).toContain("Command workflows");
		expect(scribe).toContain(
			"/map-repo maps the repository into Backlog docs covering core purpose, architecture/repo map, entry points",
		);
		expect(scribe).toContain(
			"For /map-repo with no arguments, create or update initial repo map documentation",
		);
		expect(scribe).toContain("Prefer a small, practical doc set");
		expect(mapRepo).toContain("Map this repository into Backlog.md docs");
		expect(scribe).toContain("For /map-repo dry run or dry-run");
		expect(scribe).toContain("do not create or update docs or decisions");
		expect(scribe).toContain("Dry-run output is a documentation proposal only");
		expect(scribe).toContain("Do not create Backlog tasks from it");
		expect(scribe).toContain(
			"Map the repository into Backlog docs covering core purpose, architecture/repo map, entry points, command surface, workflows, conventions, glossary, risks, verification commands, evidence, suggested search terms, and open questions",
		);
		expect(scribe).toContain(
			"Never create Backlog decisions unless explicitly requested or approved",
		);
		expect(scribe).toContain("Do not update `AGENTS.md` by default");
		expect(scribe).toContain("Recommend `/init-gb`");
		expect(scribe).toContain("Doc IDs and suggested search terms");
		expect(mapRepo).not.toContain(
			"Dry-run output is a documentation proposal only",
		);
		expect(mapRepo).not.toContain("Never create Backlog decisions");
	});

	it("documents direct Backlog docs and decisions command forms", () => {
		const scribe = scribeAgentTemplate();

		expect(scribe).toContain("Backlog docs and decisions API");
		expect(scribe).toContain("do not spend extra tool calls rediscovering");
		expect(scribe).toContain("backlog doc list --plain");
		expect(scribe).toContain('backlog doc create "Title" --type guide');
		expect(scribe).toContain("backlog doc update <doc-id> --content");
		expect(scribe).toContain("backlog doc update <doc-id> --tags tag1,tag2");
		expect(scribe).toContain("backlog doc view <doc-id> --plain");
		expect(scribe).not.toContain("currently has no `--plain` option");
		expect(scribe).toContain(
			'backlog decision create "Title" --status proposed',
		);
		expect(scribe).toContain(
			"Never create Backlog decisions unless explicitly requested or approved",
		);
	});

	it("installs a Ghostbox-aware /init-gb command", () => {
		const template = initGbCommandTemplate();

		expect(template).toContain("agent: scribe");
		expect(template).not.toContain("agent: gb-init");
		expect(template).not.toContain("subtask: true");
		expectManagedFrontmatter(template, "scribe");
		expect(template).toContain("Refresh this repository context with Scribe");
		expect(template).not.toContain(
			"Refresh this Ghostbox-managed repository context with Scribe",
		);
		expect(template).toContain(
			"This is /map-repo plus compact `AGENTS.md` managed project guidance",
		);
		expect(template).toContain(
			"core purpose, architecture/repo map, entry points, command surface, workflows, conventions, glossary, risks, verification commands, evidence, suggested search terms, and open questions",
		);
		expect(template).toContain("If the request says `dry run` or `dry-run`");
		expect(template).toContain("proposed `AGENTS.md` managed project block");
		expect(template).toContain("Keep `/init` available");
		expect(template).toContain("opencode's vanilla AGENTS.md setup");
		expect(template).toContain("repo context refresh");
	});

	it("documents /init-gb AGENTS and Backlog refresh workflow in Scribe", () => {
		const template = scribeAgentTemplate();

		expect(template).toContain("For /init-gb only");
		expect(template).toContain(
			"AGENTS.md` is compact auto-loaded boot context",
		);
		expect(template).toContain("Backlog docs are durable repo memory");
		expect(template).toContain("ghostbox:start project");
		expect(template).toContain("Do not rewrite the whole file blindly");
		expect(template).toContain("Would an agent likely miss this without help?");
		expect(template).toContain("If the request says `dry run` or `dry-run`");
		expect(template).toContain("Never create Backlog decisions");
		expect(template).toContain("Never create implementation tasks");
		expect(template).toContain("Repo-native documentation rules");
		expect(template).toContain(
			"Generated Backlog docs must describe the target repository in its own terms",
		);
		expect(template).toContain(
			"Do not mention Ghostbox, `gb init`, `/init-gb`, `/map-repo`, Scribe, icculus, forbin",
		);
		expect(template).toContain(
			"Exception: if the target repository is Ghostbox itself",
		);
		expect(template).toContain(
			"Edit `AGENTS.md` only during /init-gb and only within the Ghostbox managed project block",
		);
		expect(template).toContain(
			"/init-gb is /map-repo plus compact `AGENTS.md` managed project guidance",
		);
		expectBacklogContextLookup(template);
		expectBacklogCommandHygiene(template);
	});

	it("sets scribe OpenAI documentation defaults", () => {
		expect(scribeAgentTemplate()).toContain("mode: all");
		expect(scribeAgentTemplate()).not.toContain("hidden: true");
		expect(scribeAgentTemplate()).toContain("edit: allow");
		expect(scribeAgentTemplate()).toContain(
			"Do not edit `AGENTS.md` during /map-repo",
		);
		expect(scribeAgentTemplate()).toContain(
			"Do not edit implementation files or non-documentation project files outside the /init-gb `AGENTS.md` managed project block",
		);
		expectAgentDefaults(scribeAgentTemplate(), {
			model: "openai/gpt-5.5",
			reasoningEffort: "high",
			textVerbosity: "low",
		});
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

	it("does not require an external command for icculus", async () => {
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
		).resolves.toContain("You are icculus");
	});

	it("installs forbin and patches AGENTS.md for selected forbin target", async () => {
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
		).resolves.toContain("You are forbin");
		const agentsGuidance = await readFile(join(cwd, "AGENTS.md"), "utf8");
		expect(agentsGuidance).toContain("ghostbox:start forbin");
		expect(agentsGuidance).toContain("primary icculus agent directly");
		expect(agentsGuidance).toContain("primary forbin agent directly");
		expect(agentsGuidance).toContain(
			"Normal/main Forbin execution is single-task",
		);
		expect(agentsGuidance).toContain("report its terminal state, and stop");
		expect(agentsGuidance).toContain(
			"Use /forbin-loop only for explicit multi-task queues",
		);
		expect(agentsGuidance).toContain("fresh per-task workers");
		expect(agentsGuidance).toContain("review=auto|ask|off|always");
		expect(agentsGuidance).toContain("gb-reviewer");
		expect(agentsGuidance).toContain(
			"read-only task-aware or standalone code review",
		);
		expect(agentsGuidance).toContain("parallel-safe waves");
	});

	it("installs scribe and patches AGENTS.md for selected scribe target", async () => {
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
		).resolves.toContain("You are Scribe");
		await expect(readFile(join(cwd, "AGENTS.md"), "utf8")).resolves.toContain(
			"ghostbox:start scribe",
		);
	});

	it("installs Ghostbox Backlog guidance and removes the default Backlog block", async () => {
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
		expect(agents).not.toContain("BACKLOG.MD GUIDELINES START");
		expect(agents).toContain("ghostbox:start backlog");
		expectBacklogContextLookup(agents);
		expect(agents).toContain("Do not create or edit Backlog tasks");
		expect(agents).toContain("autoCommit` unchanged by default");
		expect(agents).toContain("visible `.backlog` diffs are expected");
		expect(agents).toContain("Treat Scribe dry-run output");
		expect(agents).toContain("do not convert it into Backlog tasks");
	});

	it("preserves Backlog auto-commit by default", async () => {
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
		expect(runCommand).toHaveBeenCalledTimes(1);
		expect(runCommand).not.toHaveBeenCalledWith(
			"backlog",
			backlogAutoCommitArgs(),
			{
				cwd,
				stdio: "inherit",
			},
		);
	});

	it("can opt in to Backlog auto-commit", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const runCommand = vi.fn().mockResolvedValue(undefined);

		await initCommand({
			targets: ["backlog"],
			options: { backlogAutoCommit: true },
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
			backlogAutoCommitArgs(),
			{
				cwd,
				stdio: "inherit",
			},
		);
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
		expect(runCommand).toHaveBeenCalledTimes(1);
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
		model: string;
		reasoningEffort: string;
		textVerbosity: string;
		steps?: number;
	},
) {
	expect(template).toContain(`model: ${defaults.model}`);
	expect(template).toContain(`reasoningEffort: ${defaults.reasoningEffort}`);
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
	expect(template).toContain('backlog search "<topic>" --plain');
	expect(template).toContain(
		'backlog search "<topic>" --type document --plain',
	);
	expect(template).toContain(
		'backlog search "<topic>" --type decision --plain',
	);
	expect(template).toContain("backlog doc list --plain");
	expect(template).toContain("backlog doc view <doc-id> --plain");
	expect(template).toContain("backlog task view <task-id> --plain");
	expect(template).toContain("Run Backlog commands directly");
	expect(template).toContain("TERM=dumb");
	expect(template).toContain("If the `backlog` CLI is unavailable");
	expect(template).toContain(".backlog/docs/");
	expect(template).toContain(".backlog/decisions/");
	expect(template).toContain(".backlog/tasks/");
	expect(template).toContain("`.backlog/**/*.md`");
}

function expectTacticalWorkerBacklogBoundary(template: string) {
	expect(template).toContain("Backlog access boundary");
	expect(template).toContain(
		"Treat the caller prompt as the source of truth for task context",
	);
	expect(template).toContain(
		"Do not run generic Backlog searches or read Backlog docs/tasks by default",
	);
	expect(template).toContain(
		"Use Backlog only when the caller explicitly asks for a specific task, doc, decision, or search",
	);
	expect(template).toContain(
		"If Backlog context seems useful but not necessary, report the gap to the caller",
	);
	expect(template).toContain("Never mutate Backlog");
	expect(template).not.toContain("Backlog context lookup:");
	expect(template).not.toContain('backlog search "<topic>" --plain');
}

function expectBacklogCommandHygiene(template: string) {
	expect(template).toContain("Backlog command permission hygiene");
	expect(template).toContain("Run every Backlog command");
	expect(template).toContain("text starts with `backlog `");
	expect(template).toContain("Do not prefix Backlog reads or writes");
	expect(template).toContain("TERM=dumb");
	expect(template).toContain("NO_COLOR=1");
	expect(template).toContain("Use the listed `--plain` forms");
	expect(template).toContain("heredocs");
	expect(template).toContain("Run one Backlog write per shell command");
	expect(template).toContain("stop and ask before using a fallback");
}
