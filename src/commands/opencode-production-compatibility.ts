import { forbinProductionRunDigest } from "./forbin-production-run-protocol.js";

export const OPENCODE_PRODUCTION_COMPATIBILITY_POLICY = Object.freeze({
	version: 1 as const,
	kind: "exact-opencode-release-contract" as const,
	exactVersion: "1.18.18" as const,
	canonicalVersionFormat: "major.minor.patch" as const,
	semverCompatibilityAssumed: false as const,
	versionIdentitySufficient: false as const,
});

export const OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST =
	forbinProductionRunDigest(OPENCODE_PRODUCTION_COMPATIBILITY_POLICY);

const CANONICAL_RELEASE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function isSupportedOpencodeProductionVersion(
	value: unknown,
): value is string {
	return (
		parseRelease(value) ===
		OPENCODE_PRODUCTION_COMPATIBILITY_POLICY.exactVersion
	);
}

export function matchesOpencodeProductionCompatibilityPolicy(
	value: unknown,
): value is typeof OPENCODE_PRODUCTION_COMPATIBILITY_POLICY {
	try {
		return (
			forbinProductionRunDigest(value) ===
			OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST
		);
	} catch {
		return false;
	}
}

function parseRelease(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const match = CANONICAL_RELEASE.exec(value);
	if (!match) return null;
	const release = match.slice(1).map(Number);
	if (
		release.length !== 3 ||
		release.some((component) => !Number.isSafeInteger(component))
	)
		return null;
	return value;
}
