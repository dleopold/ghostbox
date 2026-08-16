import { stat } from "node:fs/promises";
import { basename } from "node:path";
import { join } from "node:path";
import type { InitFeature, InitOptions } from "../commands/init.js";

export function backlogInitArgs(
	cwd: string,
	options: {
		includeBacklogDir?: boolean;
		includeConfigLocation?: boolean;
	} = {},
): string[] {
	const args = [
		"init",
		basename(cwd),
		"--defaults",
		"--integration-mode",
		"cli",
		"--agent-instructions",
		"none",
	];
	if (options.includeBacklogDir !== false) {
		args.splice(7, 0, "--backlog-dir", ".backlog");
	}
	if (options.includeConfigLocation !== false) {
		args.push("--config-location", "folder");
	}
	return args;
}

export function backlogAutoCommitArgs(enabled = true): string[] {
	return ["config", "set", "autoCommit", String(enabled)];
}

export const backlogFeature: InitFeature = {
	target: "backlog",
	command: "backlog",
	description: "Running backlog init",
	async run(cwd, runCommand, options: InitOptions) {
		const isExistingProject = await backlogDirExists(cwd);
		await runCommand(
			"backlog",
			backlogInitArgs(cwd, {
				includeBacklogDir: !isExistingProject,
				includeConfigLocation: !isExistingProject,
			}),
			{
				cwd,
				stdio: "inherit",
			},
		);
		if (!isExistingProject) {
			await runCommand(
				"backlog",
				backlogAutoCommitArgs(options.backlogAutoCommit !== false),
				{
					cwd,
					stdio: "inherit",
				},
			);
		}
	},
};

async function backlogDirExists(cwd: string): Promise<boolean> {
	try {
		return (await stat(join(cwd, ".backlog"))).isDirectory();
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return false;
		}
		throw error;
	}
}
