import { execFile as execFileCallback } from "node:child_process";
import {
	chmod,
	mkdir,
	mkdtemp,
	readFile,
	readdir,
	readlink,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";

const execFile = promisify(execFileCallback);
const tempDirs: string[] = [];

afterEach(async () => {
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
});

describe("local Ghostbox promotion", () => {
	it("migrates the mutable dist symlink to a stable paired snapshot", async () => {
		const fixture = await promotionFixture();
		await symlink(fixture.distPath, fixture.binPath);

		await runPromotion(fixture);

		const snapshotPath = join(fixture.root, ".local-bin", "gb");
		expect(await readlink(fixture.binPath)).toBe(snapshotPath);
		expect(await readFile(snapshotPath, "utf8")).toBe(fixture.cliContent);
		expect(await readFile(fixture.profileLog, "utf8")).toBe(
			`global-profile install --config-dir ${fixture.configDir}\n`,
		);
		expect(await readFile(fixture.buildLog, "utf8")).toBe("pnpm build\n");

		await writeFile(fixture.distPath, "new development build", "utf8");
		expect(await readFile(snapshotPath, "utf8")).toBe(fixture.cliContent);
	});

	it.each(["foreign symlink", "regular file"])(
		"refuses an existing %s before building or changing the profile",
		async (collision) => {
			const fixture = await promotionFixture();
			if (collision === "foreign symlink") {
				await symlink(join(fixture.root, "foreign-gb"), fixture.binPath);
			} else {
				await writeFile(fixture.binPath, "unmanaged", "utf8");
			}

			await expect(runPromotion(fixture)).rejects.toThrow();
			await expect(readFile(fixture.buildLog, "utf8")).rejects.toMatchObject({
				code: "ENOENT",
			});
			await expect(readFile(fixture.profileLog, "utf8")).rejects.toMatchObject({
				code: "ENOENT",
			});
		},
	);

	it("keeps the prior snapshot when profile installation fails", async () => {
		const fixture = await promotionFixture();
		const snapshotDir = join(fixture.root, ".local-bin");
		const snapshotPath = join(snapshotDir, "gb");
		await mkdir(snapshotDir);
		await writeFile(snapshotPath, "stable build", "utf8");
		await symlink(snapshotPath, fixture.binPath);

		await expect(
			runPromotion(fixture, { PROMOTION_FAIL_PROFILE: "1" }),
		).rejects.toThrow();

		expect(await readFile(snapshotPath, "utf8")).toBe("stable build");
		expect(await readlink(fixture.binPath)).toBe(snapshotPath);
		expect(await readdir(snapshotDir)).toEqual(["gb"]);
	});

	it.each(["abandon", "reconstruct"] as const)(
		"forwards the %s acknowledgement once with or without a configured profile directory",
		async (acknowledgement) => {
			for (const configured of [true, false]) {
				const fixture = await promotionFixture();
				await runPromotion(fixture, {
					GHOSTBOX_CONFIG_DIR: configured ? fixture.configDir : "",
					GHOSTBOX_RETIRE_LOOP_STATE: acknowledgement,
				});
				const expected = configured
					? `global-profile install --config-dir ${fixture.configDir} --retire-loop-state ${acknowledgement}\n`
					: `global-profile install --retire-loop-state ${acknowledgement}\n`;
				expect(await readFile(fixture.profileLog, "utf8")).toBe(expected);
			}
		},
	);

	it("rejects invalid acknowledgement before building or replacing a stable snapshot", async () => {
		const fixture = await promotionFixture();
		const snapshotDir = join(fixture.root, ".local-bin");
		const snapshotPath = join(snapshotDir, "gb");
		await mkdir(snapshotDir);
		await writeFile(snapshotPath, "stable build", "utf8");
		await symlink(snapshotPath, fixture.binPath);

		await expect(
			runPromotion(fixture, { GHOSTBOX_RETIRE_LOOP_STATE: "invalid" }),
		).rejects.toThrow(
			"GHOSTBOX_RETIRE_LOOP_STATE must be empty, abandon, or reconstruct",
		);

		expect(await readFile(snapshotPath, "utf8")).toBe("stable build");
		expect(await readlink(fixture.binPath)).toBe(snapshotPath);
		await expect(readFile(fixture.buildLog, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
		await expect(readFile(fixture.profileLog, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("keeps post-commit builds separate from promotion", async () => {
		const root = await mkdtemp(join(tmpdir(), "ghostbox-post-commit-"));
		tempDirs.push(root);
		const hookDir = join(root, ".githooks");
		const scriptsDir = join(root, "scripts");
		const toolsDir = join(root, "tools");
		await Promise.all([mkdir(hookDir), mkdir(scriptsDir), mkdir(toolsDir)]);
		await writeExecutable(
			join(hookDir, "post-commit"),
			await readFile(join(process.cwd(), ".githooks", "post-commit"), "utf8"),
		);
		const buildLog = join(root, "build.log");
		const promotionLog = join(root, "promotion.log");
		await writeExecutable(
			join(toolsDir, "git"),
			`#!/bin/sh\nprintf "%s\\n" "${root}"\n`,
		);
		await writeExecutable(
			join(toolsDir, "corepack"),
			'#!/bin/sh\nprintf "%s\\n" "$*" >> "$PROMOTION_BUILD_LOG"\n',
		);
		await writeExecutable(
			join(scriptsDir, "install-local-dev.sh"),
			'#!/bin/sh\nprintf called >> "$PROMOTION_CALL_LOG"\n',
		);

		await execFile("sh", [join(hookDir, "post-commit")], {
			env: {
				...process.env,
				PATH: `${toolsDir}:${process.env.PATH ?? ""}`,
				PROMOTION_BUILD_LOG: buildLog,
				PROMOTION_CALL_LOG: promotionLog,
			},
		});

		expect(await readFile(buildLog, "utf8")).toBe("pnpm build\n");
		await expect(readFile(promotionLog, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});
});

interface PromotionFixture {
	root: string;
	binDir: string;
	binPath: string;
	configDir: string;
	distPath: string;
	buildLog: string;
	profileLog: string;
	cliContent: string;
	env: NodeJS.ProcessEnv;
}

async function promotionFixture(): Promise<PromotionFixture> {
	const root = await mkdtemp(join(tmpdir(), "ghostbox-local-install-"));
	tempDirs.push(root);
	const binDir = join(root, "bin");
	const configDir = join(root, "config");
	const toolsDir = join(root, "tools");
	const scriptsDir = join(root, "scripts");
	const distDir = join(root, "dist");
	await Promise.all([
		mkdir(binDir),
		mkdir(configDir),
		mkdir(toolsDir),
		mkdir(scriptsDir),
		mkdir(distDir),
	]);

	const installScript = await readFile(
		join(process.cwd(), "scripts", "install-local-dev.sh"),
		"utf8",
	);
	await writeExecutable(
		join(scriptsDir, "install-local-dev.sh"),
		installScript,
	);

	const buildLog = join(root, "build.log");
	const profileLog = join(root, "profile.log");
	await writeExecutable(
		join(toolsDir, "corepack"),
		'#!/bin/sh\nprintf "%s\\n" "$*" >> "$PROMOTION_BUILD_LOG"\n',
	);
	await writeExecutable(join(toolsDir, "git"), "#!/bin/sh\nexit 0\n");

	const cliContent = `#!/bin/sh
printf "%s\\n" "$*" >> "$PROMOTION_PROFILE_LOG"
if [ "\${PROMOTION_FAIL_PROFILE:-}" = "1" ]; then exit 1; fi
`;
	const distPath = join(distDir, "main.js");
	await writeExecutable(distPath, cliContent);

	return {
		root,
		binDir,
		binPath: join(binDir, "gb"),
		configDir,
		distPath,
		buildLog,
		profileLog,
		cliContent,
		env: {
			...process.env,
			HOME: join(root, "home"),
			PATH: `${toolsDir}:${process.env.PATH ?? ""}`,
			GHOSTBOX_BIN_DIR: binDir,
			GHOSTBOX_CONFIG_DIR: configDir,
			PROMOTION_BUILD_LOG: buildLog,
			PROMOTION_PROFILE_LOG: profileLog,
		},
	};
}

async function runPromotion(
	fixture: PromotionFixture,
	env: NodeJS.ProcessEnv = {},
): Promise<void> {
	await execFile(
		"sh",
		[join(fixture.root, "scripts", "install-local-dev.sh")],
		{
			env: { ...fixture.env, ...env },
		},
	);
}

async function writeExecutable(path: string, content: string): Promise<void> {
	await writeFile(path, content, "utf8");
	await chmod(path, 0o755);
}
