import { describe, expect, it } from "vitest";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
	isSupportedOpencodeProductionVersion,
	matchesOpencodeProductionCompatibilityPolicy,
} from "../src/commands/opencode-production-compatibility.js";

describe("OpenCode production compatibility policy", () => {
	it("accepts only the owner-selected exact canonical release", () => {
		expect(isSupportedOpencodeProductionVersion("1.18.18")).toBe(true);
		for (const version of [
			"1.18.5",
			"1.18.17",
			"1.18.19",
			"1.19.0",
			"2.0.0",
			"v1.18.18",
			" 1.18.18",
			"1.18.18 ",
			"1.18",
			"1.18.18.0",
			"1.18.07",
			"1.18.18-beta.1",
			"1.18.18+build",
			"9007199254740992.18.18",
			"",
			null,
			undefined,
		])
			expect(isSupportedOpencodeProductionVersion(version)).toBe(false);
	});

	it("exposes one immutable exact policy identity without claiming SemVer compatibility", () => {
		expect(OPENCODE_PRODUCTION_COMPATIBILITY_POLICY).toEqual({
			version: 1,
			kind: "exact-opencode-release-contract",
			exactVersion: "1.18.18",
			canonicalVersionFormat: "major.minor.patch",
			semverCompatibilityAssumed: false,
			versionIdentitySufficient: false,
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
				exactVersion: "1.18.19",
			}),
		).toBe(false);
		expect(() => {
			(
				OPENCODE_PRODUCTION_COMPATIBILITY_POLICY as unknown as {
					exactVersion: string;
				}
			).exactVersion = "2.0.0";
		}).toThrow();
	});
});
