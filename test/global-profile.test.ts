import {
	mkdir,
	mkdtemp,
	readFile,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	defaultGlobalProfileDir,
	installGlobalProfile,
	removeGlobalProfile,
} from "../src/commands/global-profile.js";
import { forbinAgentTemplate } from "../src/features/forbin.js";
import { createProgram } from "../src/program.js";

const tempDirs: string[] = [];

afterEach(async () => {
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
});

describe("global profile", () => {
	it("uses the XDG global configuration location when configured", () => {
		expect(
			defaultGlobalProfileDir("/home/ghostbox", "/tmp/opencode-config"),
		).toBe("/tmp/opencode-config/opencode");
	});

	it("falls back for empty XDG_CONFIG_HOME and rejects relative values", () => {
		expect(defaultGlobalProfileDir("/home/ghostbox")).toBe(
			"/home/ghostbox/.config/opencode",
		);
		expect(defaultGlobalProfileDir("/home/ghostbox", "")).toBe(
			"/home/ghostbox/.config/opencode",
		);
		expect(() => defaultGlobalProfileDir("/home/ghostbox", "config")).toThrow(
			"XDG_CONFIG_HOME must be an absolute path",
		);
	});

	it("documents the XDG configuration default in CLI help", () => {
		const globalProfile = createProgram().commands.find(
			(command) => command.name() === "global-profile",
		);
		const help = globalProfile?.commands[0]?.helpInformation();
		expect(help).toContain("$XDG_CONFIG_HOME/opencode");
		expect(help).toContain("~/.config/opencode when unset or empty");
	});

	it("installs complete managed artifacts idempotently without changing defaults", async () => {
		const configDir = await tempProfileDir();
		const first = await installGlobalProfile(configDir);
		const second = await installGlobalProfile(configDir);

		expect(first).toMatchObject({
			operation: "install",
			artifacts: 25,
			restartRequired: true,
		});
		expect(second.message).toContain("Restart OpenCode");
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).resolves.toBe(forbinAgentTemplate());
		await expect(
			readFile(join(configDir, "agent", "tela.md"), "utf8"),
		).resolves.toContain("mode: primary");
		await expect(
			readFile(join(configDir, "skills", "gb-forbin-loop", "SKILL.md"), "utf8"),
		).resolves.toContain("name: gb-forbin-loop");
		await expect(
			readFile(join(configDir, "opencode.json"), "utf8"),
		).rejects.toMatchObject({ code: "ENOENT" });
	});

	it("refuses unmanaged collisions and removes only recorded unchanged artifacts", async () => {
		const configDir = await tempProfileDir();
		await mkdir(join(configDir, "agent"));
		await writeFile(
			join(configDir, "agent", "forbin.md"),
			"user agent",
			"utf8",
		);
		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to overwrite unmanaged global-profile artifact",
		);

		await rm(join(configDir, "agent"), { recursive: true });
		await installGlobalProfile(configDir);
		await writeFile(join(configDir, "agent", "forbin.md"), "changed", "utf8");
		await expect(removeGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to remove changed or unmanaged global-profile artifact",
		);
	});

	it("refuses to overwrite changed recorded artifacts during an upgrade", async () => {
		const configDir = await tempProfileDir();
		const artifactPath = join(configDir, "agent", "forbin.md");
		await installGlobalProfile(configDir);
		const changedContent = `${forbinAgentTemplate()}\nuser change\n`;
		await writeFile(artifactPath, changedContent, "utf8");

		await expect(installGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to upgrade missing or changed global-profile artifact",
		);
		await expect(readFile(artifactPath, "utf8")).resolves.toBe(changedContent);
	});

	it("rejects duplicate manifest paths before removal and removes valid manifests", async () => {
		const configDir = await tempProfileDir();
		await installGlobalProfile(configDir);
		const manifestPath = join(configDir, ".ghostbox", "global-profile.json");
		const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
		const duplicateManifest = structuredClone(manifest);
		duplicateManifest.artifacts[1].path = duplicateManifest.artifacts[0].path;
		await writeFile(manifestPath, JSON.stringify(duplicateManifest), "utf8");

		await expect(removeGlobalProfile(configDir)).rejects.toThrow(
			"Refusing to use invalid global-profile ownership metadata",
		);
		await expect(
			readFile(join(configDir, "agent", "forbin.md"), "utf8"),
		).resolves.toBe(forbinAgentTemplate());

		await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
		await expect(removeGlobalProfile(configDir)).resolves.toMatchObject({
			operation: "remove",
			artifacts: 25,
		});
		await expect(readFile(manifestPath, "utf8")).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("refuses descendant symlinks before installation or removal", async () => {
		const installDir = await tempProfileDir();
		const installTarget = await tempProfileDir();
		await writeFile(join(installTarget, "forbin.md"), "outside", "utf8");
		await symlink(installTarget, join(installDir, "agent"));

		await expect(installGlobalProfile(installDir)).rejects.toThrow(
			"Refusing to traverse symbolic link",
		);
		await expect(
			readFile(join(installTarget, "forbin.md"), "utf8"),
		).resolves.toBe("outside");

		const removeDir = await tempProfileDir();
		const removeTarget = await tempProfileDir();
		await installGlobalProfile(removeDir);
		await writeFile(join(removeTarget, "forbin.md"), "outside", "utf8");
		await rm(join(removeDir, "agent"), { recursive: true });
		await symlink(removeTarget, join(removeDir, "agent"));

		await expect(removeGlobalProfile(removeDir)).rejects.toThrow(
			"Refusing to traverse symbolic link",
		);
		await expect(
			readFile(join(removeTarget, "forbin.md"), "utf8"),
		).resolves.toBe("outside");
	});
});

async function tempProfileDir(): Promise<string> {
	const root = await mkdtemp(join(tmpdir(), "ghostbox-global-profile-"));
	tempDirs.push(root);
	return root;
}
