import { access, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { commandExists } from "../src/lib/exec.js";

const temporaryDirectories: string[] = [];

afterEach(async () => {
	await Promise.all(
		temporaryDirectories
			.splice(0)
			.map((directory) => rm(directory, { recursive: true, force: true })),
	);
});

describe("commandExists", () => {
	it("detects existing and missing commands", async () => {
		await expect(commandExists(process.execPath)).resolves.toBe(true);
		await expect(
			commandExists("ghostbox-command-that-does-not-exist"),
		).resolves.toBe(false);
	});

	it.skipIf(process.platform === "win32")(
		"does not interpret command names as shell source",
		async () => {
			const directory = await mkdtemp(join(tmpdir(), "ghostbox-exec-test-"));
			temporaryDirectories.push(directory);
			const marker = join(directory, "injected");

			await expect(commandExists(`missing; touch "${marker}"`)).resolves.toBe(
				false,
			);
			await expect(access(marker)).rejects.toMatchObject({ code: "ENOENT" });
		},
	);
});
