import { basename } from "node:path";
import type { InitFeature } from "../commands/init.js";

export function backlogInitArgs(cwd: string): string[] {
	return [
		"init",
		basename(cwd),
		"--defaults",
		"--integration-mode",
		"cli",
		"--agent-instructions",
		"agents",
		"--backlog-dir",
		".backlog",
		"--config-location",
		"folder",
	];
}

export const backlogFeature: InitFeature = {
	target: "backlog",
	command: "backlog",
	description: "Running backlog init",
	async run(cwd, runCommand) {
		await runCommand("backlog", backlogInitArgs(cwd), {
			cwd,
			stdio: "inherit",
		});
	},
};
