import { intro, log, note, outro, spinner } from "@clack/prompts";
import { Command } from "commander";
import { type InitOptions, initCommand } from "./commands/init.js";
import { runModelTui } from "./commands/model-tui.js";
import {
	formatModelRows,
	listModelRows,
	setAgentModel,
	setDefaultModel,
	setSmallModel,
} from "./commands/model.js";
import { commandExists, runCommand } from "./lib/exec.js";
import { getGitRoot } from "./lib/git.js";

export function createProgram() {
	const program = new Command();

	program
		.name("gb")
		.description("Ghostbox project bootstrap CLI")
		.version("0.1.0")
		.showHelpAfterError()
		.showSuggestionAfterError();

	program
		.command("init")
		.description("initialize workflow helpers in the current repository")
		.argument(
			"[targets...]",
			"init targets: codegraph, backlog, tools, frontend, icculus, forbin, scribe",
		)
		.option(
			"--force",
			"initialize the current directory even when it is not the Git repository root",
		)
		.option(
			"--backlog-auto-commit",
			"opt in to Backlog.md autoCommit by running `backlog config set autoCommit true` after init; by default Ghostbox preserves the existing setting",
		)
		.action(async (targets: string[], options: InitOptions) => {
			intro("ghostbox init");
			try {
				await initCommand({
					targets,
					options,
					cwd: process.cwd(),
					commandExists,
					runCommand,
					getGitRoot,
					ui: { log, note, outro, spinner },
				});
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				log.error(message);
				process.exitCode = 1;
			}
		});

	const model = program
		.command("model")
		.description("inspect and change repository opencode model defaults")
		.action(async () => {
			try {
				await runModelTui(process.cwd());
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("list")
		.description("list configured opencode model defaults and agent models")
		.action(async () => {
			try {
				console.log(formatModelRows(await listModelRows(process.cwd())));
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("set")
		.description("set the model for a configured opencode agent")
		.argument("<agent>", "agent name")
		.argument("<provider/model>", "model reference such as openai/gpt-5.5")
		.action(async (agent: string, modelRef: string) => {
			try {
				const result = await setAgentModel(process.cwd(), agent, modelRef);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("set-default")
		.description("set the repository default opencode model")
		.argument("<provider/model>", "model reference such as openai/gpt-5.5")
		.action(async (modelRef: string) => {
			try {
				const result = await setDefaultModel(process.cwd(), modelRef);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("set-small")
		.description("set the repository small opencode model")
		.argument("<provider/model>", "model reference such as openai/gpt-5.5")
		.action(async (modelRef: string) => {
			try {
				const result = await setSmallModel(process.cwd(), modelRef);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	return program;
}

export async function runCli(argv: string[]) {
	await createProgram().parseAsync(argv);
}
