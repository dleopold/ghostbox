import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
	chmod,
	mkdir,
	mkdtemp,
	rm,
	stat,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import {
	FORBIN_DISPATCH_RETENTION_GITHUB_API_VERSION,
	buildForbinDispatchRetentionManifest,
	sealForbinDispatchRetentionAcquisitionPlan,
	validateForbinDispatchRetentionAcquisitionPlan,
	validateForbinDispatchRetentionAuthorization,
	verifyForbinDispatchRetentionInventory,
} from "../src/commands/forbin-dispatch-retention.js";
import { forbinProductionRunDigest } from "../src/commands/forbin-production-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "../src/commands/opencode-production-compatibility.js";

const roots: string[] = [];
const execute = promisify(execFile);
const fileDigest = (value: string) =>
	createHash("sha256").update(value).digest("hex");

afterEach(async () => {
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

async function retentionFixture() {
	const root = await mkdtemp(join(tmpdir(), "ghostbox-retention-test-"));
	roots.push(root);
	const archivePath = join(root, "opencode-linux-x64.tar.gz");
	const sourceRoot = join(root, "source");
	await mkdir(sourceRoot);
	const sourceBinaryPath = join(sourceRoot, "opencode");
	const extractionRoot = join(root, "extracted");
	const ghostboxEntry = join(root, "gb.js");
	await writeFile(sourceBinaryPath, "binary", "utf8");
	await chmod(sourceBinaryPath, 0o700);
	await execute("tar", [
		"-czf",
		archivePath,
		"--owner=0",
		"--group=0",
		"--mtime=UTC 2026-01-01",
		"-C",
		sourceRoot,
		"opencode",
	]);
	await writeFile(ghostboxEntry, "entry", "utf8");
	const metadataPath = join(root, "releases.json");
	const archiveSha256 = createHash("sha256")
		.update(
			await import("node:fs/promises").then(({ readFile }) =>
				readFile(archivePath),
			),
		)
		.digest("hex");
	const archiveSize = (await stat(archivePath)).size;
	const releaseMetadata = {
		id: 369579453,
		url: "https://api.github.com/repos/anomalyco/opencode/releases/369579453",
		tag_name: "v1.18.18",
		target_commitish: "dev",
		draft: false,
		prerelease: false,
		immutable: true,
		published_at: "2026-08-12T00:00:00.000Z",
		assets: [
			{
				id: 1,
				name: "opencode-linux-x64.tar.gz",
				size: archiveSize,
				browser_download_url:
					"https://github.com/anomalyco/opencode/releases/download/v1.18.18/opencode-linux-x64.tar.gz",
				digest: `sha256:${archiveSha256}`,
			},
		],
	};
	const metadataBytes = JSON.stringify(releaseMetadata);
	await writeFile(metadataPath, metadataBytes, "utf8");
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
			metadataSha256: fileDigest(metadataBytes),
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
					size: archiveSize,
					browserDownloadUrl:
						"https://github.com/anomalyco/opencode/releases/download/v1.18.18/opencode-linux-x64.tar.gz",
					upstreamSha256: archiveSha256,
				},
			},
		],
	});
	return { root, archivePath, extractionRoot, ghostboxEntry, plan };
}

describe("Forbin dispatch retention boundary", () => {
	it("seals exact official release metadata and rejects stale policy or digest evidence", async () => {
		const { plan } = await retentionFixture();
		expect(validateForbinDispatchRetentionAcquisitionPlan(plan)).toEqual([]);
		expect(plan.source.githubApiVersion).toBe(
			FORBIN_DISPATCH_RETENTION_GITHUB_API_VERSION,
		);
		expect(
			validateForbinDispatchRetentionAcquisitionPlan({
				...plan,
				compatibilityPolicyDigest: forbinProductionRunDigest("stale"),
			}),
		).toContain("Compatibility policy identity is stale or mismatched.");
		for (const changed of [
			{
				...plan,
				source: {
					...plan.source,
					releasesApiUrl: "https://example.com/releases",
				},
			},
			{
				...plan,
				source: { ...plan.source, githubApiVersion: "wrong" },
			},
			{
				...plan,
				releases: [
					{
						...plan.releases[0],
						releaseApiUrl: "https://example.com/release",
					},
				],
			},
			{
				...plan,
				releases: [
					{
						...plan.releases[0],
						asset: {
							...plan.releases[0]?.asset,
							browserDownloadUrl: "https://example.com/opencode.tar.gz",
						},
					},
				],
			},
		]) {
			expect(
				validateForbinDispatchRetentionAcquisitionPlan(changed),
			).not.toEqual([]);
		}
	});

	it("rejects metadata drift and duplicate verified coordinates", async () => {
		const { plan, archivePath, extractionRoot } = await retentionFixture();
		await writeFile(plan.source.metadataPath, "{}", "utf8");
		await expect(
			verifyForbinDispatchRetentionInventory({
				plan,
				verifiedAt: "2026-08-12T01:00:00.000Z",
				releases: [{ version: "1.18.18", archivePath, extractionRoot }],
			}),
		).rejects.toThrow("metadata SHA-256");
		const fresh = await retentionFixture();
		await expect(
			verifyForbinDispatchRetentionInventory({
				plan: fresh.plan,
				verifiedAt: "2026-08-12T01:00:00.000Z",
				releases: [
					{
						version: "1.18.18",
						archivePath: fresh.archivePath,
						extractionRoot: fresh.extractionRoot,
					},
					{
						version: "1.18.18",
						archivePath: fresh.archivePath,
						extractionRoot: `${fresh.extractionRoot}-duplicate`,
					},
				],
			}),
		).rejects.toThrow("exactly once");
	});

	it("rejects symlinked extraction parents and non-regular archive entries", async () => {
		const first = await retentionFixture();
		const realParent = join(first.root, "real-parent");
		const linkedParent = join(first.root, "linked-parent");
		await mkdir(realParent, { mode: 0o700 });
		await symlink(realParent, linkedParent);
		await expect(
			verifyForbinDispatchRetentionInventory({
				plan: first.plan,
				verifiedAt: "2026-08-12T01:00:00.000Z",
				releases: [
					{
						version: "1.18.18",
						archivePath: first.archivePath,
						extractionRoot: join(linkedParent, "extracted"),
					},
				],
			}),
		).rejects.toThrow("Extraction parent");

		const second = await retentionFixture();
		const sourcePath = join(second.root, "source", "opencode");
		await rm(sourcePath);
		await symlink("target", sourcePath);
		await execute("tar", [
			"-czf",
			second.archivePath,
			"--owner=0",
			"--group=0",
			"--mtime=UTC 2026-01-01",
			"-C",
			join(second.root, "source"),
			"opencode",
		]);
		const bytes = await import("node:fs/promises").then(({ readFile }) =>
			readFile(second.archivePath),
		);
		const digest = createHash("sha256").update(bytes).digest("hex");
		const size = bytes.byteLength;
		const release = second.plan.releases[0];
		if (!release) throw new Error("release fixture missing");
		const metadata = {
			id: release.releaseId,
			url: release.releaseApiUrl,
			tag_name: release.tag,
			target_commitish: release.targetCommitish,
			draft: false,
			prerelease: false,
			immutable: true,
			published_at: release.publishedAt,
			assets: [
				{
					id: release.asset.id,
					name: release.asset.name,
					size,
					browser_download_url: release.asset.browserDownloadUrl,
					digest: `sha256:${digest}`,
				},
			],
		};
		const metadataBytes = JSON.stringify(metadata);
		await writeFile(second.plan.source.metadataPath, metadataBytes, "utf8");
		const { planDigest: _, ...planBody } = second.plan;
		const plan = sealForbinDispatchRetentionAcquisitionPlan({
			...planBody,
			source: {
				...second.plan.source,
				metadataSha256: fileDigest(metadataBytes),
			},
			releases: [
				{
					...release,
					asset: { ...release.asset, size, upstreamSha256: digest },
				},
			],
		});
		await expect(
			verifyForbinDispatchRetentionInventory({
				plan,
				verifiedAt: "2026-08-12T01:00:00.000Z",
				releases: [
					{
						version: "1.18.18",
						archivePath: second.archivePath,
						extractionRoot: second.extractionRoot,
					},
				],
			}),
		).rejects.toThrow("regular file");
	});

	it("extracts the verified archive snapshot even if the source path changes afterward", async () => {
		const fixture = await retentionFixture();
		const inventory = await verifyForbinDispatchRetentionInventory({
			plan: fixture.plan,
			verifiedAt: "2026-08-12T01:00:00.000Z",
			releases: [
				{
					version: "1.18.18",
					archivePath: fixture.archivePath,
					extractionRoot: fixture.extractionRoot,
				},
			],
			afterArchiveSnapshot: async (archivePath) => {
				await writeFile(
					archivePath,
					"replaced-after-verified-snapshot",
					"utf8",
				);
			},
		});
		expect(inventory.releases[0]?.binarySha256).toBe(fileDigest("binary"));
	});

	it("binds verified archive and binary bytes into the fixed retention manifest", async () => {
		const { plan, archivePath, extractionRoot } = await retentionFixture();
		const inventory = await verifyForbinDispatchRetentionInventory({
			plan,
			verifiedAt: "2026-08-12T01:00:00.000Z",
			releases: [{ version: "1.18.18", archivePath, extractionRoot }],
		});
		const manifest = buildForbinDispatchRetentionManifest({
			campaignId: "retention-2026-08-12",
			inventory,
		});
		expect(manifest.retentionProvenance).toEqual({
			planDigest: plan.planDigest,
			inventoryDigest: inventory.inventoryDigest,
		});
		expect(manifest).toMatchObject({
			evidenceClass: "retention",
			releases: [
				{
					version: "1.18.18",
					binarySha256: fileDigest("binary"),
				},
			],
			quotas: { normal: 100, "delayed-response": 30 },
		});
		expect(manifest.trials).toHaveLength(250);
	});

	it("requires live approval to bind exact plan, inventory, manifest, entry, and evidence root", async () => {
		const { root, plan, archivePath, extractionRoot, ghostboxEntry } =
			await retentionFixture();
		const inventory = await verifyForbinDispatchRetentionInventory({
			plan,
			verifiedAt: "2026-08-12T01:00:00.000Z",
			releases: [{ version: "1.18.18", archivePath, extractionRoot }],
		});
		const manifest = buildForbinDispatchRetentionManifest({
			campaignId: "retention-1",
			inventory,
		});
		const evidenceRoot = join(root, "evidence");
		const authorization = {
			version: 1 as const,
			kind: "forbin-dispatch-retention-live-authorization" as const,
			currentUserInstruction: "Approve exact disposable live campaign",
			approvedAt: "2026-08-12T02:00:00.000Z",
			planDigest: plan.planDigest,
			inventoryDigest: inventory.inventoryDigest,
			manifestDigest: manifest.manifestDigest,
			ghostboxEntrySha256: fileDigest("entry"),
			evidenceRoot,
		};
		const initialized = await import(
			"../src/commands/forbin-dispatch-campaign.js"
		).then(({ initializeForbinDispatchCampaignStore }) =>
			initializeForbinDispatchCampaignStore(evidenceRoot, manifest, {
				plan,
				inventory,
				authorization,
			}),
		);
		expect(initialized.valid).toBe(true);
		expect(
			await validateForbinDispatchRetentionAuthorization({
				authorization,
				plan,
				inventory,
				manifest,
				ghostboxEntry,
				evidenceRoot,
			}),
		).toEqual([]);
		expect(
			await validateForbinDispatchRetentionAuthorization({
				authorization: {
					...authorization,
					evidenceRoot: `${evidenceRoot}-other`,
				},
				plan,
				inventory,
				manifest,
				ghostboxEntry,
				evidenceRoot,
			}),
		).toContain(
			"Live authorization does not bind the exact current execution inputs.",
		);
	});
});
