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
import { ensureAgentGuidance } from "../src/features/agents.js";
import {
	backlogAutoCommitArgs,
	backlogInitArgs,
} from "../src/features/backlog.js";
import {
	FORBIN_DOCUMENTATION_GENERATION,
	FORBIN_DOCUMENTATION_IMPACT,
	FORBIN_LOOP_WORKER_RESULTS,
	FORBIN_REMEDIATION_POLICY,
	FORBIN_SHADOW_RUN_COMMANDS,
	FORBIN_SPLIT_POLICY,
	forbinDocumentationDeferralGuidance,
	forbinDocumentationGenerationGuidance,
	forbinDocumentationHandoffEnvelopeGuidance,
	forbinDocumentationImpactCompactGuidance,
	forbinDocumentationImpactGuidance,
	forbinDocumentationReclassificationGuidance,
	forbinDocumentationRequiredProposalGuidance,
	forbinDocumentationReviewPreservationGuidance,
	forbinManifestV1EnvelopeExample,
	forbinNormalDocumentationHandoffGuidance,
	forbinSplitPolicyCompactGuidance,
	forbinSplitPolicyModes,
	forbinSplitPolicyThresholds,
	forbinWorkerResultCompactGuidance,
} from "../src/features/forbin-policy.js";
import {
	commitCommandTemplate,
	commitPushCommandTemplate,
	curateTestsCommandTemplate,
	forbinAgentTemplate,
	gbBuilderTemplate,
	gbCommitPusherTemplate,
	gbCommitterTemplate,
	gbForbinLoopSkillTemplate,
	gbForbinRemediationSkillTemplate,
	gbLibrarianTemplate,
	gbOracleTemplate,
	gbParallelWavesSkillTemplate,
	gbReviewerTemplate,
	gbScoutTemplate,
	gbSplitReviserTemplate,
	gbTaskRunnerTemplate,
	gbTesterTemplate,
	gbUiCheckSkillTemplate,
	loopCommandTemplate,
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
	gbLoopRuntimeToolTemplate,
	ghostboxMcpTools,
	installTools,
	removeRetiredModelRouterToolPermissions,
	removeStandardAgentTaskPolicy,
	standardAgentTaskPolicy,
	upsertOpencodeMcpConfig,
} from "../src/features/tools.js";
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

	it("wires backlog auto-commit opt-in into init help", () => {
		const help = createProgram()
			.commands.find((command) => command.name() === "init")
			?.helpInformation();
		expect(help).toContain("--backlog-auto-commit");
		expect(help).toContain("--force");
		expect(help).toMatch(
			/retire matching\s+Ghostbox-managed local artifacts even when their\s+contents changed/,
		);
		expect(help).not.toContain("--update-model-policy");
		expect(help).toContain("frontend");
		expect(help).toContain("preserves the existing setting");
		expect(help).not.toContain("--no-backlog-auto-commit");
		expect(help).not.toContain("Playwright");
		expect(help).not.toContain("agent-browser");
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
			"Delegation triggers (default: plan directly)",
			"Core rules",
			"Backlog context lookup",
			"Git workflow",
			"Intent routing",
			"User input and decisions",
			"Delegation prompt contract",
			"Approval gate",
			"Parallel wave planning",
			"Task quality bar",
			"When finished, report",
		]);
		expect(template).toContain("roughly 30 lines or fewer");
		expectBodyLineBudget(template, 80);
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
		expect(template).toContain("scribe: allow");
		expect(template).not.toContain("gb-builder: allow");
		expect(template).not.toContain("gb-tester: allow");
		expect(template).toContain("Do not edit Backlog markdown files directly.");
		expect(template).toContain("or implementation files");
		expect(template).toContain(
			"Convert a plan into Backlog tasks only when the user explicitly asks",
		);
		expect(template).toContain(
			"Do not instruct agents to archive completed work",
		);
		expectGitSafety(template);
		expectBacklogContextLookup(template);
		expectBacklogCommandHygiene(template);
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
		expect(agent).not.toContain("\nInterrogation workflow:\n");
		expect(agent).toContain("`/interrogate` command body");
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

	it("installs repository Context7 config without globally owned artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await installTools(cwd);

		const config = JSON.parse(
			await readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		);
		await expect(
			readFile(join(cwd, ".opencode", "tools", "gb_loop_runtime.ts"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "plugin", "gb-model-router.ts"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "command", "gb-models.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		expect(config.mcp).toEqual(ghostboxMcpTools());
		expect(config.mcp).not.toHaveProperty("playwright");
		expect(config.mcp).not.toHaveProperty("agent-browser");
		expect(config.agent).toBeUndefined();
	});

	it("preserves an unmanaged runtime identity tool", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "tools", "gb_loop_runtime.ts");
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, "export default {};\n", "utf8");

		await installTools(cwd);
		await installTools(cwd, true);
		await expect(readFile(path, "utf8")).resolves.toBe("export default {};\n");
	});

	it("retires an unchanged managed runtime identity tool", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "tools", "gb_loop_runtime.ts");
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, gbLoopRuntimeToolTemplate(), "utf8");

		await installTools(cwd);

		await expect(readFile(path, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("fails before configuration writes for a changed managed runtime tool", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "tools", "gb_loop_runtime.ts");
		const content = `${gbLoopRuntimeToolTemplate()}\nuser customization\n`;
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, content, "utf8");

		await expect(installTools(cwd)).rejects.toThrow(
			"Refusing to remove changed Ghostbox-managed file",
		);
		await expect(readFile(path, "utf8")).resolves.toBe(content);
		await expect(
			readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("force retires a changed managed runtime tool", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "tools", "gb_loop_runtime.ts");
		await mkdir(dirname(path), { recursive: true });
		await writeFile(
			path,
			`${gbLoopRuntimeToolTemplate()}\nuser customization\n`,
			"utf8",
		);

		await installTools(cwd, true);

		await expect(readFile(path, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(
			readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		).resolves.toContain('"context7"');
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

	it("creates opencode MCP config with Context7 but no browser MCP", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");

		await upsertOpencodeMcpConfig(path);

		const content = await readFile(path, "utf8");
		expect(content).toContain('\n\t"mcp"');
		expect(content).not.toContain('\n  "mcp"');

		const config = JSON.parse(content);
		expect(config.$schema).toBe("https://opencode.ai/config.json");
		expect(config.mcp).toEqual(ghostboxMcpTools());
		expect(config.mcp).not.toHaveProperty("playwright");
		expect(config.mcp).not.toHaveProperty("agent-browser");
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

		await upsertOpencodeMcpConfig(path);

		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.model).toBe("custom/model");
		expect(config.mcp.codegraph).toEqual({ enabled: true });
		expect(config.mcp.context7).toEqual(ghostboxMcpTools().context7);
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
					unrelated: { enabled: false },
				},
			}),
			"utf8",
		);

		await upsertOpencodeMcpConfig(path);

		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.model).toBe("custom/model");
		expect(config.mcp).not.toHaveProperty("playwright");
		expect(config.mcp.unrelated).toEqual({ enabled: false });
		expect(config.mcp.context7).toEqual(ghostboxMcpTools().context7);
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

		await upsertOpencodeMcpConfig(path);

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

		await upsertOpencodeMcpConfig(path);
		const once = await readFile(path, "utf8");
		await upsertOpencodeMcpConfig(path);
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

		await upsertOpencodeMcpConfig(path);

		const config = JSON.parse(await readFile(path, "utf8"));
		expect(config.mcp.playwright).toEqual({ command: ["custom"] });
	});

	it("does not overwrite conflicting Context7 MCP entries", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(
			path,
			JSON.stringify({ mcp: { context7: { command: ["custom"] } } }),
			"utf8",
		);

		await expect(upsertOpencodeMcpConfig(path)).rejects.toThrow(
			'Refusing to overwrite existing MCP entry "context7"',
		);
	});

	it("retains malformed MCP configuration refusal", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const path = join(cwd, ".opencode", "opencode.json");
		await mkdir(join(cwd, ".opencode"), { recursive: true });
		await writeFile(path, JSON.stringify({ mcp: [] }), "utf8");

		await expect(upsertOpencodeMcpConfig(path)).rejects.toThrow(
			'expected "mcp" to be an object',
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

// Single source of truth for every forbin-installed subagent template, so
// safety tests fail closed when a new subagent is added without coverage.
const FORBIN_SUBAGENT_TEMPLATES: ReadonlyArray<
	[name: string, template: () => string]
> = [
	["gb-task-runner", gbTaskRunnerTemplate],
	["gb-split-reviser", gbSplitReviserTemplate],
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
	"gb-task-runner",
	"gb-reviewer",
	"gb-scout",
	"gb-librarian",
	"gb-oracle",
	"gb-builder",
	"gb-tester",
];

const READ_ONLY_WORKER_NAMES: readonly string[] = [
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
		expect(agent).toContain("delegate directly to Scribe");
		expect(agent).toContain("Do not edit Backlog Markdown directly");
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
		expect(skill).toContain(
			"Record the selected direction, meaningful deviations, approval status, and implementation references",
		);
	});
});

describe("forbin templates", () => {
	it("retires managed orchestrator, workers, commands, and skills idempotently", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await migrateForbinProject(cwd);
		await migrateForbinProject(cwd);

		const artifacts = [
			["agent/forbin.md", forbinAgentTemplate()],
			["agent/gb-task-runner.md", gbTaskRunnerTemplate()],
			["agent/gb-split-reviser.md", gbSplitReviserTemplate()],
			["command/loop.md", loopCommandTemplate()],
			["skills/gb-forbin-loop/SKILL.md", gbForbinLoopSkillTemplate()],
			["command/curate-tests.md", curateTestsCommandTemplate()],
			["agent/gb-committer.md", gbCommitterTemplate()],
			["agent/gb-commit-pusher.md", gbCommitPusherTemplate()],
			["command/commit.md", commitCommandTemplate()],
			["command/commit-push.md", commitPushCommandTemplate()],
			["agent/gb-scout.md", gbScoutTemplate()],
			["agent/gb-librarian.md", gbLibrarianTemplate()],
			["agent/gb-oracle.md", gbOracleTemplate()],
			["agent/gb-reviewer.md", gbReviewerTemplate()],
			["agent/gb-builder.md", gbBuilderTemplate()],
			["agent/gb-tester.md", gbTesterTemplate()],
			["skills/gb-ui-check/SKILL.md", gbUiCheckSkillTemplate()],
			["skills/gb-parallel-waves/SKILL.md", gbParallelWavesSkillTemplate()],
			[
				"skills/gb-forbin-remediation/SKILL.md",
				gbForbinRemediationSkillTemplate(),
			],
		] as const;
		for (const [artifact, template] of artifacts) {
			const path = join(cwd, ".opencode", artifact);
			await mkdir(dirname(path), { recursive: true });
			await writeFile(path, template, "utf8");
		}
		await migrateForbinProject(cwd);
		await migrateForbinProject(cwd);
		for (const [artifact] of artifacts)
			await expect(
				readFile(join(cwd, ".opencode", artifact), "utf8"),
			).rejects.toMatchObject({ code: "ENOENT" });
		await expect(
			readFile(join(cwd, ".opencode", "command", "forbin.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		expectManagedFrontmatter(forbinAgentTemplate(), "forbin");
		expectManagedFrontmatter(loopCommandTemplate(), "forbin");
		expectManagedFrontmatter(gbForbinLoopSkillTemplate(), "forbin");
		expectManagedFrontmatter(curateTestsCommandTemplate(), "forbin");
		expectManagedFrontmatter(gbUiCheckSkillTemplate(), "forbin");
		expectManagedFrontmatter(gbParallelWavesSkillTemplate(), "forbin");
		expectManagedFrontmatter(gbForbinRemediationSkillTemplate(), "forbin");
		await expect(readFile(join(cwd, ".gitignore"), "utf8")).resolves.toBe(
			".gb/forbin/\n",
		);
	});

	it("preserves existing gitignore content when adding the runtime rule", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await writeFile(join(cwd, ".gitignore"), "node_modules/", "utf8");

		await migrateForbinProject(cwd);
		await migrateForbinProject(cwd);

		await expect(readFile(join(cwd, ".gitignore"), "utf8")).resolves.toBe(
			"node_modules/\n.gb/forbin/\n",
		);
	});

	it("preserves CRLF gitignore line endings", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		await writeFile(join(cwd, ".gitignore"), "node_modules/\r\n", "utf8");

		await migrateForbinProject(cwd);

		await expect(readFile(join(cwd, ".gitignore"), "utf8")).resolves.toBe(
			"node_modules/\r\n.gb/forbin/\r\n",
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

		await migrateForbinProject(cwd);
		await expect(
			readFile(join(cwd, ".opencode", "agent", "forbin.md"), "utf8"),
		).resolves.toBe("user content");
	});

	it("force retires changed managed current artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const agentPath = join(cwd, ".opencode", "agent", "forbin.md");
		await mkdir(dirname(agentPath), { recursive: true });
		await writeFile(
			agentPath,
			`${forbinAgentTemplate()}\nuser customization\n`,
			"utf8",
		);

		await migrateForbinProject(cwd, true);

		await expect(readFile(agentPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("does not overwrite an unmanaged curate-tests command", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const commandPath = join(cwd, ".opencode", "command", "curate-tests.md");
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await writeFile(commandPath, "user curation workflow", "utf8");

		await migrateForbinProject(cwd);
		await expect(readFile(commandPath, "utf8")).resolves.toBe(
			"user curation workflow",
		);
	});

	it("does not overwrite an unmanaged gb-ui-check skill", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const skillPath = join(
			cwd,
			".opencode",
			"skills",
			"gb-ui-check",
			"SKILL.md",
		);
		await mkdir(join(cwd, ".opencode", "skills", "gb-ui-check"), {
			recursive: true,
		});
		await writeFile(skillPath, "user content", "utf8");

		await migrateForbinProject(cwd);
		await expect(readFile(skillPath, "utf8")).resolves.toBe("user content");
	});

	it("removes only a managed legacy gb-ui-debug skill", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const legacyPath = join(
			cwd,
			".opencode",
			"skills",
			"gb-ui-debug",
			"SKILL.md",
		);
		await mkdir(join(cwd, ".opencode", "skills", "gb-ui-debug"), {
			recursive: true,
		});
		await writeFile(
			legacyPath,
			"---\nghostbox:\n  managed: forbin\n---\nlegacy skill\n",
			"utf8",
		);

		await migrateForbinProject(cwd);

		await expect(readFile(legacyPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("preserves a customized unmanaged legacy gb-ui-debug skill", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const legacyPath = join(
			cwd,
			".opencode",
			"skills",
			"gb-ui-debug",
			"SKILL.md",
		);
		await mkdir(join(cwd, ".opencode", "skills", "gb-ui-debug"), {
			recursive: true,
		});
		await writeFile(legacyPath, "user-customized skill", "utf8");

		await migrateForbinProject(cwd);

		await expect(readFile(legacyPath, "utf8")).resolves.toBe(
			"user-customized skill",
		);
	});

	it("does not create AGENTS.md for a new forbin installation", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);

		await ensureAgentGuidance(cwd, ["forbin"]);

		await expect(
			readFile(join(cwd, "AGENTS.md"), "utf8"),
		).rejects.toMatchObject({
			code: "ENOENT",
		});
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

		await migrateForbinProject(cwd);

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

		await migrateForbinProject(cwd);

		await expect(readFile(unmanagedShim, "utf8")).resolves.toBe("user command");
	});

	it("retires only managed legacy loop command and controller artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const commandPath = join(cwd, ".opencode", "command", "forbin-loop.md");
		const agentPath = join(cwd, ".opencode", "agent", "gb-forbin-loop.md");
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		for (const path of [commandPath, agentPath]) {
			await writeFile(
				path,
				"---\nghostbox:\n  managed: forbin\n---\nlegacy\n",
				"utf8",
			);
		}

		await migrateForbinProject(cwd);

		for (const path of [commandPath, agentPath])
			await expect(readFile(path, "utf8")).rejects.toMatchObject({
				code: "ENOENT",
			});
	});

	it("preserves unmanaged legacy loop command and controller artifacts", async () => {
		const cwd = await mkdtemp(join(tmpdir(), "ghostbox-test-"));
		tempDirs.push(cwd);
		const commandPath = join(cwd, ".opencode", "command", "forbin-loop.md");
		const agentPath = join(cwd, ".opencode", "agent", "gb-forbin-loop.md");
		await mkdir(join(cwd, ".opencode", "command"), { recursive: true });
		await mkdir(join(cwd, ".opencode", "agent"), { recursive: true });
		await writeFile(commandPath, "user command", "utf8");
		await writeFile(agentPath, "user agent", "utf8");

		await migrateForbinProject(cwd);

		await expect(readFile(commandPath, "utf8")).resolves.toBe("user command");
		await expect(readFile(agentPath, "utf8")).resolves.toBe("user agent");
	});

	it("keeps model policy out of managed agent templates", () => {
		expect(forbinAgentTemplate()).toContain("mode: primary");
		for (const [, template] of FORBIN_SUBAGENT_TEMPLATES) {
			expect(template()).toContain("mode: subagent");
			expect(template()).toContain("hidden: true");
		}
		expect(forbinAgentTemplate()).not.toContain("gb-forbin-loop: allow");
		expect(forbinAgentTemplate()).toContain("gb-task-runner: allow");
		for (const template of [gbTaskRunnerTemplate(), scribeAgentTemplate()])
			expect(template).not.toContain("gb-forbin-loop: allow");
		expectAgentDefaults(forbinAgentTemplate(), {
			textVerbosity: "low",
		});
		expectAgentDefaults(gbScoutTemplate(), {
			textVerbosity: "low",
			steps: 32,
		});
		expectAgentDefaults(gbLibrarianTemplate(), {
			textVerbosity: "low",
			steps: 24,
		});
		expectAgentDefaults(gbOracleTemplate(), {
			textVerbosity: "low",
			steps: 24,
		});
		expectAgentDefaults(gbReviewerTemplate(), {
			textVerbosity: "low",
			steps: 32,
		});
		expectAgentDefaults(gbBuilderTemplate(), {
			textVerbosity: "low",
			steps: 64,
		});
		expectAgentDefaults(gbTaskRunnerTemplate(), {
			textVerbosity: "low",
			steps: 64,
		});
		expectAgentDefaults(gbSplitReviserTemplate(), {
			textVerbosity: "low",
			steps: 12,
		});
		expectAgentDefaults(gbTesterTemplate(), {
			textVerbosity: "low",
			steps: 64,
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
			expect(template).toContain('"git status *": allow');
			expect(template).toContain('"git diff *": allow');
			expect(template).toContain('"git log *": allow');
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
			expect(template).toContain('"node --eval=*": ask');
			expect(template).toContain('"node --print=*": ask');
			expect(template).toContain('"python3 -c*": ask');
			expect(template).not.toContain('"git diff *": ask');
			expectSafeGitReadPermissions(template);
			expect(template).not.toContain('"gofmt *": ask');
		}

		for (const template of [
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbReviewerTemplate(),
		]) {
			expect(template).toContain("edit: deny");
			expect(template).toContain('external_directory:\n    "*": ask');
			expect(template).toContain('"*": deny');
			expect(template).toContain('"git status *": allow');
			expect(template).toContain('"git diff *": allow');
			expect(template).not.toContain('"git add*": ask');
			expect(template).toContain('"backlog task view *": allow');
			expect(template).toContain('"codegraph explore *": allow');
			expect(template).toContain('"* | *": deny');
			expect(template).toContain('"* && *": deny');
			expectSafeGitReadPermissions(template);
			expect(template).not.toContain('"backlog task edit *": ask');
			expect(template).not.toContain('"pnpm *": allow');
			expectDefaultDenyReadOnlyBashPermissions(template);
		}
		const controllerPermissions = templateFrontmatter(forbinAgentTemplate());
		for (const command of [
			"gb loop validate-manifest --input '{}'",
			"gb loop evaluate-split-lifecycle --input '{}'",
			"gb loop evaluate-remediation --input '{}'",
			"gb loop validate-resume --input '{}'",
		]) {
			expect(
				resolveOpenCodeBashPermission(controllerPermissions, command),
			).toBe("allow");
		}
		expect(gbForbinLoopSkillTemplate()).not.toContain("initialize-worktree");
		expect(gbForbinLoopSkillTemplate()).not.toContain("evaluate-worktree");
		const runnerPermissions = templateFrontmatter(gbTaskRunnerTemplate());
		for (const command of [
			"opencode",
			"opencode run",
			"opencode run --agent gb-task-runner",
			"opencode run --agent=gb-task-runner",
			"opencode --log-level INFO run --agent gb-task-runner",
			"opencode models",
			"env opencode run --agent gb-builder",
			"command opencode run --agent gb-builder",
			"/usr/bin/opencode run --agent gb-builder",
			"./node_modules/.bin/opencode run --agent gb-builder",
			"env /usr/bin/opencode run --agent gb-builder",
			"command ./node_modules/.bin/opencode run --agent gb-builder",
		]) {
			expect(resolveOpenCodeBashPermission(runnerPermissions, command)).toBe(
				"deny",
			);
		}
		for (const command of [
			"pnpm check",
			"pnpm typecheck",
			"pnpm test",
			"pnpm build",
			"pnpm vitest run test/init.test.ts",
		]) {
			expect(resolveOpenCodeBashPermission(runnerPermissions, command)).toBe(
				"allow",
			);
		}
	});

	it("resolves safe Git inspections and mutation boundaries across every consuming profile", () => {
		const executionProfiles = [
			forbinAgentTemplate(),
			gbTaskRunnerTemplate(),
			gbBuilderTemplate(),
			gbTesterTemplate(),
			telaAgentTemplate(),
			scribeAgentTemplate(),
		];
		const restrictedProfiles = [
			icculusAgentTemplate(),
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbReviewerTemplate(),
		];
		const committer = templateFrontmatter(gbCommitterTemplate());
		const pusher = templateFrontmatter(gbCommitPusherTemplate());
		const allProfiles = [
			...executionProfiles,
			...restrictedProfiles,
			gbCommitterTemplate(),
			gbCommitPusherTemplate(),
		].map(templateFrontmatter);
		const safeInspections = [
			"git status",
			"git status --short",
			"git diff --stat",
			"git log -1",
			"git log --grep git",
			"git rev-list --count HEAD",
			"git range-diff origin/main...HEAD",
			"git cat-file -t HEAD",
			"git grep git",
			"git for-each-ref refs/heads",
			"git symbolic-ref --short HEAD",
			"git verify-commit HEAD",
			"git verify-tag v1.0.0",
			"git branch --list feature/*",
			"git branch -vv",
			"git tag --list v*",
			"git stash list",
			"git worktree list --porcelain",
			"git submodule status --recursive",
			"git remote get-url origin",
			"git remote",
			"git ls-remote --heads origin",
			"git config --get remote.origin.url",
			"git config --list",
		];

		for (const permissions of allProfiles) {
			for (const command of safeInspections) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"allow",
				);
			}
		}

		const mutations = [
			"git branch -D old-branch",
			"git symbolic-ref HEAD refs/heads/changed",
			"git update-ref refs/heads/changed HEAD",
			"git tag -d v1.0.0",
			"git config user.name changed",
			"git fetch origin",
			"git pull",
			"git checkout main",
			"git switch main",
			"git restore file",
			"git reset --hard",
			"git clean -fd",
			"git stash pop",
			"git worktree add ../other",
			"git remote set-url origin changed",
			"git merge main",
			"git rebase main",
			"git cherry-pick HEAD~1",
			"git revert HEAD",
			"git commit --amend",
		];
		for (const template of executionProfiles) {
			const permissions = templateFrontmatter(template);
			for (const command of mutations) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe("ask");
			}
		}
		for (const template of restrictedProfiles) {
			const permissions = templateFrontmatter(template);
			for (const command of mutations) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"deny",
				);
			}
		}
		for (const permissions of [committer, pusher]) {
			for (const command of mutations) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe("ask");
			}
		}
		for (const permissions of [committer, pusher]) {
			for (const command of [
				"git commit --am",
				"git commit --ame",
				"git commit --amen",
				"git commit --amend",
			]) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe("ask");
			}
		}

		const ambiguousInspections = [
			"git log HEAD > report",
			"git cat-file --filters HEAD:file",
			"git cat-file --filter HEAD:file",
			"git grep --open-files-in-pager=vim term",
			"git grep --op=vim term",
			"git ls-remote --upload-pack=helper origin",
			"git ls-remote --upload-p=helper origin",
			"git ls-remote --exe=helper origin",
			"git diff --out=report HEAD",
			"git branch --list --delete old-branch",
			"git branch --list --track new-branch",
			"git tag --list --delete v1.0.0",
			"git tag --list -a v2.0.0",
			"git config --list --add user.name changed",
		];
		const wrappedGitCommands = [
			"env git status --short",
			"command git status --short",
			"/usr/bin/git status --short",
			"env GIT_AUTHOR_NAME=name git commit -m update",
			"GIT_DIR=. git commit -m update",
			"exec git push",
			"time git push",
			'"git" commit -m update',
			'env "git" push',
			'"./node_modules/.bin/git" reset --hard',
			"g\\it commit -m update",
			"gi\\t push",
			'g""it reset --hard',
			"'g''it' push",
			'g"i"t commit -m update',
			"'g''i''t' reset --hard",
		];
		for (const template of executionProfiles) {
			const permissions = templateFrontmatter(template);
			for (const command of ambiguousInspections) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe("ask");
			}
			for (const command of wrappedGitCommands) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe("ask");
			}
		}
		for (const template of restrictedProfiles) {
			const permissions = templateFrontmatter(template);
			for (const command of ambiguousInspections) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"deny",
				);
			}
			for (const command of wrappedGitCommands) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"deny",
				);
			}
		}
		for (const permissions of [committer, pusher]) {
			for (const command of ambiguousInspections) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe("ask");
			}
			for (const command of wrappedGitCommands) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe("ask");
			}
		}

		for (const template of executionProfiles) {
			const permissions = templateFrontmatter(template);
			expect(
				resolveOpenCodeBashPermission(permissions, "git commit -m update"),
			).toBe("ask");
			expect(resolveOpenCodeBashPermission(permissions, "git push")).toBe(
				"ask",
			);
		}
		for (const template of restrictedProfiles) {
			const permissions = templateFrontmatter(template);
			expect(
				resolveOpenCodeBashPermission(permissions, "git commit -m update"),
			).toBe("deny");
			expect(resolveOpenCodeBashPermission(permissions, "git push")).toBe(
				"deny",
			);
		}
		expect(
			resolveOpenCodeBashPermission(committer, "git commit -m update"),
		).toBe("allow");
		expect(resolveOpenCodeBashPermission(committer, "git push")).toBe("deny");
		expect(resolveOpenCodeBashPermission(pusher, "git commit -m update")).toBe(
			"allow",
		);
		expect(resolveOpenCodeBashPermission(pusher, "git push")).toBe("allow");
		expect(resolveOpenCodeBashPermission(pusher, "git push origin main")).toBe(
			"ask",
		);
		expect(
			resolveOpenCodeBashPermission(pusher, "git push origin --force"),
		).toBe("ask");

		// OpenCode shell.ts evaluates every parsed command node as a separate
		// permission resource, so all resources must pass before a compound input
		// runs. These pairs model the relevant last-match decisions after parsing.
		for (const template of executionProfiles) {
			const permissions = templateFrontmatter(template);
			expect(
				["git rev-list HEAD", "git reset --hard"].map((command) =>
					resolveOpenCodeBashPermission(permissions, command),
				),
			).toEqual(["allow", "ask"]);
		}
		for (const template of restrictedProfiles) {
			const permissions = templateFrontmatter(template);
			expect(
				["git rev-list HEAD", "git reset --hard"].map((command) =>
					resolveOpenCodeBashPermission(permissions, command),
				),
			).toEqual(["allow", "deny"]);
		}
		expect(
			["git rev-list HEAD", "git push"].map((command) =>
				resolveOpenCodeBashPermission(committer, command),
			),
		).toEqual(["allow", "deny"]);

		expect(simpleWildcardMatches("git status *", "git status")).toBe(true);
		expect(simpleWildcardMatches("*", "git status\ngit reset --hard")).toBe(
			true,
		);
	});

	it("defines deterministic controller remediation transitions", () => {
		const controller = gbForbinLoopSkillTemplate();
		const skill = gbForbinRemediationSkillTemplate();

		expect(controller).toContain("Remediation transitions");
		for (const mode of ["bounded", "ask", "off"])
			expect(controller).toContain(`repair=${mode}`);
		expect(controller).toContain(
			"omission means `split=bounded` and `repair=bounded`",
		);
		expect(controller).toContain(
			"Unknown or conflicting split/repair values block",
		);
		expect(controller).toContain(
			"there is no `split=unbounded` or unbounded repair mode",
		);
		expect(controller).toContain("report selected split and repair modes");
		expect(controller).toContain(
			"Set `repairMode` to the startup-selected repair value in every envelope",
		);
		expect(controller).toContain("never infer or change it mid-task");
		expect(controller).toContain("review-ready");
		expect(controller).toContain("controller-handled `review-ready`");
		expect(skill).toContain(
			"does not skip while review or remediation is pending",
		);
		expect(controller).toContain(
			"while the task remains In Progress, unfinalized",
		);
		expect(controller).toContain(
			"gb loop evaluate-remediation --input <exact-v2-json>",
		);
		expect(controller).toContain("history.priorReviewFindingKeySets");
		expect(controller).toContain("transition-local resolutions");
		expect(controller).toContain("validates the full chronology");
		expect(controller).toContain(
			"every removed key belonged to an older review",
		);
		expect(controller).toContain("Missing provenance");
		expect(controller).toContain("repair-controller-and-retry");
		expect(controller).toContain('disposition: "controller-fixable"');
		expect(skill).toContain("Preferred event-derived remediation envelope v2");
		expect(skill).toContain("normalizedHistory");
		expect(skill).toContain("historyDigest");
		expect(skill).toContain("rejects any key that reappears after absence");
		expect(skill).toContain("any review after an empty passed snapshot");
		expect(skill).toContain(
			"arbitrary, stale, or missing provenance is terminal",
		);
		expect(skill).toContain("remediationPasses` is derived");
		for (const prerequisite of [
			"passed` with empty findings",
			"existing criterion or established policy",
			"bounded correction",
			"genuine owned scope",
			"known focused verification",
			"fresh task and queue state",
			"uncertainty rejects the whole batch",
			"evaluator names an exactly disjoint eligible subset",
			"evaluator invocation failure or malformed output as `failed`",
		])
			expect(controller).toContain(prerequisite);
		for (const domain of FORBIN_REMEDIATION_POLICY.ownerDecisionDomains)
			expect(controller).toContain(`\`${domain}\``);
		for (const action of [
			"`finalize` re-audits",
			"For `automatic-repair`",
			"`approval-required` pauses",
			"before preparation",
			"changed or stale envelopes require renewed approval",
			"`disabled`",
			"`owner-required`",
			"`ineligible`",
			"`no-progress`",
			"`regression`",
			"`per-finding-exhausted`",
			"`task-budget-exhausted`",
			"never reuse prior review proof",
		])
			expect(controller).toContain(action);
		for (const role of ["`remediate-task`", "`finalize-task`"])
			expect(controller).toContain(role);
		expect(controller).toContain("only one exact opaque remediation receipt");
		expect(controller).toContain(
			"gb loop prepare-remediation-bundle --input <exact-v1-json>",
		);
		expect(controller).toContain(
			"gb loop evaluate-remediation-bundle --receipt <exact-receipt-json>",
		);
		expect(controller).toContain(
			"gb loop cleanup-remediation-bundle --receipt <same-receipt-json>",
		);
		expect(controller).toContain(
			"passed-review or review-bypass finalization envelope",
		);
		expect(controller).toContain("preserve one active worker");
	});

	it("asks before package runners and inline evaluators without blocking declared scripts", () => {
		const executionTemplates = [
			forbinAgentTemplate(),
			gbBuilderTemplate(),
			gbTaskRunnerTemplate(),
			gbTesterTemplate(),
			telaAgentTemplate(),
			scribeAgentTemplate(),
		];
		const guardedCommands = [
			"npx",
			"npx --package package command",
			"npx --package=package command",
			"pnpm dlx",
			"pnpm dlx package",
			"npm exec",
			"npm exec --package package -- command",
			"npm exec --package=package -- command",
			"npm x",
			"npm x --package package -- command",
			"npm x --package=package -- command",
			"yarn dlx",
			"yarn dlx --package package command",
			"yarn dlx --package=package command",
			"bunx",
			"bunx --package package command",
			"bunx --package=package command",
			"bun x",
			"bun x --package package command",
			"bun x --package=package command",
			"node -e",
			"node -e code",
			"node --eval",
			"node --eval code",
			"node --eval=code",
			"node -p",
			"node -p code",
			"node -pe code",
			"node --print",
			"node --print code",
			"node --print=code",
			"bash -c code",
			"sh -c code",
			"zsh -c code",
			"python -c code",
			"python3 -c code",
			"perl -e code",
			"ruby -e code",
		];
		// The Node >=20 repository contract supports only commonjs and module here.
		const nodePreEvaluatorPrefixes = [
			{
				command: "node --input-type=commonjs",
				rule: "node --input-type=commonjs",
			},
			{
				command: "node --input-type commonjs",
				rule: "node --input-type commonjs",
			},
			{
				command: "node --input-type=module",
				rule: "node --input-type=module",
			},
			{
				command: "node --input-type module",
				rule: "node --input-type module",
			},
			{ command: "node --no-warnings", rule: "node --no-warnings" },
			{
				command: "node --enable-source-maps",
				rule: "node --enable-source-maps",
			},
		];
		const nodeEvaluatorForms = [
			{ command: "-e code", rules: ["-e", "-e *"] },
			{ command: "--eval code", rules: ["--eval", "--eval *"] },
			{ command: "--eval=code", rules: ["--eval=*"] },
			{ command: "-p code", rules: ["-p", "-p *"] },
			{ command: "-pe code", rules: ["-pe", "-pe *"] },
			{ command: "--print code", rules: ["--print", "--print *"] },
			{ command: "--print=code", rules: ["--print=*"] },
		];
		const postEntrypointNodeArguments = [
			"node scripts/tool.mjs -e staging",
			"node scripts/tool.mjs -p report",
			"node scripts/tool.mjs --eval code",
			"node scripts/tool.mjs --print report",
			"node --input-type=module - -e staging",
			"node --input-type commonjs - -p report",
			"node --input-type=commonjs scripts/tool.mjs --eval code",
			"node --input-type module scripts/tool.mjs --print report",
		];

		for (const template of executionTemplates) {
			const permissions = templateFrontmatter(template);
			const fallback = permissions.indexOf('"*": allow');

			expect(template).toContain(EXECUTION_BASH_GUARDRAIL_GUIDANCE);
			expect(fallback).toBeGreaterThan(-1);
			for (const command of guardedCommands) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe("ask");
			}
			for (const prefix of nodePreEvaluatorPrefixes) {
				for (const evaluator of nodeEvaluatorForms) {
					expect(
						resolveOpenCodeBashPermission(
							permissions,
							`${prefix.command} ${evaluator.command}`,
						),
					).toBe("ask");
				}
			}
			for (const command of postEntrypointNodeArguments) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"allow",
				);
			}
			for (const command of [
				"pnpm test",
				"pnpm build",
				"pnpm lint",
				"pnpm typecheck",
				"node scripts/verify.mjs",
				"node --enable-source-maps scripts/verify.mjs",
			]) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"allow",
				);
			}
		}

		for (const rule of [
			'"pnpm dlx": ask',
			'"npm exec": ask',
			'"npm x": ask',
			'"yarn dlx": ask',
			'"bunx": ask',
			'"bun x": ask',
			'"node -pe": ask',
			'"node --eval=*": ask',
			'"node --print=*": ask',
		]) {
			expect(EXECUTION_BASH_PERMISSIONS.indexOf(rule)).toBeGreaterThan(
				EXECUTION_BASH_PERMISSIONS.indexOf('"*": allow'),
			);
		}
		for (const prefix of nodePreEvaluatorPrefixes) {
			for (const evaluator of nodeEvaluatorForms) {
				for (const rule of evaluator.rules) {
					expect(
						EXECUTION_BASH_PERMISSIONS.indexOf(`"${prefix.rule} ${rule}": ask`),
					).toBeGreaterThan(EXECUTION_BASH_PERMISSIONS.indexOf('"*": allow'));
				}
			}
		}
		for (const rule of [
			'"node -e=*": ask',
			'"node -p=*": ask',
			'"node --input-type=* -e": ask',
			'"node --input-type=* -e *": ask',
			'"node --input-type=* --eval": ask',
			'"node --input-type=* --eval *": ask',
			'"node --input-type=* --eval=*": ask',
			'"node --input-type=* -p": ask',
			'"node --input-type=* -p *": ask',
			'"node --input-type=* -pe": ask',
			'"node --input-type=* -pe *": ask',
			'"node --input-type=* --print": ask',
			'"node --input-type=* --print *": ask',
			'"node --input-type=* --print=*": ask',
			'"node --input-type * -e": ask',
			'"node --input-type * -e *": ask',
			'"node --input-type * --eval": ask',
			'"node --input-type * --eval *": ask',
			'"node --input-type * --eval=*": ask',
			'"node --input-type * -p": ask',
			'"node --input-type * -p *": ask',
			'"node --input-type * -pe": ask',
			'"node --input-type * -pe *": ask',
			'"node --input-type * --print": ask',
			'"node --input-type * --print *": ask',
			'"node --input-type * --print=*": ask',
			'"node * -e": ask',
			'"node * -e *": ask',
			'"node * -e=*": ask',
			'"node * --eval": ask',
			'"node * --eval *": ask',
			'"node * --eval=*": ask',
			'"node * -p": ask',
			'"node * -p *": ask',
			'"node * -p=*": ask',
			'"node * -pe": ask',
			'"node * -pe *": ask',
			'"node * --print": ask',
			'"node * --print *": ask',
			'"node * --print=*": ask',
		]) {
			expect(EXECUTION_BASH_PERMISSIONS).not.toContain(rule);
		}
	});

	it("models uncontrolled redirects and denies unsafe Git diff-capable options", () => {
		for (const template of [
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbReviewerTemplate(),
			icculusAgentTemplate(),
		]) {
			const permissions = templateFrontmatter(template);

			for (const command of [
				"git diff --output=target",
				"git diff --ext-diff",
				"git diff --textconv",
				"git log -1 --output=target",
				"git log -1 --ext-diff",
				"git log -1 --textconv",
				"git show --output=target HEAD",
				"git show --ext-diff HEAD",
				"git show --textconv HEAD",
				"git stash show --output=target",
				"git stash show --ext-diff",
				"git stash show --textconv",
				"git reflog show --output=target",
				"git reflog show --ext-diff",
				"git reflog show --textconv",
				"git log HEAD > target",
			]) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"deny",
				);
			}

			for (const command of [
				"cat source>target",
				"cat source>>target",
				"cat source 2>target",
				"cat source 2>>target",
			]) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"allow",
				);
			}

			expect(
				resolveOpenCodeBashPermission(permissions, "git diff --stat"),
			).toBe("allow");
			for (const command of ["git log -1", "git show HEAD", "git stash show"]) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"allow",
				);
			}
		}
	});

	it("uses owner-approved task planning writes only for icculus", () => {
		const permissions = templateFrontmatter(icculusAgentTemplate());
		const fallback = permissions.indexOf('"*": deny');
		const bashRules = permissions
			.slice(permissions.indexOf("  bash:\n"))
			.split("\n")
			.filter((line) => /^ {4}"[^"]+": /.test(line));

		expect(fallback).toBeGreaterThan(-1);
		expect(permissions).toContain("  edit: deny");
		expect(new Set(bashRules).size).toBe(bashRules.length);
		for (const rule of [
			'"backlog task view *": allow',
			'"backlog task create *": allow',
			'"backlog task edit *": allow',
			'"* | *": deny',
			'"* && *": deny',
			'"git diff*--out*": deny',
			'"git log*--out*": deny',
			'"git show*--out*": deny',
			'"git stash show*--out*": deny',
		]) {
			expect(permissions.indexOf(rule)).toBeGreaterThan(fallback);
		}
		for (const write of [
			'"backlog doc update *": ask',
			'"backlog decision create *": ask',
			'"backlog milestone create *": ask',
			'"git commit *": ask',
		]) {
			expect(permissions).not.toContain(write);
		}
		expect(icculusAgentTemplate()).toContain(
			"after workflow-required owner approval",
		);
		expectDefaultDenyReadOnlyBashPermissions(icculusAgentTemplate());
	});

	it("enforces the Backlog v1.48 writer and non-writer matrix", () => {
		const writers: ReadonlyArray<
			[template: string, allowed: readonly string[], denied: readonly string[]]
		> = [
			[
				icculusAgentTemplate(),
				[
					"backlog task create Planned work --type task",
					"backlog task edit TASK-1 --plan plan",
				],
				[
					"backlog doc create Guide --type guide",
					"backlog decision create Choice --status proposed",
				],
			],
			[
				scribeAgentTemplate(),
				[
					"backlog doc create Guide --type guide",
					"backlog doc update doc-1 --content update",
					"backlog doc update doc-1 --content $'Use \\x60runtime.R\\x60.'",
					"backlog decision create Choice --status proposed",
					"backlog decision update dec-1 --status accepted",
				],
				["backlog task create Planned work --type task"],
			],
			[
				forbinAgentTemplate(),
				[
					"backlog task create Child --parent TASK-1",
					"backlog task edit TASK-1 --status Done",
					"backlog doc create Direct UI Check Configuration --type guide",
					"backlog doc update doc-1 --content approved",
				],
				["backlog decision create Choice --status proposed"],
			],
			[
				gbTaskRunnerTemplate(),
				[
					"backlog task create Child --parent TASK-1",
					"backlog task edit TASK-1 --status Done",
					"backlog doc create Direct UI Check Configuration --type guide",
					"backlog doc update doc-1 --content approved",
				],
				["backlog decision create Choice --status proposed"],
			],
		];

		for (const [template, allowed, denied] of writers) {
			const permissions = templateFrontmatter(template);
			for (const command of allowed) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"allow",
				);
			}
			for (const command of denied) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"deny",
				);
			}
			for (const command of [
				"backlog task create",
				"backlog tasks edit TASK-1 --status Done",
				"backlog task edit TASK-1 --status Done && git status",
				"backlog task edit TASK-1 --status Done | tee audit",
				"backlog doc update doc-1 --content 'Use `runtime.R`.'",
				"backlog doc update doc-1 --content $(pwd)",
			]) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"deny",
				);
			}
		}

		const nonWriters = [
			telaAgentTemplate(),
			gbReviewerTemplate(),
			gbScoutTemplate(),
			gbLibrarianTemplate(),
			gbOracleTemplate(),
			gbBuilderTemplate(),
			gbTesterTemplate(),
			gbCommitterTemplate(),
			gbCommitPusherTemplate(),
		];
		const mutations = [
			"backlog task archive TASK-1",
			"backlog task complete TASK-1",
			"backlog milestone add milestone",
			"backlog init",
			"backlog config set autoCommit true",
			"backlog cleanup",
			"backlog doctor --fix",
			"backlog completion install",
			"backlog browser",
			"backlog mcp mutate",
			"backlog export",
		];
		for (const template of nonWriters) {
			const permissions = templateFrontmatter(template);
			expect(
				resolveOpenCodeBashPermission(
					permissions,
					"backlog task view TASK-1 --plain",
				),
			).toBe("allow");
			for (const command of mutations) {
				expect(resolveOpenCodeBashPermission(permissions, command)).toBe(
					"deny",
				);
			}
		}

		for (const template of [
			icculusAgentTemplate(),
			forbinAgentTemplate(),
			telaAgentTemplate(),
		]) {
			expect(template).toContain("scribe: allow");
		}
		for (const template of [
			scribeAgentTemplate(),
			gbTaskRunnerTemplate(),
			gbBuilderTemplate(),
			gbTesterTemplate(),
		]) {
			expect(template).not.toContain("scribe: allow");
		}
	});

	it("adds explicit commit commands with elevated git permissions", () => {
		const committer = gbCommitterTemplate();
		const pusher = gbCommitPusherTemplate();

		expect(commitCommandTemplate()).toContain("agent: gb-committer");
		expect(commitCommandTemplate()).toContain("subtask: true");
		expect(commitCommandTemplate()).not.toContain("subtask: false");
		expect(commitPushCommandTemplate()).toContain("agent: gb-commit-pusher");
		expect(commitPushCommandTemplate()).toContain("subtask: true");
		expect(commitPushCommandTemplate()).not.toContain("subtask: false");
		expect(forbinAgentTemplate()).toContain(
			"invoke their named hidden commit agents as child subtasks",
		);
		expect(forbinAgentTemplate()).toContain(
			"return the git report to the primary session",
		);
		expect(forbinAgentTemplate()).toContain(
			"do not resume task work or start an additional continuation or implementation turn without a new explicit user request",
		);
		expect(committer).toContain("mode: subagent");
		expect(committer).toContain("hidden: true");
		expectAgentDefaults(committer, {
			textVerbosity: "low",
		});
		expect(committer).toContain('external_directory:\n    "*": ask');
		expect(committer).toContain("You are gb-committer");
		expect(committer).toContain('"git rev-parse *": allow');
		expect(committer).toContain('"git branch --show-current": allow');
		expect(committer).toContain('"git symbolic-ref --short HEAD": allow');
		expectSafeGitReadPermissions(committer);
		expect(committer).toContain('"git config --get *": allow');
		expect(committer).toContain('"git commit *": allow');
		expect(committer).toContain('"git push*": deny');
		expect(committer).toContain("Never push");
		expect(committer).toContain(
			"Do not run tests, builds, linters, formatters, or other verification commands unless the user explicitly asks",
		);
		expect(committer).toContain(
			"no tests were run because this command is commit-only",
		);
		expect(committer).toContain("self-contained child-subtask command");
		expect(committer).toContain(
			"Return only the requested git report, then stop",
		);
		expect(pusher).toContain("mode: subagent");
		expect(pusher).toContain("hidden: true");
		expectAgentDefaults(pusher, {
			textVerbosity: "low",
		});
		expect(pusher).toContain('external_directory:\n    "*": ask');
		expect(pusher).toContain("You are gb-commit-pusher");
		expect(pusher).toContain('"git rev-parse *": allow');
		expect(pusher).toContain('"git branch --show-current": allow');
		expect(pusher).toContain('"git branch -vv": allow');
		expect(pusher).toContain('"git symbolic-ref --short HEAD": allow');
		expectSafeGitReadPermissions(pusher);
		expect(pusher).toContain('"git config --get *": allow');
		expect(pusher).toContain('"git commit *": allow');
		expect(pusher).toContain('"git push": allow');
		expect(pusher).not.toContain('"git push *": allow');
		expect(pusher).toContain('"git push --force*": ask');
		expect(pusher).toContain(
			"Do not run tests, builds, linters, formatters, or other verification commands unless the user explicitly asks",
		);
		expect(pusher).toContain(
			"no tests were run because this command is commit-only",
		);
		expect(pusher).toContain("self-contained child-subtask command");
		expect(pusher).toContain("Return only the requested git report, then stop");
		expect(pusher).toContain(
			"push the current branch to its configured upstream",
		);
	});

	it("keeps the forbin template structurally complete", () => {
		const template = forbinAgentTemplate();

		expectSections(template, [
			"Delegation triggers (default: execute directly)",
			"Core workflow",
			"Backlog context lookup",
			"Git workflow",
			"Task-size preflight",
			"Execution loop",
			"Terminal task states",
			"Review before finalization",
			"Delegation prompt contract",
			"Task finalization and maintenance",
		]);
		expect(template).toContain("roughly 30 lines or fewer");
		// Keep loop recognition compact; the full controller contract lives in the skill.
		expectBodyLineBudget(template, 90);
	});

	it("keeps forbin single-task and preflight safety gates", () => {
		const template = forbinAgentTemplate();

		expect(template).toContain(
			"Normal/main Forbin execution is single-task execution",
		);
		expect(template).toContain(
			"classify the current Backlog task as `light`, `ready`, `needs-split`, `blocked`, or `unsafe`",
		);
		for (const state of [
			"`done`",
			"`blocked`",
			"`failed`",
			"`needs-split`",
			"`unsafe`",
		]) {
			expect(template).toContain(state);
		}
		expect(template).toContain("Normal/main Forbin never auto-splits");
		expect(template).toContain(
			"only `split=off` preserves terminal `needs-split`",
		);
		expect(template).toContain("Presume `ready`");
		expect(template).toContain(
			"one focused execution would be materially unreliable",
		);
		expect(template).toContain(
			"unclear product intent or acceptance criteria are `blocked`, not splittable",
		);
		expect(template).toContain(
			"Multiple files, modules, subsystems, criteria, tests, generated artifacts, documentation updates, repetitive edits, or cleaner organization do not by themselves justify a split",
		);
		expect(template).toContain(
			"honor an explicit current-user preference to keep one task",
		);
		expect(template).toContain(
			"do not repeat a rejected unchanged proposal without new material evidence",
		);
		expect(template).toContain("Do not edit `.backlog/**/*.md` directly");
		expect(template).toContain("gb-parallel-waves");
		expect(template).toContain("Do not archive completed work");
		expect(template).toContain(
			"Do not mark an acceptance criterion complete until implementation and verification evidence support it",
		);
		expectGitSafety(template);
		expectBacklogContextLookup(template);
		expectBacklogCommandHygiene(template);
	});

	it("gates correction-plus-resume with an exact envelope and fresh-controller rejection matrix", () => {
		const forbin = forbinAgentTemplate();
		const loop = gbForbinLoopSkillTemplate();

		for (const template of [forbin, loop]) {
			expect(template).toContain(
				"gb loop validate-resume --input <exact-envelope-json>",
			);
			expect(template).toContain("reviewMode");
			expect(template).toContain("splitMode");
			expect(template).toContain("repairMode");
		}
		expect(loop).toContain(
			'request.runRelationships:[{runId,journalDigest,relation:"supersedes"}]',
		);
		expect(loop).toContain("supersede <run-id> at journal digest <digest>");
		expect(loop).toContain("never retries or mutates the predecessor");
		expect(forbin).toContain(
			"Only an exact current-user instruction in this same conversation",
		);
		expect(forbin).toContain(
			"one named corrective task followed by one same-session continuation of the unchanged original queue",
		);
		expect(forbin).toContain("original roots in supplied order");
		expect(forbin).not.toContain("accepted worktree token");
		expect(forbin).not.toContain("handoffWorktreeBaseline");
		expect(forbin).toContain(
			"wrong correction or ordered-root/options identity",
		);
		expect(forbin).toContain("normally finalize only that corrective task");
		expect(forbin).toContain("prompt Forbin never resumes transitions itself");
		expect(loop).toContain("Same-session continuation contract");
		expect(loop).toContain(
			"one fresh foreground production-v2 `named-resume` invocation",
		);
		expect(loop).toContain("Ordinary single-task Forbin never loads it");
		expect(loop).toContain("ordered roots/options");
		expect(loop).toContain("roots, dependencies, relationships");
		expect(loop).toContain("never retry implicitly");
		expect(templateFrontmatter(loop)).not.toMatch(/\t/);
		for (const reportField of [
			"exact authorization evidence and consumed status",
			"corrective task ID",
			"ordered original roots",
			"same-session loop-mode transition",
			"Done/finalization, dependency, and approval reread outcomes",
			"reconstructed continuation or pause",
			"downstream skips/retry implications",
		])
			expect(loop).toContain(reportField);
	});

	it("routes future loops to production-v2 while preserving inspection boundaries", async () => {
		const forbin = forbinAgentTemplate();
		const loop = gbForbinLoopSkillTemplate();
		const command = loopCommandTemplate();
		const readme = await readFile(join(process.cwd(), "README.md"), "utf8");
		const agents = await readFile(join(process.cwd(), "AGENTS.md"), "utf8");
		for (const command of FORBIN_SHADOW_RUN_COMMANDS) {
			expect(forbin).toContain(command);
			expect(loop).toContain(command);
		}
		for (const template of [forbin, loop]) {
			expect(template).toContain("gb loop execute --input <exact-v1-json>");
			expect(template).toContain("gb_loop_runtime");
			expect(template).toContain("GB_OPENCODE_SERVER_URL");
			expect(template).toContain("active tool context");
			expect(template).toContain("session-inventory selection");
			expect(template).toContain("prompt transition fallback");
			expect(template).toContain("journals are never auto-pruned");
			expect(template).toContain(
				"owner-selected exact canonical 1.18.18 release",
			);
			expect(template).toContain(
				"Version identity is necessary but insufficient",
			);
			expect(template).toContain(
				"no backward, forward, SemVer, or server-API compatibility guarantee is assumed",
			);
		}
		expect(command).toContain(
			"invoke one foreground `gb loop execute` process",
		);
		expect(command).toContain("call the managed `gb_loop_runtime` tool");
		expect(command).toContain("must not ask the user to transcribe");
		expect(readme).toContain(
			"Production-v2 is authoritative for future fresh loop starts and named resumes",
		);
		expect(readme).toContain("GB_OPENCODE_SERVER_URL");
		expect(readme).toContain("users do not transcribe either value");
		expect(readme).toContain("there is no prompt transition path");
		expect(readme).toContain("Rollback is owner-only and future-run-only");
		expect(readme).toContain(
			"exactly one digest-bound `supersedes` relationship",
		);
		expect(readme).not.toContain("cutover-ready");
		for (const statement of [
			"Production-v2 is authoritative for future fresh loop starts and named resumes",
			"foreground `gb loop execute --input <exact-v1-json>` route",
			"Prompt Forbin remains the Chat-facing intent/decision transport",
			"managed `gb_loop_runtime` tool",
			"never asks users to transcribe them",
			"Owner rollback is future-run-only",
			"never journal-to-prompt conversion",
			"exactly one current digest-bound `supersedes` relationship",
			"Do not claim commit, deployment, reboot, cross-machine behavior",
		]) {
			expect(agents).toContain(statement);
		}
	});

	it("labels the public split example without presenting it as the resume envelope", async () => {
		const readme = await readFile(join(process.cwd(), "README.md"), "utf8");
		expect(readme).toContain("canonical split-manifest v1 envelope");
		expect(readme).not.toContain("handoffWorktreeBaseline.acceptedStateToken");
		expect(readme).not.toContain(
			"The canonical v1 envelope has this exact shape",
		);
	});

	it("requires explicit opt-in for direct UI-check decisions and loop reporting", () => {
		const forbin = forbinAgentTemplate();
		const loop = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();

		expect(forbin).toContain(
			"request a direct UI check only when the user or task explicitly requires browser/UI validation",
		);
		expect(loop).toContain(
			"Before dispatch, record `requested`, `not-requested`, or `explicitly-skipped`",
		);
		expect(loop).toContain(
			"current user request or assigned Backlog task explicitly requires direct browser/UI validation",
		);
		expect(loop).toContain(
			"Material user-visible web changes, routes, forms, responsive behavior, visible state",
		);
		expect(loop).toContain(
			"presence of a `Direct UI Check Configuration` document never imply opt-in",
		);
		expect(loop).toContain("Do not ask merely because a task appears suitable");
		expect(loop).toContain("absence of an explicit request is `not-requested`");
		expect(loop).toContain(
			"Non-executed decisions must not search for direct-check configuration",
		);
		expect(loop).toContain("exact authorizing instruction");
		expect(loop).toContain("no-request evidence");
		expect(loop).toContain("disablement source");
		expect(loop).toContain(
			"executed checks report paths, expected outcome, status, evidence locations, and cleanup result",
		);
		expect(runner).toContain("controller's direct UI-check decision");
		expect(runner).toContain(
			"require the exact authorizing user/task instruction",
		);
		expect(runner).toContain("report the no-request or disablement source");
		expect(runner).toContain("include the `gb-ui-check` result envelope");
		expect(loop).not.toContain("Warrant material user-visible");
		expect(loop).not.toContain("`warranted`, `not-warranted`");
	});

	it("enforces required direct UI checks through worker finalization and serial propagation", () => {
		const forbin = forbinAgentTemplate();
		const loop = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();

		for (const template of [forbin, loop, runner]) {
			expect(template).toContain(
				"gb ui-check validate-result --input <exact-result-json>",
			);
			expect(template).toContain("before reading `outcome.status`");
			expect(template).toContain("successful invocation");
			expect(template).toContain("exactly one parseable validator JSON result");
			expect(template).toContain("`valid: true`");
			expect(template).toContain("independently parse the exact result JSON");
			expect(template).toContain(
				"Invocation failure, malformed validator output",
			);
			expect(template).toContain("either identity mismatch is `failed`");
		}
		expect(runner).toContain("load `gb-ui-check`");
		expect(runner).toContain(
			"execute its full task-scoped contract using only the provided approved inputs",
		);
		expect(runner).toContain(
			"Only after that gate may `done` consume `passed`",
		);
		expect(runner).toContain(
			"For `not-requested` or `explicitly-skipped`, do not search for direct-check configuration or launch browser tooling",
		);
		expect(runner).toContain("without browser scratch context");
		expect(runner).toContain(
			"every owned resource has verified successful cleanup",
		);
		expect(runner).toContain(
			"failed/missing cleanup or materially uncertain/missing evidence is `failed`",
		);
		expect(loop).toContain(
			"Only after that gate may `done` consume its `passed` result",
		);
		expect(loop).toContain(
			"Failed/missing cleanup or materially uncertain/missing evidence is `failed`",
		);
		expect(loop).toContain(
			"each non-done structured UI-check result stops serial work and propagates existing dependency skips",
		);
		expect(loop).toContain(
			"required direct-check enforcement and verification, then returns review-ready",
		);
		expect(loop).toContain(
			"verified successful cleanup for every owned resource",
		);
		for (const template of [loop, runner]) {
			expect(template).not.toContain("trace/HAR captures");
			expect(template).not.toContain("generic non-safety approval");
			expect(template).not.toContain("derived resource ownership");
		}
	});

	it("preserves every non-done structured direct UI-check result through loop propagation", () => {
		const forbin = forbinAgentTemplate();
		const loop = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();

		for (const result of [
			"partial",
			"failed",
			"blocked",
			"unsafe",
			"application-safety-stop",
		] as const) {
			expect(forbin).toContain(`\`${result}\``);
			expect(loop).toContain(`\`${result}\``);
			expect(runner).toContain(`\`${result}\``);
			expect(FORBIN_LOOP_WORKER_RESULTS[result].controller).toBe("stops");
			expect(FORBIN_LOOP_WORKER_RESULTS[result].downstream).toBe(
				"skips existing downstream tasks",
			);
		}
		expect(loop).toContain(
			"each non-done structured UI-check result stops serial work",
		);
		expect(loop).toContain("partial, blocked, failed");
		expect(loop).toContain("or `application-safety-stop`");
	});

	it("adds a light task tier and batches documentation drift", () => {
		const forbin = forbinAgentTemplate();
		const runner = gbTaskRunnerTemplate();
		const icculus = icculusAgentTemplate();

		for (const template of [forbin, runner]) {
			expect(template).toContain(
				"single-file or trivially bounded work with no contract, permission, safety, or generated-template surface",
			);
			expect(template).toContain("mid-work note appends");
		}
		// A light task never covers generated-template or permission surface.
		expect(forbin).toContain(
			"Generated-template or permission changes are never light",
		);
		expect(runner).toContain(
			"generated-template or permission changes are never light",
		);
		// Light tasks skip the plan of record but keep verification and status move.
		expect(forbin).toContain("skip the Implementation Plan of record");
		expect(runner).toContain("skip the Backlog plan of record");

		// Per-task Scribe assessment ceremony is removed everywhere.
		for (const template of [forbin, runner, icculus]) {
			expect(template).not.toContain("ask Scribe to assess");
			expect(template).not.toContain("Scribe assessment first");
		}

		// Documentation drift is a one-line note plus a milestone /map-repo suggestion.
		expect(forbin).toContain("documentation-drift note");
		expect(forbin).toContain("`/map-repo` after a milestone");
		expect(runner).toContain("suggest `/map-repo` after a milestone");
		expect(icculus).toContain("documentation-drift note");
		expect(icculus).toContain("`/map-repo` after a milestone");
	});

	it("classifies documentation impact and autonomously routes bounded Scribe handoffs", () => {
		const forbin = forbinAgentTemplate();
		const loop = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();
		const scribe = scribeAgentTemplate();

		const classifications = [
			"source-generated-sync",
			"durable-doc-drift",
			"durable-decision-drift",
			"managed-agents-drift",
			"no-durable-drift",
		];
		expect(FORBIN_DOCUMENTATION_IMPACT.classifications).toEqual(
			classifications,
		);
		for (const classification of classifications) {
			expect(forbinDocumentationImpactGuidance()).toContain(
				`\`${classification}\``,
			);
		}
		expect(forbinDocumentationImpactGuidance()).toContain(
			"source/generated artifacts, README, and tests",
		);
		expect(forbinDocumentationHandoffEnvelopeGuidance()).not.toContain(
			"currentUserInstruction",
		);
		expect(forbinDocumentationHandoffEnvelopeGuidance()).toContain(
			"no additional user authorization or wrapper",
		);
		expect(forbinDocumentationRequiredProposalGuidance()).toContain(
			"classifications",
		);
		expect(forbinDocumentationRequiredProposalGuidance()).toContain(
			"non-empty unique subset of the three durable classifications",
		);
		expect(forbinDocumentationRequiredProposalGuidance()).toContain(
			"each bound to exact bounded outputs",
		);
		expect(forbinDocumentationRequiredProposalGuidance()).toContain(
			"contains no authorization field",
		);
		expect(forbinDocumentationHandoffEnvelopeGuidance()).toContain(
			"dispatch the unchanged `documentation-required` proposal itself",
		);
		expect(forbinDocumentationHandoffEnvelopeGuidance()).toContain(
			"never decision-making or implementation authority",
		);
		expect(forbinNormalDocumentationHandoffGuidance()).not.toContain(
			"acceptedStateToken",
		);
		expect(forbinNormalDocumentationHandoffGuidance()).toContain(
			"leaves the task blocked and unfinished",
		);
		expect(forbinNormalDocumentationHandoffGuidance()).toContain(
			"no additional permission prompt",
		);
		expect(forbinNormalDocumentationHandoffGuidance()).not.toContain(
			"currentUserInstruction",
		);
		expect(FORBIN_LOOP_WORKER_RESULTS).not.toHaveProperty(
			"documentation-required",
		);
		for (const template of [loop, runner]) {
			expect(template).toContain("`documentation-required`");
			expect(template).toContain(
				"source/generated sync stays implementation-owned",
			);
		}
		expect(forbin).toContain(
			"automatically delegate one exact bounded fresh Scribe handoff during finalization",
		);
		expect(forbin).toContain(
			"After Scribe, re-read every changed durable output",
		);
		expect(forbin).toContain("scribe: allow");
		expect(runner).not.toContain("scribe: allow");
		expect(loop).toContain("preserves the task, parent/dependency graph");
		expect(loop).toContain("fresh `scribe`");
		expect(loop).toContain("without another user permission prompt");
		expect(runner).toContain(
			"hidden worker reports established documentation impact",
		);
		expect(loop).toContain(
			"automatic fresh-Scribe dispatch/result, reread outcome",
		);
		expect(loop.indexOf("\nLoop review policy:\n")).toBeLessThan(
			loop.indexOf("\nFinal-phase durable-documentation handoff policy:\n"),
		);
		expect(loop).toContain(
			"Only after a passed review or legitimate review bypass",
		);
		expect(loop).toContain("immediately before `finalize-task`");
		expect(loop).toContain("unchanged finalization envelope still match");
		expect(runner).toContain(
			"return `review-ready` with the current documentation classification and evidence",
		);
		expect(runner).toContain(
			"Do not invoke Scribe from loop workers or return `documentation-required`",
		);
		expect(runner).toContain(
			"include the controller-required final-phase proposal in `review-ready`",
		);
		expect(loop).toContain(
			"Ambiguous, broadened, owner-blocked, stale, unavailable, or blocked",
		);
		expect(loop).toContain("becomes `blocked`, then propagates");
		expect(scribe).toContain("loop-mode handoff is documentation-only");
		expect(scribe).toContain(
			"no additional user authorization or wrapper is required",
		);
		expect(scribe).toContain("`documentation-completed`");
		expect(scribe).toContain(
			"Never edit source templates, generated artifacts, README, tests, task metadata, queue state, or implementation files",
		);
	});

	it("binds documentation classification to the latest effective generation", () => {
		const forbin = forbinAgentTemplate();
		const loop = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();
		const scribe = scribeAgentTemplate();
		const remediation = gbForbinRemediationSkillTemplate();

		// Generation identity and limits are centralized policy.
		expect(FORBIN_DOCUMENTATION_GENERATION.inputs).toEqual([
			"implementation",
			"task",
			"dependencies",
			"documentation-baseline",
		]);
		expect(
			FORBIN_DOCUMENTATION_GENERATION.maxFreshClassificationsPerGeneration,
		).toBe(1);
		expect(FORBIN_DOCUMENTATION_GENERATION.deferralOwners).toEqual([
			"parent",
			"root",
			"milestone",
		]);

		// Dependency contract regression: the normal Forbin sender and the
		// Scribe receiver both require all four generation inputs, including
		// the current dependency snapshot.
		for (const input of [
			"implementation state",
			"task reread",
			"dependency snapshot",
			"documentation baseline",
		]) {
			expect(forbinNormalDocumentationHandoffGuidance()).toContain(input);
			expect(scribe).toContain(input);
		}
		expect(forbinNormalDocumentationHandoffGuidance()).toContain(
			"{version:1,taskId,generation,classifications,evidence,requestedOutputs,taskDependencySnapshot}",
		);
		expect(scribe).toContain(
			"Reject a handoff that omits the current dependency snapshot",
		);
		expect(scribe).not.toContain("may omit loop-only dependency fields");

		// Classification binds the latest effective generation, never a
		// controller identity or command spelling, and supersedes without
		// mutating the superseded audit record.
		expect(forbinDocumentationGenerationGuidance()).toContain(
			"latest effective task generation",
		);
		expect(forbinDocumentationGenerationGuidance()).toContain(
			"never binds to a controller identity",
		);
		expect(forbinDocumentationGenerationGuidance()).toContain(
			"entry metadata may be retained for provenance",
		);
		expect(forbinDocumentationGenerationGuidance()).toContain("supersedes");
		expect(forbinDocumentationGenerationGuidance()).toContain(
			"never mutate the superseded audit record",
		);
		expect(forbinDocumentationRequiredProposalGuidance()).toContain(
			"{version:1,taskId,generation,classifications",
		);

		// Documentation-generation guidance and the loop final-phase section stay
		// free of controller-identity and command-name coupling so later loop
		// entry normalization can reuse the same behavior.
		for (const guidance of [
			forbinDocumentationGenerationGuidance(),
			forbinDocumentationReclassificationGuidance(),
			forbinDocumentationDeferralGuidance(),
			forbinDocumentationReviewPreservationGuidance(),
			forbinDocumentationRequiredProposalGuidance(),
			forbinDocumentationHandoffEnvelopeGuidance(),
			forbinDocumentationImpactCompactGuidance(),
			forbinNormalDocumentationHandoffGuidance(),
		]) {
			expect(guidance).not.toContain("gb-forbin-loop");
			expect(guidance).not.toContain("/forbin-loop");
		}
		const finalPhaseSection = loop.slice(
			loop.indexOf("Final-phase durable-documentation handoff policy:"),
			loop.indexOf("Progress reporting:"),
		);
		expect(finalPhaseSection).not.toContain("gb-forbin-loop");
		expect(finalPhaseSection).not.toContain("/forbin-loop");
		expect(scribe).toContain("loop-mode handoff");
		expect(scribe).not.toContain("Forbin-loop handoff");
		expect(forbin).toContain("never a controller identity");

		// Stale evidence triggers at most one fresh read-only classification for
		// the current generation; unchanged inputs cannot oscillate; hard
		// blockers are retained.
		expect(forbinDocumentationReclassificationGuidance()).toContain(
			"at most one fresh read-only classification",
		);
		expect(forbinDocumentationReclassificationGuidance()).toContain(
			"instead of an immediate block",
		);
		expect(forbinDocumentationReclassificationGuidance()).toContain(
			"never classified again",
		);
		expect(forbinDocumentationReclassificationGuidance()).toContain(
			"unchanged inputs cannot cause repeated classification or oscillation",
		);
		expect(forbinDocumentationReclassificationGuidance()).toContain(
			"still-contradictory evidence remains `blocked`",
		);
		expect(loop).toContain("at most one fresh read-only classification");

		// Controller assembly defects are recoverable only once, after a
		// fail-closed no-write worker response and unchanged-state rereads.
		expect(loop).toContain(
			"implementation review and final-phase documentation-proposal validation as separate lifecycle stages",
		);
		expect(loop).toContain("complete canonical remediation envelope");
		expect(loop).toContain("before launch or authorization consumption");
		expect(loop).toContain("handoff.no-write-assembly-retry");
		expect(loop).toContain("`handoff-assembly-no-write`");
		expect(loop).toContain("typed `handoff.transport-omission` evidence");
		expect(loop).toContain(
			"status wording or prose alone never grants recovery",
		);
		expect(loop).toContain("matching baseline/current state digests");
		expect(loop).toContain("at most one visible fresh-worker redispatch");
		expect(loop).toContain("reinterpret semantics");
		expect(loop).toContain(
			"byte-identical retry of a transient helper invocation",
		);
		expect(loop).toContain(
			"one visible fresh-worker `handoff.no-write-assembly-retry`",
		);
		expect(forbin).toContain("Before a loop worker or Scribe dispatch");
		expect(forbin).toContain("repeated assembly failure remain terminal");
		expect(runner).toContain('failureCode: "handoff.transport-omission"');
		expect(runner).toContain('writeBoundary: "not-reached"');
		expect(runner).toContain(
			"baseline/current task, dependency, repository, approval, and generation digests",
		);
		expect(runner).toContain("complete typed evidence can qualify either");
		expect(remediation).toContain("canonical bundle");
		expect(remediation).toContain(
			"gb loop evaluate-remediation-bundle --receipt <exact-receipt-json>",
		);
		expect(runner).toContain("exact compact version-1 opaque receipt");
		expect(runner).toContain(
			"containing only `version`, `kind`, `bundleId`, `bundleDigest`, `taskId`, `attempt`, and `attemptToken`",
		);

		// Remediation refresh asserts both transition outcomes distinctly:
		// durable drift to no drift drops the superseded proposal and proceeds
		// without a Scribe handoff, while no drift to exact durable drift
		// attaches/carries the fresh bounded proposal; both supersede without
		// mutating the prior audit record.
		expect(runner).toContain(
			"refreshes the classification and proposal against its corrected state",
		);
		expect(runner).toContain(
			"durable drift refreshed to `no-durable-drift` drops the superseded proposal and needs no Scribe handoff",
		);
		expect(runner).toContain(
			"`no-durable-drift` refreshed to exact durable drift attaches the fresh bounded proposal",
		);
		expect(loop).toContain(
			"durable drift refreshed to `no-durable-drift` drops the superseded proposal so the gate proceeds directly to `finalize-task`",
		);
		expect(loop).toContain(
			"`no-durable-drift` refreshed to exact durable drift carries the fresh bounded proposal",
		);
		expect(runner).toContain(
			"superseding the prior proposal without mutating its audit record",
		);
		expect(remediation).toContain("supersedes the prior proposal");
		expect(loop).toContain(
			"superseding the prior proposal without mutating its audit record",
		);

		// Deferral: only aggregate/cross-task/milestone drift to a named owner,
		// sibling dedup with provenance, owner consumption, retained blockers.
		expect(forbinDocumentationDeferralGuidance()).toContain(
			"aggregate, cross-task, or milestone-level",
		);
		expect(forbinDocumentationDeferralGuidance()).toContain(
			"named parent, root, or milestone owner",
		);
		expect(forbinDocumentationDeferralGuidance()).toContain(
			"deduplicated at the owner",
		);
		expect(forbinDocumentationDeferralGuidance()).toContain("provenance");
		expect(forbinDocumentationDeferralGuidance()).toContain(
			"consumes, discharges, or routes every inherited deferred obligation",
		);
		expect(forbinDocumentationDeferralGuidance()).toContain("orphaned");
		expect(loop).toContain("deduplicates sibling obligations by output");
		expect(runner).toContain("structured deferred obligations");

		// Milestone-deferral contract regression: parent/root owners are
		// validated in the queue or lineage, milestone owners through fresh
		// milestone/task metadata rereads, and milestone-routed obligations
		// keep final-report provenance.
		expect(forbinDocumentationDeferralGuidance()).toContain("queue or lineage");
		expect(forbinDocumentationDeferralGuidance()).toContain(
			"fresh milestone/task metadata rereads",
		);
		expect(loop).toContain(
			"validates a named parent or root owner by its presence in the queue or lineage and a named milestone owner through fresh milestone/task metadata rereads",
		);
		expect(loop).toContain(
			"the final loop report carries every milestone-routed obligation",
		);

		// Task-local required documentation is never deferrable.
		for (const required of [
			"acceptance criteria",
			"downstream task",
			"established prerequisite decision",
			"exact bounded `AGENTS.md` update named in `requestedOutputs`",
		]) {
			expect(forbinDocumentationDeferralGuidance()).toContain(required);
			expect(runner).toContain(required);
		}

		// Parent reconciliation carries obligations without consuming them.
		expect(runner).toContain(
			"Carry every child-deferred structured documentation obligation forward",
		);

		// Reclassification and documentation-only updates preserve a passed
		// implementation review; implementation-meaning changes invalidate it.
		expect(forbinDocumentationReviewPreservationGuidance()).toContain(
			"preserve a passed implementation review",
		);
		expect(forbinDocumentationReviewPreservationGuidance()).toContain(
			"invalidates the relevant review evidence",
		);
		expect(remediation).toContain("preserve a passed implementation review");
		expect(remediation).toContain("invalidates the relevant review evidence");
	});

	it("states delegation as mechanical triggers on the first screen with direct execution as default", () => {
		const forbin = forbinAgentTemplate();
		const icculus = icculusAgentTemplate();

		// Trigger block sits immediately after the role statement, before Core.
		const forbinTriggers = forbin.indexOf(
			"Delegation triggers (default: execute directly):",
		);
		expect(forbinTriggers).toBeGreaterThan(forbin.indexOf("You are forbin"));
		expect(forbinTriggers).toBeLessThan(forbin.indexOf("\nCore workflow:\n"));

		const icculusTriggers = icculus.indexOf(
			"Delegation triggers (default: plan directly):",
		);
		expect(icculusTriggers).toBeGreaterThan(icculus.indexOf("You are icculus"));
		expect(icculusTriggers).toBeLessThan(icculus.indexOf("\nCore rules:\n"));

		// Forbin's mechanical thresholds and wave-only editing workers.
		expect(forbin).toContain(
			"expected exploration exceeds ~5 files or ~2 subsystems",
		);
		expect(forbin).toContain(
			"an external API, framework, or version contract affects task scope",
		);
		expect(forbin).toContain(
			"a slice has failed twice, or a decision is irreversible",
		);
		expect(forbin).toContain(
			"`gb-builder`: only inside an explicit parallel wave (via the `gb-parallel-waves` skill) or loop mode",
		);
		expect(forbin).toContain(
			"test design, reproduction, repair, coverage analysis, or isolation is non-trivial enough to justify handoff",
		);

		// Icculus is scoped to its three read-only workers, no editing workers.
		expect(icculus).toContain(
			"spawn a read-only worker only when one of these triggers fires",
		);
		expect(icculus).not.toContain("gb-builder");
		expect(icculus).not.toContain("gb-tester");

		// Old soft routing sections and hedged encouragement are gone.
		for (const template of [forbin, icculus]) {
			expect(template).not.toContain("Worker routing:");
			expect(template).not.toContain("Planner subagent routing:");
		}
		expect(forbin).not.toContain("delegate when it improves reliability");
		expect(forbin).not.toContain("Direct execution is fine for");
		expect(icculus).not.toContain("Direct planning is fine when");
	});

	it("makes test dispositions risk-based across Forbin workflows", () => {
		const forbin = forbinAgentTemplate();
		const runner = gbTaskRunnerTemplate();

		for (const template of [forbin, runner]) {
			for (const disposition of [
				"`add`",
				"`update`",
				"`retain`",
				"`remove`",
				"`none`",
			]) {
				expect(template).toContain(disposition);
			}
			expect(template).toContain("`none` is valid");
			expect(template).toContain(
				"existing coverage or another verification method",
			);
		}
		expect(forbin).toContain("straightforward local regression tests directly");
		expect(forbin).toContain(
			"test design, reproduction, repair, coverage analysis, or isolation",
		);
		expect(runner).toContain("Write all regression tests directly");
	});

	it("defines guarded direct UI configuration and loop resumption", () => {
		const forbin = forbinAgentTemplate();
		const loop = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();

		expect(forbin).toContain(
			"exact-title `Direct UI Check Configuration` Backlog document",
		);
		expect(forbin).toContain(
			"The document supplies stable defaults by reference but never authorizes a check",
		);
		expect(forbin).toContain(
			"Absence, incompleteness, multiple exact matches, unavailable Backlog, or unsafe evidence blocks launch",
		);
		expect(forbin).toContain("one owner decision at a time");
		expect(forbin).toContain(
			"explicit current user approval, task instructions, then approved repository defaults",
		);
		expect(forbin).toContain("Configuration setup is no-launch and no-install");
		expect(forbin).toContain(
			"After approved configuration and task-specific inputs are available, the requested execution/resume lifecycle begins",
		);
		expect(loop).toContain(
			"`configuration-required` with a complete safe evidence proposal",
		);
		expect(loop).toContain(
			"the first worker performs no write, launch, or agent-browser preflight",
		);
		expect(loop).toContain(
			"Declined or ambiguous approval is `blocked` with no document write",
		);
		expect(loop).toContain("dispatch a fresh worker for the same task");
		expect(loop).toContain(
			"re-reads it, and only then may begin the skill lifecycle",
		);
		expect(runner).toContain(
			"Configuration discovery never runs this preflight",
		);
	});

	it("defines exact-title UI configuration discovery, approval, and persistence", () => {
		const skill = gbUiCheckSkillTemplate();

		expect(skill).toContain(
			'backlog search "Direct UI Check Configuration" --type document --plain',
		);
		expect(skill).toContain("filter to exact title matches");
		expect(skill).toContain(
			"One complete approved exact match supplies stable defaults",
		);
		expect(skill).toContain("The document never authorizes a check");
		expect(skill).toContain(
			"current user request or assigned task explicitly requires a direct check",
		);
		expect(skill).toContain("No exact match starts proposal flow");
		expect(skill).toContain("one incomplete match starts completion flow");
		for (const field of [
			"launch command",
			"base URL",
			"readiness probe and bound",
			"reusable-app policy",
			"environment allowlist",
			"isolation inputs for port, browser profile/session, and test-data namespace",
			"owned cleanup and ownership scope",
			"repository-relative artifact root",
			"default interaction boundary",
			"default safety boundary",
		]) {
			expect(skill).toContain(field);
		}
		expect(skill).toContain("per-field source references and confidence");
		expect(skill).toContain("package scripts; README or AGENTS guidance");
		expect(skill).toContain("Compose files; health routes");
		expect(skill).toContain(
			"environment-example variable names, never secret values",
		);
		expect(skill).toContain(
			"Repository evidence is proposal input only, never authority",
		);
		expect(skill).toContain("one at a time");
		expect(skill).toContain("show the complete proposed record");
		expect(skill).toContain(
			"require explicit final approval for that exact write",
		);
		expect(skill).toContain(
			'backlog doc create "Direct UI Check Configuration" --type guide',
		);
		expect(skill).toContain("capture the returned new document ID");
		expect(skill).toContain(
			'backlog doc update <new-doc-id> --content "<approved-content>"',
		);
		expect(skill).toContain(
			"re-read and validate the exact title and complete body before launch or resume",
		);
		expect(skill).toContain(
			"If creation succeeds but content update or validation fails",
		);
		expect(skill).toContain(
			"do not launch, delete the document, retry creation, or create a second exact match",
		);
		expect(skill).toContain(
			"a later attempt treats it as the one incomplete exact match",
		);
		expect(skill).toContain(
			'backlog doc update <doc-id> --content "<approved-content>"',
		);
		expect(skill).toContain(
			"Declined or ambiguous approval, unresolved required fields, stale approval",
		);
		expect(skill).toContain(
			"Multiple exact matches or unavailable Backlog are `blocked` with no write",
		);
		expect(skill).toContain(
			"explicit current user approval, then task instructions, then approved repository defaults",
		);
		expect(skill).toContain(
			"lower-authority conflicts are shown as overridden",
		);
		expect(skill).toContain("contains no credentials, secrets, auth state");
		expect(skill).toContain(
			"performs no browser launch, agent-browser installation",
		);
		expect(skill).toContain(
			"a discovery worker returns only `configuration-required`",
		);
		expect(skill).toContain(
			"a fresh worker receives the exact approved record",
		);
	});

	it("targets curation mode without duplicating agent policy", () => {
		const command = curateTestsCommandTemplate();

		expect(command).toContain("agent: gb-tester");
		expect(command).toContain("subtask: true");
		expect(command).toContain("Request: $ARGUMENTS");
		expect(command).toContain("explicit curation mode for this request");
		expect(command).not.toContain("exact proposed batch");
		expectBodyLineBudget(command, 3);
	});

	it("keeps tactical testing separate from explicit whole-suite curation", () => {
		const tester = gbTesterTemplate();

		expect(tester).toContain(
			"Forbin assigns non-trivial test design, bug reproduction",
		);
		expect(tester).toContain(
			"Curation mode (only when invoked through `/curate-tests`)",
		);
		expect(tester).toContain("discover repository-declared test commands");
		expect(tester).toContain("run and record a trustworthy baseline");
		expect(tester).toContain("adjacent or overlapping defenses");
		for (const disposition of [
			"`retain`",
			"`repair`",
			"`consolidate`",
			"`remove`",
			"`add`",
			"`uncertain`",
		]) {
			expect(tester).toContain(disposition);
		}
		expect(tester).toContain(
			"Make no test or fixture edit before explicit approval",
		);
		expect(tester).toContain(
			"never include `uncertain` findings through blanket approval",
		);
		expect(tester).toContain("the named surviving or replacement defense");
		expect(tester).toContain(
			"remaining regression protection is equal or stronger",
		);
		expect(tester).toContain(
			"Age, similarity, line coverage, slowness, snapshot use, brittleness, or flakiness alone are insufficient",
		);
		expect(tester).toContain("Requirements for production code, dependencies");
		expect(tester).toContain("stop for separate approval");
		expect(tester).toContain(
			"Run focused verification after each changed batch",
		);
		expect(tester).toContain(
			"original baseline suite at completion when feasible",
		);
		expect(tester).toContain("Do not create Backlog tasks, commit, or push");
	});

	it("recognizes only authorized primary-Forbin loop entries", () => {
		const forbin = forbinAgentTemplate();
		const skill = gbForbinLoopSkillTemplate();

		expect(forbin).toContain("exactly three current-user execution forms");
		expect(forbin).toContain(
			"Correction-plus-resume is not a loop-mode entry form",
		);
		expect(forbin).not.toContain("fourth entry");
		expect(forbin).toContain("the `/loop` command with its arguments");
		expect(forbin).toContain("unambiguous instruction to execute named tasks");
		expect(forbin).toContain("standalone ordered chain");
		expect(forbin).toContain("dotted subtask IDs such as TASK-12.3 are valid");
		for (const rejected of [
			"mere mention of loops",
			"quoted or code-form examples",
			"hypothetical chains",
			"multiple unordered task IDs",
			"ambiguous continuation language",
			"malformed arrows",
			"duplicate or self-linked IDs",
			"dependency-incompatible order",
		])
			expect(forbin).toContain(rejected);
		expect(forbin).toContain("load the managed `gb-forbin-loop` skill");
		expect(skill).toContain("Ordinary single-task Forbin never loads it");
		expect(skill).toContain(
			"one-use continuation of the unchanged original queue",
		);
		expect(forbin).toContain("exact ordered requested root IDs");
		expect(forbin).toContain("one explicit authorization and queue envelope");
	});

	it("keeps the primary-Forbin loop-mode controller contract", () => {
		const controller = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();
		const command = loopCommandTemplate();

		expect(command).toContain("agent: forbin");
		expect(command).toContain("subtask: false");
		expect(command).toContain("Request: $ARGUMENTS");
		expect(command).not.toContain("Split policy:");
		expectBodyLineBudget(command, 3);
		expectSections(controller, [
			"Core rules",
			"Loop review policy",
			"Progress reporting",
			"Worker spawning contract",
			"Dependency and skip policy",
			"Controller responsibilities",
			"Worker prompt contract",
			"When finished, report",
		]);
		expectSections(gbForbinRemediationSkillTemplate(), [
			"Review trigger model",
		]);
		expect(templateFrontmatter(controller)).not.toContain("permission:");
		expect(forbinAgentTemplate()).toContain("gb-task-runner: allow");
		expect(forbinAgentTemplate()).toContain("gb-reviewer: allow");
		expect(forbinAgentTemplate()).toContain(
			"dispatched exclusively by the production-v2 controller",
		);
		expect(forbinAgentTemplate()).not.toContain(
			"dispatched by root Forbin after a validated loop entry",
		);
		expect(controller).toContain("Initial loop mode is serial-only");
		expect(controller).toContain(
			"skip every downstream task that depends on it",
		);
		expect(controller).toContain(
			"Prompt Forbin never invokes `gb-task-runner`",
		);
		expect(controller).toContain("There is no degraded child-context path");
		expect(controller).toContain(
			"`split=off` treats `needs-split` as terminal",
		);
		expect(controller).toContain(
			"Never commit or push from the loop controller",
		);
		expectBodyLineBudget(controller, 185);
		expectSections(runner, [
			"Subagent scope discipline",
			"Single-task workflow",
			"Repository change contract",
			"Terminal statuses",
			"Structured summary required",
		]);
		expect(runner).toContain("execute exactly one assigned task");
		expect(runner).toContain("load `gb-forbin-remediation`");
		expect(runner).toContain("for every non-done transition only");
		expect(runner).toContain(
			"A `done` result never invents a recovery disposition",
		);
		expectBodyLineBudget(runner, 120);
	});

	it("runs requested loops without worktree state tracking", async () => {
		const controller = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();

		for (const template of [controller, runner]) {
			expect(template).not.toContain("acceptedStateToken");
			expect(template).not.toContain("evaluate-worktree");
			expect(template).not.toContain("semantic-reread-required");
		}
		expect(controller).toContain(
			"A requested loop may start and continue with existing uncommitted changes",
		);
		expect(runner).toContain("Existing uncommitted changes are allowed");
		expect(runner).toContain("report every path changed");
		expect(controller).toContain("concrete overlap or conflict");
		expect(controller).toContain(
			"Never commit or push from the loop controller",
		);
	});

	it("defines bounded dynamic splitting, exhaustive results, and fan-in safety", async () => {
		const controller = gbForbinLoopSkillTemplate();
		const runner = gbTaskRunnerTemplate();
		const reviser = gbSplitReviserTemplate();
		const remediationSkill = gbForbinRemediationSkillTemplate();
		const policy = FORBIN_SPLIT_POLICY;
		const readme = await readFile(join(process.cwd(), "README.md"), "utf8");
		const agentsGuidance = await readFile(
			join(process.cwd(), "AGENTS.md"),
			"utf8",
		);
		const canonicalEnvelope = forbinManifestV1EnvelopeExample();

		for (const mode of policy.modes.map((mode) => `\`split=${mode}\``)) {
			expect(controller).toContain(mode);
		}
		expect(controller).toContain(
			"there is no `split=unbounded` or unbounded repair mode",
		);
		expect(controller).toContain(
			`at most ${policy.maxChildrenPerProposal} children`,
		);
		expect(controller).toContain(
			`at most ${policy.maxGeneratedTasksPerInvocation} dynamically generated tasks`,
		);
		expect(controller).toContain(
			`automatic split depth ${policy.automaticDepth}`,
		);
		expect(controller).toContain("no split-event limit");
		expect(controller).toContain(
			`at most ${policy.maxRevisionAttemptsPerParent} mechanically eligible revision attempts per parent`,
		);
		expect(controller).toContain(
			"Unknown or conflicting split/repair values block",
		);
		expect(controller).toContain(
			`omission means \`split=${policy.defaultMode}\``,
		);
		expect(controller).toContain("every parent criterion remains covered");
		expect(controller).toContain("root and immediate parent");
		expect(controller).toContain("resulting queue");
		expect(controller).toContain("Ambiguous product intent is `blocked`");
		for (const template of [controller, runner]) {
			expect(template).toContain("Presume `ready`");
			expect(template).toContain(
				"at least two cohesive, independently verifiable child outcomes",
			);
			expect(template).toContain("a durable serial phase boundary");
			expect(template).toContain("why internal slices are insufficient");
			expect(template).toContain(
				"children organized only as implementation, tests, or documentation are not cohesive outcomes",
			);
		}
		expect(readme).toContain("Forbin presumes a task is `ready`");
		expect(readme).toContain(
			"Multiple files, modules, subsystems, criteria, tests, generated artifacts, documentation updates, repetitive edits, or cleaner organization do not justify splitting by themselves",
		);
		expect(controller).toContain(
			"Approval binds only the displayed immutable manifest",
		);
		expect(controller).toContain("approve this exact split and run it");
		expect(controller).toContain("create it and stop");
		expect(controller).toContain("reject and retain `needs-split`");
		expect(controller).toContain("request a revised proposal");
		expect(controller).toContain(
			`depth ${policy.automaticDepth + 1} or greater always requires separate visible approval`,
		);
		expect(controller).toContain(
			"The controller remains implementation- and Backlog-write-free",
		);
		expect(controller).toContain("attemptToken");
		expect(controller).toContain(
			"exactly re-read controller-handled `materialized` result",
		);
		expect(controller).toContain(
			"The controller never writes durable Backlog notes",
		);
		expect(controller).toContain(
			"After any visible approval and immediately before materialization dispatch",
		);
		expect(controller).toContain(
			"gb loop prepare-materialization --input <exact-v1-json>",
		);
		expect(controller).toContain("/tmp/opencode/ghostbox/forbin-handoffs/");
		expect(controller).toContain("only that exact compact receipt");
		expect(controller).toContain(
			"Do not copy, summarize, wrap, or reconstruct the manifest",
		);
		expect(controller).toContain(
			"gb loop evaluate-materialization --receipt <exact-receipt-json>",
		);
		expect(controller).toContain(
			"gb loop cleanup-materialization --receipt <exact-receipt-json>",
		);
		expect(runner).toContain(
			"The receipt contains only `version`, `kind`, `bundleId`, `bundleDigest`, `taskId`, and `attemptToken`",
		);
		expect(controller).toContain(
			"`automatic` and `approved-and-run` then dispatch each child",
		);
		expect(controller).toContain(
			"`approved-create-and-stop` reports creation and stops intentionally",
		);
		expect(controller).toContain(
			"one direct top-level `backlog task create` write per child",
		);
		expect(controller).toContain("Do not delete/archive created tasks");
		expect(controller).toContain("recompute the whole queue");
		expect(controller).toContain("original task remains the fan-in");
		expect(controller).toContain(
			"A child `done` result never finalizes its parent",
		);
		expect(controller).toContain("Failed or incomplete parent reconciliation");
		expect(controller).toContain("behavioral automation/approval thresholds");
		expect(controller).toContain("no post-edit split");
		expect(controller).toContain(
			"gb loop validate-manifest --input <exact-json-envelope>",
		);
		expect(controller).toContain(
			"gb loop evaluate-split-lifecycle --input <exact-v1-json>",
		);
		expect(controller).toContain("controller-fixable");
		expect(controller).toContain("split-reviser-fixable");
		expect(controller).toContain("owner-required");
		expect(controller).toContain("unrelated active tasks");
		expect(controller).toContain("write boundary");
		expect(controller).toContain("deterministic child provenance");
		for (const template of [controller, runner]) {
			expect(template).toContain(canonicalEnvelope);
			expect(template).toContain("invocationGeneratedTaskUsage");
			expect(template).toContain("parentCriteria");
			expect(template).toContain("scopeExclusions");
			expect(template).toContain("inheritedPrerequisites");
		}
		expect(controller).toContain("reads no Backlog or repository state");
		expect(controller).toContain(
			"Threshold overruns, disabled splitting, and other terminal policy findings are never revision-eligible",
		);
		expect(controller).toContain(
			"Ask mode remains approval-only after a valid replacement",
		);
		expect(controller).toContain('`revisionClassification: "eligible"`');
		expect(controller).toContain(
			"A `split-reviser-fixable` result dispatches one fresh reviser",
		);
		expect(controller).toContain("fully revalidated as a new exact envelope");
		expect(controller).toContain(
			"Equivalent failures, no progress, malformed evidence, ambiguity, scope expansion, unsafe operations, stale relevant state",
		);
		expect(controller).toContain(
			"validator errors and revision classification",
		);
		expect(controller).toContain(
			"generated-task usage and final queue/dependency implications",
		);
		expect(forbinAgentTemplate()).toContain("gb-split-reviser: allow");
		expect(templateFrontmatter(reviser)).toContain('permission:\n  "*": deny');
		expect(templateFrontmatter(reviser)).not.toContain("  edit:");
		expect(templateFrontmatter(reviser)).not.toContain("  task:");
		expect(templateFrontmatter(reviser)).not.toContain("  bash:");
		expect(templateFrontmatter(reviser)).not.toContain("  tools:");
		expect(reviser).toContain(
			"exact validator result/issues with dispositions",
		);
		expect(reviser).not.toContain("accepted worktree evidence");
		expect(reviser).toContain("`replacement` or `revision-stopped`");
		expect(reviser).toContain(
			"You cannot use tools, edit implementation files",
		);
		expect(reviser).toContain("create or edit Backlog tasks");
		expect(reviser).toContain("materialize children, mutate the queue");
		expect(reviser).toContain("interview the user, commit, push");
		expect(reviser).toContain(
			"meaning-preserving duplicate criterion identifiers within one child's criteria array",
		);
		expect(reviser).toContain(
			"validator result carries a non-null `orderCorrection`",
		);
		expect(controller).toContain(
			"`children[].criteria` is exclusive delegated ownership",
		);
		expect(controller).toContain(
			"Every other ordering defect remains terminal",
		);
		expect(controller).toContain(
			"remove one exact immediate-parent entry from an otherwise complete dependency-safe child order",
		);
		expect(reviser).toContain(
			"correction may only remove one exact immediate-parent entry",
		);
		expect(controller).toContain(
			"split=off`, do not present, authorize, or materialize",
		);
		for (const [result, expected] of Object.entries(
			FORBIN_LOOP_WORKER_RESULTS,
		)) {
			const row = `| \`${result}\` | ends | ${expected.controller} | ${expected.downstream} |`;
			expect(remediationSkill).toContain(row);
			expect(runner).toContain(row);
		}
		expect(controller).toContain(
			"configuration-required` is a narrow pause/resume handoff",
		);
		expect(controller).toContain("Only after an exact `materialized` re-read");
		expect(runner).toContain("`materialization-stopped`");
		expect(runner).toContain("`materialize-split`");
		expect(runner).toContain("`reconcile-parent`");
		expect(runner).toContain("`implementationEdits: false`");
		expect(runner).toContain(
			"atomically setting `--parent` and applicable `--depends-on`",
		);
		expect(runner).toContain("explicit root/immediate-parent lineage");
		expect(runner).toContain("first `backlog task create`");
		expect(runner).toContain("complete exact set");
		expect(runner).toContain("continues through relationship rereads");
		expect(runner).toContain(
			"run only `gb loop evaluate-materialization --receipt <exact-receipt-json>`",
		);
		expect(runner).toContain("exact helper input/result digests");
		expect(runner).toContain("derived materialization plan");
		expect(runner).toContain("Never request a replacement bundle");
		expect(runner).toContain("do not request, accept, copy, summarize");
		expect(runner).toContain("split=off` is disabled and never materializes");
		expect(runner).toContain("A child summary alone is insufficient");
		expect(forbinSplitPolicyModes()).toContain(`split=${policy.defaultMode}`);
		expect(forbinSplitPolicyThresholds()).toContain(
			`${policy.maxGeneratedTasksPerInvocation}`,
		);
		expect(forbinSplitPolicyCompactGuidance()).toContain(
			`${policy.maxChildrenPerProposal}/proposal`,
		);
		expect(forbinSplitPolicyCompactGuidance()).toContain(
			`canonical ordering share ${policy.maxRevisionAttemptsPerParent} revisions`,
		);
		expect(forbinWorkerResultCompactGuidance()).toContain(
			"`materialized` recomputes/resumes",
		);
		expect(forbinWorkerResultCompactGuidance()).toContain(
			"`configuration-required` pauses/resumes that task",
		);
		expect(forbinWorkerResultCompactGuidance()).toContain(
			"`split-proposed` pauses for validation",
		);
		expect(forbinWorkerResultCompactGuidance()).not.toContain(
			"worktree-attribution-review",
		);
		expect(agentsGuidance).not.toContain(forbinWorkerResultCompactGuidance());
		expect(agentsGuidance).not.toContain(
			"non-done stops serial work and propagates skips",
		);
		for (const expected of [
			`split=${policy.defaultMode}`,
			`${policy.maxChildrenPerProposal} children per proposal`,
			`${policy.maxGeneratedTasksPerInvocation} generated tasks per invocation`,
			`automatic depth ${policy.automaticDepth}`,
			"behavioral automation and approval thresholds rather than transactional enforcement guarantees",
			"gb loop validate-manifest --input '<json>'",
			"does not authorize a split",
			"each parent criterion has exactly one delegated child owner",
			"at most two fresh deny-all revision workers per parent",
			"repeated equivalent failures",
		]) {
			expect(readme).toContain(expected);
		}
		expect(readme).toContain(
			"gb loop evaluate-split-lifecycle --input '<json>'",
		);
		expect(readme).toContain("excluding unrelated active tasks");
		expect(readme).toContain("first child-creation write boundary");
		expect(readme.replace(/^ {2}/gm, "")).toContain(canonicalEnvelope);
		expect(readme).toContain("split=off` is disabled/ineligible");
		expect(readme).toContain(
			"worker receives only the resulting opaque receipt",
		);
		expect(readme).toContain(
			"`automatic`, `approved-and-run`, and `approved-create-and-stop`",
		);
	});

	it("keeps the gb-reviewer template structurally complete", () => {
		const template = gbReviewerTemplate();

		expectSections(template, [
			"Subagent scope discipline",
			"Read-only boundary",
			"Backlog access boundary",
			"Context modes",
			"Review posture",
			"Severity model",
			"Verdicts",
			"Output format",
		]);
		expectBodyLineBudget(template, 55);
	});

	it("keeps the gb-reviewer verdict and severity contract", () => {
		const template = gbReviewerTemplate();

		for (const token of [
			"`must-fix`",
			"`should-fix`",
			"`nit`",
			"`question`",
			"`no finding`",
			"`pass`",
			"`pass-with-nits`",
			"`changes-requested`",
			"`needs-more-evidence`",
		]) {
			expect(template).toContain(token);
		}
		expect(template).toContain("backlog task view <id> --plain");
		expect(template).toContain(
			"Do not require, invent, or force a Backlog task",
		);
		expectTacticalWorkerBacklogBoundary(template);
		expect(template).toContain("load `gb-forbin-remediation`");
	});

	it("keeps remediation roles, evidence, and lazy skill installation bounded", () => {
		const runner = gbTaskRunnerTemplate();
		const reviewer = gbReviewerTemplate();
		const skill = gbForbinRemediationSkillTemplate();

		expectLineBudget(skill, 90);
		for (const role of ["`remediate-task`", "`finalize-task`"]) {
			expect(runner).toContain(role);
			expect(skill).toContain(role);
		}
		for (const field of [
			"`key`",
			"`evidence`",
			"`mapping`",
			"`correction`",
			"`scope`",
			"`verification`",
			"`comparison`",
			"`remediationPasses`",
			"`ownerDecisionDomains`",
		]) {
			expect(skill).toContain(field);
		}
		expect(skill).toContain("`paths`");
		expect(skill).toContain("Preferred event-derived remediation envelope v2");
		expect(skill).toContain('version:2,repairMode?:"bounded"|"ask"|"off"');
		expect(skill).toContain("priorReviewFindingKeySets");
		expect(skill).toContain("mapping:{criterion}|{policy}");
		expect(skill).toContain("exactly one non-empty `criterion`");
		expect(skill).toContain("`pass` and `pass-with-nits` to `passed`");
		expect(skill).toContain("`changes-requested` to `must-fix`");
		expect(skill).toContain(
			"`needs-more-evidence` is non-done and unevaluated",
		);
		expect(skill).toContain("exact passed-review finalization envelope");
		expect(skill).toContain("exact non-forged finalization envelope");
		expect(skill).toContain('kind:"review-bypass"');
		expect(skill).toContain('reviewMode:"auto"|"ask"|"off"');
		expect(skill).toContain('basis:"no-trigger"|"user-declined"|"policy-off"');
		expect(skill).toContain("no `review` field or synthetic reviewer verdict");
		const controller = gbForbinLoopSkillTemplate();
		expect(controller).toContain("auto with no trigger");
		expect(controller).toContain("ask with explicit user decline");
		expect(controller).toContain("off by policy");
		expect(controller).toContain("never fabricates a review result");
		expect(skill).toContain('repairMode?:"bounded"|"ask"|"off"');
		expect(skill).toContain("only `repairMode` may be omitted");
		expect(skill).toContain(
			"audit:{taskId,reviewedPaths,criterionEvidence,verification}",
		);
		expect(skill).not.toContain("acceptedStateToken");
		expect(skill).toContain("may be reopened");
		expect(skill).toContain("only the Implementation Plan and notes");
		expect(skill).toContain("compares every prior key");
		expect(skill).toContain("records resolved keys separately");
		expect(skill).toContain(
			"fresh evidence rather than trusting a remediation claim",
		);
		expect(skill).toContain("Progress classification and key continuity");
		expect(skill).toContain(
			"reviewer/controller classifies semantic equivalence before envelope creation",
		);
		expect(skill).toContain("must not be treated as automated semantic proof");
		expect(skill).toContain(
			"smaller exact residual evidence with bounded correction",
		);
		expect(skill).toContain("objectively improved named verification");
		for (const nonProgress of [
			"File edits",
			"recommendation rewording",
			"unchanged check reruns",
		])
			expect(skill).toContain(nonProgress);
		expect(skill).toContain(
			"changed key for equivalent evidence is `unchanged`, not novel",
		);
		expect(skill).toContain("same finding budget");
		expect(skill).toContain("`remediationPasses` continuity");
		expect(skill).toContain(
			"Distinct new findings remain eligible only under the existing rules",
		);
		expect(skill).toContain("audit evidence binds each supplied criterion");
		expect(skill).toContain("Finalization alone follows");
		expect(reviewer).toContain("Review remains independent and read-only");
	});

	it("reserves finalization authority for finalize-task", () => {
		const runner = gbTaskRunnerTemplate();
		const skill = gbForbinRemediationSkillTemplate();

		for (const role of [
			"`execute-task`",
			"`reconcile-parent`",
			"`remediate-task`",
		]) {
			expect(runner).toContain(role);
		}
		expect(runner).toContain(
			"never check criteria complete, write a final summary, or move a task to Done",
		);
		expect(runner).not.toContain(
			"check acceptance criteria supported by evidence",
		);
		expect(runner).not.toContain("acceptance criteria checked");
		expect(runner).toContain(
			"only a controller-authorized `finalize-task` handoff may finalize",
		);
		expect(runner).not.toContain(
			"Finalize only a fresh passed-review envelope",
		);
		expect(runner).not.toContain("exact evaluator finalization envelope");
		expect(runner).toContain(
			"passed-review or review-bypass finalization envelope",
		);
		expect(runner).toContain(
			"success returns `review-ready` while the parent remains In Progress",
		);
		expect(skill).toContain("executor and reconciler return `review-ready`");
		expect(skill).toContain(
			"do not check criteria complete, write a final summary, or mark Done",
		);
		expect(skill).toContain(
			"Finalization alone follows `backlog instructions task-finalization`",
		);
		expect(skill).not.toContain("reconciliation verifies and finalizes");
		expect(skill).not.toContain(
			"executor returns `review-ready` only after implementation and required verification; it does not finalize",
		);
	});

	it("keeps test review selective and value-focused", () => {
		const forbin = forbinAgentTemplate();
		const controller = gbForbinLoopSkillTemplate();
		const reviewer = gbReviewerTemplate();
		const tester = gbTesterTemplate();

		expect(forbin).toContain("Ask the user before invoking `gb-reviewer`");
		expect(controller).toContain("narrow test-only additions");
		expect(controller).toContain(
			"only when the objective review trigger model applies",
		);
		expect(tester).not.toContain("invoke `gb-reviewer`");
		expect(reviewer).toContain("tests are materially in review scope");
		expect(reviewer).toContain("missing regression defenses");
		for (const risk of ["unnecessary", "duplicate", "brittle"]) {
			expect(reviewer).toContain(risk);
		}
		expect(reviewer).toContain("Do not demand new tests by default");
	});

	it("gives gb-tester a regression-value rubric and no-edit authority", () => {
		const tester = gbTesterTemplate();

		for (const token of [
			"observable contract or invariant",
			"plausible regression",
			"relevant existing coverage",
			"smallest stable behavior-focused test",
			"distinct regression defense",
			"Do not duplicate coverage",
			"private implementation details",
			"broad snapshots or mocks",
			"specific regression purpose",
			"`none` or no-edit result is valid",
		]) {
			expect(tester).toContain(token);
		}
		for (const outputField of [
			"Test disposition",
			"regression risk considered",
			"existing coverage considered",
			"edits made or no-edit rationale",
			"verification commands and results",
		]) {
			expect(tester).toContain(outputField);
		}
	});

	it("keeps worker templates structurally complete", () => {
		const readOnlyWorkers = subagentTemplates(READ_ONLY_WORKER_NAMES);
		const editingWorkers = subagentTemplates(EDITING_WORKER_NAMES);

		for (const template of [...readOnlyWorkers, ...editingWorkers]) {
			expectSections(template, [
				"Subagent scope discipline",
				"Backlog access boundary",
				"Use when",
				"Avoid when",
				"Required behavior",
				"Output format",
			]);
			expectTacticalWorkerBacklogBoundary(template);
			// TASK-51 adds curation boundaries to the gb-tester contract.
			expectBodyLineBudget(template, 50);
		}
		for (const template of readOnlyWorkers) {
			expectSections(template, ["Read-only boundary"]);
		}
		for (const template of editingWorkers) {
			expectSections(template, ["Owned-scope boundaries"]);
			expect(template).toContain("stop and report the conflict to Forbin");
			expect(template).toContain(
				"Do not complete acceptance criteria, change Backlog plans, or decide follow-up tasks",
			);
		}
	});

	it("keeps subagent scope discipline in every tactical worker", () => {
		for (const template of subagentTemplates(TACTICAL_WORKER_NAMES)) {
			expect(template).toContain(
				"Work only within the explicit prompt scope and this agent's stated purpose",
			);
			expect(template).toContain(
				"Stop and report back when the work reveals scope expansion",
			);
		}
	});

	it("keeps git publication safety in orchestrators and commit agents only", () => {
		for (const template of [
			forbinAgentTemplate(),
			gbCommitterTemplate(),
			gbCommitPusherTemplate(),
		]) {
			expectGitSafety(template);
		}
		for (const template of subagentTemplates(TACTICAL_WORKER_NAMES)) {
			expect(template).not.toContain("\nGit workflow:\n");
		}
		expect(gbForbinLoopSkillTemplate()).not.toContain("\nGit workflow:\n");
	});

	it("keeps gb-ui-check opt-in as the canonical agent-browser contract", () => {
		const skill = gbUiCheckSkillTemplate();

		expect(skill).toContain("name: gb-ui-check");
		expect(skill).toContain("Use only when the user explicitly asks");
		expect(skill).toContain(
			"agent-browser CLI is the primary browser interface",
		);
		expect(skill).toContain(
			"do not use Playwright MCP for normal direct UI checks",
		);
		expect(skill).not.toContain("Use Playwright MCP for browser navigation");
		expect(skill).toContain("command -v agent-browser");
		expect(skill).toContain("agent-browser --version");
		expect(skill).toContain("agent-browser --help");
		expect(skill).toContain("If the binary is missing, return `blocked`");
		expect(skill).toContain("incompatible-CLI diagnostic");
		expect(skill).toContain("do not install it");
		expect(skill).toContain("agent-browser install");
		expect(skill).toContain("use `doctor`");
		expect(skill).toContain("--namespace <namespace>");
		expect(skill).toContain("--session <session>");
		expect(skill).toContain("to the derived scoped values");
		expect(skill).toContain("<artifact-root>/agent-browser/<scope-id>/");
		expect(skill).toContain(
			"Status: `passed`, `partial`, `failed`, `blocked`, `unsafe`, or `application-safety-stop`",
		);
		expect(skill).toContain(
			"Emit the validated v1 structured envelope, not a free-form browser summary",
		);
		expect(skill).toContain("one outcome claim");
		expect(skill).toContain("A screenshot is corroborating visual evidence");
		expect(skill).toContain("real accounts, credentials, production systems");
		expect(skill).toContain(
			"An absent or ambiguous safety-sensitive direct-UI approval returns `unsafe`; an unavailable generic non-safety approval returns `blocked`",
		);
		expect(skill).toContain(
			"Never create, modify, or delete shared persisted data without explicit approval",
		);
		expect(skill).toContain(
			"only a fully evidenced `passed` outcome with verified cleanup is finalizable as `done`",
		);
		expect(skill).toContain("Application lifecycle is task-scoped");
		expect(skill).toContain(
			"Prefer unambiguous repository-declared launch information",
		);
		expect(skill).toContain(
			"An explicit task or user command and URL are the fallback",
		);
		expect(skill).toContain("do not guess a command, URL, port");
		expect(skill).toContain(
			"Create a deterministic scope from the task ID, canonical worktree path, and run ID",
		);
		expect(skill).toContain(
			"Derive the namespace, session, browser profile, and artifact directory from that scope",
		);
		expect(skill).toContain(
			"Atomically reserve the full derived identity tuple",
		);
		expect(skill).toContain(
			"Do not accept caller-supplied namespace, session, profile, artifact-directory, or browser-config identities",
		);
		expect(skill).toContain(
			"browser default profile, shared profile, shared config state",
		);
		expect(skill).toContain(
			"A reused app is unowned: record that fact and never stop it",
		);
		expect(skill).toContain("record its PID/process group");
		expect(skill).toContain("Never select an unconfigured port");
		expect(skill).toContain(
			"Wait only for the declared readiness probe and bound",
		);
		expect(skill).toContain("scoped startup logs");
		expect(skill).toContain(
			"success, failure, timeout, and interruption cleanup paths",
		);
		expect(skill).toContain(
			"After browser completion, explicitly transition into owned-app cleanup",
		);
		expect(skill).toContain(
			"close only the run's own agent-browser session and stop only the run's own optional trace and HAR captures",
		);
		expect(skill).toContain(
			"execute a declared cleanup procedure only when it is scoped to the matching ownership marker or owned process group including descendants",
		);
		expect(skill).toContain(
			"terminate and reap the recorded owned process group including descendants",
		);
		expect(skill).toContain(
			"Never alter a reused or otherwise unowned app process",
		);
		expect(skill).toContain(
			"When the approved browser check ends, close only the run's own session and stop only its optional trace and HAR captures; then explicitly transition into owned-app cleanup",
		);
		expect(skill).toContain("never use a global browser, port, process");
		expect(skill).toContain("Compare each explicit expected outcome");
		expect(skill).toContain(
			"The outcome must link its path, assertion or observation, browser and diagnostic evidence, approval, and cleanup",
		);
		expectLineBudget(skill, 120);
	});

	it("requires task-scoped scenarios, fresh references, bounded diagnostics, and structured handoffs", () => {
		const skill = gbUiCheckSkillTemplate();

		for (const requirement of [
			"Before launch, record one task-scoped scenario",
			"each path and expected outcome",
			"permitted interactions and explicit stop boundary",
			"approval record for browser interaction",
			"capture a fresh snapshot before any reference-based interaction",
			"After navigation, submission, reload, or a material page change",
			"capture a refreshed snapshot, and reacquire references",
			"never interact through a stale reference",
			"bounded diagnostic bundle",
			"Do not collect raw browser transcripts, unbounded logs, or unrelated diagnostics",
			"validated v1 structured envelope, not a free-form browser summary",
			"machine assertions, agent observations, browser/diagnostic/cleanup evidence",
			"Never substitute agent scratch output or raw browser transcripts",
		]) {
			expect(skill).toContain(requirement);
		}
	});

	it("keeps gb-parallel-waves lazy and complete", () => {
		const skill = gbParallelWavesSkillTemplate();

		expect(skill).toContain("name: gb-parallel-waves");
		expectSections(skill, [
			"Trigger rules",
			"Parallel execution waves",
			"Wave delegation prompts",
		]);
		expect(skill).toContain(
			"Load only when the Backlog plan defines a parallel-safe execution wave",
		);
		expect(skill).toContain("Serialize instead of parallelizing");
		expect(skill).toContain(
			"stop and report the conflict instead of editing it",
		);
		expectLineBudget(skill, 40);
	});

	it("enforces default-deny task permissions on every subagent", () => {
		for (const [name, template] of FORBIN_SUBAGENT_TEMPLATES) {
			const rendered = template();
			expect(rendered).toContain("mode: subagent");
			if (name === "gb-split-reviser") {
				expect(templateFrontmatter(rendered)).toContain(
					'permission:\n  "*": deny',
				);
				continue;
			}
			expect(rendered).toContain('task:\n    "*": deny');
			if (!TASK_ALLOWLISTED_SUBAGENTS.includes(name)) {
				expect(rendered).toContain(
					'task:\n    "*": deny\n  external_directory:',
				);
			}
		}
	});

	it("scopes orchestrator task allowlists to their own workers", () => {
		const forbin = forbinAgentTemplate();
		const runner = gbTaskRunnerTemplate();

		for (const worker of [
			"gb-scout: allow",
			"gb-librarian: allow",
			"gb-oracle: allow",
			"gb-builder: allow",
			"gb-tester: allow",
		]) {
			expect(forbin).toContain(worker);
			expect(runner).not.toContain(worker);
		}
		expect(forbin).toContain("scribe: allow");
		expect(forbin).not.toContain("gb-forbin-loop: allow");
		expect(forbin).toContain("gb-task-runner: allow");
		expect(forbin).toContain("gb-reviewer: allow");
		expect(runner).not.toContain("gb-reviewer: allow");
		expect(runner).not.toContain("scribe: allow");
		expect(runner).toContain("Do not invoke Scribe from loop workers");
		for (const template of [runner]) {
			expect(template).toContain('task:\n    "*": deny');
			expect(template).not.toContain("icculus: allow");
			expect(template).not.toContain("forbin: allow");
			expect(template).not.toContain("gb-task-runner: allow");
		}
		expect(runner).not.toContain("gb-forbin-loop: allow");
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
			"Document types",
			"Project UI Style Guide workflow",
			"Backlog doc workflow",
			"Durable documentation workflow",
			"Backlog docs and decisions API",
			"Repo-native documentation rules",
			"Git workflow",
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
		expectBodyLineBudget(template, 160);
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

	it("refocuses scribe doc types on non-derivable knowledge", () => {
		const template = scribeAgentTemplate();

		for (const docType of [
			"Core goal:",
			"Decisions and rationale:",
			"Glossary:",
			"Risk register:",
			"Invariants and non-goals:",
		]) {
			expect(template).toContain(docType);
		}
		// Workflows and Conventions are no longer default durable doc types.
		expect(template).not.toContain("\n- Workflows: development, test");
		expect(template).not.toContain(
			"\n- Conventions: project-specific patterns",
		);
		// Repo maps are re-derivable, so they are explicit-request-only.
		expect(template).toContain("Repo map (explicit request only):");
		expect(template).toContain(
			"Prefer a small, practical doc set: core goal, decisions and rationale, glossary, risk register, and invariants/non-goals",
		);
		expect(template).toContain(
			"Generate a repo-map or architecture doc only when the user explicitly asks",
		);
		expect(template).toContain("do not produce a repo-map doc by default");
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
			"then create or reconcile the complete `AGENTS.md` only when verified evidence warrants it",
		);
		expect(scribe).toContain(
			"For /map-repo dry run or dry-run, do not write files",
		);
		expect(scribe).not.toContain("/init-gb");
		expect(mapRepo).not.toContain("/init-gb");
	});

	it("defines evidence-bound whole-file AGENTS reconciliation", () => {
		const template = scribeAgentTemplate();

		expect(template).toContain(
			"Reconcile evidence once for both durable docs and compact agent guidance",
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
		expect(template).toContain(
			"Generate a repo-map or architecture doc only when the user explicitly asks",
		);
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
			"Do not update `AGENTS.md` when the complete file already reflects the verified evidence",
			"Material removals, policy changes, unresolved contradictions, and content declined",
		]) {
			expect(template).toContain(contract);
		}
	});

	it("bounds automatic task-finalization AGENTS updates", () => {
		const sender = gbForbinLoopSkillTemplate();
		const scribe = scribeAgentTemplate();

		for (const contract of [
			"exact bounded `AGENTS.md` update named in `requestedOutputs`",
			"For an automatic task-finalization handoff that names `AGENTS.md`, make only its exact authorized factual update",
			"it is not `/map-repo`, so do not reconcile, clean up, restructure, or otherwise change unrelated parts of the complete file",
		]) {
			expect(sender).toContain(contract);
			expect(scribe).toContain(contract);
		}
		expect(scribe).toContain(
			"If the requested output or factual update is not exact, return `blocked` without writing",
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
		const config = JSON.parse(
			await readFile(join(cwd, ".opencode", "opencode.json"), "utf8"),
		);
		expect(config.mcp).toEqual(ghostboxMcpTools());
		expect(config.agent).toBeUndefined();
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
	expect(template).toContain("backlog instructions overview");
	expect(template).toMatch(
		/(Do not|Never) (edit|modify) `\.backlog\/\*\*\/\*\.md`/,
	);
	expect(template).toContain("If the `backlog` CLI is unavailable");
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
