import { execFile as execFileCallback } from "node:child_process";
import { createHash } from "node:crypto";
import {
	mkdir,
	mkdtemp,
	readFile,
	rm,
	stat,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { parse } from "jsonc-parser";
import { afterEach, describe, expect, it } from "vitest";
import {
	defaultGlobalProfileDir,
	diagnoseGlobalProfilePrecedence,
	inspectGlobalProfileCompatibility,
	installGlobalProfile,
	removeGlobalProfile,
} from "../src/commands/global-profile.js";
import {
	commitCommandTemplate,
	commitPushCommandTemplate,
	forbinAgentTemplate,
	gbCommitPusherTemplate,
	gbCommitterTemplate,
	harpuaAgentTemplate,
	harpuaCommandTemplate,
} from "../src/features/forbin.js";
import {
	gbUiSkillTemplate,
	interrogateUiCommandTemplate,
} from "../src/features/frontend.js";
import { icculusAgentTemplate } from "../src/features/icculus.js";
import { GHOSTBOX_AGENT_MODEL_POLICY } from "../src/features/model-policy.js";
import { scribeAgentTemplate } from "../src/features/scribe.js";
import { gbSetupCommandTemplate } from "../src/features/setup.js";
import { CONTEXT7_MCP_ENTRY } from "../src/lib/context7.js";
import { createProgram } from "../src/program.js";

const tempDirs: string[] = [];
const execFile = promisify(execFileCallback);

afterEach(async () => {
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
});

describe("global profile", () => {
	it("uses the XDG global configuration location when configured", () => {
		expect(
			defaultGlobalProfileDir("/home/ghostbox", "/tmp/opencode-config"),
		).toBe("/tmp/opencode-config/opencode");
	});

	it("falls back for empty XDG_CONFIG_HOME and rejects relative values", () => {
		expect(defaultGlobalProfileDir("/home/ghostbox")).toBe(
			"/home/ghostbox/.config/opencode",
		);
		expect(defaultGlobalProfileDir("/home/ghostbox", "")).toBe(
			"/home/ghostbox/.config/opencode",
		);
		expect(() => defaultGlobalProfileDir("/home/ghostbox", "config")).toThrow(
			"XDG_CONFIG_HOME must be an absolute path",
		);
	});

	it("documents the XDG configuration default in CLI help", () => {
		const program = createProgram();
		const globalProfile = program.commands.find(
			(command) => command.name() === "global-profile",
		);
		const install = globalProfile?.commands.find(
			(command) => command.name() === "install",
		);
		const remove = globalProfile?.commands.find(
			(command) => command.name() === "remove",
		);
		const help = install?.helpInformation();
		expect(help).toContain("$XDG_CONFIG_HOME/opencode");
		expect(help).toContain("~/.config/opencode when unset or empty");
		expect(help).toContain("--retire-loop-state <action>");
		expect(help).toContain("abandon or reconstruct");
		expect(remove?.helpInformation()).not.toContain("--retire-loop-state");
		expect(program.commands.map((command) => command.name())).not.toContain(
			"loop",
		);
	});

	it("diagnoses JSONC global, project, and later .opencode configuration precedence", async () => {
		const globalDir = await tempProfileDir();
		const projectDir = await tempProfileDir();
		await mkdir(join(projectDir, ".opencode", "agent"), { recursive: true });
		await writeFile(
			join(globalDir, "opencode.jsonc"),
			'{\n\t// global configuration\n\t"agent": { "forbin": { "model": "global/model" } },\n}',
			"utf8",
		);
		await writeFile(
			join(projectDir, "opencode.json"),
			JSON.stringify({ agent: { forbin: { model: "project/model" } } }),
			"utf8",
		);
		await writeFile(
			join(projectDir, ".opencode", "opencode.json"),
			JSON.stringify({ agent: { forbin: { model: "local/model" } } }),
			"utf8",
		);
		await mkdir(join(globalDir, "agent"));
		await writeFile(join(globalDir, "agent", "forbin.md"), "global", "utf8");
		await writeFile(
			join(projectDir, ".opencode", "agent", "forbin.md"),
			"project",
			"utf8",
		);

		const result = await diagnoseGlobalProfilePrecedence(globalDir, projectDir);

		expect(result.configurationOverrides).toEqual(["agent.forbin.model"]);
		expect(result.configSources).toEqual([
			join(globalDir, "opencode.jsonc"),
			join(projectDir, "opencode.json"),
			join(projectDir, ".opencode", "opencode.json"),
		]);
		expect(result.projectConfigPath).toBe(
			join(projectDir, ".opencode", "opencode.json"),
		);
		expect(result.artifactOverrides).toEqual(["agent/forbin.md"]);
		expect(result.message).toContain("deep-merge global then project");
		expect(result.message).toContain("expected overrides");
		expect(result.message).toContain("source-derived");
		expect(Object.isFrozen(result)).toBe(true);
		expect(Object.isFrozen(result.configSources)).toBe(true);
	});

	it("does not attribute conflicts between global configuration files to the project", async () => {
		const globalDir = await tempProfileDir();
		const projectDir = await tempProfileDir();
		await writeFile(
			join(globalDir, "config.json"),
			JSON.stringify({ model: "legacy/model" }),
			"utf8",
		);
		await writeFile(
			join(globalDir, "opencode.json"),
			JSON.stringify({ model: "global/model" }),
			"utf8",
		);
		await writeFile(
			join(globalDir, "opencode.jsonc"),
			'{ // later global source\n "model": "global/jsonc" }',
			"utf8",
		);

		const result = await diagnoseGlobalProfilePrecedence(globalDir, projectDir);

		expect(result.configSources).toEqual([
			join(globalDir, "config.json"),
			join(globalDir, "opencode.json"),
			join(globalDir, "opencode.jsonc"),
		]);
		expect(result.globalConfigPath).toBe(join(globalDir, "opencode.jsonc"));
		expect(result.configurationOverrides).toEqual([]);
	});

	it("does not report additive project instructions as a global override", async () => {
		const globalDir = await tempProfileDir();
		const projectDir = await tempProfileDir();
		await writeFile(
			join(globalDir, "opencode.json"),
			JSON.stringify({ instructions: ["global.md"], plugin: ["global"] }),
			"utf8",
		);
		await writeFile(
			join(projectDir, "opencode.json"),
			JSON.stringify({ instructions: ["project.md"], plugin: ["project"] }),
			"utf8",
		);

		const result = await diagnoseGlobalProfilePrecedence(globalDir, projectDir);

		expect(result.configurationOverrides).toEqual(["plugin"]);
	});

	it("rejects every JSONC parse error without changing configuration", async () => {
		const globalDir = await tempProfileDir();
		const projectDir = await tempProfileDir();
		const projectConfig = join(projectDir, ".opencode", "opencode.jsonc");
		await mkdir(join(projectDir, ".opencode"));
		await writeFile(projectConfig, '{ "agent": }', "utf8");

		await expect(
			diagnoseGlobalProfilePrecedence(globalDir, projectDir),
		).rejects.toThrow("parse errors are not supported");
		await expect(readFile(projectConfig, "utf8")).resolves.toBe('{ "agent": }');
	});

	it("compares singular and plural agent and command artifact aliases by identity", async () => {
		const globalDir = await tempProfileDir();
		const projectDir = await tempProfileDir();
		await mkdir(join(globalDir, "agents"), { recursive: true });
		await mkdir(join(globalDir, "command"), { recursive: true });
		await mkdir(join(projectDir, ".opencode", "agent"), { recursive: true });
		await mkdir(join(projectDir, ".opencode", "commands"), { recursive: true });
		await writeFile(join(globalDir, "agents", "forbin.md"), "global", "utf8");
		await writeFile(
			join(projectDir, ".opencode", "agent", "forbin.md"),
			"project",
			"utf8",
		);
		await writeFile(join(globalDir, "command", "commit.md"), "global", "utf8");
		await writeFile(
			join(projectDir, ".opencode", "commands", "commit.md"),
			"project",
			"utf8",
		);

		const result = await diagnoseGlobalProfilePrecedence(globalDir, projectDir);

		expect(result.artifactOverrides).toEqual([
			"agent/forbin.md",
			"command/commit.md",
		]);
	});

	it("installs complete managed artifacts and is byte-stable across idempotent reinstall", async () => {
		const configDir = await tempProfileDir();
		const first = await installGlobalProfile(configDir);
		const configPath = join(configDir, "opencode.json");
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		const firstConfig = await readFile(configPath, "utf8");
		const firstManifest = await readFile(manifestPath, "utf8");
		const manifest = JSON.parse(firstManifest);
		const firstArtifacts = await Promise.all(
			manifest.artifacts.map(async (entry: { path: string }) => [
				entry.path,
				await readFile(join(configDir, entry.path), "utf8"),
			]),
		);
		const second = await installGlobalProfile(configDir);
		const secondArtifacts = await Promise.all(
			manifest.artifacts.map(async (entry: { path: string }) => [
				entry.path,
				await readFile(join(configDir, entry.path), "utf8"),
			]),
		);
		const config = JSON.parse(firstConfig);

		expect(first).toMatchObject({
			operation: "install",
			artifacts: 21,
			restartRequired: true,
		});
		expect(second.message).toContain("Restart OpenCode");
		expect(manifest).toMatchObject({
			version: 1,
			managed: "global-profile",
		});
		expect(manifest.artifacts).toHaveLength(21);
		expect(
			new Set(manifest.artifacts.map((entry: { path: string }) => entry.path))
				.size,
		).toBe(21);
		expect(
			manifest.artifacts.every((entry: { hash: string }) =>
				/^[a-f0-9]{64}$/.test(entry.hash),
			),
		).toBe(true);
		await expect(readFile(configPath, "utf8")).resolves.toBe(firstConfig);
		await expect(readFile(manifestPath, "utf8")).resolves.toBe(firstManifest);
		expect(secondArtifacts).toEqual(firstArtifacts);
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).resolves.toBe(forbinAgentTemplate());
		await expect(
			readFile(join(configDir, "agent", "harpua.md"), "utf8"),
		).resolves.toBe(harpuaAgentTemplate());
		await expect(
			readFile(join(configDir, "command", "harpua.md"), "utf8"),
		).resolves.toBe(harpuaCommandTemplate());
		await expect(
			readFile(join(configDir, "agent", "gb-committer.md"), "utf8"),
		).resolves.toBe(gbCommitterTemplate());
		await expect(
			readFile(join(configDir, "agent", "gb-commit-pusher.md"), "utf8"),
		).resolves.toBe(gbCommitPusherTemplate());
		await expect(
			readFile(join(configDir, "command", "commit.md"), "utf8"),
		).resolves.toBe(commitCommandTemplate());
		await expect(
			readFile(join(configDir, "command", "commit-push.md"), "utf8"),
		).resolves.toBe(commitPushCommandTemplate());
		await expect(
			readFile(join(configDir, "skills", "gb-ui", "SKILL.md"), "utf8"),
		).resolves.toBe(gbUiSkillTemplate());
		await expect(
			readFile(join(configDir, "command", "interrogate-ui.md"), "utf8"),
		).resolves.toBe(interrogateUiCommandTemplate());
		await expect(
			readFile(join(configDir, "command", "gb-setup.md"), "utf8"),
		).resolves.toBe(gbSetupCommandTemplate());
		for (const retired of [
			"agent/gb-task-runner.md",
			"agent/gb-split-reviser.md",
			"command/loop.md",
			"skills/gb-forbin-remediation/SKILL.md",
			"skills/gb-forbin-loop/SKILL.md",
			"tools/gb_loop_runtime.ts",
			"plugin/gb-loop.ts",
			"skills/gb-loop/SKILL.md",
			"skills/gb-parallel-waves/SKILL.md",
			"agent/tela.md",
			"skills/gb-frontend-design/SKILL.md",
			"skills/gb-ui-check/SKILL.md",
		]) {
			await expect(
				readFile(join(configDir, retired), "utf8"),
			).rejects.toMatchObject({
				code: "ENOENT",
			});
		}
		expect(config.default_agent).toBeUndefined();
		expect(config.mcp.context7).toEqual(CONTEXT7_MCP_ENTRY);
		expect(manifest.configuration.addedMcpEntries).toEqual(["context7"]);
		expect(config.agent.build.permission.task).toEqual({
			"gb-*": "deny",
			scribe: "deny",
		});
		expect(config.agent.plan.permission.task).toEqual({
			"gb-*": "deny",
			scribe: "deny",
		});
		for (const policy of GHOSTBOX_AGENT_MODEL_POLICY) {
			expect(config.agent[policy.name]).toMatchObject({
				model: policy.model,
				variant: policy.variant,
			});
		}
		expect(
			Object.fromEntries(
				GHOSTBOX_AGENT_MODEL_POLICY.map(({ name, model, variant }) => [
					name,
					{ model, variant },
				]),
			),
		).toMatchObject({
			icculus: { model: "openai/gpt-5.6-sol", variant: "xhigh" },
			"gb-builder": { model: "openai/gpt-5.6-sol", variant: "medium" },
			"gb-librarian": { model: "openai/gpt-5.6-terra", variant: "high" },
			"gb-oracle": { model: "openai/gpt-5.6-sol", variant: "xhigh" },
			"gb-scout": { model: "openai/gpt-5.6-luna", variant: "medium" },
			"gb-tester": { model: "openai/gpt-5.6-terra", variant: "high" },
			scribe: { model: "openai/gpt-5.6-sol", variant: "medium" },
		});
		expect(manifest.configuration.addedModelFields).toHaveLength(
			GHOSTBOX_AGENT_MODEL_POLICY.length * 2,
		);
	});

	it("preserves an identical pre-existing global Context7 entry as unowned", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		await writeFile(
			configPath,
			JSON.stringify({ mcp: { context7: CONTEXT7_MCP_ENTRY } }),
			"utf8",
		);

		await installGlobalProfile(configDir);
		const manifest = JSON.parse(
			await readFile(
				join(configDir, ".ghostbox", "global-profile.json"),
				"utf8",
			),
		);
		expect(manifest.configuration.addedMcpEntries).toEqual([]);

		await removeGlobalProfile(configDir);
		expect(JSON.parse(await readFile(configPath, "utf8"))).toEqual({
			mcp: { context7: CONTEXT7_MCP_ENTRY },
		});
	});

	it("preserves an authenticated Context7 entry and relinquishes prior ownership", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		await installGlobalProfile(configDir);
		const config = JSON.parse(await readFile(configPath, "utf8"));
		config.mcp.context7.headers = { Authorization: "Bearer test-api-key" };
		await writeFile(configPath, JSON.stringify(config), "utf8");

		await installGlobalProfile(configDir);

		const installed = JSON.parse(await readFile(configPath, "utf8"));
		const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		expect(installed.mcp.context7.headers).toEqual({
			Authorization: "Bearer test-api-key",
		});
		expect(manifest.configuration.addedMcpEntries).toEqual([]);
		expect(await inspectGlobalProfileCompatibility(configDir)).toMatchObject({
			status: "ready",
			context7: "ready",
		});

		await removeGlobalProfile(configDir);
		expect(JSON.parse(await readFile(configPath, "utf8")).mcp.context7).toEqual(
			{
				...CONTEXT7_MCP_ENTRY,
				headers: { Authorization: "Bearer test-api-key" },
			},
		);
	});

	it("refuses conflicting global Context7 and detects changed owned configuration", async () => {
		const conflictingDir = await tempProfileDir();
		const conflictingPath = join(conflictingDir, "opencode.json");
		await writeFile(
			conflictingPath,
			JSON.stringify({ mcp: { context7: { command: ["custom"] } } }),
			"utf8",
		);
		await expect(installGlobalProfile(conflictingDir)).rejects.toThrow(
			'Refusing to overwrite existing MCP entry "context7"',
		);
		expect(JSON.parse(await readFile(conflictingPath, "utf8"))).toEqual({
			mcp: { context7: { command: ["custom"] } },
		});

		const changedDir = await tempProfileDir();
		const changedPath = join(changedDir, "opencode.json");
		await installGlobalProfile(changedDir);
		const changed = JSON.parse(await readFile(changedPath, "utf8"));
		changed.mcp.context7.enabled = false;
		await writeFile(changedPath, JSON.stringify(changed), "utf8");
		expect(await inspectGlobalProfileCompatibility(changedDir)).toMatchObject({
			status: "changed",
			context7: "malformed",
		});
		await expect(installGlobalProfile(changedDir)).rejects.toThrow(
			"changed global-profile Context7 MCP entry",
		);
		await expect(removeGlobalProfile(changedDir)).rejects.toThrow(
			"changed global-profile Context7 MCP entry",
		);
	});

	it("detects changed manifest-owned model and task configuration", async () => {
		const modelDir = await tempProfileDir();
		const modelPath = join(modelDir, "opencode.json");
		await installGlobalProfile(modelDir);
		const modelConfig = JSON.parse(await readFile(modelPath, "utf8"));
		modelConfig.agent.forbin.model = "user/changed";
		await writeFile(modelPath, JSON.stringify(modelConfig), "utf8");
		expect(await inspectGlobalProfileCompatibility(modelDir)).toMatchObject({
			status: "changed",
			context7: "ready",
		});

		const taskDir = await tempProfileDir();
		const taskPath = join(taskDir, "opencode.json");
		await installGlobalProfile(taskDir);
		const taskConfig = JSON.parse(await readFile(taskPath, "utf8"));
		taskConfig.agent.build.permission.task["gb-*"] = "allow";
		await writeFile(taskPath, JSON.stringify(taskConfig), "utf8");
		expect(await inspectGlobalProfileCompatibility(taskDir)).toMatchObject({
			status: "changed",
			context7: "ready",
		});
	});

	it("detects a later global source that overrides managed task isolation", async () => {
		const configDir = await tempProfileDir();
		await installGlobalProfile(configDir);
		await writeFile(
			join(configDir, "opencode.jsonc"),
			JSON.stringify({
				agent: {
					build: { permission: { task: { "gb-*": "allow" } } },
				},
			}),
			"utf8",
		);

		expect(await inspectGlobalProfileCompatibility(configDir)).toMatchObject({
			status: "stale",
			context7: "missing",
			detail:
				"the effective global configuration source moved after profile installation",
		});
	});

	it("does not validate or remove pre-existing unowned task rules", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		const task = { "gb-*": "deny", scribe: "deny" };
		await writeFile(
			configPath,
			JSON.stringify({
				agent: {
					build: { permission: { task } },
					plan: { permission: { task } },
				},
			}),
			"utf8",
		);
		await installGlobalProfile(configDir);
		const installed = JSON.parse(await readFile(configPath, "utf8"));
		installed.agent.build.permission.task["gb-*"] = "allow";
		installed.agent.plan.permission.task.scribe = "allow";
		await writeFile(configPath, JSON.stringify(installed), "utf8");

		await removeGlobalProfile(configDir);

		const remaining = JSON.parse(await readFile(configPath, "utf8"));
		expect(remaining.agent.build.permission.task["gb-*"]).toBe("allow");
		expect(remaining.agent.plan.permission.task.scribe).toBe("allow");
	});

	it("limits automatic readiness checks to primary agents and keeps setup approval-gated", () => {
		for (const template of [
			icculusAgentTemplate(),
			forbinAgentTemplate(),
			harpuaAgentTemplate(),
		]) {
			expect(template).toContain("At the start of each primary");
			expect(template).toContain("gb start --agent");
			expect(template).not.toContain("gb start --json");
		}
		expect(scribeAgentTemplate()).not.toContain("gb start --agent");

		const setup = gbSetupCommandTemplate();
		expect(setup).toContain("gb start --json");
		expect(setup).toContain('It is not OpenCode "/init"');
		expect(setup).toContain('retired "/init-gb" or "gb-init"');
		expect(setup).toContain("If `gb` is missing");
		expect(setup).toContain("unsupported version");
		expect(setup).toContain("If the result is ready");
		expect(setup).toContain("its checklist is session-local");
		expect(setup).toContain("Backlog owns durable checkpoints");
		expect(setup).toContain("Git owns implementation truth");
		expect(setup).toContain("Ask for explicit current-user approval");
		expect(setup).toContain("Only after approval");
		expect(setup).toContain("sole setup mutator");
		expect(setup).toContain(
			"retain `tools` to migrate the exact retired project-local Context7 entry",
		);
		expect(setup).toContain(
			"fresh Backlog projects enable automatic Backlog commits by default",
		);
		expect(setup).toContain(
			"repositories that already contain `.backlog/` preserve their current setting",
		);
		expect(setup).toContain("`--no-backlog-auto-commit`");
		expect(setup).not.toContain("`--backlog-auto-commit`");
		expect(setup).toContain(
			"retiring matching Ghostbox-managed local artifacts even when their contents changed",
		);
		expect(setup).toContain(
			"Force never authorizes removal of unmanaged or foreign-managed files",
		);
		expect(setup).toContain("Never invoke `/map-repo` automatically");
		expect(
			setup.indexOf("Ask for explicit current-user approval"),
		).toBeLessThan(setup.indexOf("Only after approval"));
	});

	it("preserves pre-existing agent model choices as unmanaged overrides", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		await writeFile(
			configPath,
			JSON.stringify({
				theme: "user-theme",
				agent: {
					"gb-scout": {
						model: "anthropic/claude-sonnet-4-6",
						permission: { edit: "deny" },
					},
				},
			}),
			"utf8",
		);

		await installGlobalProfile(configDir);
		let config = JSON.parse(await readFile(configPath, "utf8"));
		expect(config.agent["gb-scout"]).toEqual({
			model: "anthropic/claude-sonnet-4-6",
			permission: { edit: "deny" },
		});
		const manifest = JSON.parse(
			await readFile(
				join(configDir, ".ghostbox", "global-profile.json"),
				"utf8",
			),
		);
		expect(
			manifest.configuration.addedModelFields.some(
				(entry: { agent: string }) => entry.agent === "gb-scout",
			),
		).toBe(false);

		await removeGlobalProfile(configDir);
		config = JSON.parse(await readFile(configPath, "utf8"));
		expect(config).toEqual({
			theme: "user-theme",
			agent: {
				"gb-scout": {
					model: "anthropic/claude-sonnet-4-6",
					permission: { edit: "deny" },
				},
			},
		});
	});

	it("adds model ownership when upgrading a legacy profile manifest", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		await installGlobalProfile(configDir);
		const config = JSON.parse(await readFile(configPath, "utf8"));
		for (const { name } of GHOSTBOX_AGENT_MODEL_POLICY) {
			config.agent[name].model = undefined;
			config.agent[name].variant = undefined;
		}
		await writeFile(configPath, JSON.stringify(config), "utf8");
		const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		manifest.configuration.addedModelFields = undefined;
		await writeFile(manifestPath, JSON.stringify(manifest), "utf8");

		await installGlobalProfile(configDir);

		const upgraded = JSON.parse(await readFile(configPath, "utf8"));
		for (const policy of GHOSTBOX_AGENT_MODEL_POLICY) {
			expect(upgraded.agent[policy.name]).toMatchObject({
				model: policy.model,
				variant: policy.variant,
			});
		}
	});

	it("adds Context7 ownership when upgrading a profile without the global entry", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		await installGlobalProfile(configDir);
		const config = JSON.parse(await readFile(configPath, "utf8"));
		config.mcp = undefined;
		await writeFile(configPath, JSON.stringify(config), "utf8");
		const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		manifest.configuration.addedMcpEntries = undefined;
		manifest.configuration.createdContainers =
			manifest.configuration.createdContainers.filter(
				(container: string) => container !== "mcp",
			);
		await writeFile(manifestPath, JSON.stringify(manifest), "utf8");

		await installGlobalProfile(configDir);

		const upgraded = JSON.parse(await readFile(configPath, "utf8"));
		const upgradedManifest = JSON.parse(await readFile(manifestPath, "utf8"));
		expect(upgraded.mcp.context7).toEqual(CONTEXT7_MCP_ENTRY);
		expect(upgradedManifest.configuration.addedMcpEntries).toEqual([
			"context7",
		]);
	});

	it("migrates verified prior owned policy values and removes them without requiring upgrade", async () => {
		const upgradeDir = await tempProfileDir();
		await installGlobalProfile(upgradeDir);
		await rewriteOwnedPolicy(upgradeDir, "forbin", {
			model: "openai/prior-sol",
			variant: "prior-high",
		});

		await installGlobalProfile(upgradeDir);

		const upgraded = JSON.parse(
			await readFile(join(upgradeDir, "opencode.json"), "utf8"),
		);
		expect(upgraded.agent.forbin).toMatchObject({
			model: "openai/gpt-5.6-sol",
			variant: "high",
		});

		const removalDir = await tempProfileDir();
		await installGlobalProfile(removalDir);
		await rewriteOwnedPolicy(removalDir, "forbin", {
			model: "openai/prior-sol",
			variant: "prior-high",
		});

		await removeGlobalProfile(removalDir);

		await expect(
			readFile(join(removalDir, "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("refuses changed owned model policy before upgrade or removal writes", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		const artifactPath = join(configDir, "agent", "forbin.md");
		await installGlobalProfile(configDir);
		const artifact = await readFile(artifactPath, "utf8");
		const config = JSON.parse(await readFile(configPath, "utf8"));
		config.agent.forbin.model = "user/changed";
		await writeFile(configPath, JSON.stringify(config), "utf8");

		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"changed global-profile model policy",
		);
		await expect(removeGlobalProfile(configDir)).rejects.toThrow(
			"changed global-profile model policy",
		);
		await expect(readFile(artifactPath, "utf8")).resolves.toBe(artifact);
		await expect(readFile(configPath, "utf8")).resolves.toContain(
			'"user/changed"',
		);
	});

	it("isolates Ghostbox subagents from ordinary Plan and Build without changing unrelated JSONC configuration", async () => {
		const configDir = await tempProfileDir();
		const projectDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.jsonc");
		const projectConfigPath = join(projectDir, "opencode.json");
		await writeFile(
			configPath,
			'{\n\t// user model remains unmanaged\n\t"model": "user/model",\n\t"agent": {\n\t\t"build": { "permission": { "task": { "ordinary-*": "deny" } } }\n\t}\n}\n',
			"utf8",
		);
		await writeFile(
			projectConfigPath,
			JSON.stringify({ model: "project/model" }),
			"utf8",
		);

		await installGlobalProfile(configDir);

		const installed = await readFile(configPath, "utf8");
		expect(installed).toContain("// user model remains unmanaged");
		expect(installed).toContain('"model": "user/model"');
		const parsed = parse(installed);
		expect(parsed.default_agent).toBeUndefined();
		expect(parsed.agent.build.permission.task).toEqual({
			"ordinary-*": "deny",
			"gb-*": "deny",
			scribe: "deny",
		});
		expect(parsed.agent.plan.permission.task).toEqual({
			"gb-*": "deny",
			scribe: "deny",
		});
		await expect(readFile(projectConfigPath, "utf8")).resolves.toBe(
			JSON.stringify({ model: "project/model" }),
		);
		await expect(
			readFile(join(configDir, "command", "commit.md"), "utf8"),
		).resolves.toContain("Commit the current repository changes");
		await expect(
			readFile(join(configDir, "agent", "gb-scout.md"), "utf8"),
		).resolves.toContain("mode: subagent");
		await expect(
			readFile(join(configDir, "agent", "scribe.md"), "utf8"),
		).resolves.toContain("mode: all");
	});

	it("refuses conflicting standard-agent isolation rules before writing artifacts", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		const original = JSON.stringify({
			agent: {
				build: { permission: { task: { "gb-*": "allow" } } },
			},
		});
		await writeFile(configPath, original, "utf8");

		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			'Refusing to overwrite existing task permission "gb-*"',
		);
		await expect(readFile(configPath, "utf8")).resolves.toBe(original);
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("refuses an existing Ghostbox deny that a later task rule could override", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		const original = JSON.stringify({
			agent: {
				build: {
					permission: {
						task: { "gb-*": "deny", "gb-scout": "allow" },
					},
				},
			},
		});
		await writeFile(configPath, original, "utf8");

		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"Refusing ambiguous task permission ordering",
		);
		await expect(readFile(configPath, "utf8")).resolves.toBe(original);
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("refuses unsafe effective Task ordering across global configuration sources", async () => {
		const configDir = await tempProfileDir();
		const legacyPath = join(configDir, "config.json");
		const configPath = join(configDir, "opencode.json");
		await writeFile(
			legacyPath,
			JSON.stringify({
				agent: {
					build: { permission: { task: { "gb-*": "deny" } } },
					plan: { permission: { task: { "gb-*": "deny" } } },
				},
			}),
			"utf8",
		);
		const original = JSON.stringify({
			agent: {
				build: { permission: { task: { "gb-scout": "allow" } } },
				plan: { permission: { task: { "gb-tester": "allow" } } },
			},
		});
		await writeFile(configPath, original, "utf8");

		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"Refusing ineffective global-profile task isolation",
		);
		await expect(readFile(configPath, "utf8")).resolves.toBe(original);
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("removes only Ghostbox-owned isolation rules and preserves user policy", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		await writeFile(
			configPath,
			JSON.stringify({
				theme: "user-theme",
				agent: {
					build: { permission: { task: { "ordinary-*": "deny" } } },
					plan: { permission: { task: { "gb-*": "deny" } } },
				},
			}),
			"utf8",
		);
		await installGlobalProfile(configDir);

		await removeGlobalProfile(configDir);

		const config = JSON.parse(await readFile(configPath, "utf8"));
		expect(config).toEqual({
			theme: "user-theme",
			agent: {
				build: { permission: { task: { "ordinary-*": "deny" } } },
				plan: { permission: { task: { "gb-*": "deny" } } },
			},
		});
	});

	it("takes ownership of policy fields recreated during an upgrade", async () => {
		const configDir = await tempProfileDir();
		const configPath = join(configDir, "opencode.json");
		await writeFile(
			configPath,
			JSON.stringify({
				theme: "user-theme",
				agent: {
					plan: {
						permission: {
							task: { "gb-*": "deny", scribe: "deny" },
						},
					},
				},
			}),
			"utf8",
		);
		await installGlobalProfile(configDir);
		const installed = JSON.parse(await readFile(configPath, "utf8"));
		installed.agent.plan = undefined;
		await writeFile(configPath, JSON.stringify(installed), "utf8");

		await installGlobalProfile(configDir);
		await removeGlobalProfile(configDir);

		expect(JSON.parse(await readFile(configPath, "utf8"))).toEqual({
			theme: "user-theme",
			agent: {},
		});
	});

	it.each([
		[
			"before a managed rule",
			(content: string) =>
				content.replace('"gb-*": "deny"', '// user note\n"gb-*": "deny"'),
		],
		[
			"between managed rules",
			(content: string) =>
				content.replace('"scribe": "deny"', '// user note\n"scribe": "deny"'),
		],
		[
			"inside a managed container",
			(content: string) =>
				content.replace('"permission": {', '// user note\n"permission": {'),
		],
	])(
		"refuses comment-unsafe removal %s before any write",
		async (_label, addComment) => {
			const configDir = await tempProfileDir();
			const configPath = join(configDir, "opencode.json");
			const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
			const artifactPath = join(configDir, "agent", "forbin.md");
			await installGlobalProfile(configDir);
			const commented = addComment(await readFile(configPath, "utf8"));
			await writeFile(configPath, commented, "utf8");

			await expect(removeGlobalProfile(configDir)).rejects.toThrow(
				"Refusing to remove global-profile configuration with user comments",
			);

			await expect(readFile(configPath, "utf8")).resolves.toBe(commented);
			await expect(readFile(artifactPath, "utf8")).resolves.toBe(
				forbinAgentTemplate(),
			);
			await expect(readFile(manifestPath, "utf8")).resolves.toContain(
				'"managed": "global-profile"',
			);
		},
	);

	it("rejects impossible managed configuration ownership before removal", async () => {
		const configDir = await tempProfileDir();
		await installGlobalProfile(configDir);
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		manifest.configuration.path = "config.json";
		await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
		const legacyPath = join(configDir, "config.json");
		await writeFile(legacyPath, '{"theme":"user"}', "utf8");

		await expect(removeGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to use invalid global-profile ownership metadata",
		);
		await expect(readFile(legacyPath, "utf8")).resolves.toBe(
			'{"theme":"user"}',
		);
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).resolves.toBe(forbinAgentTemplate());
	});

	it("reports an explicit repository override of global Plan isolation", async () => {
		const globalDir = await tempProfileDir();
		const projectDir = await tempProfileDir();
		await installGlobalProfile(globalDir);
		await writeFile(
			join(projectDir, "opencode.json"),
			JSON.stringify({
				agent: { plan: { permission: { task: { "gb-*": "allow" } } } },
			}),
			"utf8",
		);

		const result = await diagnoseGlobalProfilePrecedence(globalDir, projectDir);

		expect(result.configurationOverrides).toContain(
			"agent.plan.permission.task.gb-*",
		);
	});

	it("refuses unmanaged collisions and removes only recorded unchanged artifacts", async () => {
		const configDir = await tempProfileDir();
		await mkdir(join(configDir, "agent"));
		await writeFile(
			join(configDir, "agent", "forbin.md"),
			"user agent",
			"utf8",
		);
		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to overwrite unmanaged global-profile artifact",
		);
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).resolves.toBe("user agent");

		await rm(join(configDir, "agent"), { recursive: true });
		await installGlobalProfile(configDir);
		await writeFile(join(configDir, "agent", "forbin.md"), "changed", "utf8");
		await expect(removeGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to remove changed or unmanaged global-profile artifact",
		);
	});

	it("refuses unmanaged singular and plural artifact aliases before installation", async () => {
		const agentConfigDir = await tempProfileDir();
		await mkdir(join(agentConfigDir, "agents"));
		await writeFile(
			join(agentConfigDir, "agents", "forbin.md"),
			"user agent",
			"utf8",
		);
		await expect(installGlobalProfile(agentConfigDir)).rejects.toThrow(
			"Refusing ambiguous global-profile artifact aliases",
		);
		await expect(
			readFile(join(agentConfigDir, "agent", "forbin.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });

		const commandConfigDir = await tempProfileDir();
		await mkdir(join(commandConfigDir, "commands"));
		await writeFile(
			join(commandConfigDir, "commands", "commit.md"),
			"user command",
			"utf8",
		);
		await expect(installGlobalProfile(commandConfigDir)).rejects.toThrow(
			"Refusing ambiguous global-profile artifact aliases",
		);
		await expect(
			readFile(join(commandConfigDir, "command", "commit.md"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("refuses to overwrite changed recorded artifacts during an upgrade", async () => {
		const configDir = await tempProfileDir();
		const artifactPath = join(configDir, "agent", "forbin.md");
		await installGlobalProfile(configDir);
		const changedContent = `${forbinAgentTemplate()}\nuser change\n`;
		await writeFile(artifactPath, changedContent, "utf8");

		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to upgrade missing or changed global-profile artifact",
		);
		await expect(readFile(artifactPath, "utf8")).resolves.toBe(changedContent);
	});

	it("retires unchanged artifacts and owned model fields from an older profile", async () => {
		const configDir = await tempProfileDir();
		await installGlobalProfile(configDir);
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		const retired = [
			"agent/gb-task-runner.md",
			"agent/gb-split-reviser.md",
			"command/loop.md",
			"skills/gb-forbin-remediation/SKILL.md",
			"skills/gb-forbin-loop/SKILL.md",
			"tools/gb_loop_runtime.ts",
			"skills/gb-parallel-waves/SKILL.md",
			"agent/tela.md",
			"skills/gb-frontend-design/SKILL.md",
			"skills/gb-ui-check/SKILL.md",
		];
		for (const path of retired) {
			const content = "<!-- ghostbox:managed forbin -->\nretired\n";
			await mkdir(join(configDir, path, ".."), { recursive: true });
			await writeFile(join(configDir, path), content, "utf8");
			manifest.artifacts.push({
				path,
				hash: createHash("sha256").update(content).digest("hex"),
			});
		}
		const configPath = join(configDir, "opencode.json");
		const config = JSON.parse(await readFile(configPath, "utf8"));
		for (const agent of ["gb-task-runner", "gb-split-reviser", "tela"]) {
			config.agent[agent] = { model: "retired/model", variant: "high" };
			for (const field of ["model", "variant"] as const) {
				manifest.configuration.addedModelFields.push({
					agent,
					field,
					value: config.agent[agent][field],
				});
			}
			manifest.configuration.createdContainers.push(`agent.${agent}`);
		}
		await writeFile(configPath, JSON.stringify(config), "utf8");
		await writeFile(manifestPath, JSON.stringify(manifest), "utf8");

		await expect(installGlobalProfile(configDir)).resolves.toMatchObject({
			artifacts: 21,
		});
		for (const path of retired) {
			await expect(
				readFile(join(configDir, path), "utf8"),
			).rejects.toMatchObject({
				code: "ENOENT",
			});
		}
		const upgraded = JSON.parse(await readFile(configPath, "utf8"));
		expect(upgraded.agent).not.toHaveProperty("gb-task-runner");
		expect(upgraded.agent).not.toHaveProperty("gb-split-reviser");
		expect(upgraded.agent).not.toHaveProperty("tela");
	});

	it("retires recorded unchanged loop artifacts without residue warnings", async () => {
		const ownedDir = await tempProfileDir();
		await installGlobalProfile(ownedDir);
		const owned = await addLegacyLoopArtifacts(ownedDir);
		const result = await installGlobalProfile(ownedDir);
		for (const path of [owned.plugin, owned.skill]) {
			await expect(readFile(path, "utf8")).rejects.toMatchObject({
				code: "ENOENT",
			});
		}
		expect(result.message).not.toContain("preserved retired loop residue");
	});

	it.each(["plugin", "skill"] as const)(
		"refuses and preserves changed recorded loop %s artifacts",
		async (kind) => {
			const configDir = await tempProfileDir();
			await installGlobalProfile(configDir);
			const artifact = (await addLegacyLoopArtifacts(configDir))[kind];
			await writeFile(artifact, `changed legacy ${kind}`, "utf8");

			await expect(installGlobalProfile(configDir)).rejects.toThrow(
				"Refusing to upgrade missing or changed global-profile artifact",
			);
			await expect(readFile(artifact, "utf8")).resolves.toBe(
				`changed legacy ${kind}`,
			);
		},
	);

	it("preserves and reports unrecorded or foreign retired loop residue", async () => {
		const unmanagedDir = await tempProfileDir();
		await installGlobalProfile(unmanagedDir);
		const plugin = join(unmanagedDir, "plugin", "gb-loop.ts");
		const skill = join(unmanagedDir, "skills", "gb-loop", "SKILL.md");
		const extra = join(unmanagedDir, "skills", "gb-loop", "foreign.md");
		await mkdir(join(unmanagedDir, "plugin"), { recursive: true });
		await mkdir(join(skill, ".."), { recursive: true });
		await writeFile(plugin, "user plugin", "utf8");
		await writeFile(skill, "<!-- foreign -->\nforeign skill", "utf8");
		await writeFile(extra, "keep", "utf8");

		const result = await installGlobalProfile(unmanagedDir);

		await expect(readFile(plugin, "utf8")).resolves.toBe("user plugin");
		await expect(readFile(skill, "utf8")).resolves.toBe(
			"<!-- foreign -->\nforeign skill",
		);
		await expect(readFile(extra, "utf8")).resolves.toBe("keep");
		for (const path of [
			plugin,
			skill,
			join(unmanagedDir, "skills", "gb-loop"),
		]) {
			expect(result.message).toContain(
				`Warning: preserved retired loop residue: ${path}.`,
			);
		}
	});

	it.each([
		["active", legacyLoopState("active")],
		["parked", legacyLoopState("parked")],
		["noncomplete", legacyLoopState("pending")],
		["malformed", "not JSON"],
		...invalidCompletedLegacyLoopStates(),
	])(
		"requires acknowledgement for old profile %s loop state",
		async (_label, state) => {
			const configDir = await tempProfileDir();
			const projectDir = await tempProfileDir();
			await installGlobalProfile(configDir);
			await addLegacyLoopArtifacts(configDir);
			const statePath = join(projectDir, ".gb", "loop", "state.json");
			await mkdir(join(projectDir, ".gb", "loop"), { recursive: true });
			await writeFile(statePath, state, "utf8");

			await expect(
				installGlobalProfile(configDir, { projectDir }),
			).rejects.toThrow("Refusing to retire the active legacy loop state");
			await expect(readFile(statePath, "utf8")).resolves.toBe(state);
		},
	);

	it("permits a schema-valid completed state and acknowledged abandon or reconstruct without changing state bytes", async () => {
		for (const retireLoopState of [
			undefined,
			"abandon",
			"reconstruct",
		] as const) {
			const configDir = await tempProfileDir();
			const projectDir = await tempProfileDir();
			const state = retireLoopState
				? legacyLoopState("active")
				: legacyLoopState("done");
			await installGlobalProfile(configDir);
			await addLegacyLoopArtifacts(configDir);
			const statePath = join(projectDir, ".gb", "loop", "state.json");
			await mkdir(join(projectDir, ".gb", "loop"), { recursive: true });
			await writeFile(statePath, state, "utf8");

			const result = await installGlobalProfile(configDir, {
				projectDir,
				retireLoopState,
			});
			if (retireLoopState) expect(result.message).toContain("preserved");
			await expect(readFile(statePath, "utf8")).resolves.toBe(state);
		}
	});

	it("does not gate active state when the old manifest does not own loop artifacts", async () => {
		const configDir = await tempProfileDir();
		const projectDir = await tempProfileDir();
		const state = legacyLoopState("active");
		await installGlobalProfile(configDir);
		const statePath = join(projectDir, ".gb", "loop", "state.json");
		await mkdir(join(projectDir, ".gb", "loop"), { recursive: true });
		await writeFile(statePath, state, "utf8");

		await expect(
			installGlobalProfile(configDir, { projectDir }),
		).resolves.toMatchObject({
			operation: "install",
		});
		await expect(readFile(statePath, "utf8")).resolves.toBe(state);
	});

	it("finds active legacy state at the Git root from a nested project directory before profile mutation", async () => {
		const configDir = await tempProfileDir();
		const projectRoot = await tempProfileDir();
		const nestedProjectDir = join(projectRoot, "packages", "cli");
		await mkdir(nestedProjectDir, { recursive: true });
		await execFile("git", ["init", projectRoot]);
		await installGlobalProfile(configDir);
		const legacy = await addLegacyLoopArtifacts(configDir);
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		const manifest = await readFile(manifestPath, "utf8");
		const plugin = await readFile(legacy.plugin, "utf8");
		const skill = await readFile(legacy.skill, "utf8");
		const statePath = join(projectRoot, ".gb", "loop", "state.json");
		const state = legacyLoopState("active");
		await mkdir(join(statePath, ".."), { recursive: true });
		await writeFile(statePath, state, "utf8");

		await expect(
			installGlobalProfile(configDir, { projectDir: nestedProjectDir }),
		).rejects.toThrow("Refusing to retire the active legacy loop state");

		await expect(readFile(statePath, "utf8")).resolves.toBe(state);
		await expect(readFile(legacy.plugin, "utf8")).resolves.toBe(plugin);
		await expect(readFile(legacy.skill, "utf8")).resolves.toBe(skill);
		await expect(readFile(manifestPath, "utf8")).resolves.toBe(manifest);
	});

	it("reclaims stale empty decision-1 skill directories on install", async () => {
		const configDir = await tempProfileDir();
		const staleLoop = join(configDir, "skills", "gb-forbin-loop");
		const staleRemediation = join(configDir, "skills", "gb-forbin-remediation");
		const staleParallel = join(configDir, "skills", "gb-parallel-waves");
		const foreign = join(configDir, "skills", "gb-forbin-loop-keepme");
		await mkdir(staleLoop, { recursive: true });
		await mkdir(staleRemediation, { recursive: true });
		await mkdir(staleParallel, { recursive: true });
		await mkdir(foreign, { recursive: true });
		await writeFile(join(foreign, "SKILL.md"), "foreign", "utf8");

		await installGlobalProfile(configDir);

		await expect(stat(staleLoop)).rejects.toMatchObject({ code: "ENOENT" });
		await expect(stat(staleRemediation)).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(stat(staleParallel)).rejects.toMatchObject({ code: "ENOENT" });
		await expect(readFile(join(foreign, "SKILL.md"), "utf8")).resolves.toBe(
			"foreign",
		);
	});

	it("refuses to adopt an existing artifact omitted from the ownership manifest", async () => {
		const configDir = await tempProfileDir();
		await installGlobalProfile(configDir);
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		const artifactPath = join(configDir, "agent", "forbin.md");
		const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		manifest.artifacts = manifest.artifacts.filter(
			(entry: { path: string }) => entry.path !== "agent/forbin.md",
		);
		const changedContent = `${forbinAgentTemplate()}\nuser change\n`;
		await writeFile(artifactPath, changedContent, "utf8");
		await writeFile(manifestPath, JSON.stringify(manifest), "utf8");

		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to adopt unrecorded global-profile artifact",
		);
		await expect(readFile(artifactPath, "utf8")).resolves.toBe(changedContent);
	});

	it("rejects duplicate manifest paths before removal and removes valid manifests", async () => {
		const configDir = await tempProfileDir();
		await installGlobalProfile(configDir);
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		const duplicateManifest = structuredClone(manifest);
		duplicateManifest.artifacts[1].path = duplicateManifest.artifacts[0].path;
		await writeFile(manifestPath, JSON.stringify(duplicateManifest), "utf8");

		await expect(removeGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to use invalid global-profile ownership metadata",
		);
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).resolves.toBe(forbinAgentTemplate());

		await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
		await expect(removeGlobalProfile(configDir)).resolves.toMatchObject({
			operation: "remove",
			artifacts: 21,
		});
		for (const entry of manifest.artifacts) {
			await expect(
				readFile(join(configDir, entry.path), "utf8"),
			).rejects.toMatchObject({ code: "ENOENT" });
		}
		await expect(
			readFile(join(configDir, "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
		await expect(readFile(manifestPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("refuses descendant symlinks before installation or removal", async () => {
		const installDir = await tempProfileDir();
		const installTarget = await tempProfileDir();
		await writeFile(join(installTarget, "forbin.md"), "outside", "utf8");
		await symlink(installTarget, join(installDir, "agent"));

		await expect(installGlobalProfile(installDir)).rejects.toThrow(
			"Refusing to traverse symbolic link",
		);
		await expect(
			readFile(join(installTarget, "forbin.md"), "utf8"),
		).resolves.toBe("outside");

		const removeDir = await tempProfileDir();
		const removeTarget = await tempProfileDir();
		await installGlobalProfile(removeDir);
		await writeFile(join(removeTarget, "forbin.md"), "outside", "utf8");
		await rm(join(removeDir, "agent"), { recursive: true });
		await symlink(removeTarget, join(removeDir, "agent"));

		await expect(removeGlobalProfile(removeDir)).rejects.toThrow(
			"Refusing to traverse symbolic link",
		);
		await expect(
			readFile(join(removeTarget, "forbin.md"), "utf8"),
		).resolves.toBe("outside");
	});

	it("ignores unrelated symlinks while refusing every managed path boundary", async () => {
		const unrelatedDir = await tempProfileDir();
		const unrelatedTarget = await tempProfileDir();
		await mkdir(join(unrelatedDir, "node_modules", ".bin"), {
			recursive: true,
		});
		await writeFile(join(unrelatedTarget, "tool"), "outside", "utf8");
		const unrelatedLink = join(unrelatedDir, "node_modules", ".bin", "tool");
		await symlink(join(unrelatedTarget, "tool"), unrelatedLink);

		await expect(installGlobalProfile(unrelatedDir)).resolves.toMatchObject({
			operation: "install",
		});
		await expect(removeGlobalProfile(unrelatedDir)).resolves.toMatchObject({
			operation: "remove",
		});
		await expect(readFile(unrelatedLink, "utf8")).resolves.toBe("outside");

		const rootTarget = await tempProfileDir();
		const rootLink = join(rootTarget, "config-link");
		await symlink(unrelatedDir, rootLink);
		await expect(installGlobalProfile(rootLink)).rejects.toThrow(
			"Refusing to traverse symbolic link",
		);

		const manifestDir = await tempProfileDir();
		await mkdir(join(manifestDir, ".ghostbox"));
		await symlink(
			join(unrelatedTarget, "tool"),
			join(manifestDir, ".ghostbox", "global-profile.json"),
		);
		await expect(installGlobalProfile(manifestDir)).rejects.toThrow(
			"Refusing to traverse symbolic link",
		);

		const configDir = await tempProfileDir();
		await symlink(
			join(unrelatedTarget, "tool"),
			join(configDir, "opencode.json"),
		);
		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to traverse symbolic link",
		);
	});
});

async function tempProfileDir(): Promise<string> {
	const root = await mkdtemp(join(tmpdir(), "ghostbox-global-profile-"));
	tempDirs.push(root);
	return root;
}

async function rewriteOwnedPolicy(
	configDir: string,
	agent: string,
	values: { model: string; variant: string },
): Promise<void> {
	const configPath = join(configDir, "opencode.json");
	const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
	const config = JSON.parse(await readFile(configPath, "utf8"));
	config.agent[agent].model = values.model;
	config.agent[agent].variant = values.variant;
	await writeFile(configPath, JSON.stringify(config), "utf8");
	const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
	for (const entry of manifest.configuration.addedModelFields) {
		if (entry.agent === agent)
			entry.value = values[entry.field as "model" | "variant"];
	}
	await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
}

async function addLegacyLoopArtifacts(configDir: string): Promise<{
	plugin: string;
	skill: string;
}> {
	const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
	const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
	const plugin = join(configDir, "plugin", "gb-loop.ts");
	const skill = join(configDir, "skills", "gb-loop", "SKILL.md");
	for (const [path, content] of [
		[plugin, "legacy loop plugin\n"],
		[skill, "legacy loop skill\n"],
	] as const) {
		await mkdir(join(path, ".."), { recursive: true });
		await writeFile(path, content, "utf8");
		manifest.artifacts.push({
			path: path.slice(configDir.length + 1),
			hash: createHash("sha256").update(content).digest("hex"),
		});
	}
	await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
	return { plugin, skill };
}

function legacyLoopState(status: "active" | "parked" | "pending" | "done") {
	const firstStatus = status;
	const secondStatus =
		status === "active" || status === "parked" ? "pending" : status;
	return JSON.stringify({
		version: 1,
		charter: {
			tasks: ["TASK-1", "TASK-2"],
			budgets: { maxIterations: 2, maxReviewCycles: 2 },
			gitPolicy: { branch: "workflow/task-109", push: false },
		},
		tasks: [
			legacyLoopTask("TASK-1", firstStatus, [
				{ taskId: "TASK-2", outcome: "no-impact" },
			]),
			legacyLoopTask("TASK-2", secondStatus),
		],
	});
}

function legacyLoopTask(
	id: string,
	status: "active" | "parked" | "pending" | "done",
	dependents: unknown[] = [],
) {
	const completed = status === "done";
	return {
		id,
		status,
		phase: status === "active" || status === "parked" ? "in-progress" : null,
		iteration: completed ? 1 : 0,
		reviewCycle: completed ? 1 : 0,
		checkpoints: completed
			? [
					{ kind: "iteration", iteration: 1, reviewCycle: 0 },
					{
						kind: "review",
						iteration: 1,
						reviewCycle: 1,
						reviewPassed: true,
					},
					{ kind: "finalize", iteration: 1, reviewCycle: 1 },
				]
			: [],
		reconciliation: completed ? { dependents } : null,
	};
}

function invalidCompletedLegacyLoopStates(): Array<[string, string]> {
	type Ledger = {
		charter: Record<string, unknown>;
		tasks: Array<Record<string, unknown>>;
	};
	const mutate = (
		label: string,
		change: (state: Ledger) => void,
	): [string, string] => {
		const state = JSON.parse(legacyLoopState("done")) as Ledger;
		change(state);
		return [label, JSON.stringify(state)];
	};
	return [
		mutate("missing budgets", (state) => {
			state.charter.budgets = undefined;
		}),
		mutate("invalid git policy", (state) => {
			(state.charter.gitPolicy as Record<string, unknown>).push = true;
		}),
		mutate("missing phase", (state) => {
			state.tasks[0].phase = undefined;
		}),
		mutate("missing counters", (state) => {
			state.tasks[0].iteration = undefined;
		}),
		mutate("missing checkpoints", (state) => {
			state.tasks[0].checkpoints = undefined;
		}),
		mutate("missing reconciliation", (state) => {
			state.tasks[0].reconciliation = undefined;
		}),
		mutate("invalid checkpoint invariants", (state) => {
			state.tasks[0].checkpoints = [
				{ kind: "review", iteration: 1, reviewCycle: 1, reviewPassed: true },
				{ kind: "iteration", iteration: 0, reviewCycle: 1 },
			];
		}),
		mutate("incomplete reconciliation", (state) => {
			(state.tasks[0].reconciliation as Record<string, unknown>).dependents =
				[];
		}),
	];
}
