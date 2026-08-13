import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import {
	FORBIN_DISPATCH_RETENTION_GITHUB_API_VERSION,
	sealForbinDispatchRetentionAcquisitionPlan,
	verifyForbinDispatchRetentionInventory,
} from "../src/commands/forbin-dispatch-retention.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "../src/commands/opencode-production-compatibility.js";

const values = new Map<string, string>();
const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs;
for (let index = 0; index < args.length; index += 2) {
	const flag = args[index];
	const value = args[index + 1];
	if (!flag?.startsWith("--") || !value || value.startsWith("--"))
		throw new Error("Every acquisition option requires one explicit value.");
	if (values.has(flag)) throw new Error(`Duplicate option: ${flag}`);
	values.set(flag, value);
}
const required = [
	"--metadata",
	"--archive",
	"--extraction-root",
	"--inventory-cutoff",
	"--verified-at",
	"--plan-output",
	"--inventory-output",
] as const;
for (const flag of required) {
	if (!values.has(flag)) throw new Error(`${flag} is required.`);
}
if ([...values.keys()].some((flag) => !required.includes(flag as never)))
	throw new Error("Unknown acquisition option.");
for (const flag of [
	"--metadata",
	"--archive",
	"--extraction-root",
	"--plan-output",
	"--inventory-output",
] as const) {
	if (!values.get(flag)?.startsWith("/"))
		throw new Error(`${flag} must be absolute.`);
}

const metadataPath = values.get("--metadata") as string;
const metadataBytes = await readFile(metadataPath);
const metadata = JSON.parse(metadataBytes.toString("utf8")) as unknown;
if (!record(metadata) || !Array.isArray(metadata.assets))
	throw new Error("Release metadata is malformed.");
const assets = metadata.assets.filter(
	(asset) => record(asset) && asset.name === "opencode-linux-x64.tar.gz",
);
if (assets.length !== 1 || !record(assets[0]))
	throw new Error("Release metadata must contain one exact Linux x64 asset.");
const asset = assets[0];
const upstreamDigest = String(asset.digest).match(
	/^sha256:([a-f0-9]{64})$/,
)?.[1];
if (!upstreamDigest) throw new Error("Release asset SHA-256 is unavailable.");
const releaseId = Number(metadata.id);
const assetId = Number(asset.id);
const assetSize = Number(asset.size);
if (
	!Number.isSafeInteger(releaseId) ||
	!Number.isSafeInteger(assetId) ||
	!Number.isSafeInteger(assetSize)
)
	throw new Error("Release or asset numeric identity is invalid.");

const plan = sealForbinDispatchRetentionAcquisitionPlan({
	version: 1,
	kind: "forbin-dispatch-retention-acquisition-plan",
	inventoryCutoff: values.get("--inventory-cutoff") as string,
	source: {
		repository: "anomalyco/opencode",
		releasesApiUrl: "https://api.github.com/repos/anomalyco/opencode/releases",
		githubApiVersion: FORBIN_DISPATCH_RETENTION_GITHUB_API_VERSION,
		metadataPath,
		metadataSha256: sha256(metadataBytes),
	},
	platform: { os: "linux", architecture: "x64", libc: "glibc" },
	compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	compatibilityPolicyDigest: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
	releases: [
		{
			version: "1.18.18",
			tag: String(metadata.tag_name),
			releaseId,
			immutable: metadata.immutable as true,
			draft: metadata.draft as false,
			prerelease: metadata.prerelease as false,
			publishedAt: String(metadata.published_at),
			targetCommitish: String(metadata.target_commitish),
			releaseApiUrl: String(metadata.url),
			asset: {
				id: assetId,
				name: "opencode-linux-x64.tar.gz",
				size: assetSize,
				browserDownloadUrl: String(asset.browser_download_url),
				upstreamSha256: upstreamDigest,
			},
		},
	],
});
const inventory = await verifyForbinDispatchRetentionInventory({
	plan,
	verifiedAt: values.get("--verified-at") as string,
	releases: [
		{
			version: "1.18.18",
			archivePath: values.get("--archive") as string,
			extractionRoot: values.get("--extraction-root") as string,
		},
	],
});
await writeFile(
	values.get("--plan-output") as string,
	`${JSON.stringify(plan, null, 2)}\n`,
	{ flag: "wx", mode: 0o600 },
);
await writeFile(
	values.get("--inventory-output") as string,
	`${JSON.stringify(inventory, null, 2)}\n`,
	{ flag: "wx", mode: 0o600 },
);
process.stdout.write(
	`${JSON.stringify({ version: 1, status: "verified", planDigest: plan.planDigest, inventoryDigest: inventory.inventoryDigest, metadataSha256: plan.source.metadataSha256, release: inventory.releases[0] })}\n`,
);

function sha256(value: Uint8Array) {
	return createHash("sha256").update(value).digest("hex");
}

function record(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
