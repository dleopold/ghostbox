import type { InitFeature } from "../commands/init.js";

export const codegraphFeature: InitFeature = {
	target: "codegraph",
	command: "codegraph",
	description: "Running codegraph init .",
	async run(cwd, runCommand) {
		await runCommand("codegraph", ["init", "."], { cwd, stdio: "inherit" });
	},
};
