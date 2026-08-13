import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
	chmod,
	lstat,
	mkdir,
	readFile,
	realpath,
	rm,
	writeFile,
} from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { promisify } from "node:util";
import {
	type ForbinDispatchCampaignManifest,
	buildForbinDispatchCampaignManifest,
} from "./forbin-dispatch-campaign.js";
import { forbinProductionRunDigest } from "./forbin-production-run-protocol.js";
import {
	type OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
	isSupportedOpencodeProductionVersion,
} from "./opencode-production-compatibility.js";

export const FORBIN_DISPATCH_RETENTION_VERSION = 1;
export const FORBIN_DISPATCH_RETENTION_ASSET_NAME =
	"opencode-linux-x64.tar.gz" as const;
export const FORBIN_DISPATCH_RETENTION_GITHUB_API_VERSION =
	"2022-11-28" as const;
const OFFICIAL_RELEASES_API_URL =
	"https://api.github.com/repos/anomalyco/opencode/releases";

export interface ForbinDispatchRetentionAcquisitionRelease {
	version: string;
	tag: string;
	releaseId: number;
	immutable: true;
	draft: false;
	prerelease: false;
	publishedAt: string;
	targetCommitish: string;
	releaseApiUrl: string;
	asset: {
		id: number;
		name: typeof FORBIN_DISPATCH_RETENTION_ASSET_NAME;
		size: number;
		browserDownloadUrl: string;
		upstreamSha256: string;
	};
}

export interface ForbinDispatchRetentionAcquisitionPlan {
	version: typeof FORBIN_DISPATCH_RETENTION_VERSION;
	kind: "forbin-dispatch-retention-acquisition-plan";
	inventoryCutoff: string;
	source: {
		repository: "anomalyco/opencode";
		releasesApiUrl: typeof OFFICIAL_RELEASES_API_URL;
		githubApiVersion: typeof FORBIN_DISPATCH_RETENTION_GITHUB_API_VERSION;
		metadataPath: string;
		metadataSha256: string;
	};
	platform: {
		os: "linux";
		architecture: "x64";
		libc: "glibc";
	};
	compatibilityPolicy: typeof OPENCODE_PRODUCTION_COMPATIBILITY_POLICY;
	compatibilityPolicyDigest: string;
	releases: ForbinDispatchRetentionAcquisitionRelease[];
	planDigest: string;
}

export interface ForbinDispatchRetentionVerifiedRelease
	extends ForbinDispatchRetentionAcquisitionRelease {
	archivePath: string;
	localArchiveSha256: string;
	binaryPath: string;
	binarySha256: string;
}

export interface ForbinDispatchRetentionVerifiedInventory {
	version: typeof FORBIN_DISPATCH_RETENTION_VERSION;
	kind: "forbin-dispatch-retention-verified-inventory";
	planDigest: string;
	verifiedAt: string;
	releases: ForbinDispatchRetentionVerifiedRelease[];
	inventoryDigest: string;
}

export interface ForbinDispatchRetentionAuthorization {
	version: typeof FORBIN_DISPATCH_RETENTION_VERSION;
	kind: "forbin-dispatch-retention-live-authorization";
	currentUserInstruction: string;
	approvedAt: string;
	planDigest: string;
	inventoryDigest: string;
	manifestDigest: string;
	ghostboxEntrySha256: string;
	evidenceRoot: string;
}

const DIGEST = /^[a-f0-9]{64}$/;
const TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const execute = promisify(execFile);

export function sealForbinDispatchRetentionAcquisitionPlan(
	input: Omit<ForbinDispatchRetentionAcquisitionPlan, "planDigest">,
): ForbinDispatchRetentionAcquisitionPlan {
	const body = structuredClone(input);
	const plan = { ...body, planDigest: forbinProductionRunDigest(body) };
	const issues = validateForbinDispatchRetentionAcquisitionPlan(plan);
	if (issues.length > 0) throw new Error(issues.join("\n"));
	return plan;
}

export function validateForbinDispatchRetentionAcquisitionPlan(
	value: unknown,
): string[] {
	if (!record(value)) return ["Acquisition plan must be an object."];
	const issues: string[] = [];
	if (
		value.version !== FORBIN_DISPATCH_RETENTION_VERSION ||
		value.kind !== "forbin-dispatch-retention-acquisition-plan"
	)
		issues.push("Acquisition plan version or kind is unsupported.");
	if (!timestamp(value.inventoryCutoff))
		issues.push("Inventory cutoff must be an RFC3339 timestamp.");
	if (!record(value.source)) {
		issues.push("Acquisition source is missing.");
	} else if (
		value.source.repository !== "anomalyco/opencode" ||
		value.source.releasesApiUrl !== OFFICIAL_RELEASES_API_URL ||
		value.source.githubApiVersion !==
			FORBIN_DISPATCH_RETENTION_GITHUB_API_VERSION ||
		!isAbsolute(String(value.source.metadataPath)) ||
		!DIGEST.test(String(value.source.metadataSha256))
	) {
		issues.push("Acquisition source identity is invalid.");
	}
	if (
		!record(value.platform) ||
		value.platform.os !== "linux" ||
		value.platform.architecture !== "x64" ||
		value.platform.libc !== "glibc"
	)
		issues.push("Acquisition platform must be exact Linux x64 glibc.");
	if (
		forbinProductionRunDigest(value.compatibilityPolicy) !==
			OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST ||
		value.compatibilityPolicyDigest !==
			OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST
	)
		issues.push("Compatibility policy identity is stale or mismatched.");
	if (!Array.isArray(value.releases) || value.releases.length !== 1) {
		issues.push("Acquisition plan requires exact OpenCode 1.18.18 only.");
	} else {
		const versions = value.releases.flatMap((release, index) => {
			const parsed = acquisitionRelease(release);
			if (!parsed) {
				issues.push(`Release ${index + 1} metadata is invalid.`);
				return [];
			}
			return [parsed.version];
		});
		if (new Set(versions).size !== versions.length)
			issues.push("Acquisition release versions must be unique.");
		for (let index = 1; index < versions.length; index += 1) {
			if (
				compareVersion(
					versions[index - 1] as string,
					versions[index] as string,
				) >= 0
			)
				issues.push("Acquisition releases must be in strict ascending order.");
		}
	}
	if (!DIGEST.test(String(value.planDigest))) {
		issues.push("Acquisition plan digest is invalid.");
	} else {
		const { planDigest: _, ...body } = value;
		if (forbinProductionRunDigest(body) !== value.planDigest)
			issues.push("Acquisition plan digest does not match its exact body.");
	}
	return issues;
}

export async function verifyForbinDispatchRetentionInventory(input: {
	plan: ForbinDispatchRetentionAcquisitionPlan;
	verifiedAt: string;
	releases: Array<{
		version: string;
		archivePath: string;
		extractionRoot: string;
	}>;
	afterArchiveSnapshot?: (archivePath: string) => void | Promise<void>;
}): Promise<ForbinDispatchRetentionVerifiedInventory> {
	const planIssues = validateForbinDispatchRetentionAcquisitionPlan(input.plan);
	if (planIssues.length > 0) throw new Error(planIssues.join("\n"));
	if (!timestamp(input.verifiedAt))
		throw new Error("Verified timestamp is invalid.");
	const metadataBytes = await readFile(input.plan.source.metadataPath);
	if (sha256(metadataBytes) !== input.plan.source.metadataSha256)
		throw new Error(
			"Retained release metadata SHA-256 does not match the plan.",
		);
	const metadata = JSON.parse(metadataBytes.toString("utf8")) as unknown;
	if (!metadataMatchesRelease(metadata, input.plan.releases[0]))
		throw new Error(
			"Retained release metadata does not match the exact approved release and asset.",
		);
	const requested = new Map(
		input.releases.map((release) => [release.version, release]),
	);
	if (
		input.releases.length !== input.plan.releases.length ||
		requested.size !== input.plan.releases.length
	)
		throw new Error(
			"Verified paths must cover every approved release exactly once.",
		);
	const releases: ForbinDispatchRetentionVerifiedRelease[] = [];
	for (const approved of input.plan.releases) {
		const paths = requested.get(approved.version);
		if (
			!paths ||
			!isAbsolute(paths.archivePath) ||
			!isAbsolute(paths.extractionRoot)
		)
			throw new Error(
				`Verified paths for ${approved.version} are missing or relative.`,
			);
		const archivePath = await realpath(paths.archivePath);
		const archiveBytes = await readFile(archivePath);
		const localArchiveSha256 = sha256(archiveBytes);
		if (localArchiveSha256 !== approved.asset.upstreamSha256)
			throw new Error(
				`Archive SHA-256 for ${approved.version} does not match upstream metadata.`,
			);
		if (archiveBytes.byteLength !== approved.asset.size)
			throw new Error(
				`Archive size for ${approved.version} does not match upstream metadata.`,
			);
		await input.afterArchiveSnapshot?.(archivePath);
		const binaryPath = await extractVerifiedBinary({
			archiveBytes,
			extractionRoot: paths.extractionRoot,
		});
		const binarySha256 = await fileSha256(binaryPath);
		releases.push({
			...approved,
			archivePath,
			localArchiveSha256,
			binaryPath,
			binarySha256,
		});
	}
	const body = {
		version:
			FORBIN_DISPATCH_RETENTION_VERSION as typeof FORBIN_DISPATCH_RETENTION_VERSION,
		kind: "forbin-dispatch-retention-verified-inventory" as const,
		planDigest: input.plan.planDigest,
		verifiedAt: input.verifiedAt,
		releases,
	};
	return { ...body, inventoryDigest: forbinProductionRunDigest(body) };
}

export function buildForbinDispatchRetentionManifest(input: {
	campaignId: string;
	inventory: ForbinDispatchRetentionVerifiedInventory;
}): ForbinDispatchCampaignManifest {
	const issues = validateForbinDispatchRetentionVerifiedInventory(
		input.inventory,
	);
	if (issues.length > 0) throw new Error(issues.join("\n"));
	return buildForbinDispatchCampaignManifest({
		campaignId: input.campaignId,
		evidenceClass: "retention",
		retentionProvenance: {
			planDigest: input.inventory.planDigest,
			inventoryDigest: input.inventory.inventoryDigest,
		},
		releases: input.inventory.releases.map((release) => ({
			version: release.version,
			binarySha256: release.binarySha256,
		})),
	});
}

export function validateForbinDispatchRetentionVerifiedInventory(
	value: unknown,
): string[] {
	if (!record(value)) return ["Verified inventory must be an object."];
	const issues: string[] = [];
	if (
		value.version !== FORBIN_DISPATCH_RETENTION_VERSION ||
		value.kind !== "forbin-dispatch-retention-verified-inventory" ||
		!DIGEST.test(String(value.planDigest)) ||
		!timestamp(value.verifiedAt) ||
		!Array.isArray(value.releases) ||
		value.releases.length !== 1
	)
		issues.push("Verified inventory envelope is invalid.");
	if (
		Array.isArray(value.releases) &&
		value.releases.some((release) => invalidVerifiedRelease(release))
	)
		issues.push("Verified release identity or local digest is invalid.");
	if (!DIGEST.test(String(value.inventoryDigest))) {
		issues.push("Verified inventory digest is invalid.");
	} else {
		const { inventoryDigest: _, ...body } = value;
		if (forbinProductionRunDigest(body) !== value.inventoryDigest)
			issues.push("Verified inventory digest does not match its exact body.");
	}
	return issues;
}

export async function validateForbinDispatchRetentionAuthorization(input: {
	authorization: ForbinDispatchRetentionAuthorization;
	plan: ForbinDispatchRetentionAcquisitionPlan;
	inventory: ForbinDispatchRetentionVerifiedInventory;
	manifest: ForbinDispatchCampaignManifest;
	ghostboxEntry: string;
	evidenceRoot: string;
}): Promise<string[]> {
	const issues = [
		...validateForbinDispatchRetentionAcquisitionPlan(input.plan),
		...validateForbinDispatchRetentionVerifiedInventory(input.inventory),
	];
	const approval = input.authorization;
	if (
		approval.version !== FORBIN_DISPATCH_RETENTION_VERSION ||
		approval.kind !== "forbin-dispatch-retention-live-authorization" ||
		approval.currentUserInstruction.trim().length === 0 ||
		!timestamp(approval.approvedAt)
	)
		issues.push("Live authorization identity is invalid.");
	const ghostboxPath = await realpath(input.ghostboxEntry).catch(() => null);
	const ghostboxSha256 = ghostboxPath ? await fileSha256(ghostboxPath) : null;
	if (
		input.inventory.planDigest !== input.plan.planDigest ||
		approval.planDigest !== input.plan.planDigest ||
		approval.inventoryDigest !== input.inventory.inventoryDigest ||
		approval.manifestDigest !== input.manifest.manifestDigest ||
		approval.evidenceRoot !== input.evidenceRoot ||
		approval.ghostboxEntrySha256 !== ghostboxSha256
	)
		issues.push(
			"Live authorization does not bind the exact current execution inputs.",
		);
	if (!isAbsolute(input.evidenceRoot))
		issues.push("Evidence root must be absolute.");
	if (input.manifest.evidenceClass !== "retention")
		issues.push("Live retention authorization cannot launch a smoke manifest.");
	try {
		const expectedManifest = buildForbinDispatchRetentionManifest({
			campaignId: input.manifest.campaignId,
			inventory: input.inventory,
		});
		if (expectedManifest.manifestDigest !== input.manifest.manifestDigest)
			issues.push(
				"Live authorization manifest does not rebuild from the verified inventory.",
			);
	} catch {
		issues.push(
			"Live authorization manifest does not rebuild from the verified inventory.",
		);
	}
	return issues;
}

function acquisitionRelease(
	value: unknown,
): ForbinDispatchRetentionAcquisitionRelease | null {
	if (!record(value) || !record(value.asset)) return null;
	const version = String(value.version);
	return isSupportedOpencodeProductionVersion(version) &&
		value.tag === `v${version}` &&
		TAG.test(String(value.tag)) &&
		Number.isSafeInteger(value.releaseId) &&
		Number(value.releaseId) > 0 &&
		value.immutable === true &&
		value.draft === false &&
		value.prerelease === false &&
		timestamp(value.publishedAt) &&
		typeof value.targetCommitish === "string" &&
		value.targetCommitish.length > 0 &&
		value.releaseApiUrl ===
			`https://api.github.com/repos/anomalyco/opencode/releases/${String(value.releaseId)}` &&
		Number.isSafeInteger(value.asset.id) &&
		Number(value.asset.id) > 0 &&
		value.asset.name === FORBIN_DISPATCH_RETENTION_ASSET_NAME &&
		Number.isSafeInteger(value.asset.size) &&
		Number(value.asset.size) > 0 &&
		value.asset.browserDownloadUrl ===
			`https://github.com/anomalyco/opencode/releases/download/v${version}/${FORBIN_DISPATCH_RETENTION_ASSET_NAME}` &&
		DIGEST.test(String(value.asset.upstreamSha256))
		? (value as unknown as ForbinDispatchRetentionAcquisitionRelease)
		: null;
}

function invalidVerifiedRelease(value: unknown): boolean {
	const approved = acquisitionRelease(value);
	if (!approved || !record(value)) return true;
	return (
		!isAbsolute(String(value.archivePath)) ||
		!isAbsolute(String(value.binaryPath)) ||
		!DIGEST.test(String(value.localArchiveSha256)) ||
		!DIGEST.test(String(value.binarySha256)) ||
		value.localArchiveSha256 !== approved.asset.upstreamSha256
	);
}

function compareVersion(left: string, right: string): number {
	const a = left.split(".").map(Number);
	const b = right.split(".").map(Number);
	for (let index = 0; index < 3; index += 1) {
		const difference = (a[index] as number) - (b[index] as number);
		if (difference !== 0) return difference;
	}
	return 0;
}

function timestamp(value: unknown): value is string {
	return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function record(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function fileSha256(path: string): Promise<string> {
	return sha256(await readFile(path));
}

function sha256(value: Uint8Array): string {
	return createHash("sha256").update(value).digest("hex");
}

function metadataMatchesRelease(
	value: unknown,
	release: ForbinDispatchRetentionAcquisitionRelease | undefined,
): boolean {
	if (!release || !record(value) || !Array.isArray(value.assets)) return false;
	const assets = value.assets.filter(
		(asset) => record(asset) && asset.name === release.asset.name,
	);
	if (assets.length !== 1 || !record(assets[0])) return false;
	const asset = assets[0];
	return (
		value.id === release.releaseId &&
		value.url === release.releaseApiUrl &&
		value.tag_name === release.tag &&
		value.target_commitish === release.targetCommitish &&
		value.draft === release.draft &&
		value.prerelease === release.prerelease &&
		value.immutable === release.immutable &&
		value.published_at === release.publishedAt &&
		asset.id === release.asset.id &&
		asset.size === release.asset.size &&
		asset.browser_download_url === release.asset.browserDownloadUrl &&
		asset.digest === `sha256:${release.asset.upstreamSha256}`
	);
}

async function extractVerifiedBinary(input: {
	archiveBytes: Uint8Array;
	extractionRoot: string;
}): Promise<string> {
	if (!isAbsolute(input.extractionRoot))
		throw new Error("Extraction root must be absolute.");
	const lexicalRoot = resolve(input.extractionRoot);
	if (lexicalRoot !== input.extractionRoot)
		throw new Error("Extraction root must be a normalized absolute path.");
	const parentPath = dirname(lexicalRoot);
	const parentInfo = await lstat(parentPath);
	const parentRealpath = await realpath(parentPath);
	if (
		!parentInfo.isDirectory() ||
		parentInfo.isSymbolicLink() ||
		(parentInfo.mode & 0o077) !== 0 ||
		parentRealpath !== parentPath
	)
		throw new Error(
			"Extraction parent must be an existing real private directory path.",
		);
	const existingRoot = await lstat(lexicalRoot).catch((error) => {
		if (record(error) && error.code === "ENOENT") return null;
		throw error;
	});
	if (existingRoot) throw new Error("Extraction root must not already exist.");
	await mkdir(lexicalRoot, { mode: 0o700 });
	const extractionRealpath = await realpath(lexicalRoot);
	if (extractionRealpath !== lexicalRoot) {
		await rm(lexicalRoot, { recursive: true, force: true });
		throw new Error("Extraction root identity changed during creation.");
	}
	const snapshotPath = join(extractionRealpath, ".approved-archive.tar.gz");
	try {
		await writeFile(snapshotPath, input.archiveBytes, {
			flag: "wx",
			mode: 0o600,
		});
		const listing = await execute("tar", ["-tzf", snapshotPath], {
			maxBuffer: 1024 * 1024,
		});
		const entries = listing.stdout
			.split("\n")
			.map((entry) => entry.trim())
			.filter(Boolean);
		if (entries.length !== 1 || entries[0] !== "opencode")
			throw new Error(
				"Approved archive must contain exactly one top-level opencode binary.",
			);
		const verboseListing = await execute(
			"tar",
			["-tvzf", snapshotPath, "--numeric-owner"],
			{ maxBuffer: 1024 * 1024 },
		);
		const verboseEntries = verboseListing.stdout
			.split("\n")
			.map((entry) => entry.trim())
			.filter(Boolean);
		if (
			verboseEntries.length !== 1 ||
			!verboseEntries[0]?.startsWith("-") ||
			!verboseEntries[0]?.endsWith(" opencode")
		)
			throw new Error(
				"Approved archive opencode entry must be exactly one regular file.",
			);
		await execute(
			"tar",
			[
				"-xzf",
				snapshotPath,
				"--no-same-owner",
				"--no-same-permissions",
				"--keep-old-files",
				"-C",
				extractionRealpath,
				"opencode",
			],
			{ maxBuffer: 1024 * 1024 },
		);
		const candidatePath = join(extractionRealpath, "opencode");
		const candidateInfo = await lstat(candidatePath);
		if (!candidateInfo.isFile() || candidateInfo.isSymbolicLink())
			throw new Error("Extracted opencode entry must be a regular file.");
		const binaryPath = await realpath(candidatePath);
		if (binaryPath !== candidatePath)
			throw new Error(
				"Extracted opencode binary must remain inside the exact extraction root.",
			);
		await chmod(binaryPath, 0o700);
		await rm(snapshotPath, { force: true });
		return binaryPath;
	} catch (error) {
		await rm(extractionRealpath, { recursive: true, force: true });
		throw error;
	}
}
