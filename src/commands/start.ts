import { readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { type ParseError, parse } from "jsonc-parser";
import { isGhostboxContext7McpEntry } from "../lib/context7.js";
import {
	defaultGlobalProfileDir,
	inspectGlobalProfileCompatibility,
} from "./global-profile.js";

export const START_RESULT_VERSION = 1;
export const GHOSTBOX_CLI_VERSION = "0.1.0";

export type ReadinessStatus = "ready" | "action-required";

export interface StartResult {
	version: typeof START_RESULT_VERSION;
	status: ReadinessStatus;
	ready: boolean;
	cli: { status: "ready"; version: string };
	git: {
		status: "root" | "not-root" | "not-repository";
		root: string | null;
	};
	globalProfile: Awaited<ReturnType<typeof inspectGlobalProfileCompatibility>>;
	repository: {
		status: "ready" | "uninitialized" | "partial" | "malformed";
		backlog: {
			initialized: boolean;
			command: "available" | "unavailable";
		};
		context7: "ready" | "missing" | "malformed";
	};
	codegraph: {
		expected: boolean;
		status: "ready" | "uninitialized" | "unavailable";
	};
	actions: readonly string[];
}

export interface StartCommandDeps {
	cwd: string;
	getGitRoot(cwd: string): Promise<string | null>;
	commandExists(command: string): Promise<boolean>;
	configDir?: string;
}

export async function inspectStartReadiness(
	deps: StartCommandDeps,
): Promise<StartResult> {
	const cwd = resolve(deps.cwd);
	const gitRoot = await deps.getGitRoot(cwd);
	const gitStatus =
		gitRoot === null
			? "not-repository"
			: resolve(gitRoot) === cwd
				? "root"
				: "not-root";
	const profile = await inspectGlobalProfileCompatibility(
		deps.configDir ?? defaultGlobalProfileDir(),
	);
	const [
		backlogInitialized,
		backlogAvailable,
		codegraphExpected,
		repositoryConfiguration,
	] = await Promise.all([
		isDirectory(join(cwd, ".backlog")),
		deps.commandExists("backlog"),
		isDirectory(join(cwd, ".codegraph")),
		inspectRepositoryConfiguration(cwd),
	]);
	const context7 = profile.context7;
	const repositoryStatus = enrollmentStatus(
		backlogInitialized,
		repositoryConfiguration,
	);
	const codegraphAvailable = codegraphExpected
		? await deps.commandExists("codegraph")
		: false;
	const codegraphStatus = codegraphExpected
		? codegraphAvailable
			? "ready"
			: "unavailable"
		: "uninitialized";
	const actions = readinessActions({
		gitStatus,
		profileStatus: profile.status,
		repositoryStatus,
		backlogInitialized,
		backlogAvailable,
		codegraphStatus,
	});
	const ready = actions.length === 0;

	return Object.freeze({
		version: START_RESULT_VERSION,
		status: ready ? "ready" : "action-required",
		ready,
		cli: Object.freeze({ status: "ready", version: GHOSTBOX_CLI_VERSION }),
		git: Object.freeze({ status: gitStatus, root: gitRoot }),
		globalProfile: profile,
		repository: Object.freeze({
			status: repositoryStatus,
			backlog: Object.freeze({
				initialized: backlogInitialized,
				command: backlogAvailable ? "available" : "unavailable",
			}),
			context7,
		}),
		codegraph: Object.freeze({
			expected: codegraphExpected,
			status: codegraphStatus,
		}),
		actions: Object.freeze(actions),
	});
}

export function formatStartResult(
	result: StartResult,
	options: { verbose?: boolean; agent?: boolean } = {},
): string {
	if (options.agent && result.ready) return "";
	if (!options.verbose) {
		return result.ready
			? "Ghostbox ready."
			: result.actions.slice(0, 3).join("\n");
	}
	return [
		`Ghostbox ${result.cli.version}: ${result.status}.`,
		`Git: ${result.git.status}${result.git.root ? ` (${result.git.root})` : ""}.`,
		`Global profile: ${result.globalProfile.status} (${result.globalProfile.detail}).`,
		`Repository: ${result.repository.status}; Backlog ${result.repository.backlog.initialized ? "initialized" : "not initialized"}/${result.repository.backlog.command}; global Context7 ${result.repository.context7}.`,
		`CodeGraph: ${result.codegraph.status}${result.codegraph.expected ? " (initialized expectation)" : " (optional)"}.`,
		...(result.actions.length > 0 ? [`Next: ${result.actions.join(" ")}`] : []),
	].join("\n");
}

function enrollmentStatus(
	backlogInitialized: boolean,
	repositoryConfiguration: RepositoryConfigurationStatus,
): StartResult["repository"]["status"] {
	if (repositoryConfiguration.status === "malformed") return "malformed";
	if (repositoryConfiguration.hasRetiredContext7) return "partial";
	return backlogInitialized ? "ready" : "uninitialized";
}

function readinessActions(input: {
	gitStatus: StartResult["git"]["status"];
	profileStatus: StartResult["globalProfile"]["status"];
	repositoryStatus: StartResult["repository"]["status"];
	backlogInitialized: boolean;
	backlogAvailable: boolean;
	codegraphStatus: StartResult["codegraph"]["status"];
}): string[] {
	const actions: string[] = [];
	if (input.gitStatus === "not-repository") {
		actions.push("Not a Git repository; run Ghostbox from a repository root.");
	} else if (input.gitStatus === "not-root") {
		actions.push("Not at the Git root; change to the repository root.");
	}
	if (input.profileStatus !== "ready") {
		actions.push(
			input.profileStatus === "missing"
				? "Global profile missing; run `gb global-profile install` and restart OpenCode."
				: `Global profile ${input.profileStatus}; repair it with \`gb global-profile install\` before setup.`,
		);
	}
	if (input.repositoryStatus !== "ready") {
		actions.push(
			input.repositoryStatus === "uninitialized"
				? "Repository not enrolled; run `/gb-setup`."
				: input.repositoryStatus === "malformed"
					? "Repository OpenCode configuration is malformed; fix it before setup."
					: "Repository enrollment is partial; run `/gb-setup` to review missing targets.",
		);
	}
	if (input.backlogInitialized && !input.backlogAvailable) {
		actions.push(
			"Backlog is initialized but its CLI is unavailable; install Backlog.md CLI.",
		);
	}
	if (input.codegraphStatus === "unavailable") {
		actions.push(
			"CodeGraph index exists but its CLI is unavailable; install CodeGraph or remove the stale expectation.",
		);
	}
	return actions;
}

interface RepositoryConfigurationStatus {
	status: "valid" | "malformed";
	hasRetiredContext7: boolean;
}

async function inspectRepositoryConfiguration(
	cwd: string,
): Promise<RepositoryConfigurationStatus> {
	const path = join(cwd, ".opencode", "opencode.json");
	let content: string;
	try {
		content = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return { status: "valid", hasRetiredContext7: false };
		}
		throw error;
	}
	const errors: ParseError[] = [];
	const value: unknown = parse(content, errors, {
		allowTrailingComma: true,
		disallowComments: false,
	});
	if (errors.length > 0 || !isRecord(value)) {
		return { status: "malformed", hasRetiredContext7: false };
	}
	const context7 = isRecord(value.mcp) ? value.mcp.context7 : undefined;
	return {
		status: "valid",
		hasRetiredContext7: isGhostboxContext7McpEntry(context7),
	};
}

async function isDirectory(path: string): Promise<boolean> {
	try {
		return (await stat(path)).isDirectory();
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
		throw error;
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
