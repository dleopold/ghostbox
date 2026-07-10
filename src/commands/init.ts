import { basename } from "node:path";
import { ensureAgentGuidance } from "../features/agents.js";
import { backlogFeature } from "../features/backlog.js";
import { codegraphFeature } from "../features/codegraph.js";
import { forbinFeature } from "../features/forbin.js";
import { frontendFeature } from "../features/frontend.js";
import { icculusFeature } from "../features/icculus.js";
import { applyModelPolicy } from "../features/model-policy.js";
import { scribeFeature } from "../features/scribe.js";
import { toolsFeature } from "../features/tools.js";
import { assertGitRoot } from "../lib/git.js";

export type InitTarget =
	| "codegraph"
	| "backlog"
	| "tools"
	| "frontend"
	| "icculus"
	| "forbin"
	| "scribe";

export interface InitOptions {
	force?: boolean;
	backlogAutoCommit?: boolean;
	updateModelPolicy?: boolean;
}

export type CommandRunner = (
	command: string,
	args: string[],
	options: { cwd: string; stdio?: "inherit" | "pipe" },
) => Promise<void>;

export interface InitFeature {
	target: InitTarget;
	command: string | null;
	description: string;
	run(
		cwd: string,
		runCommand: CommandRunner,
		options: InitOptions,
		context: InitFeatureContext,
	): Promise<void>;
}

export interface InitFeatureContext {
	commandExists(command: string): Promise<boolean>;
	ui: InitUi;
}

export interface InitUi {
	log: {
		info(message: string): void;
		success(message: string): void;
	};
	note(message: string, title?: string): void;
	outro(message: string): void;
	spinner(): {
		start(message?: string): void;
		stop(message?: string): void;
	};
}

export interface InitCommandDeps {
	targets: string[];
	options: InitOptions;
	cwd: string;
	commandExists(command: string): Promise<boolean>;
	runCommand: CommandRunner;
	getGitRoot(cwd: string): Promise<string | null>;
	ui: InitUi;
}

const DEFAULT_TARGETS: InitTarget[] = [
	"codegraph",
	"backlog",
	"tools",
	"frontend",
	"icculus",
	"forbin",
	"scribe",
];
const FEATURES: Record<InitTarget, InitFeature> = {
	codegraph: codegraphFeature,
	backlog: backlogFeature,
	tools: toolsFeature,
	frontend: frontendFeature,
	icculus: icculusFeature,
	forbin: forbinFeature,
	scribe: scribeFeature,
};

const VALID_TARGETS = Object.keys(FEATURES) as InitTarget[];

export function parseInitTargets(targets: string[]): InitTarget[] {
	if (targets.length === 0) {
		return DEFAULT_TARGETS;
	}

	const selected: InitTarget[] = [];
	for (const target of targets) {
		if (!isInitTarget(target)) {
			throw new Error(
				`Unknown init target: ${target}. Valid targets are: ${VALID_TARGETS.join(", ")}.`,
			);
		}
		if (!selected.includes(target)) {
			selected.push(target);
		}
	}
	return selected;
}

function isInitTarget(target: string): target is InitTarget {
	return VALID_TARGETS.includes(target as InitTarget);
}

export async function initCommand(deps: InitCommandDeps): Promise<void> {
	const selectedTargets = parseInitTargets(deps.targets);
	const features = selectedTargets.map((target) => FEATURES[target]);

	deps.ui.note(
		[`Target: ${deps.cwd}`, `Features: ${selectedTargets.join(", ")}`].join(
			"\n",
		),
		"Plan",
	);

	if (!deps.options.force) {
		const gitRoot = await deps.getGitRoot(deps.cwd);
		assertGitRoot(deps.cwd, gitRoot);
		deps.ui.log.success("Git repository root verified");
	} else {
		deps.ui.log.info(
			"Skipping Git repository root guard because --force was provided",
		);
	}

	await preflight(features, deps.commandExists);
	deps.ui.log.success("Required commands found");

	for (const feature of features) {
		const s = deps.ui.spinner();
		s.start(feature.description);
		await feature.run(deps.cwd, deps.runCommand, deps.options, {
			commandExists: deps.commandExists,
			ui: deps.ui,
		});
		s.stop(`${feature.target} initialized`);
	}
	await applyModelPolicy(
		deps.cwd,
		selectedTargets,
		deps.options.updateModelPolicy ?? false,
	);

	await ensureAgentGuidance(deps.cwd, selectedTargets);
	deps.ui.outro(
		`Initialized ${basename(deps.cwd)} with ${selectedTargets.join(" and ")}`,
	);
}

export async function preflight(
	features: InitFeature[],
	commandExists: (command: string) => Promise<boolean>,
): Promise<void> {
	const missing: string[] = [];
	for (const feature of features) {
		if (feature.command && !(await commandExists(feature.command))) {
			missing.push(feature.command);
		}
	}

	if (missing.length > 0) {
		throw new Error(formatMissingCommands(missing));
	}
}

function formatMissingCommands(commands: string[]): string {
	const summary = `Missing required command${commands.length === 1 ? "" : "s"}: ${commands.join(", ")}`;
	const hints = commands.map(missingCommandHint);
	return [summary, ...hints].join("\n");
}

function missingCommandHint(command: string): string {
	if (command === "backlog") {
		return "Install the Backlog.md CLI or rerun without the backlog target. If this repo already has .backlog/, it can still be read directly for context, but do not edit .backlog files by hand.";
	}
	return `Install ${command} or rerun without the target that requires it.`;
}
