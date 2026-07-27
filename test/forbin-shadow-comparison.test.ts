import { describe, expect, it } from "vitest";
import {
	FORBIN_SHADOW_COMPARISON_VERSION,
	FORBIN_SHADOW_DECISION_DOMAINS,
	type ForbinShadowApprovedDifference,
	type ForbinShadowComparisonInput,
	type ForbinShadowDecision,
	type ForbinShadowExecutableProposal,
	type ForbinShadowLegacyProposal,
	canonicalForbinShadowComparisonJson,
	evaluateForbinShadowComparison,
	forbinShadowComparisonDigest,
} from "../src/commands/forbin-shadow-comparison.js";

const observedAt = "2026-07-27T19:00:00Z";
const approvedAt = "2026-07-27T19:01:00Z";

describe("Forbin shadow comparison oracle", () => {
	it("classifies exact parity across the complete lifecycle vocabulary", () => {
		const input = comparisonInput();
		const result = evaluateForbinShadowComparison(input);

		expect(result).toMatchObject({
			valid: true,
			classification: "exact-parity",
			reasonCode: "comparison.exact-parity",
			comparedDomains: FORBIN_SHADOW_DECISION_DOMAINS,
			differences: [],
			approvalEvidenceDigest: null,
			authority: {
				authoritative: false,
				transitionSelected: false,
				ownershipAcquired: false,
				authorizationConsumed: false,
				workersDispatched: false,
				journalWrites: false,
				backlogWrites: false,
				gitWrites: false,
				cutoverAuthorized: false,
				fallbackAuthorized: false,
				rollbackAuthorized: false,
			},
		});
	});

	it("normalizes decision and subject order to byte-stable evidence", () => {
		const first = comparisonInput();
		const second = comparisonInput({ reverseDecisions: true });
		const firstResult = evaluateForbinShadowComparison(first);
		const secondResult = evaluateForbinShadowComparison(second);

		expect(firstResult).toEqual(secondResult);
		expect(canonicalForbinShadowComparisonJson(firstResult)).toBe(
			canonicalForbinShadowComparisonJson(secondResult),
		);
	});

	it("classifies legacy ambiguity before comparing decisions", () => {
		const result = evaluateForbinShadowComparison(
			comparisonInput({ legacyStatus: "ambiguous" }),
		);
		expect(result).toMatchObject({
			valid: true,
			classification: "legacy-ambiguity",
			reasonCode: "comparison.legacy-ambiguous",
		});
	});

	it.each([
		["refused", "comparison.executable-refused"],
		["unsupported", "comparison.executable-unsupported"],
	] as const)("classifies executable %s fail-closed", (status, reasonCode) => {
		const result = evaluateForbinShadowComparison(
			comparisonInput({ executableStatus: status }),
		);
		expect(result).toMatchObject({
			valid: true,
			classification: "executable-refusal",
			reasonCode,
		});
	});

	it("classifies unapproved proposal differences as unsafe divergence", () => {
		const result = evaluateForbinShadowComparison(
			comparisonInput({ executableDifference: true }),
		);
		expect(result).toMatchObject({
			valid: true,
			classification: "unsafe-divergence",
			reasonCode: "comparison.unsafe-divergence",
			differences: [{ domain: "splitting" }],
		});
	});

	it("accepts only an exact post-observation owner-approved difference", () => {
		const input = comparisonInput({
			executableDifference: true,
			approveDifference: true,
		});
		const result = evaluateForbinShadowComparison(input);
		expect(result).toMatchObject({
			valid: true,
			classification: "approved-intentional-difference",
			reasonCode: "comparison.approved-difference",
			differences: [{ domain: "splitting" }],
			approvalEvidenceDigest:
				input.compatibilityPolicy.approvedDifferences[0]
					?.approvalEvidenceDigest,
		});
	});

	it("rejects stale approval, proposal identity mismatch, and unknown fields", () => {
		const stale = comparisonInput({
			executableDifference: true,
			approveDifference: true,
			approvalTimestamp: "2026-07-27T18:59:00Z",
		});
		const mismatch = structuredClone(comparisonInput());
		mismatch.identity.observationDigest = digest("different-observation");
		const unknown = {
			...comparisonInput(),
			transitionAuthority: true,
		};

		expect(evaluateForbinShadowComparison(stale)).toMatchObject({
			valid: false,
			classification: null,
			issues: [{ code: "approval.stale" }],
		});
		expect(evaluateForbinShadowComparison(mismatch)).toMatchObject({
			valid: false,
			issues: [{ code: "identity.mismatch" }],
		});
		expect(evaluateForbinShadowComparison(unknown)).toMatchObject({
			valid: false,
			issues: [{ code: "field.unknown", path: "$" }],
		});
	});

	it("rejects malformed, unsupported, and non-canonical evidence", () => {
		expect(evaluateForbinShadowComparison(null)).toMatchObject({
			valid: false,
			issues: [{ code: "envelope.invalid" }],
		});
		const unsupported = structuredClone(comparisonInput()) as unknown as Record<
			string,
			unknown
		>;
		unsupported.version = 2;
		expect(evaluateForbinShadowComparison(unsupported)).toMatchObject({
			valid: false,
			issues: [{ code: "version.unsupported" }],
		});
		const changed = comparisonInput();
		changed.ownerRequest.requestedTaskIds.push("TASK-88.12.2");
		expect(evaluateForbinShadowComparison(changed)).toMatchObject({
			valid: false,
			issues: [{ code: "digest.mismatch" }],
		});
	});

	it("does not treat mismatched or partial approval evidence as policy", () => {
		const input = comparisonInput({
			executableDifference: true,
			approveDifference: true,
		});
		const approval = input.compatibilityPolicy.approvedDifferences[0];
		if (!approval) throw new Error("approval fixture");
		approval.domains = ["review"];
		resealApprovalAndPolicy(input);
		const result = evaluateForbinShadowComparison(input);

		expect(result).toMatchObject({
			valid: true,
			classification: "unsafe-divergence",
			approvalEvidenceDigest: null,
		});
	});
});

interface FixtureOptions {
	legacyStatus?: "proposal" | "ambiguous";
	executableStatus?: "proposal" | "refused" | "unsupported";
	executableDifference?: boolean;
	approveDifference?: boolean;
	approvalTimestamp?: string;
	reverseDecisions?: boolean;
}

function comparisonInput(
	options: FixtureOptions = {},
): ForbinShadowComparisonInput {
	const ownerRequestBody = {
		kind: "fresh" as const,
		runId: "run-shadow-parity",
		requestedTaskIds: ["TASK-88.12.1"],
		modes: {
			reviewMode: "auto" as const,
			splitMode: "bounded" as const,
			repairMode: "bounded" as const,
		},
	};
	const ownerRequest = {
		...ownerRequestBody,
		requestDigest: forbinShadowComparisonDigest(ownerRequestBody),
	};
	const observationBody = {
		observedAt,
		backlogDigest: digest("backlog"),
		gitDigest: digest("git"),
		runtimeDigest: digest("runtime"),
		compatibilityDigest: digest("compatibility"),
	};
	const observations = {
		...observationBody,
		observationDigest: forbinShadowComparisonDigest(observationBody),
	};
	const baseDecisions = FORBIN_SHADOW_DECISION_DOMAINS.map(
		(domain): ForbinShadowDecision => ({
			domain,
			action: `${domain}.continue`,
			subjects: ["TASK-88.12.1", "run-shadow-parity"],
			evidenceDigest: digest(`evidence:${domain}`),
		}),
	);
	const orderedDecisions = options.reverseDecisions
		? [...baseDecisions].reverse().map((decision) => ({
				...decision,
				subjects: [...decision.subjects].reverse(),
			}))
		: baseDecisions;
	const legacyStatus = options.legacyStatus ?? "proposal";
	const legacyBody = {
		source: "legacy-prompt" as const,
		status: legacyStatus,
		ownerRequestDigest: ownerRequest.requestDigest,
		observationDigest: observations.observationDigest,
		decisions: legacyStatus === "proposal" ? orderedDecisions : [],
		issues:
			legacyStatus === "ambiguous"
				? [proposalIssue("legacy.prompt-ambiguous")]
				: [],
	};
	const legacyProposal: ForbinShadowLegacyProposal = {
		...legacyBody,
		proposalDigest: forbinShadowComparisonDigest({
			...legacyBody,
			decisions: normalizeFixtureDecisions(legacyBody.decisions),
		}),
	};
	const executableStatus = options.executableStatus ?? "proposal";
	const executableDecisions = orderedDecisions.map((decision) =>
		options.executableDifference && decision.domain === "splitting"
			? { ...decision, action: "splitting.pause-for-owner" }
			: decision,
	);
	const executableBody = {
		source: "executable-controller" as const,
		status: executableStatus,
		ownerRequestDigest: ownerRequest.requestDigest,
		observationDigest: observations.observationDigest,
		decisions: executableStatus === "proposal" ? executableDecisions : [],
		issues:
			executableStatus === "proposal"
				? []
				: [proposalIssue(`executable.${executableStatus}`)],
	};
	const executableProposal: ForbinShadowExecutableProposal = {
		...executableBody,
		proposalDigest: forbinShadowComparisonDigest({
			...executableBody,
			decisions: normalizeFixtureDecisions(executableBody.decisions),
		}),
	};
	const approvedDifferences: ForbinShadowApprovedDifference[] = [];
	if (options.approveDifference) {
		const approvalBody = {
			policyId: "owner-approved-shadow-difference",
			domains: ["splitting" as const],
			ownerInstructionDigest: digest("exact-current-user-instruction"),
			approvedAt: options.approvalTimestamp ?? approvedAt,
			ownerRequestDigest: ownerRequest.requestDigest,
			observationDigest: observations.observationDigest,
			legacyProposalDigest: legacyProposal.proposalDigest,
			executableProposalDigest: executableProposal.proposalDigest,
		};
		approvedDifferences.push({
			...approvalBody,
			approvalEvidenceDigest: forbinShadowComparisonDigest(approvalBody),
		});
	}
	const policyBody = {
		mode: options.approveDifference
			? ("approved-differences" as const)
			: ("strict" as const),
		approvedDifferences,
	};
	const compatibilityPolicy = {
		...policyBody,
		policyDigest: forbinShadowComparisonDigest(policyBody),
	};
	return {
		version: FORBIN_SHADOW_COMPARISON_VERSION,
		identity: {
			repositoryIdentityDigest: digest("repository"),
			runId: ownerRequest.runId,
			generation: 1,
			ownerRequestDigest: ownerRequest.requestDigest,
			observationDigest: observations.observationDigest,
			compatibilityPolicyDigest: compatibilityPolicy.policyDigest,
			legacyProposalDigest: legacyProposal.proposalDigest,
			executableProposalDigest: executableProposal.proposalDigest,
		},
		ownerRequest,
		observations,
		compatibilityPolicy,
		legacyProposal,
		executableProposal,
	};
}

function resealApprovalAndPolicy(input: ForbinShadowComparisonInput): void {
	const approval = input.compatibilityPolicy.approvedDifferences[0];
	if (!approval) throw new Error("approval fixture");
	const { approvalEvidenceDigest: _approvalEvidenceDigest, ...approvalBody } =
		approval;
	approval.approvalEvidenceDigest = forbinShadowComparisonDigest(approvalBody);
	const policyBody = {
		mode: input.compatibilityPolicy.mode,
		approvedDifferences: input.compatibilityPolicy.approvedDifferences,
	};
	input.compatibilityPolicy.policyDigest =
		forbinShadowComparisonDigest(policyBody);
	input.identity.compatibilityPolicyDigest =
		input.compatibilityPolicy.policyDigest;
}

function proposalIssue(code: string) {
	return {
		code,
		message: `${code} evidence`,
		evidenceDigest: digest(code),
	};
}

function normalizeFixtureDecisions(
	decisions: ForbinShadowDecision[],
): ForbinShadowDecision[] {
	return decisions
		.map((decision) => ({
			...decision,
			subjects: [...decision.subjects].sort(),
		}))
		.sort(
			(left, right) =>
				FORBIN_SHADOW_DECISION_DOMAINS.indexOf(left.domain) -
					FORBIN_SHADOW_DECISION_DOMAINS.indexOf(right.domain) ||
				canonicalForbinShadowComparisonJson(left).localeCompare(
					canonicalForbinShadowComparisonJson(right),
				),
		);
}

function digest(value: string): string {
	return forbinShadowComparisonDigest({ value });
}
