import { spawn } from "node:child_process";

export async function commandExists(command: string): Promise<boolean> {
	const checker = process.platform === "win32" ? "where" : "/bin/sh";
	const args =
		process.platform === "win32"
			? [command]
			: ["-c", 'command -v "$1" >/dev/null 2>&1', "gb-command-exists", command];

	return new Promise((resolve) => {
		const child = spawn(checker, args, {
			shell: false,
			stdio: "ignore",
		});
		child.on("error", () => resolve(false));
		child.on("close", (code) => resolve(code === 0));
	});
}

export async function runCommand(
	command: string,
	args: string[],
	options: { cwd: string; stdio?: "inherit" | "pipe" },
): Promise<void> {
	await new Promise<void>((resolve, reject) => {
		const child = spawn(command, args, {
			cwd: options.cwd,
			stdio: options.stdio ?? "inherit",
			shell: false,
		});

		child.on("error", reject);
		child.on("close", (code) => {
			if (code === 0) {
				resolve();
				return;
			}
			reject(
				new Error(
					`${command} ${args.join(" ")} failed with exit code ${code ?? "unknown"}`,
				),
			);
		});
	});
}

export async function captureCommand(
	command: string,
	args: string[],
	options: { cwd: string },
): Promise<string> {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			cwd: options.cwd,
			stdio: ["ignore", "pipe", "pipe"],
			shell: false,
		});
		let output = "";
		child.stdout.on("data", (chunk) => {
			output += chunk;
		});
		// Compatibility commands consume their declared stdout contract only.
		// Drain stderr so diagnostics cannot alter that result or block the child.
		child.stderr.resume();
		child.on("error", reject);
		child.on("close", (code) => {
			if (code === 0) {
				resolve(output);
				return;
			}
			reject(
				new Error(
					`${command} ${args.join(" ")} failed with exit code ${code ?? "unknown"}`,
				),
			);
		});
	});
}
