import { stat } from "node:fs/promises";
import type { InitFeature } from "../commands/init.js";

export const codegraphFeature: InitFeature = {
	target: "codegraph",
	command: null,
	description: "Initializing optional CodeGraph index",
	async run(cwd, runCommand, _options, context) {
		if (!(await context.commandExists("codegraph"))) {
			context.ui.log.info(
				"CodeGraph is optional and was not found on PATH; install it and rerun `gb init codegraph` to initialize code intelligence.",
			);
			return;
		}

		const command = (await hasCodegraphIndex(cwd)) ? "sync" : "init";
		await runCommand("codegraph", [command, "."], { cwd, stdio: "inherit" });
	},
};

async function hasCodegraphIndex(cwd: string): Promise<boolean> {
	try {
		return (await stat(`${cwd}/.codegraph`)).isDirectory();
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return false;
		}
		throw error;
	}
}
