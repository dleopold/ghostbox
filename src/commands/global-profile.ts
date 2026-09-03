import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import {
	type ParseError,
	applyEdits,
	modify,
	parse,
	stripComments,
} from "jsonc-parser";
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
	gbParallelWavesSkillTemplate,
	gbReviewerTemplate,
	gbScoutTemplate,
	gbTesterTemplate,
	gbUiCheckSkillTemplate,
	harpuaAgentTemplate,
	harpuaCommandTemplate,
} from "../features/forbin.js";
import {
	gbFrontendDesignSkillTemplate,
	telaAgentTemplate,
} from "../features/frontend.js";
import {
	icculusAgentTemplate,
	interrogateCommandTemplate,
} from "../features/icculus.js";
import { GHOSTBOX_AGENT_MODEL_POLICY } from "../features/model-policy.js";
import {
	mapRepoCommandTemplate,
	scribeAgentTemplate,
} from "../features/scribe.js";
import { gbSetupCommandTemplate } from "../features/setup.js";
import {
	CONTEXT7_MCP_ENTRY,
	hasContext7ApiKey,
	isGhostboxContext7McpEntry,
	isSupportedContext7McpEntry,
} from "../lib/context7.js";
import { getGitRoot } from "../lib/git.js";
import {
	isManagedTemplate,
	removeEmptyDirectory,
	writeManagedTemplate,
} from "../lib/managed-template.js";

export const GLOBAL_PROFILE_VERSION = 1;
const MANIFEST_PATH = join(".ghostbox", "global-profile.json");
const RETIRED_GLOBAL_PROFILE_ARTIFACT_PATHS = new Set([
	"agent/gb-task-runner.md",
	"agent/gb-split-reviser.md",
	"command/loop.md",
	"skills/gb-forbin-remediation/SKILL.md",
	"skills/gb-forbin-loop/SKILL.md",
	"tools/gb_loop_runtime.ts",
	"plugin/gb-loop.ts",
	"skills/gb-loop/SKILL.md",
]);
const RETIRED_LOOP_PROFILE_ARTIFACT_PATHS = new Set([
	"plugin/gb-loop.ts",
	"skills/gb-loop/SKILL.md",
]);
const RETIRED_LOOP_PROFILE_SKILL_DIR = join("skills", "gb-loop");
const RETIRED_AGENT_NAMES = new Set(["gb-task-runner", "gb-split-reviser"]);
// Skill directories left behind (empty) once their retired SKILL.md is removed,
// including decision-1 teardown remnants that predate the current manifest.
const RETIRED_GLOBAL_PROFILE_SKILL_DIRS = [
	join("skills", "gb-forbin-loop"),
	join("skills", "gb-forbin-remediation"),
	join("skills", "gb-loop"),
];

export interface GlobalProfileResult {
	operation: "install" | "remove";
	configDir: string;
	artifacts: number;
	restartRequired: true;
	message: string;
}

export interface GlobalProfileInstallOptions {
	projectDir?: string;
	retireLoopState?: "abandon" | "reconstruct";
}

export interface GlobalProfilePrecedenceResult {
	globalConfigPath: string;
	projectConfigPath: string;
	configSources: readonly string[];
	configurationOverrides: readonly string[];
	artifactOverrides: readonly string[];
	message: string;
}

export type GlobalProfileCompatibilityStatus =
	| "ready"
	| "missing"
	| "stale"
	| "changed"
	| "malformed"
	| "unsafe";

export interface GlobalProfileCompatibilityResult {
	status: GlobalProfileCompatibilityStatus;
	context7: "ready" | "missing" | "malformed";
	configDir: string;
	manifestPath: string;
	detail: string;
}

interface GlobalProfileManifest {
	version: typeof GLOBAL_PROFILE_VERSION;
	managed: "global-profile";
	artifacts: Array<{ path: string; hash: string }>;
	configuration?: ManagedGlobalConfiguration;
}

interface ManagedGlobalConfiguration {
	path: string;
	addedRules: ManagedTaskRule[];
	addedModelFields?: ManagedModelField[];
	addedMcpEntries?: Array<"context7">;
	createdContainers: string[];
	createdFile: boolean;
}

interface ManagedTaskRule {
	agent: "build" | "plan";
	rule: "gb-*" | "scribe";
}

interface ManagedModelField {
	agent: string;
	field: "model" | "variant";
	value: string;
}

interface PreparedGlobalConfiguration {
	path: string;
	content: string;
	ownership: ManagedGlobalConfiguration;
}

const STANDARD_AGENT_NAMES = ["build", "plan"] as const;
const GHOSTBOX_TASK_ACTION = "deny";
const GHOSTBOX_TASK_RULES = ["gb-*", "scribe"] as const;

/** Installs only Ghostbox's reusable OpenCode workflow artifacts globally. */
export async function installGlobalProfile(
	configDir: string,
	options: GlobalProfileInstallOptions = {},
): Promise<GlobalProfileResult> {
	const root = resolve(configDir);
	const artifacts = globalProfileArtifacts();
	assertCompleteAgentModelPolicy(artifacts);
	await assertNoManagedPathSymlinks(root, [
		MANIFEST_PATH,
		...globalConfigRelativePaths(),
		...artifacts.map(({ path }) => path),
	]);
	const existingManifest = await readManifest(root);
	const requestedProjectDir = resolve(options.projectDir ?? process.cwd());
	const projectDir =
		(await getGitRoot(requestedProjectDir)) ?? requestedProjectDir;
	const preservedLoopState = await assertRetirableLoopState(
		existingManifest,
		projectDir,
		options.retireLoopState,
	);
	const preservedLoopResidue = await inspectPreservedRetiredLoopResidue(
		root,
		existingManifest,
		false,
	);
	if (existingManifest) {
		await assertNoManagedPathSymlinks(root, [
			...existingManifest.artifacts.map(({ path }) => path),
			...(existingManifest.configuration
				? [existingManifest.configuration.path]
				: []),
		]);
	}
	await assertInstallable(root, artifacts, existingManifest);
	const configuration = await prepareGlobalConfiguration(
		root,
		existingManifest?.configuration,
	);
	for (const entry of existingManifest?.artifacts ?? []) {
		if (RETIRED_GLOBAL_PROFILE_ARTIFACT_PATHS.has(entry.path)) {
			await rm(join(root, entry.path));
		}
	}
	for (const dir of RETIRED_GLOBAL_PROFILE_SKILL_DIRS) {
		await removeEmptyDirectory(join(root, dir));
	}
	preservedLoopResidue.push(
		...(await inspectPreservedRetiredLoopResidue(root, existingManifest, true)),
	);

	for (const artifact of artifacts) {
		await writeManagedTemplate(
			join(root, artifact.path),
			artifact.content,
			artifact.marker,
		);
	}
	await mkdir(dirname(configuration.path), { recursive: true });
	await writeFile(configuration.path, configuration.content, "utf8");
	await writeManifest(root, artifacts, configuration.ownership);
	const installed = result("install", root, artifacts.length);
	const preserved = [...new Set(preservedLoopResidue)].sort();
	const message = [
		installed.message,
		...(preservedLoopState
			? [
					`Existing .gb/loop/state.json was preserved (${options.retireLoopState} acknowledged).`,
				]
			: []),
		...preserved.map(
			(path) => `Warning: preserved retired loop residue: ${path}.`,
		),
	].join(" ");
	return { ...installed, message };
}

/** Removes only unchanged artifacts recorded by this profile's manifest. */
export async function removeGlobalProfile(
	configDir: string,
): Promise<GlobalProfileResult> {
	const root = resolve(configDir);
	await assertNoManagedPathSymlinks(root, [
		MANIFEST_PATH,
		...globalConfigRelativePaths(),
	]);
	const manifest = await readManifest(root);
	if (!manifest) {
		throw new Error(`No Ghostbox global profile is installed in ${root}.`);
	}
	const artifacts = globalProfileArtifacts();
	assertCompleteAgentModelPolicy(artifacts);
	await assertNoManagedPathSymlinks(root, [
		...artifacts.map(({ path }) => path),
		...manifest.artifacts.map(({ path }) => path),
		...(manifest.configuration ? [manifest.configuration.path] : []),
	]);
	const known = new Map(artifacts.map((artifact) => [artifact.path, artifact]));
	if (!hasExactArtifactPaths(manifest, new Set(known.keys()))) {
		throw new Error(
			`Refusing to remove ${root}: global-profile ownership metadata does not match this Ghostbox version.`,
		);
	}

	for (const entry of manifest.artifacts) {
		const artifact = known.get(entry.path);
		const content = await readRequiredFile(join(root, entry.path));
		if (
			!artifact ||
			!isManagedTemplate(content, artifact.marker) ||
			hash(content) !== entry.hash
		) {
			throw new Error(
				`Refusing to remove changed or unmanaged global-profile artifact: ${join(root, entry.path)}.`,
			);
		}
	}
	const configuration = manifest.configuration
		? await prepareConfigurationRemoval(root, manifest.configuration)
		: null;

	for (const entry of manifest.artifacts) {
		await rm(join(root, entry.path));
	}
	if (configuration) {
		if (configuration.removeFile) await rm(configuration.path);
		else await writeFile(configuration.path, configuration.content, "utf8");
	}
	await rm(join(root, MANIFEST_PATH));
	return result("remove", root, manifest.artifacts.length);
}

/**
 * Reports OpenCode's documented project-over-global config precedence without
 * modifying either configuration location. Directory artifact loading remains
 * a source-derived diagnostic rather than a compatibility promise.
 */
export async function diagnoseGlobalProfilePrecedence(
	configDir: string,
	projectDir: string,
): Promise<GlobalProfilePrecedenceResult> {
	const globalRoot = resolve(configDir);
	const repositoryRoot = resolve(projectDir);
	const configSources = await readConfigSources(globalRoot, repositoryRoot);
	const globalConfigPath =
		configSources.filter(({ tier }) => tier === "global").at(-1)?.path ??
		join(globalRoot, "opencode.json");
	const projectConfigPath =
		configSources.filter(({ tier }) => tier === "project").at(-1)?.path ??
		join(repositoryRoot, ".opencode", "opencode.json");
	const configurationOverrides = configurationOverridePaths(configSources);
	const artifactOverrides = await sharedProfileArtifactPaths(
		globalRoot,
		join(repositoryRoot, ".opencode"),
	);
	const details = [
		configurationOverrides.length > 0
			? `Project configuration overrides: ${configurationOverrides.join(", ")}.`
			: "No overlapping global and project configuration values were found.",
		artifactOverrides.length > 0
			? `Project same-name artifacts are expected overrides: ${artifactOverrides.join(", ")}. Directory loading order is source-derived and may change upstream.`
			: "No same-name global and project artifacts were found.",
	].join(" ");

	return Object.freeze({
		globalConfigPath,
		projectConfigPath,
		configSources: Object.freeze(configSources.map(({ path }) => path)),
		configurationOverrides: Object.freeze(configurationOverrides),
		artifactOverrides: Object.freeze(artifactOverrides),
		message: `OpenCode configuration is documented to deep-merge global then project settings, with later project sources winning. ${details}`,
	});
}

export function defaultGlobalProfileDir(
	home = process.env.HOME,
	configHome = process.env.XDG_CONFIG_HOME,
): string {
	if (configHome) {
		if (!isAbsolute(configHome))
			throw new Error("XDG_CONFIG_HOME must be an absolute path when set.");
		return join(configHome, "opencode");
	}
	if (!home)
		throw new Error(
			"HOME is required to locate the OpenCode global configuration directory.",
		);
	return join(home, ".config", "opencode");
}

/** Inspects the managed profile without writing files or configuration. */
export async function inspectGlobalProfileCompatibility(
	configDir: string,
): Promise<GlobalProfileCompatibilityResult> {
	const root = resolve(configDir);
	const manifestPath = join(root, MANIFEST_PATH);
	if (await isSymbolicLink(manifestPath)) {
		return profileCompatibility(
			"unsafe",
			root,
			manifestPath,
			"the ownership manifest is a symbolic link",
		);
	}
	const content = await readOptionalFile(manifestPath);
	if (content === null) {
		return profileCompatibility(
			"missing",
			root,
			manifestPath,
			"the managed global profile is not installed",
		);
	}

	let value: unknown;
	try {
		value = JSON.parse(content);
	} catch {
		return profileCompatibility(
			"malformed",
			root,
			manifestPath,
			"the ownership manifest is not valid JSON",
		);
	}
	if (
		isPlainObject(value) &&
		typeof value.version === "number" &&
		value.version !== GLOBAL_PROFILE_VERSION
	) {
		return profileCompatibility(
			"stale",
			root,
			manifestPath,
			`profile schema ${value.version} does not match ${GLOBAL_PROFILE_VERSION}`,
		);
	}
	if (!isManifest(value)) {
		return profileCompatibility(
			"malformed",
			root,
			manifestPath,
			"the ownership manifest has an invalid shape",
		);
	}
	if (!value.configuration) {
		return profileCompatibility(
			"stale",
			root,
			manifestPath,
			"the managed global configuration ownership record is missing",
		);
	}
	if (await isSymbolicLink(join(root, value.configuration.path))) {
		return profileCompatibility(
			"unsafe",
			root,
			manifestPath,
			"the managed global configuration is a symbolic link",
		);
	}
	if ((await globalConfigurationTarget(root)) !== value.configuration.path) {
		return profileCompatibility(
			"stale",
			root,
			manifestPath,
			"the effective global configuration source moved after profile installation",
		);
	}

	const expected = new Map(
		globalProfileArtifacts().map((artifact) => [
			artifact.path,
			{ hash: hash(artifact.content) },
		]),
	);
	if (!hasExactArtifactPaths(value, new Set(expected.keys()))) {
		return profileCompatibility(
			"stale",
			root,
			manifestPath,
			"the managed artifact inventory differs from this Ghostbox version",
		);
	}

	for (const entry of value.artifacts) {
		const path = join(root, entry.path);
		if (await isSymbolicLink(path)) {
			return profileCompatibility(
				"unsafe",
				root,
				manifestPath,
				`managed artifact ${entry.path} is a symbolic link`,
			);
		}
		const artifactContent = await readOptionalFile(path);
		if (artifactContent === null) {
			return profileCompatibility(
				"stale",
				root,
				manifestPath,
				`managed artifact ${entry.path} is missing`,
			);
		}
		if (hash(artifactContent) !== entry.hash) {
			return profileCompatibility(
				"changed",
				root,
				manifestPath,
				`managed artifact ${entry.path} differs from its ownership record`,
			);
		}
		if (entry.hash !== expected.get(entry.path)?.hash) {
			return profileCompatibility(
				"stale",
				root,
				manifestPath,
				`managed artifact ${entry.path} is from another Ghostbox version`,
			);
		}
	}

	let targetConfig: Record<string, unknown>;
	let effectiveConfig: Record<string, unknown>;
	try {
		const targetContent = await readOptionalFile(
			join(root, value.configuration.path),
		);
		if (targetContent === null) {
			return profileCompatibility(
				"stale",
				root,
				manifestPath,
				"the managed global configuration is missing",
			);
		}
		targetConfig = parseConfigurationContent(
			targetContent,
			join(root, value.configuration.path),
		);
		effectiveConfig = await mergedGlobalConfiguration(
			root,
			value.configuration.path,
			targetContent,
		);
	} catch {
		return profileCompatibility(
			"malformed",
			root,
			manifestPath,
			"the global OpenCode configuration is malformed",
			"malformed",
		);
	}
	const context7 = valueAtPath(effectiveConfig, ["mcp", "context7"]);
	if (context7 === undefined) {
		return profileCompatibility(
			"stale",
			root,
			manifestPath,
			"the global Context7 MCP entry is missing",
		);
	}
	if (!isSupportedContext7McpEntry(context7)) {
		return profileCompatibility(
			"changed",
			root,
			manifestPath,
			"the global Context7 MCP entry differs from the supported configuration",
			"malformed",
		);
	}
	for (const agent of STANDARD_AGENT_NAMES) {
		const rules = taskRules(effectiveConfig, agent);
		if (
			!rules ||
			GHOSTBOX_TASK_RULES.some(
				(rule) => rules[rule] !== GHOSTBOX_TASK_ACTION,
			) ||
			!hasSafeManagedRuleSuffix(rules)
		) {
			return profileCompatibility(
				"changed",
				root,
				manifestPath,
				`the effective global task isolation for agent ${agent} differs from the managed policy`,
				"ready",
			);
		}
	}
	for (const { agent, rule } of value.configuration.addedRules) {
		if (taskRule(targetConfig, agent, rule) !== GHOSTBOX_TASK_ACTION) {
			return profileCompatibility(
				"changed",
				root,
				manifestPath,
				`the managed task policy ${agent}.${rule} differs from its ownership record`,
				"ready",
			);
		}
	}
	for (const { agent, field, value: expectedValue } of value.configuration
		.addedModelFields ?? []) {
		if (valueAtPath(targetConfig, ["agent", agent, field]) !== expectedValue) {
			return profileCompatibility(
				"changed",
				root,
				manifestPath,
				`the managed ${field} policy for agent ${agent} differs from its ownership record`,
				"ready",
			);
		}
	}
	if (
		value.configuration.addedMcpEntries?.includes("context7") &&
		!isSupportedContext7McpEntry(valueAtPath(targetConfig, ["mcp", "context7"]))
	) {
		return profileCompatibility(
			"changed",
			root,
			manifestPath,
			"the managed Context7 MCP entry differs from its ownership record",
			"ready",
		);
	}

	return profileCompatibility(
		"ready",
		root,
		manifestPath,
		"the managed global profile and Context7 configuration match this Ghostbox version",
		"ready",
	);
}

function profileCompatibility(
	status: GlobalProfileCompatibilityStatus,
	configDir: string,
	manifestPath: string,
	detail: string,
	context7: GlobalProfileCompatibilityResult["context7"] = "missing",
): GlobalProfileCompatibilityResult {
	return Object.freeze({ status, context7, configDir, manifestPath, detail });
}

async function isSymbolicLink(path: string): Promise<boolean> {
	try {
		return (await lstat(path)).isSymbolicLink();
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
		throw error;
	}
}

interface ProfileArtifact {
	path: string;
	content: string;
	marker: string;
}

function globalProfileArtifacts(): ProfileArtifact[] {
	return [
		...agentArtifacts("<!-- ghostbox:managed frontend -->", [
			["tela.md", telaAgentTemplate],
		]),
		...agentArtifacts("<!-- ghostbox:managed icculus -->", [
			["icculus.md", icculusAgentTemplate],
		]),
		...agentArtifacts("<!-- ghostbox:managed scribe -->", [
			["scribe.md", scribeAgentTemplate],
		]),
		...agentArtifacts("<!-- ghostbox:managed forbin -->", [
			["forbin.md", forbinAgentTemplate],
			["harpua.md", harpuaAgentTemplate],
			["gb-committer.md", gbCommitterTemplate],
			["gb-commit-pusher.md", gbCommitPusherTemplate],
			["gb-scout.md", gbScoutTemplate],
			["gb-librarian.md", gbLibrarianTemplate],
			["gb-oracle.md", gbOracleTemplate],
			["gb-reviewer.md", gbReviewerTemplate],
			["gb-builder.md", gbBuilderTemplate],
			["gb-tester.md", gbTesterTemplate],
		]),
		...commandArtifacts("<!-- ghostbox:managed icculus -->", [
			["interrogate.md", interrogateCommandTemplate],
		]),
		...commandArtifacts("<!-- ghostbox:managed scribe -->", [
			["map-repo.md", mapRepoCommandTemplate],
		]),
		...commandArtifacts("<!-- ghostbox:managed forbin -->", [
			["harpua.md", harpuaCommandTemplate],
			["gb-setup.md", gbSetupCommandTemplate],
			["curate-tests.md", curateTestsCommandTemplate],
			["commit.md", commitCommandTemplate],
			["commit-push.md", commitPushCommandTemplate],
		]),
		{
			path: "skills/gb-frontend-design/SKILL.md",
			content: gbFrontendDesignSkillTemplate(),
			marker: "<!-- ghostbox:managed frontend -->",
		},
		...skillArtifacts("<!-- ghostbox:managed forbin -->", [
			["gb-ui-check", gbUiCheckSkillTemplate],
			["gb-parallel-waves", gbParallelWavesSkillTemplate],
		]),
	];
}

async function assertRetirableLoopState(
	manifest: GlobalProfileManifest | null,
	projectDir: string,
	acknowledgement: GlobalProfileInstallOptions["retireLoopState"],
): Promise<boolean> {
	if (
		!manifest?.artifacts.some((entry) =>
			RETIRED_LOOP_PROFILE_ARTIFACT_PATHS.has(entry.path),
		)
	)
		return false;
	const path = join(projectDir, ".gb", "loop", "state.json");
	const content = await readOptionalFile(path);
	if (content === null) return false;
	try {
		if (isValidCompletedLegacyLoopRetirementLedger(JSON.parse(content)))
			return false;
	} catch {
		// An unreadable or malformed ledger needs the same explicit acknowledgement.
	}
	if (acknowledgement) return true;
	throw new Error(
		`Refusing to retire the active legacy loop state at ${path}. Finish it using the old promoted runtime and rerun install, pass --retire-loop-state abandon to preserve it while abandoning it, or pass --retire-loop-state reconstruct after owner approval to preserve it for Harpua reconstruction.`,
	);
}

function isValidCompletedLegacyLoopRetirementLedger(value: unknown): boolean {
	if (!isPlainObject(value) || value.version !== 1) return false;
	if (
		(value.injectionsSinceTransition !== undefined &&
			!isNonNegativeInteger(value.injectionsSinceTransition)) ||
		(value.driverSessionID !== undefined &&
			!isNonEmptyString(value.driverSessionID))
	)
		return false;
	if (!isPlainObject(value.charter) || !Array.isArray(value.charter.tasks))
		return false;
	const charterTasks = value.charter.tasks;
	if (
		charterTasks.length === 0 ||
		charterTasks.some((task) => !isNonEmptyString(task)) ||
		new Set(charterTasks).size !== charterTasks.length ||
		!isPlainObject(value.charter.budgets) ||
		!isPositiveInteger(value.charter.budgets.maxIterations) ||
		!isPositiveInteger(value.charter.budgets.maxReviewCycles) ||
		!isPlainObject(value.charter.gitPolicy) ||
		typeof value.charter.gitPolicy.branch !== "string" ||
		!value.charter.gitPolicy.branch.startsWith("workflow/") ||
		value.charter.gitPolicy.push !== false ||
		(value.charter.autoApprove !== undefined &&
			value.charter.autoApprove !== true) ||
		!Array.isArray(value.tasks) ||
		value.tasks.length !== charterTasks.length
	)
		return false;
	const { maxIterations, maxReviewCycles } = value.charter.budgets;

	return value.tasks.every((task, index) =>
		isValidCompletedLegacyLoopRetirementTask(
			task,
			charterTasks,
			index,
			maxIterations,
			maxReviewCycles,
		),
	);
}

function isValidCompletedLegacyLoopRetirementTask(
	value: unknown,
	charterTasks: unknown[],
	index: number,
	maxIterations: number,
	maxReviewCycles: number,
): boolean {
	if (
		!isPlainObject(value) ||
		value.id !== charterTasks[index] ||
		value.status !== "done" ||
		value.phase !== null ||
		!isCounter(value.iteration, maxIterations) ||
		!isCounter(value.reviewCycle, maxReviewCycles) ||
		!Array.isArray(value.checkpoints) ||
		(value.note !== undefined && !isNonEmptyString(value.note))
	)
		return false;
	if (
		!hasValidLegacyLoopRetirementCheckpoints(
			value.checkpoints,
			value.iteration,
			value.reviewCycle,
		)
	)
		return false;
	return hasValidLegacyLoopRetirementReconciliation(
		value.reconciliation,
		charterTasks.slice(index + 1),
	);
}

function hasValidLegacyLoopRetirementCheckpoints(
	checkpoints: unknown[],
	iteration: number,
	reviewCycle: number,
): boolean {
	let previousIteration = 0;
	let previousReviewCycle = 0;
	for (const checkpoint of checkpoints) {
		if (
			!isPlainObject(checkpoint) ||
			!isOneOf(checkpoint.kind, ["iteration", "review", "finalize"] as const) ||
			!isNonNegativeInteger(checkpoint.iteration) ||
			!isNonNegativeInteger(checkpoint.reviewCycle) ||
			checkpoint.iteration < previousIteration ||
			checkpoint.reviewCycle < previousReviewCycle ||
			checkpoint.iteration > iteration ||
			checkpoint.reviewCycle > reviewCycle ||
			(checkpoint.note !== undefined && !isNonEmptyString(checkpoint.note)) ||
			(checkpoint.reviewPassed !== undefined &&
				(checkpoint.reviewPassed !== true || checkpoint.kind !== "review"))
		)
			return false;
		previousIteration = checkpoint.iteration;
		previousReviewCycle = checkpoint.reviewCycle;
	}
	return true;
}

function hasValidLegacyLoopRetirementReconciliation(
	value: unknown,
	downstreamTasks: unknown[],
): boolean {
	if (!isPlainObject(value) || !Array.isArray(value.dependents)) return false;
	if (value.dependents.length !== downstreamTasks.length) return false;
	const remaining = new Set(downstreamTasks);
	for (const dependent of value.dependents) {
		if (
			!isPlainObject(dependent) ||
			typeof dependent.taskId !== "string" ||
			!remaining.delete(dependent.taskId) ||
			!isOneOf(dependent.outcome, [
				"no-impact",
				"bounded-edit",
				"invalidated",
			] as const) ||
			(dependent.note !== undefined && !isNonEmptyString(dependent.note))
		)
			return false;
	}
	return remaining.size === 0;
}

async function inspectPreservedRetiredLoopResidue(
	root: string,
	manifest: GlobalProfileManifest | null,
	includeSkillDirectory: boolean,
): Promise<string[]> {
	const recorded = new Set(manifest?.artifacts.map((entry) => entry.path));
	const preserved: string[] = [];
	for (const path of RETIRED_LOOP_PROFILE_ARTIFACT_PATHS) {
		if (!recorded.has(path) && (await pathExists(join(root, path))))
			preserved.push(join(root, path));
	}
	if (
		includeSkillDirectory &&
		(await pathExists(join(root, RETIRED_LOOP_PROFILE_SKILL_DIR)))
	)
		preserved.push(join(root, RETIRED_LOOP_PROFILE_SKILL_DIR));
	return preserved;
}

function assertCompleteAgentModelPolicy(
	artifacts: readonly ProfileArtifact[],
): void {
	const artifactAgents = artifacts
		.map(({ path }) => /^agent\/(.+)\.md$/.exec(path)?.[1])
		.filter((name): name is string => name !== undefined)
		.sort();
	const policyAgents = GHOSTBOX_AGENT_MODEL_POLICY.map(
		({ name }) => name,
	).sort();
	if (
		artifactAgents.length !== policyAgents.length ||
		artifactAgents.some((name, index) => name !== policyAgents[index])
	) {
		throw new Error(
			"Ghostbox global-profile agent artifacts and model defaults must have an exact one-to-one match.",
		);
	}
}

function agentArtifacts(
	marker: string,
	templates: Array<[string, () => string]>,
): ProfileArtifact[] {
	return templates.map(([name, template]) => ({
		path: join("agent", name),
		content: template(),
		marker,
	}));
}

function commandArtifacts(
	marker: string,
	templates: Array<[string, () => string]>,
): ProfileArtifact[] {
	return templates.map(([name, template]) => ({
		path: join("command", name),
		content: template(),
		marker,
	}));
}

function skillArtifacts(
	marker: string,
	templates: Array<[string, () => string]>,
): ProfileArtifact[] {
	return templates.map(([name, template]) => ({
		path: join("skills", name, "SKILL.md"),
		content: template(),
		marker,
	}));
}

async function assertInstallable(
	root: string,
	artifacts: ProfileArtifact[],
	existingManifest: GlobalProfileManifest | null,
): Promise<void> {
	let recordedPaths: ReadonlySet<string> | null = null;
	if (existingManifest !== null) {
		const knownPaths = new Set(artifacts.map((artifact) => artifact.path));
		if (
			!existingManifest.artifacts.every(
				(entry) =>
					knownPaths.has(entry.path) ||
					RETIRED_GLOBAL_PROFILE_ARTIFACT_PATHS.has(entry.path),
			)
		) {
			throw new Error(
				`Refusing to upgrade ${root}: global-profile ownership metadata does not match this Ghostbox version.`,
			);
		}
		await assertRecordedArtifactsUnchanged(root, existingManifest);
		recordedPaths = new Set(
			existingManifest.artifacts.map((entry) => entry.path),
		);
	}
	for (const artifact of artifacts) {
		const artifactPath = join(root, artifact.path);
		for (const alias of artifactPathAliases(artifact.path).filter(
			(path) => path !== artifact.path,
		)) {
			const aliasPath = join(root, alias);
			if ((await readOptionalFile(aliasPath)) !== null) {
				throw new Error(
					`Refusing ambiguous global-profile artifact aliases: ${artifactPath} conflicts with existing ${aliasPath}. Remove or rename the unowned alias before installing.`,
				);
			}
		}
		const existing = await readOptionalFile(artifactPath);
		if (
			recordedPaths !== null &&
			!recordedPaths.has(artifact.path) &&
			existing !== null
		) {
			throw new Error(
				`Refusing to adopt unrecorded global-profile artifact during upgrade: ${artifactPath}. Remove or rename the unowned file before installing.`,
			);
		}
		if (existing !== null && !isManagedTemplate(existing, artifact.marker)) {
			throw new Error(
				`Refusing to overwrite unmanaged global-profile artifact: ${artifactPath}.`,
			);
		}
	}
}

async function assertRecordedArtifactsUnchanged(
	root: string,
	manifest: GlobalProfileManifest,
): Promise<void> {
	for (const entry of manifest.artifacts) {
		const path = join(root, entry.path);
		const content = await readOptionalFile(path);
		if (content === null || hash(content) !== entry.hash) {
			throw new Error(
				`Refusing to upgrade missing or changed global-profile artifact: ${path}. Restore the recorded content or remove the global profile before upgrading.`,
			);
		}
	}
}

function hasExactArtifactPaths(
	manifest: GlobalProfileManifest,
	knownPaths: ReadonlySet<string>,
): boolean {
	const manifestPaths = new Set(manifest.artifacts.map((entry) => entry.path));
	return (
		manifest.artifacts.length === knownPaths.size &&
		manifestPaths.size === knownPaths.size &&
		[...manifestPaths].every((path) => knownPaths.has(path))
	);
}

async function writeManifest(
	root: string,
	artifacts: ProfileArtifact[],
	configuration: ManagedGlobalConfiguration,
): Promise<void> {
	const manifest: GlobalProfileManifest = {
		version: GLOBAL_PROFILE_VERSION,
		managed: "global-profile",
		artifacts: artifacts.map((artifact) => ({
			path: artifact.path,
			hash: hash(artifact.content),
		})),
		configuration,
	};
	const path = join(root, MANIFEST_PATH);
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, `${JSON.stringify(manifest, null, "\t")}\n`, "utf8");
}

async function readManifest(
	root: string,
): Promise<GlobalProfileManifest | null> {
	const content = await readOptionalFile(join(root, MANIFEST_PATH));
	return content === null ? null : parseManifest(content, root);
}

function parseManifest(content: string, root: string): GlobalProfileManifest {
	let value: unknown;
	try {
		value = JSON.parse(content);
	} catch {
		throw new Error(
			`Could not parse global-profile ownership metadata in ${root}.`,
		);
	}
	if (!isManifest(value))
		throw new Error(
			`Refusing to use invalid global-profile ownership metadata in ${root}.`,
		);
	return value;
}

function isManifest(value: unknown): value is GlobalProfileManifest {
	return (
		typeof value === "object" &&
		value !== null &&
		(value as GlobalProfileManifest).version === GLOBAL_PROFILE_VERSION &&
		(value as GlobalProfileManifest).managed === "global-profile" &&
		Array.isArray((value as GlobalProfileManifest).artifacts) &&
		new Set(
			(value as GlobalProfileManifest).artifacts.map((entry) => entry?.path),
		).size === (value as GlobalProfileManifest).artifacts.length &&
		(value as GlobalProfileManifest).artifacts.every(
			(entry) =>
				typeof entry?.path === "string" &&
				typeof entry?.hash === "string" &&
				relative(".", entry.path) === entry.path &&
				!entry.path.startsWith(".."),
		) &&
		((value as GlobalProfileManifest).configuration === undefined ||
			isManagedGlobalConfiguration(
				(value as GlobalProfileManifest).configuration,
			))
	);
}

function isManagedGlobalConfiguration(
	value: unknown,
): value is ManagedGlobalConfiguration {
	if (!isPlainObject(value)) return false;
	const addedRules = value.addedRules;
	const addedModelFields = value.addedModelFields;
	const addedMcpEntries = value.addedMcpEntries;
	const createdContainers = value.createdContainers;
	return (
		typeof value.path === "string" &&
		managedGlobalConfigPaths().includes(value.path) &&
		Array.isArray(addedRules) &&
		new Set(addedRules.map((entry) => `${entry?.agent}:${entry?.rule}`))
			.size === addedRules.length &&
		addedRules.every(
			(entry) =>
				isPlainObject(entry) &&
				STANDARD_AGENT_NAMES.includes(
					entry.agent as (typeof STANDARD_AGENT_NAMES)[number],
				) &&
				GHOSTBOX_TASK_RULES.includes(
					entry.rule as (typeof GHOSTBOX_TASK_RULES)[number],
				),
		) &&
		(addedModelFields === undefined ||
			(Array.isArray(addedModelFields) &&
				new Set(
					addedModelFields.map((entry) => `${entry?.agent}:${entry?.field}`),
				).size === addedModelFields.length &&
				addedModelFields.every(
					(entry) =>
						isPlainObject(entry) &&
						(GHOSTBOX_AGENT_MODEL_POLICY.some(
							(policy) => policy.name === entry.agent,
						) ||
							RETIRED_AGENT_NAMES.has(String(entry.agent))) &&
						(entry.field === "model" || entry.field === "variant") &&
						typeof entry.value === "string",
				))) &&
		(addedMcpEntries === undefined ||
			(Array.isArray(addedMcpEntries) &&
				addedMcpEntries.length <= 1 &&
				addedMcpEntries.every((entry) => entry === "context7"))) &&
		Array.isArray(createdContainers) &&
		new Set(createdContainers).size === createdContainers.length &&
		createdContainers.every(
			(path) =>
				typeof path === "string" &&
				(managedContainerPaths().includes(path) ||
					[...RETIRED_AGENT_NAMES].some((agent) => path === `agent.${agent}`)),
		) &&
		typeof value.createdFile === "boolean"
	);
}

async function prepareGlobalConfiguration(
	root: string,
	previous: ManagedGlobalConfiguration | undefined,
): Promise<PreparedGlobalConfiguration> {
	const relativePath = await globalConfigurationTarget(root);
	if (previous && previous.path !== relativePath) {
		throw new Error(
			`Refusing to update the global profile: effective global configuration moved from ${join(root, previous.path)} to ${join(root, relativePath)}. Remove the later configuration source or remove and reinstall the profile.`,
		);
	}

	await assertNoConflictingGlobalTaskRules(root);
	const path = join(root, relativePath);
	const existing = await readOptionalFile(path);
	if (previous?.createdFile === false && existing === null) {
		throw new Error(
			`Refusing to update missing global-profile configuration: ${path}.`,
		);
	}
	let content = existing ?? "{}\n";
	let config = parseConfigurationContent(content, path);
	assertStandardAgentPolicyShape(config, path);
	assertGhostboxAgentPolicyShape(config, path);
	assertMcpShape(config, path);
	const previouslyOwnedContext7 =
		previous?.addedMcpEntries?.includes("context7") ?? false;
	if (
		previouslyOwnedContext7 &&
		!isSupportedContext7McpEntry(valueAtPath(config, ["mcp", "context7"]))
	) {
		throw new Error(
			`Refusing to update changed global-profile Context7 MCP entry in ${path}. Restore the recorded value before upgrading.`,
		);
	}
	let previousModelFields = previous?.addedModelFields ?? [];
	for (const entry of previousModelFields) {
		if (
			valueAtPath(config, ["agent", entry.agent, entry.field]) !== entry.value
		) {
			throw new Error(
				`Refusing to update changed global-profile ${entry.field} policy for agent "${entry.agent}" in ${path}. Restore the recorded value before upgrading.`,
			);
		}
	}
	for (const { agent, field } of previousModelFields) {
		if (RETIRED_AGENT_NAMES.has(agent)) {
			content = editConfiguration(content, ["agent", agent, field], undefined);
		}
	}
	for (const agent of RETIRED_AGENT_NAMES) {
		const current = parseConfigurationContent(content, path);
		const value = valueAtPath(current, ["agent", agent]);
		if (isPlainObject(value) && Object.keys(value).length === 0) {
			content = editConfiguration(content, ["agent", agent], undefined);
		}
	}
	previousModelFields = previousModelFields.filter(
		(entry) => !RETIRED_AGENT_NAMES.has(entry.agent),
	);
	config = parseConfigurationContent(content, path);
	for (const name of STANDARD_AGENT_NAMES) {
		const rules = taskRules(config, name);
		if (rules && !hasSafeManagedRuleSuffix(rules)) {
			throw new Error(
				`Refusing ambiguous task permission ordering for agent "${name}" in ${path}: managed Ghostbox denies must be the final rules so later matches cannot reactivate Ghostbox subagents.`,
			);
		}
	}

	const newlyAddedRules = STANDARD_AGENT_NAMES.flatMap((agent) =>
		GHOSTBOX_TASK_RULES.flatMap((rule) =>
			taskRule(config, agent, rule) === undefined ? [{ agent, rule }] : [],
		),
	);
	const addedRules = uniqueManagedRules([
		...(previous?.addedRules ?? []),
		...newlyAddedRules,
	]);
	const effectiveGlobalConfig = await mergedGlobalConfiguration(
		root,
		relativePath,
		content,
	);
	assertGhostboxAgentPolicyShape(
		effectiveGlobalConfig,
		"merged global OpenCode configuration",
	);
	assertMcpShape(effectiveGlobalConfig, "merged global OpenCode configuration");
	const effectiveContext7 = valueAtPath(effectiveGlobalConfig, [
		"mcp",
		"context7",
	]);
	if (
		effectiveContext7 !== undefined &&
		!isSupportedContext7McpEntry(effectiveContext7)
	) {
		throw new Error(
			`Refusing to overwrite existing MCP entry "context7" in ${path}. Remove it if Ghostbox should manage that tool.`,
		);
	}
	const addContext7 = effectiveContext7 === undefined;
	const migratedModelFields = previousModelFields.map((entry) => {
		const policy = GHOSTBOX_AGENT_MODEL_POLICY.find(
			(candidate) => candidate.name === entry.agent,
		);
		if (!policy) {
			throw new Error(
				`Refusing to update global-profile model ownership for unknown agent "${entry.agent}" in ${path}.`,
			);
		}
		return { ...entry, value: policy[entry.field] };
	});
	const newlyAddedModelFields = GHOSTBOX_AGENT_MODEL_POLICY.flatMap(
		(policy) => {
			const configured = valueAtPath(effectiveGlobalConfig, [
				"agent",
				policy.name,
			]);
			const configuredAgent = isPlainObject(configured) ? configured : {};
			const previousForAgent = previousModelFields.filter(
				(entry) => entry.agent === policy.name,
			);
			if (
				previousForAgent.length === 0 &&
				(configuredAgent.model !== undefined ||
					configuredAgent.variant !== undefined)
			)
				return [];
			return (["model", "variant"] as const).flatMap((field) =>
				previousForAgent.some((entry) => entry.field === field) ||
				configuredAgent[field] !== undefined
					? []
					: [{ agent: policy.name, field, value: policy[field] }],
			);
		},
	);
	const addedModelFields = uniqueManagedModelFields([
		...migratedModelFields,
		...newlyAddedModelFields,
	]);
	const modelContainers = newlyAddedModelFields
		.map(({ agent }) => `agent.${agent}`)
		.filter(
			(container) => valueAtPath(config, container.split(".")) === undefined,
		);
	const createdContainers = [
		...new Set([
			...(previous?.createdContainers ?? []).filter(
				(container) =>
					![...RETIRED_AGENT_NAMES].some(
						(agent) => container === `agent.${agent}`,
					),
			),
			...missingManagedContainers(config),
			...modelContainers,
			...(addContext7 && valueAtPath(config, ["mcp"]) === undefined
				? ["mcp"]
				: []),
		]),
	];

	for (const { agent, field, value } of addedModelFields) {
		content = editConfiguration(content, ["agent", agent, field], value);
	}
	if (addContext7) {
		content = editConfiguration(
			content,
			["mcp", "context7"],
			CONTEXT7_MCP_ENTRY,
		);
	}

	for (const name of STANDARD_AGENT_NAMES) {
		for (const rule of GHOSTBOX_TASK_RULES) {
			if (
				taskRule(parseConfigurationContent(content, path), name, rule) ===
				undefined
			) {
				content = editConfiguration(
					content,
					["agent", name, "permission", "task", rule],
					GHOSTBOX_TASK_ACTION,
				);
			}
		}
	}
	await assertEffectiveGlobalTaskPolicy(root, relativePath, content);

	return {
		path,
		content,
		ownership: {
			path: relativePath,
			addedRules: [...addedRules],
			addedModelFields: [...addedModelFields],
			addedMcpEntries:
				(previouslyOwnedContext7 && !hasContext7ApiKey(effectiveContext7)) ||
				addContext7
					? ["context7"]
					: [],
			createdContainers: [...createdContainers],
			createdFile: previous?.createdFile ?? existing === null,
		},
	};
}

async function prepareConfigurationRemoval(
	root: string,
	ownership: ManagedGlobalConfiguration,
): Promise<{ path: string; content: string; removeFile: boolean }> {
	const path = join(root, ownership.path);
	let content = await readRequiredConfiguration(path);
	if (
		hasJsoncComments(content) &&
		(ownership.addedRules.length > 0 ||
			(ownership.addedModelFields?.length ?? 0) > 0 ||
			(ownership.addedMcpEntries?.length ?? 0) > 0 ||
			ownership.createdContainers.length > 0)
	) {
		throw new Error(
			`Refusing to remove global-profile configuration with user comments in ${path}: comment-safe field removal cannot be guaranteed. Remove or relocate the comments before retrying.`,
		);
	}
	const config = parseConfigurationContent(content, path);
	assertStandardAgentPolicyShape(config, path);
	assertGhostboxAgentPolicyShape(config, path);
	assertMcpShape(config, path);
	for (const { agent, rule } of ownership.addedRules) {
		if (taskRule(config, agent, rule) !== GHOSTBOX_TASK_ACTION) {
			throw new Error(
				`Refusing to remove changed global-profile task policy "${rule}" for agent "${agent}" in ${path}.`,
			);
		}
	}
	for (const entry of ownership.addedModelFields ?? []) {
		if (
			valueAtPath(config, ["agent", entry.agent, entry.field]) !== entry.value
		) {
			throw new Error(
				`Refusing to remove changed global-profile ${entry.field} policy for agent "${entry.agent}" in ${path}.`,
			);
		}
	}
	if (
		ownership.addedMcpEntries?.includes("context7") &&
		!isGhostboxContext7McpEntry(valueAtPath(config, ["mcp", "context7"]))
	) {
		throw new Error(
			`Refusing to remove changed global-profile Context7 MCP entry in ${path}.`,
		);
	}

	for (const { agent, field } of ownership.addedModelFields ?? []) {
		content = editConfiguration(content, ["agent", agent, field], undefined);
	}
	if (ownership.addedMcpEntries?.includes("context7")) {
		content = editConfiguration(content, ["mcp", "context7"], undefined);
	}
	for (const { agent, rule } of ownership.addedRules) {
		content = editConfiguration(
			content,
			["agent", agent, "permission", "task", rule],
			undefined,
		);
	}
	for (const container of [...ownership.createdContainers].sort(
		(left, right) => right.split(".").length - left.split(".").length,
	)) {
		const current = parseConfigurationContent(content, path);
		const segments = container.split(".");
		const value = valueAtPath(current, segments);
		if (isPlainObject(value) && Object.keys(value).length === 0) {
			content = editConfiguration(content, segments, undefined);
		}
	}

	const remaining = parseConfigurationContent(content, path);
	return {
		path,
		content,
		removeFile:
			ownership.createdFile &&
			Object.keys(remaining).length === 0 &&
			!hasJsoncComments(content),
	};
}

async function globalConfigurationTarget(root: string): Promise<string> {
	return (await readOptionalFile(join(root, "opencode.jsonc"))) !== null
		? "opencode.jsonc"
		: "opencode.json";
}

async function assertNoConflictingGlobalTaskRules(root: string): Promise<void> {
	for (const relativePath of globalConfigRelativePaths()) {
		const path = join(root, relativePath);
		const content = await readOptionalFile(path);
		if (content === null) continue;
		const config = parseConfigurationContent(content, path);
		assertStandardAgentPolicyShape(config, path);
		for (const name of STANDARD_AGENT_NAMES) {
			for (const managedRule of GHOSTBOX_TASK_RULES) {
				const action = taskRule(config, name, managedRule);
				if (action !== undefined && action !== GHOSTBOX_TASK_ACTION) {
					throw new Error(
						`Refusing to overwrite existing task permission "${managedRule}" for agent "${name}" in ${path}. Remove it if Ghostbox should manage standard-agent isolation.`,
					);
				}
			}
		}
	}
}

function assertStandardAgentPolicyShape(
	config: Record<string, unknown>,
	path: string,
): void {
	if (config.agent !== undefined && !isPlainObject(config.agent)) {
		throw new Error(
			`Refusing to update ${path}: expected "agent" to be an object when present.`,
		);
	}
	for (const name of STANDARD_AGENT_NAMES) {
		const agent = isPlainObject(config.agent) ? config.agent[name] : undefined;
		if (agent !== undefined && !isPlainObject(agent)) {
			throw new Error(
				`Refusing to update ${path}: expected agent "${name}" to be an object when present.`,
			);
		}
		const permission = isPlainObject(agent) ? agent.permission : undefined;
		if (permission !== undefined && !isPlainObject(permission)) {
			throw new Error(
				`Refusing to update ${path}: expected agent "${name}" permission to be an object when present.`,
			);
		}
		const task = isPlainObject(permission) ? permission.task : undefined;
		if (task !== undefined && !isPlainObject(task)) {
			throw new Error(
				`Refusing to update ${path}: expected agent "${name}" permission.task to be an object when present.`,
			);
		}
	}
}

function assertGhostboxAgentPolicyShape(
	config: Record<string, unknown>,
	path: string,
): void {
	if (config.agent !== undefined && !isPlainObject(config.agent)) {
		throw new Error(
			`Refusing to update ${path}: expected "agent" to be an object when present.`,
		);
	}
	for (const { name } of GHOSTBOX_AGENT_MODEL_POLICY) {
		const agent = isPlainObject(config.agent) ? config.agent[name] : undefined;
		if (agent !== undefined && !isPlainObject(agent)) {
			throw new Error(
				`Refusing to update ${path}: expected agent "${name}" to be an object when present.`,
			);
		}
		if (isPlainObject(agent)) {
			for (const field of ["model", "variant"] as const) {
				if (agent[field] !== undefined && typeof agent[field] !== "string") {
					throw new Error(
						`Refusing to update ${path}: expected agent "${name}" ${field} to be a string when present.`,
					);
				}
			}
		}
	}
}

function assertMcpShape(config: Record<string, unknown>, path: string): void {
	if (config.mcp !== undefined && !isPlainObject(config.mcp)) {
		throw new Error(
			`Refusing to update ${path}: expected "mcp" to be an object when present.`,
		);
	}
}

function taskRule(
	config: Record<string, unknown>,
	name: (typeof STANDARD_AGENT_NAMES)[number],
	rule: (typeof GHOSTBOX_TASK_RULES)[number],
): unknown {
	return taskRules(config, name)?.[rule];
}

function taskRules(
	config: Record<string, unknown>,
	name: (typeof STANDARD_AGENT_NAMES)[number],
): Record<string, unknown> | undefined {
	const value = valueAtPath(config, ["agent", name, "permission", "task"]);
	return isPlainObject(value) ? value : undefined;
}

function missingManagedContainers(config: Record<string, unknown>): string[] {
	return standardManagedContainerPaths().filter(
		(path) => valueAtPath(config, path.split(".")) === undefined,
	);
}

function managedContainerPaths(): string[] {
	return [
		...standardManagedContainerPaths(),
		"mcp",
		...GHOSTBOX_AGENT_MODEL_POLICY.map(({ name }) => `agent.${name}`),
	];
}

function standardManagedContainerPaths(): string[] {
	return [
		"agent",
		...STANDARD_AGENT_NAMES.flatMap((name) => [
			`agent.${name}`,
			`agent.${name}.permission`,
			`agent.${name}.permission.task`,
		]),
	];
}

function globalConfigRelativePaths(): string[] {
	return ["config.json", "opencode.json", "opencode.jsonc"];
}

function managedGlobalConfigPaths(): string[] {
	return ["opencode.json", "opencode.jsonc"];
}

function uniqueManagedRules(
	rules: readonly ManagedTaskRule[],
): ManagedTaskRule[] {
	const unique = new Map(
		rules.map((entry) => [`${entry.agent}:${entry.rule}`, entry]),
	);
	return [...unique.values()];
}

function uniqueManagedModelFields(
	fields: readonly ManagedModelField[],
): ManagedModelField[] {
	const unique = new Map(
		fields.map((entry) => [`${entry.agent}:${entry.field}`, entry]),
	);
	return [...unique.values()];
}

async function mergedGlobalConfiguration(
	root: string,
	targetPath: string,
	targetContent: string,
): Promise<Record<string, unknown>> {
	let merged: Record<string, unknown> = {};
	for (const relativePath of globalConfigRelativePaths()) {
		const content =
			relativePath === targetPath
				? targetContent
				: await readOptionalFile(join(root, relativePath));
		if (content === null) continue;
		merged = deepMerge(
			merged,
			parseConfigurationContent(content, join(root, relativePath)),
		);
	}
	return merged;
}

function hasSafeManagedRuleSuffix(rules: Record<string, unknown>): boolean {
	const keys = Object.keys(rules);
	const firstManaged = keys.findIndex((key) =>
		GHOSTBOX_TASK_RULES.includes(key as (typeof GHOSTBOX_TASK_RULES)[number]),
	);
	return (
		firstManaged < 0 ||
		keys
			.slice(firstManaged)
			.every((key) =>
				GHOSTBOX_TASK_RULES.includes(
					key as (typeof GHOSTBOX_TASK_RULES)[number],
				),
			)
	);
}

async function assertEffectiveGlobalTaskPolicy(
	root: string,
	targetPath: string,
	targetContent: string,
): Promise<void> {
	const effective = await mergedGlobalConfiguration(
		root,
		targetPath,
		targetContent,
	);
	for (const name of STANDARD_AGENT_NAMES) {
		const rules = taskRules(effective, name);
		const suffix = Object.keys(rules ?? {}).slice(-GHOSTBOX_TASK_RULES.length);
		if (
			!rules ||
			suffix.length !== GHOSTBOX_TASK_RULES.length ||
			!GHOSTBOX_TASK_RULES.every((rule) => suffix.includes(rule)) ||
			GHOSTBOX_TASK_RULES.some((rule) => rules[rule] !== GHOSTBOX_TASK_ACTION)
		) {
			throw new Error(
				`Refusing ineffective global-profile task isolation for agent "${name}": merged global configuration must end with the managed Ghostbox denies.`,
			);
		}
	}
}

function hasJsoncComments(content: string): boolean {
	return stripComments(content) !== content;
}

function valueAtPath(value: unknown, path: readonly string[]): unknown {
	return path.reduce<unknown>(
		(current, segment) =>
			isPlainObject(current) ? current[segment] : undefined,
		value,
	);
}

function parseConfigurationContent(
	content: string,
	path: string,
): Record<string, unknown> {
	if (content.trim() === "") return {};
	const errors: ParseError[] = [];
	const value: unknown = parse(content, errors, { allowTrailingComma: true });
	if (errors.length > 0) {
		throw new Error(
			`Incompatible OpenCode configuration at ${path}: parse errors are not supported.`,
		);
	}
	if (!isPlainObject(value)) {
		throw new Error(
			`Incompatible OpenCode configuration at ${path}: expected a JSON object.`,
		);
	}
	return value;
}

function editConfiguration(
	content: string,
	path: readonly string[],
	value: unknown,
): string {
	return applyEdits(
		content,
		modify(content, [...path], value, {
			formattingOptions: { insertSpaces: false, tabSize: 1, eol: "\n" },
		}),
	);
}

async function readRequiredConfiguration(path: string): Promise<string> {
	const content = await readOptionalFile(path);
	if (content === null) {
		throw new Error(
			`Refusing to remove missing global-profile configuration: ${path}.`,
		);
	}
	return content;
}

async function assertNoManagedPathSymlinks(
	root: string,
	relativePaths: readonly string[],
): Promise<void> {
	for (const relativePath of ["", ...relativePaths]) {
		const segments = relativePath === "" ? [] : relativePath.split(/[\\/]/);
		for (let length = 0; length <= segments.length; length += 1) {
			const path = join(root, ...segments.slice(0, length));
			const state = await lstat(path).catch((error: NodeJS.ErrnoException) => {
				if (error.code === "ENOENT") return null;
				throw error;
			});
			if (!state) break;
			if (state.isSymbolicLink()) {
				throw new Error(
					`Refusing to traverse symbolic link in global-profile path: ${path}.`,
				);
			}
		}
	}
}

async function readOptionalFile(path: string): Promise<string | null> {
	try {
		return await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
		throw error;
	}
}

interface ConfigSource {
	path: string;
	config: Record<string, unknown>;
	tier: "global" | "project";
}

async function readConfigSources(
	globalRoot: string,
	repositoryRoot: string,
): Promise<ConfigSource[]> {
	const sources: Array<{ path: string; tier: ConfigSource["tier"] }> = [
		...globalConfigPaths(globalRoot).map((path) => ({
			path,
			tier: "global" as const,
		})),
		...configPaths(repositoryRoot).map((path) => ({
			path,
			tier: "project" as const,
		})),
		...configPaths(join(repositoryRoot, ".opencode")).map((path) => ({
			path,
			tier: "project" as const,
		})),
	];
	return (
		await Promise.all(
			sources.map(async ({ path, tier }) => {
				const config = await readConfig(path);
				return config === null ? null : { path, config, tier };
			}),
		)
	).filter((source): source is ConfigSource => source !== null);
}

function globalConfigPaths(root: string): string[] {
	return [join(root, "config.json"), ...configPaths(root)];
}

function configPaths(root: string): string[] {
	return [join(root, "opencode.json"), join(root, "opencode.jsonc")];
}

async function readConfig(
	path: string,
): Promise<Record<string, unknown> | null> {
	const content = await readOptionalFile(path);
	if (content === null) return null;
	const errors: ParseError[] = [];
	const value: unknown = parse(content, errors, { allowTrailingComma: true });
	if (errors.length > 0) {
		throw new Error(
			`Incompatible OpenCode configuration at ${path}: parse errors are not supported.`,
		);
	}
	if (!isPlainObject(value)) {
		throw new Error(
			`Incompatible OpenCode configuration at ${path}: expected a JSON object.`,
		);
	}
	return value;
}

function configurationOverridePaths(
	sources: readonly ConfigSource[],
): string[] {
	const globalConfig = mergeConfigSources(
		sources.filter(({ tier }) => tier === "global"),
		deepMerge,
	);
	const projectConfig = mergeConfigSources(
		sources.filter(({ tier }) => tier === "project"),
		mergeConfigConcatInstructions,
	);
	return sharedConfigPaths(globalConfig, projectConfig);
}

function mergeConfigSources(
	sources: readonly ConfigSource[],
	merge: (
		earlier: Record<string, unknown>,
		later: Record<string, unknown>,
	) => Record<string, unknown>,
): Record<string, unknown> {
	return sources.reduce(
		(effective, { config }) => merge(effective, config),
		{},
	);
}

function sharedConfigPaths(
	earlierConfig: Record<string, unknown>,
	laterConfig: Record<string, unknown>,
	prefix = "",
): string[] {
	return Object.entries(laterConfig).flatMap(([key, laterValue]) => {
		if (!(key in earlierConfig)) return [];
		const path = prefix ? `${prefix}.${key}` : key;
		const earlierValue = earlierConfig[key];
		if (
			path === "instructions" &&
			Array.isArray(earlierValue) &&
			Array.isArray(laterValue)
		) {
			return [];
		}
		if (isPlainObject(earlierValue) && isPlainObject(laterValue)) {
			return sharedConfigPaths(earlierValue, laterValue, path);
		}
		return [path];
	});
}

function mergeConfigConcatInstructions(
	earlierConfig: Record<string, unknown>,
	laterConfig: Record<string, unknown>,
): Record<string, unknown> {
	const merged = deepMerge(earlierConfig, laterConfig);
	if (
		Array.isArray(earlierConfig.instructions) &&
		Array.isArray(laterConfig.instructions)
	) {
		merged.instructions = [
			...new Set([...earlierConfig.instructions, ...laterConfig.instructions]),
		];
	}
	return merged;
}

function deepMerge(
	earlierConfig: Record<string, unknown>,
	laterConfig: Record<string, unknown>,
): Record<string, unknown> {
	return Object.fromEntries(
		[
			...new Set([...Object.keys(earlierConfig), ...Object.keys(laterConfig)]),
		].map((key) => {
			const earlierValue = earlierConfig[key];
			const laterValue = laterConfig[key];
			return [
				key,
				isPlainObject(earlierValue) && isPlainObject(laterValue)
					? deepMerge(earlierValue, laterValue)
					: laterValue === undefined
						? earlierValue
						: laterValue,
			];
		}),
	);
}

async function sharedProfileArtifactPaths(
	globalRoot: string,
	projectRoot: string,
): Promise<string[]> {
	const artifacts = globalProfileArtifacts();
	const shared = await Promise.all(
		artifacts.map(async ({ path }) => {
			const aliases = artifactPathAliases(path);
			return (await hasArtifactAtAnyPath(globalRoot, aliases)) &&
				(await hasArtifactAtAnyPath(projectRoot, aliases))
				? path
				: null;
		}),
	);
	return shared.filter((path): path is string => path !== null);
}

function artifactPathAliases(path: string): string[] {
	const [directory, ...rest] = path.split("/");
	if (directory === "agent") return [path, join("agents", ...rest)];
	if (directory === "command") return [path, join("commands", ...rest)];
	return [path];
}

async function hasArtifactAtAnyPath(
	root: string,
	paths: readonly string[],
): Promise<boolean> {
	return (
		await Promise.all(paths.map((path) => readOptionalFile(join(root, path))))
	).some((content) => content !== null);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isCounter(value: unknown, maximum: number): value is number {
	return isNonNegativeInteger(value) && value <= maximum;
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === "string" && value.trim() !== "";
}

function isOneOf<T extends string>(
	value: unknown,
	options: readonly T[],
): value is T {
	return typeof value === "string" && options.includes(value as T);
}

async function pathExists(path: string): Promise<boolean> {
	try {
		await lstat(path);
		return true;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
		throw error;
	}
}

async function readRequiredFile(path: string): Promise<string> {
	const content = await readOptionalFile(path);
	if (content === null)
		throw new Error(
			`Refusing to remove missing global-profile artifact: ${path}.`,
		);
	return content;
}

function hash(content: string): string {
	return createHash("sha256").update(content).digest("hex");
}

function result(
	operation: "install" | "remove",
	configDir: string,
	artifacts: number,
): GlobalProfileResult {
	return {
		operation,
		configDir,
		artifacts,
		restartRequired: true,
		message: `Global Ghostbox profile ${operation === "install" ? "updated" : "removed"} (${artifacts} artifacts). Restart OpenCode to load the configuration change.`,
	};
}
