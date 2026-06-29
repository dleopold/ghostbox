import { spawn } from "node:child_process";
import { resolve } from "node:path";

export async function getGitRoot(cwd: string): Promise<string | null> {
	return new Promise((resolveRoot) => {
		const child = spawn("git", ["rev-parse", "--show-toplevel"], {
			cwd,
			stdio: ["ignore", "pipe", "ignore"],
		});
		let output = "";
		child.stdout.on("data", (chunk) => {
			output += String(chunk);
		});
		child.on("error", () => resolveRoot(null));
		child.on("close", (code) => {
			resolveRoot(code === 0 ? output.trim() : null);
		});
	});
}

export function assertGitRoot(cwd: string, gitRoot: string | null): void {
	if (!gitRoot) {
		throw new Error(
			[
				"ghostbox init expects to run from the Git repository root.",
				"",
				`Current directory: ${cwd}`,
				"No Git repository was found.",
				"",
				"Run from the repository root, or pass --force to initialize this directory anyway.",
			].join("\n"),
		);
	}

	if (resolve(cwd) !== resolve(gitRoot)) {
		throw new Error(
			[
				"ghostbox init expects to run from the Git repository root.",
				"",
				`Current directory: ${cwd}`,
				`Git repository root: ${gitRoot}`,
				"",
				"Run from the repository root, or pass --force to initialize this directory anyway.",
			].join("\n"),
		);
	}
}
