import {
	chmod,
	mkdir,
	mkdtemp,
	readFile,
	rm,
	stat,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	prepareForbinDispatchCampaignConfigIsolation,
	runForbinDispatchCampaignLiveTrial,
} from "../src/commands/forbin-dispatch-campaign-runner.js";
import {
	FORBIN_DISPATCH_SCENARIOS,
	buildForbinDispatchCampaignManifest,
	initializeForbinDispatchCampaignStore,
} from "../src/commands/forbin-dispatch-campaign.js";
import { forbinProductionRunDigest } from "../src/commands/forbin-production-run-protocol.js";

const roots: string[] = [];

afterEach(async () => {
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

describe("Forbin dispatch campaign live runner preflight", () => {
	it("makes the isolated OpenCode config root read-only to prevent ambient dependency installation", async () => {
		const parent = await mkdtemp(join(tmpdir(), "ghostbox-runner-test-"));
		roots.push(parent);
		const configRoot = join(parent, "config");
		await mkdir(configRoot);
		const opencodeConfigRoot =
			await prepareForbinDispatchCampaignConfigIsolation(configRoot);
		const info = await stat(opencodeConfigRoot);
		expect(info.mode & 0o777).toBe(0o500);
	});

	it("refuses relative explicit paths before allocating runtime resources", async () => {
		await expect(
			runForbinDispatchCampaignLiveTrial({
				evidenceRoot: "relative",
				opencodeBin: "/bin/false",
				ghostboxEntry: "/bin/false",
				trialId: "trial-1",
			}),
		).rejects.toThrow("evidence root must be absolute");
	});

	it("refuses retention manifests because this task has no campaign-launch authority", async () => {
		const parent = await mkdtemp(join(tmpdir(), "ghostbox-runner-test-"));
		roots.push(parent);
		const evidenceRoot = join(parent, "evidence");
		const binary = join(parent, "opencode");
		const entry = join(parent, "gb.js");
		await writeFile(binary, "#!/bin/sh\nexit 0\n", "utf8");
		await chmod(binary, 0o700);
		await writeFile(entry, "", "utf8");
		const digest = await readFile(binary).then((bytes) =>
			import("node:crypto").then(({ createHash }) =>
				createHash("sha256").update(bytes).digest("hex"),
			),
		);
		const manifest = buildForbinDispatchCampaignManifest({
			campaignId: "retention-refused",
			evidenceClass: "retention",
			releases: [{ version: "1.18.16", binarySha256: digest }],
		});
		const initialized = await initializeForbinDispatchCampaignStore(
			evidenceRoot,
			manifest,
		);
		expect(initialized.valid).toBe(true);
		await expect(
			runForbinDispatchCampaignLiveTrial({
				evidenceRoot,
				opencodeBin: binary,
				ghostboxEntry: entry,
				trialId: manifest.trials[0]?.trialId as string,
			}),
		).rejects.toThrow("accepts only a separately identified smoke manifest");
	});

	it("refuses a smoke binary whose digest differs from its scheduled release", async () => {
		const parent = await mkdtemp(join(tmpdir(), "ghostbox-runner-test-"));
		roots.push(parent);
		const evidenceRoot = join(parent, "evidence");
		const binary = join(parent, "opencode");
		const entry = join(parent, "gb.js");
		await writeFile(
			binary,
			'#!/bin/sh\nif [ "$1" = "--version" ]; then echo 1.18.16; fi\n',
			"utf8",
		);
		await chmod(binary, 0o700);
		await writeFile(entry, "", "utf8");
		const quotas = Object.fromEntries(
			FORBIN_DISPATCH_SCENARIOS.map((scenario) => [scenario, 1]),
		);
		const manifest = buildForbinDispatchCampaignManifest({
			campaignId: "smoke-mismatch",
			evidenceClass: "smoke",
			releases: [
				{
					version: "1.18.16",
					binarySha256: forbinProductionRunDigest("different-binary"),
				},
			],
			quotas,
		});
		const initialized = await initializeForbinDispatchCampaignStore(
			evidenceRoot,
			manifest,
		);
		expect(initialized.valid).toBe(true);
		await expect(
			runForbinDispatchCampaignLiveTrial({
				evidenceRoot,
				opencodeBin: binary,
				ghostboxEntry: entry,
				trialId: manifest.trials[0]?.trialId as string,
			}),
		).rejects.toThrow("binary digest or reported version does not match");
	});
});
