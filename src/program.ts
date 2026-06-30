import { intro, log, note, outro, spinner } from "@clack/prompts";
import { Command } from "commander";
import { type InitOptions, initCommand } from "./commands/init.js";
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
			"init targets: codegraph, backlog, tools, icculus, forbin, steward",
		)
		.option(
			"--force",
			"initialize the current directory even when it is not the Git repository root",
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

	return program;
}

export async function runCli(argv: string[]) {
	await createProgram().parseAsync(argv);
}
