import { forbinProductionRunDigest } from "./forbin-production-run-protocol.js";

export const OPENCODE_PRODUCTION_COMPATIBILITY_POLICY = Object.freeze({
	version: 1 as const,
	kind: "bounded-opencode-release-contract" as const,
	minimumInclusive: "1.18.5" as const,
	maximumExclusive: "1.19.0" as const,
	canonicalVersionFormat: "major.minor.patch" as const,
	semverCompatibilityAssumed: false as const,
	rangeMembershipSufficient: false as const,
});

export const OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST =
	forbinProductionRunDigest(OPENCODE_PRODUCTION_COMPATIBILITY_POLICY);

type Release = readonly [major: number, minor: number, patch: number];

const MINIMUM_RELEASE: Release = [1, 18, 5];
const MAXIMUM_RELEASE: Release = [1, 19, 0];
const CANONICAL_RELEASE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function isSupportedOpencodeProductionVersion(
	value: unknown,
): value is string {
	const release = parseRelease(value);
	return (
		release !== null &&
		compareRelease(release, MINIMUM_RELEASE) >= 0 &&
		compareRelease(release, MAXIMUM_RELEASE) < 0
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

function parseRelease(value: unknown): Release | null {
	if (typeof value !== "string") return null;
	const match = CANONICAL_RELEASE.exec(value);
	if (!match) return null;
	const release = match.slice(1).map(Number);
	if (
		release.length !== 3 ||
		release.some((component) => !Number.isSafeInteger(component))
	)
		return null;
	return release as unknown as Release;
}

function compareRelease(left: Release, right: Release): number {
	for (let index = 0; index < left.length; index += 1) {
		const difference = left[index] - right[index];
		if (difference !== 0) return difference;
	}
	return 0;
}
