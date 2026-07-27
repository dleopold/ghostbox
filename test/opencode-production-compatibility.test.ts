import { describe, expect, it } from "vitest";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
	isSupportedOpencodeProductionVersion,
	matchesOpencodeProductionCompatibilityPolicy,
} from "../src/commands/opencode-production-compatibility.js";

describe("OpenCode production compatibility policy", () => {
	it("accepts only canonical releases in the owner-selected patch range", () => {
		for (const version of ["1.18.5", "1.18.6", "1.18.7", "1.18.999"])
			expect(isSupportedOpencodeProductionVersion(version)).toBe(true);
		for (const version of [
			"1.18.4",
			"1.19.0",
			"2.0.0",
			"v1.18.7",
			" 1.18.7",
			"1.18.7 ",
			"1.18",
			"1.18.7.0",
			"1.18.07",
			"1.18.7-beta.1",
			"1.18.7+build",
			"9007199254740992.18.7",
			"",
			null,
			undefined,
		])
			expect(isSupportedOpencodeProductionVersion(version)).toBe(false);
	});

	it("exposes one immutable exact policy identity without claiming SemVer compatibility", () => {
		expect(OPENCODE_PRODUCTION_COMPATIBILITY_POLICY).toEqual({
			version: 1,
			kind: "bounded-opencode-release-contract",
			minimumInclusive: "1.18.5",
			maximumExclusive: "1.19.0",
			canonicalVersionFormat: "major.minor.patch",
			semverCompatibilityAssumed: false,
			rangeMembershipSufficient: false,
		});
		expect(OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST).toMatch(
			/^[a-f0-9]{64}$/,
		);
		expect(
			matchesOpencodeProductionCompatibilityPolicy(
				OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
			),
		).toBe(true);
		expect(
			matchesOpencodeProductionCompatibilityPolicy({
				...OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
				maximumExclusive: "1.20.0",
			}),
		).toBe(false);
		expect(() => {
			(
				OPENCODE_PRODUCTION_COMPATIBILITY_POLICY as unknown as {
					maximumExclusive: string;
				}
			).maximumExclusive = "2.0.0";
		}).toThrow();
	});
});
