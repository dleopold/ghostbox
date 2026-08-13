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
	runForbinDispatchRetentionLiveTrial,
} from "../src/commands/forbin-dispatch-campaign-runner.js";
import {
	FORBIN_DISPATCH_SCENARIOS,
	buildForbinDispatchCampaignManifest,
	evaluateForbinDispatchCampaign,
	initializeForbinDispatchCampaignStore,
	replayForbinDispatchCampaignStore,
} from "../src/commands/forbin-dispatch-campaign.js";
import {
	buildForbinDispatchRetentionManifest,
	sealForbinDispatchRetentionAcquisitionPlan,
} from "../src/commands/forbin-dispatch-retention.js";
import { forbinProductionRunDigest } from "../src/commands/forbin-production-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "../src/commands/opencode-production-compatibility.js";

const roots: string[] = [];

afterEach(async () => {
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

async function retentionRunnerFixture(binarySource: string) {
	const parent = await mkdtemp(join(tmpdir(), "ghostbox-runner-retention-"));
	roots.push(parent);
	const evidenceRoot = join(parent, "evidence");
	const binaryPath = join(parent, "opencode");
	const ghostboxEntry = join(parent, "gb.js");
	const metadataPath = join(parent, "release.json");
	const archivePath = join(parent, "opencode-linux-x64.tar.gz");
	await writeFile(binaryPath, binarySource, "utf8");
	await chmod(binaryPath, 0o700);
	await writeFile(ghostboxEntry, "entry", "utf8");
	await writeFile(metadataPath, "{}", "utf8");
	await writeFile(archivePath, "archive", "utf8");
	const binarySha256 = await readFile(binaryPath).then((bytes) =>
		import("node:crypto").then(({ createHash }) =>
			createHash("sha256").update(bytes).digest("hex"),
		),
	);
	const archiveSha256 = forbinProductionRunDigest("archive");
	const plan = sealForbinDispatchRetentionAcquisitionPlan({
		version: 1,
		kind: "forbin-dispatch-retention-acquisition-plan",
		inventoryCutoff: "2026-08-12T00:00:00.000Z",
		source: {
			repository: "anomalyco/opencode",
			releasesApiUrl:
				"https://api.github.com/repos/anomalyco/opencode/releases",
			githubApiVersion: "2022-11-28",
			metadataPath,
			metadataSha256: forbinProductionRunDigest("metadata"),
		},
		platform: { os: "linux", architecture: "x64", libc: "glibc" },
		compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
		compatibilityPolicyDigest: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
		releases: [
			{
				version: "1.18.18",
				tag: "v1.18.18",
				releaseId: 369579453,
				immutable: true,
				draft: false,
				prerelease: false,
				publishedAt: "2026-08-12T00:00:00.000Z",
				targetCommitish: "dev",
				releaseApiUrl:
					"https://api.github.com/repos/anomalyco/opencode/releases/369579453",
				asset: {
					id: 1,
					name: "opencode-linux-x64.tar.gz",
					size: 7,
					browserDownloadUrl:
						"https://github.com/anomalyco/opencode/releases/download/v1.18.18/opencode-linux-x64.tar.gz",
					upstreamSha256: archiveSha256,
				},
			},
		],
	});
	const approvedRelease = plan.releases[0];
	if (!approvedRelease) throw new Error("retention release fixture missing");
	const inventoryBody = {
		version: 1 as const,
		kind: "forbin-dispatch-retention-verified-inventory" as const,
		planDigest: plan.planDigest,
		verifiedAt: "2026-08-12T01:00:00.000Z",
		releases: [
			{
				...approvedRelease,
				archivePath,
				localArchiveSha256: archiveSha256,
				binaryPath,
				binarySha256,
			},
		],
	};
	const inventory = {
		...inventoryBody,
		inventoryDigest: forbinProductionRunDigest(inventoryBody),
	};
	const manifest = buildForbinDispatchRetentionManifest({
		campaignId: "retention-runner-ordering",
		inventory,
	});
	const entrySha256 = await readFile(ghostboxEntry).then((bytes) =>
		import("node:crypto").then(({ createHash }) =>
			createHash("sha256").update(bytes).digest("hex"),
		),
	);
	const authorization = {
		version: 1 as const,
		kind: "forbin-dispatch-retention-live-authorization" as const,
		currentUserInstruction: "Approve instrumented retention runner test",
		approvedAt: "2026-08-12T02:00:00.000Z",
		planDigest: plan.planDigest,
		inventoryDigest: inventory.inventoryDigest,
		manifestDigest: manifest.manifestDigest,
		ghostboxEntrySha256: entrySha256,
		evidenceRoot,
	};
	const initialized = await initializeForbinDispatchCampaignStore(
		evidenceRoot,
		manifest,
		{ plan, inventory, authorization },
	);
	if (!initialized.valid) throw new Error(JSON.stringify(initialized.issues));
	return {
		evidenceRoot,
		binaryPath,
		ghostboxEntry,
		plan,
		inventory,
		authorization,
		trialId: manifest.trials[0]?.trialId as string,
	};
}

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
		const archiveDigest = forbinProductionRunDigest("archive");
		const retentionRelease = {
			version: "1.18.18",
			tag: "v1.18.18",
			releaseId: 369579453,
			immutable: true as const,
			draft: false as const,
			prerelease: false as const,
			publishedAt: "2026-08-12T00:00:00.000Z",
			targetCommitish: "dev",
			releaseApiUrl:
				"https://api.github.com/repos/anomalyco/opencode/releases/369579453",
			asset: {
				id: 1,
				name: "opencode-linux-x64.tar.gz" as const,
				size: 100,
				browserDownloadUrl:
					"https://github.com/anomalyco/opencode/releases/download/v1.18.18/opencode-linux-x64.tar.gz",
				upstreamSha256: archiveDigest,
			},
		};
		const planBody = {
			kind: "forbin-dispatch-retention-acquisition-plan",
			version: 1,
			inventoryCutoff: "2026-08-12T00:00:00.000Z",
			source: {
				repository: "anomalyco/opencode",
				releasesApiUrl:
					"https://api.github.com/repos/anomalyco/opencode/releases",
				githubApiVersion: "2022-11-28",
				metadataPath: "/synthetic/release.json",
				metadataSha256: forbinProductionRunDigest("metadata"),
			},
			platform: { os: "linux", architecture: "x64", libc: "glibc" },
			compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
			compatibilityPolicyDigest:
				OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
			releases: [retentionRelease],
		};
		const planDigest = forbinProductionRunDigest(planBody);
		const inventoryBody = {
			kind: "forbin-dispatch-retention-verified-inventory",
			version: 1,
			planDigest,
			verifiedAt: "2026-08-12T01:00:00.000Z",
			releases: [
				{
					...retentionRelease,
					archivePath: "/synthetic/opencode.tar.gz",
					binarySha256: digest,
					localArchiveSha256: archiveDigest,
					binaryPath: binary,
				},
			],
		};
		const inventoryDigest = forbinProductionRunDigest(inventoryBody);
		const manifest = buildForbinDispatchCampaignManifest({
			campaignId: "retention-refused",
			evidenceClass: "retention",
			retentionProvenance: {
				planDigest,
				inventoryDigest,
			},
			releases: [{ version: "1.18.18", binarySha256: digest }],
		});
		const initialized = await initializeForbinDispatchCampaignStore(
			evidenceRoot,
			manifest,
			{
				plan: { ...planBody, planDigest },
				inventory: { ...inventoryBody, inventoryDigest },
				authorization: {
					version: 1,
					kind: "forbin-dispatch-retention-live-authorization",
					currentUserInstruction: "Approve test retention evidence",
					approvedAt: "2026-08-12T00:00:00.000Z",
					planDigest,
					inventoryDigest,
					manifestDigest: manifest.manifestDigest,
					ghostboxEntrySha256: forbinProductionRunDigest("entry"),
					evidenceRoot,
				},
			},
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

	it("keeps retention execution behind its exact approval-bound launcher", async () => {
		await expect(
			runForbinDispatchRetentionLiveTrial({
				evidenceRoot: "relative",
				opencodeBin: "/bin/false",
				ghostboxEntry: "/bin/false",
				trialId: "trial-1",
				plan: {} as never,
				inventory: {} as never,
				authorization: {} as never,
			}),
		).rejects.toThrow("evidence root must be absolute");
	});

	it("durably reserves before version execution and retires the failed coordinate", async () => {
		const fixture = await retentionRunnerFixture("#!/bin/sh\nexit 9\n");
		const stages: string[] = [];
		await expect(
			runForbinDispatchRetentionLiveTrial({
				...fixture,
				opencodeBin: fixture.binaryPath,
				executionObserver(stage) {
					stages.push(stage);
				},
			}),
		).rejects.toThrow();
		expect(stages).toEqual(["reservation-durable", "version-execution"]);
		const replay = await replayForbinDispatchCampaignStore(
			fixture.evidenceRoot,
		);
		if (!replay.valid) throw new Error(JSON.stringify(replay.issues));
		expect(evaluateForbinDispatchCampaign(replay.value)).toMatchObject({
			valid: false,
			status: "incomplete",
			recommendation: "retire",
			totals: { reserved: 1, completed: 0 },
		});
		await expect(
			runForbinDispatchRetentionLiveTrial({
				...fixture,
				opencodeBin: fixture.binaryPath,
			}),
		).rejects.toThrow("reserved exactly once");
	});

	it("cleans the private pinned snapshot when a version observer fails", async () => {
		const fixture = await retentionRunnerFixture(
			'#!/bin/sh\nif [ "$1" = "--version" ]; then echo 1.18.18; fi\n',
		);
		await expect(
			runForbinDispatchRetentionLiveTrial({
				...fixture,
				opencodeBin: fixture.binaryPath,
				executionObserver(stage) {
					if (stage === "version-execution")
						throw new Error("injected version observer failure");
				},
			}),
		).rejects.toThrow("injected version observer failure");
		const pinned = await import("node:fs/promises").then(({ readdir }) =>
			readdir(tmpdir()),
		);
		expect(
			pinned.filter((name) => name.startsWith("ghostbox-pinned-opencode-")),
		).toEqual([]);
	});

	it("executes the private verified snapshot when the source path is replaced", async () => {
		const fixture = await retentionRunnerFixture(
			'#!/bin/sh\nif [ "$1" = "--version" ]; then echo 1.18.18; fi\n',
		);
		const stages: string[] = [];
		await expect(
			runForbinDispatchRetentionLiveTrial({
				...fixture,
				opencodeBin: fixture.binaryPath,
				async executionObserver(stage) {
					stages.push(stage);
					if (stage === "version-execution") {
						await writeFile(
							fixture.binaryPath,
							'#!/bin/sh\nif [ "$1" = "--version" ]; then echo 1.18.18; fi\n# replaced\n',
							"utf8",
						);
						await chmod(fixture.binaryPath, 0o700);
					}
				},
			}),
		).rejects.toThrow();
		expect(stages).toEqual([
			"reservation-durable",
			"version-execution",
			"server-start",
		]);
		const replay = await replayForbinDispatchCampaignStore(
			fixture.evidenceRoot,
		);
		if (!replay.valid) throw new Error(JSON.stringify(replay.issues));
		expect(evaluateForbinDispatchCampaign(replay.value)).toMatchObject({
			recommendation: "retire",
			totals: { reserved: 1, completed: 0 },
		});
	});

	it("proves server and session I/O remain after durable reservation", async () => {
		const serverFixture = await retentionRunnerFixture(
			'#!/bin/sh\nif [ "$1" = "--version" ]; then echo 1.18.18; exit 0; fi\nexit 9\n',
		);
		const serverStages: string[] = [];
		await expect(
			runForbinDispatchRetentionLiveTrial({
				...serverFixture,
				opencodeBin: serverFixture.binaryPath,
				executionObserver(stage) {
					serverStages.push(stage);
				},
			}),
		).rejects.toThrow();
		expect(serverStages).toEqual([
			"reservation-durable",
			"version-execution",
			"server-start",
		]);

		const sessionFixture = await retentionRunnerFixture(
			`#!/usr/bin/env node
import http from "node:http";
if (process.argv[2] === "--version") {
	process.stdout.write("1.18.18\\n");
	process.exit(0);
}
const port = Number(process.argv[process.argv.indexOf("--port") + 1]);
const server = http.createServer((request, response) => {
	response.setHeader("content-type", "application/json");
	if (request.url.startsWith("/global/health")) response.end(JSON.stringify({ healthy: true, version: "1.18.18" }));
	else if (request.url.startsWith("/agent")) response.end(JSON.stringify([{ name: "gb-task-runner", mode: "subagent" }]));
	else response.end(JSON.stringify({ id: "session-parent" }));
});
server.listen(port, "127.0.0.1");
process.on("SIGTERM", () => server.close(() => process.exit(0)));
`,
		);
		const sessionStages: string[] = [];
		const replacementMarker = join(
			sessionFixture.evidenceRoot,
			"replacement-executed",
		);
		await expect(
			runForbinDispatchRetentionLiveTrial({
				...sessionFixture,
				opencodeBin: sessionFixture.binaryPath,
				async executionObserver(stage) {
					sessionStages.push(stage);
					if (stage === "server-start") {
						await writeFile(
							sessionFixture.binaryPath,
							`#!/bin/sh\ntouch ${replacementMarker}\nexit 9\n`,
							"utf8",
						);
						await chmod(sessionFixture.binaryPath, 0o700);
					}
					if (stage === "session-create")
						throw new Error("injected session setup failure");
				},
			}),
		).rejects.toThrow("injected session setup failure");
		expect(sessionStages[0]).toBe("reservation-durable");
		expect(sessionStages.at(-1)).toBe("session-create");
		await expect(stat(replacementMarker)).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("refuses a smoke binary whose digest differs from its scheduled release", async () => {
		const parent = await mkdtemp(join(tmpdir(), "ghostbox-runner-test-"));
		roots.push(parent);
		const evidenceRoot = join(parent, "evidence");
		const binary = join(parent, "opencode");
		const entry = join(parent, "gb.js");
		await writeFile(
			binary,
			'#!/bin/sh\nif [ "$1" = "--version" ]; then echo 1.18.18; fi\n',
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
					version: "1.18.18",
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
		).rejects.toThrow("binary digest does not match");
	});
});
