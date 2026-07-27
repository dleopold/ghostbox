import {
	canonicalForbinProductionRunJson,
	forbinProductionRunDigest,
} from "./forbin-production-run-protocol.js";

export const FORBIN_SHADOW_COMPARISON_VERSION = 1;

export const FORBIN_SHADOW_DECISION_DOMAINS = [
	"ordered-roots",
	"dependencies",
	"skips",
	"parent-fan-in",
	"splitting",
	"review",
	"remediation",
	"documentation",
	"finalization",
	"pauses",
	"retries",
	"cleanup",
] as const;

export type ForbinShadowDecisionDomain =
	(typeof FORBIN_SHADOW_DECISION_DOMAINS)[number];

export type ForbinShadowComparisonClassification =
	| "exact-parity"
	| "approved-intentional-difference"
	| "legacy-ambiguity"
	| "executable-refusal"
	| "unsafe-divergence";

export interface ForbinShadowComparisonIssue {
	code: string;
	path: string;
	message: string;
}

export interface ForbinShadowDecision {
	domain: ForbinShadowDecisionDomain;
	action: string;
	subjects: string[];
	evidenceDigest: string;
}

export interface ForbinShadowProposalIssue {
	code: string;
	message: string;
	evidenceDigest: string;
}

export interface ForbinShadowLegacyProposal {
	source: "legacy-prompt";
	status: "proposal" | "ambiguous";
	ownerRequestDigest: string;
	observationDigest: string;
	decisions: ForbinShadowDecision[];
	issues: ForbinShadowProposalIssue[];
	proposalDigest: string;
}

export interface ForbinShadowExecutableProposal {
	source: "executable-controller";
	status: "proposal" | "refused" | "unsupported";
	ownerRequestDigest: string;
	observationDigest: string;
	decisions: ForbinShadowDecision[];
	issues: ForbinShadowProposalIssue[];
	proposalDigest: string;
}

export interface ForbinShadowApprovedDifference {
	policyId: string;
	domains: ForbinShadowDecisionDomain[];
	ownerInstructionDigest: string;
	approvedAt: string;
	ownerRequestDigest: string;
	observationDigest: string;
	legacyProposalDigest: string;
	executableProposalDigest: string;
	approvalEvidenceDigest: string;
}

export interface ForbinShadowComparisonInput {
	version: typeof FORBIN_SHADOW_COMPARISON_VERSION;
	identity: {
		repositoryIdentityDigest: string;
		runId: string;
		generation: number;
		ownerRequestDigest: string;
		observationDigest: string;
		compatibilityPolicyDigest: string;
		legacyProposalDigest: string;
		executableProposalDigest: string;
	};
	ownerRequest: {
		kind: "fresh" | "named-resume";
		runId: string;
		requestedTaskIds: string[];
		modes: {
			reviewMode: "auto" | "ask" | "off" | "always";
			splitMode: "bounded" | "ask" | "off";
			repairMode: "bounded" | "ask" | "off";
		};
		requestDigest: string;
	};
	observations: {
		observedAt: string;
		backlogDigest: string;
		gitDigest: string;
		runtimeDigest: string;
		compatibilityDigest: string;
		observationDigest: string;
	};
	compatibilityPolicy: {
		mode: "strict" | "approved-differences";
		approvedDifferences: ForbinShadowApprovedDifference[];
		policyDigest: string;
	};
	legacyProposal: ForbinShadowLegacyProposal;
	executableProposal: ForbinShadowExecutableProposal;
}

export interface ForbinShadowComparisonDifference {
	domain: ForbinShadowDecisionDomain;
	legacyDecisionDigest: string;
	executableDecisionDigest: string;
}

export type ForbinShadowComparisonResult =
	| {
			version: typeof FORBIN_SHADOW_COMPARISON_VERSION;
			valid: true;
			classification: ForbinShadowComparisonClassification;
			reasonCode:
				| "comparison.exact-parity"
				| "comparison.approved-difference"
				| "comparison.legacy-ambiguous"
				| "comparison.executable-refused"
				| "comparison.executable-unsupported"
				| "comparison.unsafe-divergence";
			envelopeDigest: string;
			ownerRequestDigest: string;
			observationDigest: string;
			legacyProposalDigest: string;
			executableProposalDigest: string;
			comparedDomains: ForbinShadowDecisionDomain[];
			differences: ForbinShadowComparisonDifference[];
			approvalEvidenceDigest: string | null;
			authority: ForbinShadowComparisonAuthority;
			issues: [];
			limitations: string[];
			evidenceDigest: string;
	  }
	| {
			version: typeof FORBIN_SHADOW_COMPARISON_VERSION;
			valid: false;
			classification: null;
			reasonCode: "comparison.invalid";
			envelopeDigest: null;
			ownerRequestDigest: null;
			observationDigest: null;
			legacyProposalDigest: null;
			executableProposalDigest: null;
			comparedDomains: [];
			differences: [];
			approvalEvidenceDigest: null;
			authority: ForbinShadowComparisonAuthority;
			issues: ForbinShadowComparisonIssue[];
			limitations: string[];
			evidenceDigest: string;
	  };

interface ForbinShadowComparisonAuthority {
	authoritative: false;
	transitionSelected: false;
	ownershipAcquired: false;
	authorizationConsumed: false;
	workersDispatched: false;
	journalWrites: false;
	backlogWrites: false;
	gitWrites: false;
	cutoverAuthorized: false;
	fallbackAuthorized: false;
	rollbackAuthorized: false;
}

const AUTHORITY: ForbinShadowComparisonAuthority = {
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
};

const LIMITATIONS = [
	"This pure structural comparison cannot prove that prompt prose was interpreted correctly or that an owner instruction is authentic, current, semantically sufficient, or from the active conversation.",
	"Approved-difference evidence must be obtained and verified by the visible owner workflow; this oracle only checks its exact digest, timestamp, request, observation, proposal, and differing-domain bindings.",
	"Comparison evidence is read-free and write-free. It cannot dispatch, select or advance a transition, consume authorization, acquire ownership, mutate Backlog or Git, write a journal, authorize cutover, enable prompt fallback, or provide runtime-to-chat rollback.",
];

const DIGEST = /^[a-f0-9]{64}$/;
const RUN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const TASK_ID = /^TASK-[1-9]\d*(?:\.[1-9]\d*)*$/;

/** Canonical digest helper for producers of the ephemeral comparison envelope. */
export function forbinShadowComparisonDigest(value: unknown): string {
	return forbinProductionRunDigest(value);
}

/** Stable JSON form for evidence snapshots and byte-for-byte determinism checks. */
export function canonicalForbinShadowComparisonJson(value: unknown): string {
	return canonicalForbinProductionRunJson(value);
}

/**
 * Pure comparison oracle. It validates one self-contained ephemeral evidence
 * envelope and has no adapters through which it could read or mutate authority.
 */
export function evaluateForbinShadowComparison(
	value: unknown,
): ForbinShadowComparisonResult {
	const parsed = parseInput(value);
	if (!parsed.valid) return invalid(parsed.issues);
	const input = parsed.input;
	const differences = compareDecisions(
		input.legacyProposal.decisions,
		input.executableProposal.decisions,
	);
	const comparedDomains = domainOrder(
		new Set([
			...input.legacyProposal.decisions.map((item) => item.domain),
			...input.executableProposal.decisions.map((item) => item.domain),
		]),
	);

	let classification: ForbinShadowComparisonClassification;
	let reasonCode: Extract<
		ForbinShadowComparisonResult,
		{ valid: true }
	>["reasonCode"];
	let approvalEvidenceDigest: string | null = null;
	if (input.legacyProposal.status === "ambiguous") {
		classification = "legacy-ambiguity";
		reasonCode = "comparison.legacy-ambiguous";
	} else if (input.executableProposal.status === "refused") {
		classification = "executable-refusal";
		reasonCode = "comparison.executable-refused";
	} else if (input.executableProposal.status === "unsupported") {
		classification = "executable-refusal";
		reasonCode = "comparison.executable-unsupported";
	} else if (differences.length === 0) {
		classification = "exact-parity";
		reasonCode = "comparison.exact-parity";
	} else {
		const approval = matchingApproval(input, differences);
		if (approval) {
			classification = "approved-intentional-difference";
			reasonCode = "comparison.approved-difference";
			approvalEvidenceDigest = approval.approvalEvidenceDigest;
		} else {
			classification = "unsafe-divergence";
			reasonCode = "comparison.unsafe-divergence";
		}
	}

	const body = {
		version:
			FORBIN_SHADOW_COMPARISON_VERSION as typeof FORBIN_SHADOW_COMPARISON_VERSION,
		valid: true as const,
		classification,
		reasonCode,
		envelopeDigest: forbinShadowComparisonDigest(input),
		ownerRequestDigest: input.ownerRequest.requestDigest,
		observationDigest: input.observations.observationDigest,
		legacyProposalDigest: input.legacyProposal.proposalDigest,
		executableProposalDigest: input.executableProposal.proposalDigest,
		comparedDomains,
		differences,
		approvalEvidenceDigest,
		authority: AUTHORITY,
		issues: [] as [],
		limitations: LIMITATIONS,
	};
	return { ...body, evidenceDigest: forbinShadowComparisonDigest(body) };
}

function parseInput(
	value: unknown,
):
	| { valid: true; input: ForbinShadowComparisonInput }
	| { valid: false; issues: ForbinShadowComparisonIssue[] } {
	const issues: ForbinShadowComparisonIssue[] = [];
	if (!isRecord(value))
		return {
			valid: false,
			issues: [issue("envelope.invalid", "$", "Envelope must be an object.")],
		};
	rejectUnknown(
		value,
		[
			"version",
			"identity",
			"ownerRequest",
			"observations",
			"compatibilityPolicy",
			"legacyProposal",
			"executableProposal",
		],
		"$",
		issues,
	);
	if (value.version !== FORBIN_SHADOW_COMPARISON_VERSION)
		issues.push(
			issue(
				"version.unsupported",
				"version",
				`Version must be ${FORBIN_SHADOW_COMPARISON_VERSION}.`,
			),
		);
	const identity = record(value.identity, "identity", issues);
	const ownerRequest = record(value.ownerRequest, "ownerRequest", issues);
	const observations = record(value.observations, "observations", issues);
	const policy = record(
		value.compatibilityPolicy,
		"compatibilityPolicy",
		issues,
	);
	const legacy = record(value.legacyProposal, "legacyProposal", issues);
	const executable = record(
		value.executableProposal,
		"executableProposal",
		issues,
	);
	if (
		!identity ||
		!ownerRequest ||
		!observations ||
		!policy ||
		!legacy ||
		!executable
	)
		return { valid: false, issues };

	const parsedIdentity = parseIdentity(identity, issues);
	const parsedRequest = parseOwnerRequest(ownerRequest, issues);
	const parsedObservations = parseObservations(observations, issues);
	const parsedLegacy = parseLegacyProposal(legacy, issues);
	const parsedExecutable = parseExecutableProposal(executable, issues);
	const parsedPolicy = parsePolicy(policy, issues);
	if (
		!parsedIdentity ||
		!parsedRequest ||
		!parsedObservations ||
		!parsedLegacy ||
		!parsedExecutable ||
		!parsedPolicy
	)
		return { valid: false, issues };

	const { requestDigest: _requestDigest, ...requestBody } = parsedRequest;
	const { observationDigest: _observationDigest, ...observationBody } =
		parsedObservations;
	const { proposalDigest: _legacyProposalDigest, ...legacyBody } = parsedLegacy;
	const { proposalDigest: _executableProposalDigest, ...executableBody } =
		parsedExecutable;
	const { policyDigest: _policyDigest, ...policyBody } = parsedPolicy;
	checkDigest(
		parsedRequest.requestDigest,
		forbinShadowComparisonDigest(requestBody),
		"ownerRequest.requestDigest",
		issues,
	);
	checkDigest(
		parsedObservations.observationDigest,
		forbinShadowComparisonDigest(observationBody),
		"observations.observationDigest",
		issues,
	);
	checkDigest(
		parsedLegacy.proposalDigest,
		forbinShadowComparisonDigest(legacyBody),
		"legacyProposal.proposalDigest",
		issues,
	);
	checkDigest(
		parsedExecutable.proposalDigest,
		forbinShadowComparisonDigest(executableBody),
		"executableProposal.proposalDigest",
		issues,
	);
	checkDigest(
		parsedPolicy.policyDigest,
		forbinShadowComparisonDigest(policyBody),
		"compatibilityPolicy.policyDigest",
		issues,
	);

	const bindings: Array<[string, string, string]> = [
		[
			parsedIdentity.ownerRequestDigest,
			parsedRequest.requestDigest,
			"identity.ownerRequestDigest",
		],
		[
			parsedIdentity.observationDigest,
			parsedObservations.observationDigest,
			"identity.observationDigest",
		],
		[
			parsedIdentity.compatibilityPolicyDigest,
			parsedPolicy.policyDigest,
			"identity.compatibilityPolicyDigest",
		],
		[
			parsedIdentity.legacyProposalDigest,
			parsedLegacy.proposalDigest,
			"identity.legacyProposalDigest",
		],
		[
			parsedIdentity.executableProposalDigest,
			parsedExecutable.proposalDigest,
			"identity.executableProposalDigest",
		],
		[
			parsedLegacy.ownerRequestDigest,
			parsedRequest.requestDigest,
			"legacyProposal.ownerRequestDigest",
		],
		[
			parsedLegacy.observationDigest,
			parsedObservations.observationDigest,
			"legacyProposal.observationDigest",
		],
		[
			parsedExecutable.ownerRequestDigest,
			parsedRequest.requestDigest,
			"executableProposal.ownerRequestDigest",
		],
		[
			parsedExecutable.observationDigest,
			parsedObservations.observationDigest,
			"executableProposal.observationDigest",
		],
	];
	for (const [actual, expected, path] of bindings)
		checkBinding(actual, expected, path, issues);
	if (parsedIdentity.runId !== parsedRequest.runId)
		issues.push(
			issue(
				"identity.mismatch",
				"identity.runId",
				"Identity and owner request must bind the same run ID.",
			),
		);

	for (const [index, approval] of parsedPolicy.approvedDifferences.entries()) {
		const { approvalEvidenceDigest: _approvalEvidenceDigest, ...approvalBody } =
			approval;
		checkDigest(
			approval.approvalEvidenceDigest,
			forbinShadowComparisonDigest(approvalBody),
			`compatibilityPolicy.approvedDifferences[${index}].approvalEvidenceDigest`,
			issues,
		);
		for (const [actual, expected, suffix] of [
			[
				approval.ownerRequestDigest,
				parsedRequest.requestDigest,
				"ownerRequestDigest",
			],
			[
				approval.observationDigest,
				parsedObservations.observationDigest,
				"observationDigest",
			],
			[
				approval.legacyProposalDigest,
				parsedLegacy.proposalDigest,
				"legacyProposalDigest",
			],
			[
				approval.executableProposalDigest,
				parsedExecutable.proposalDigest,
				"executableProposalDigest",
			],
		] as const)
			checkBinding(
				actual,
				expected,
				`compatibilityPolicy.approvedDifferences[${index}].${suffix}`,
				issues,
			);
		if (
			Date.parse(approval.approvedAt) <
			Date.parse(parsedObservations.observedAt)
		)
			issues.push(
				issue(
					"approval.stale",
					`compatibilityPolicy.approvedDifferences[${index}].approvedAt`,
					"Approved difference evidence must postdate the observations it approves.",
				),
			);
	}
	if (issues.length > 0) return { valid: false, issues };
	return {
		valid: true,
		input: {
			version: FORBIN_SHADOW_COMPARISON_VERSION,
			identity: parsedIdentity,
			ownerRequest: parsedRequest,
			observations: parsedObservations,
			compatibilityPolicy: parsedPolicy,
			legacyProposal: parsedLegacy,
			executableProposal: parsedExecutable,
		},
	};
}

function parseIdentity(
	value: Record<string, unknown>,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowComparisonInput["identity"] | null {
	rejectUnknown(
		value,
		[
			"repositoryIdentityDigest",
			"runId",
			"generation",
			"ownerRequestDigest",
			"observationDigest",
			"compatibilityPolicyDigest",
			"legacyProposalDigest",
			"executableProposalDigest",
		],
		"identity",
		issues,
	);
	for (const key of [
		"repositoryIdentityDigest",
		"ownerRequestDigest",
		"observationDigest",
		"compatibilityPolicyDigest",
		"legacyProposalDigest",
		"executableProposalDigest",
	])
		validateDigest(value[key], `identity.${key}`, issues);
	validateRunId(value.runId, "identity.runId", issues);
	if (!Number.isSafeInteger(value.generation) || Number(value.generation) < 1)
		issues.push(
			issue(
				"generation.invalid",
				"identity.generation",
				"Generation must be a positive safe integer.",
			),
		);
	if (issues.some((item) => item.path.startsWith("identity"))) return null;
	return value as unknown as ForbinShadowComparisonInput["identity"];
}

function parseOwnerRequest(
	value: Record<string, unknown>,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowComparisonInput["ownerRequest"] | null {
	rejectUnknown(
		value,
		["kind", "runId", "requestedTaskIds", "modes", "requestDigest"],
		"ownerRequest",
		issues,
	);
	if (value.kind !== "fresh" && value.kind !== "named-resume")
		issues.push(
			issue(
				"request.kind.invalid",
				"ownerRequest.kind",
				"Request kind must be fresh or named-resume.",
			),
		);
	validateRunId(value.runId, "ownerRequest.runId", issues);
	const taskIds = stringArray(
		value.requestedTaskIds,
		"ownerRequest.requestedTaskIds",
		issues,
	);
	if (taskIds.length === 0)
		issues.push(
			issue(
				"request.roots.empty",
				"ownerRequest.requestedTaskIds",
				"Ordered roots must not be empty.",
			),
		);
	if (new Set(taskIds).size !== taskIds.length)
		issues.push(
			issue(
				"request.roots.duplicate",
				"ownerRequest.requestedTaskIds",
				"Ordered roots must be unique.",
			),
		);
	for (const [index, taskId] of taskIds.entries())
		if (!TASK_ID.test(taskId))
			issues.push(
				issue(
					"task-id.invalid",
					`ownerRequest.requestedTaskIds[${index}]`,
					"Task ID is invalid.",
				),
			);
	const modes = record(value.modes, "ownerRequest.modes", issues);
	if (modes) {
		rejectUnknown(
			modes,
			["reviewMode", "splitMode", "repairMode"],
			"ownerRequest.modes",
			issues,
		);
		oneOf(
			modes.reviewMode,
			["auto", "ask", "off", "always"],
			"ownerRequest.modes.reviewMode",
			issues,
		);
		oneOf(
			modes.splitMode,
			["bounded", "ask", "off"],
			"ownerRequest.modes.splitMode",
			issues,
		);
		oneOf(
			modes.repairMode,
			["bounded", "ask", "off"],
			"ownerRequest.modes.repairMode",
			issues,
		);
	}
	validateDigest(value.requestDigest, "ownerRequest.requestDigest", issues);
	if (issues.some((item) => item.path.startsWith("ownerRequest"))) return null;
	return {
		...value,
		requestedTaskIds: taskIds,
	} as unknown as ForbinShadowComparisonInput["ownerRequest"];
}

function parseObservations(
	value: Record<string, unknown>,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowComparisonInput["observations"] | null {
	rejectUnknown(
		value,
		[
			"observedAt",
			"backlogDigest",
			"gitDigest",
			"runtimeDigest",
			"compatibilityDigest",
			"observationDigest",
		],
		"observations",
		issues,
	);
	validateTimestamp(value.observedAt, "observations.observedAt", issues);
	for (const key of [
		"backlogDigest",
		"gitDigest",
		"runtimeDigest",
		"compatibilityDigest",
		"observationDigest",
	])
		validateDigest(value[key], `observations.${key}`, issues);
	if (issues.some((item) => item.path.startsWith("observations"))) return null;
	return value as unknown as ForbinShadowComparisonInput["observations"];
}

function parseLegacyProposal(
	value: Record<string, unknown>,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowLegacyProposal | null {
	return parseProposal(
		value,
		"legacyProposal",
		"legacy-prompt",
		["proposal", "ambiguous"],
		issues,
	) as ForbinShadowLegacyProposal | null;
}

function parseExecutableProposal(
	value: Record<string, unknown>,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowExecutableProposal | null {
	return parseProposal(
		value,
		"executableProposal",
		"executable-controller",
		["proposal", "refused", "unsupported"],
		issues,
	) as ForbinShadowExecutableProposal | null;
}

function parseProposal(
	value: Record<string, unknown>,
	path: string,
	source: string,
	statuses: string[],
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowLegacyProposal | ForbinShadowExecutableProposal | null {
	rejectUnknown(
		value,
		[
			"source",
			"status",
			"ownerRequestDigest",
			"observationDigest",
			"decisions",
			"issues",
			"proposalDigest",
		],
		path,
		issues,
	);
	if (value.source !== source)
		issues.push(
			issue(
				"proposal.source.invalid",
				`${path}.source`,
				`Source must be ${source}.`,
			),
		);
	oneOf(value.status, statuses, `${path}.status`, issues);
	validateDigest(
		value.ownerRequestDigest,
		`${path}.ownerRequestDigest`,
		issues,
	);
	validateDigest(value.observationDigest, `${path}.observationDigest`, issues);
	validateDigest(value.proposalDigest, `${path}.proposalDigest`, issues);
	const decisions = parseDecisions(
		value.decisions,
		`${path}.decisions`,
		issues,
	);
	const proposalIssues = parseProposalIssues(
		value.issues,
		`${path}.issues`,
		issues,
	);
	if (
		value.status === "proposal" &&
		(decisions.length === 0 || proposalIssues.length > 0)
	)
		issues.push(
			issue(
				"proposal.shape.invalid",
				path,
				"A proposal must contain decisions and no issues.",
			),
		);
	if (
		value.status !== "proposal" &&
		(decisions.length > 0 || proposalIssues.length === 0)
	)
		issues.push(
			issue(
				"proposal.shape.invalid",
				path,
				"A non-proposal must contain issues and no decisions.",
			),
		);
	if (
		issues.some(
			(item) => item.path === path || item.path.startsWith(`${path}.`),
		)
	)
		return null;
	return { ...value, decisions, issues: proposalIssues } as unknown as
		| ForbinShadowLegacyProposal
		| ForbinShadowExecutableProposal;
}

function parseDecisions(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowDecision[] {
	if (!Array.isArray(value)) {
		issues.push(
			issue("decisions.invalid", path, "Decisions must be an array."),
		);
		return [];
	}
	const decisions: ForbinShadowDecision[] = [];
	for (const [index, item] of value.entries()) {
		const itemPath = `${path}[${index}]`;
		if (!isRecord(item)) {
			issues.push(
				issue("decision.invalid", itemPath, "Decision must be an object."),
			);
			continue;
		}
		rejectUnknown(
			item,
			["domain", "action", "subjects", "evidenceDigest"],
			itemPath,
			issues,
		);
		if (!FORBIN_SHADOW_DECISION_DOMAINS.includes(item.domain as never))
			issues.push(
				issue(
					"decision.domain.invalid",
					`${itemPath}.domain`,
					"Decision domain is unsupported.",
				),
			);
		validateText(item.action, `${itemPath}.action`, issues);
		const subjects = stringArray(
			item.subjects,
			`${itemPath}.subjects`,
			issues,
		).sort();
		if (new Set(subjects).size !== subjects.length)
			issues.push(
				issue(
					"decision.subjects.duplicate",
					`${itemPath}.subjects`,
					"Decision subjects must be unique.",
				),
			);
		validateDigest(item.evidenceDigest, `${itemPath}.evidenceDigest`, issues);
		if (
			!issues.some(
				(entry) =>
					entry.path === itemPath || entry.path.startsWith(`${itemPath}.`),
			)
		)
			decisions.push({ ...item, subjects } as unknown as ForbinShadowDecision);
	}
	return decisions.sort(compareDecision);
}

function parseProposalIssues(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowProposalIssue[] {
	if (!Array.isArray(value)) {
		issues.push(
			issue(
				"proposal.issues.invalid",
				path,
				"Proposal issues must be an array.",
			),
		);
		return [];
	}
	const result: ForbinShadowProposalIssue[] = [];
	for (const [index, item] of value.entries()) {
		const itemPath = `${path}[${index}]`;
		if (!isRecord(item)) {
			issues.push(
				issue(
					"proposal.issue.invalid",
					itemPath,
					"Proposal issue must be an object.",
				),
			);
			continue;
		}
		rejectUnknown(
			item,
			["code", "message", "evidenceDigest"],
			itemPath,
			issues,
		);
		validateText(item.code, `${itemPath}.code`, issues);
		validateText(item.message, `${itemPath}.message`, issues);
		validateDigest(item.evidenceDigest, `${itemPath}.evidenceDigest`, issues);
		if (!issues.some((entry) => entry.path.startsWith(itemPath)))
			result.push(item as unknown as ForbinShadowProposalIssue);
	}
	return result.sort((left, right) =>
		canonicalForbinShadowComparisonJson(left).localeCompare(
			canonicalForbinShadowComparisonJson(right),
		),
	);
}

function parsePolicy(
	value: Record<string, unknown>,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowComparisonInput["compatibilityPolicy"] | null {
	rejectUnknown(
		value,
		["mode", "approvedDifferences", "policyDigest"],
		"compatibilityPolicy",
		issues,
	);
	oneOf(
		value.mode,
		["strict", "approved-differences"],
		"compatibilityPolicy.mode",
		issues,
	);
	validateDigest(
		value.policyDigest,
		"compatibilityPolicy.policyDigest",
		issues,
	);
	if (!Array.isArray(value.approvedDifferences))
		issues.push(
			issue(
				"policy.approvals.invalid",
				"compatibilityPolicy.approvedDifferences",
				"Approved differences must be an array.",
			),
		);
	const approvals: ForbinShadowApprovedDifference[] = [];
	if (Array.isArray(value.approvedDifferences))
		for (const [index, item] of value.approvedDifferences.entries()) {
			const path = `compatibilityPolicy.approvedDifferences[${index}]`;
			if (!isRecord(item)) {
				issues.push(
					issue("approval.invalid", path, "Approval must be an object."),
				);
				continue;
			}
			rejectUnknown(
				item,
				[
					"policyId",
					"domains",
					"ownerInstructionDigest",
					"approvedAt",
					"ownerRequestDigest",
					"observationDigest",
					"legacyProposalDigest",
					"executableProposalDigest",
					"approvalEvidenceDigest",
				],
				path,
				issues,
			);
			validateText(item.policyId, `${path}.policyId`, issues);
			const domains = domainArray(item.domains, `${path}.domains`, issues);
			validateTimestamp(item.approvedAt, `${path}.approvedAt`, issues);
			for (const key of [
				"ownerInstructionDigest",
				"ownerRequestDigest",
				"observationDigest",
				"legacyProposalDigest",
				"executableProposalDigest",
				"approvalEvidenceDigest",
			])
				validateDigest(item[key], `${path}.${key}`, issues);
			if (
				!issues.some(
					(entry) => entry.path === path || entry.path.startsWith(`${path}.`),
				)
			)
				approvals.push({
					...item,
					domains,
				} as unknown as ForbinShadowApprovedDifference);
		}
	approvals.sort((left, right) =>
		left.approvalEvidenceDigest.localeCompare(right.approvalEvidenceDigest),
	);
	if (value.mode === "strict" && approvals.length > 0)
		issues.push(
			issue(
				"policy.strict.approvals",
				"compatibilityPolicy.approvedDifferences",
				"Strict policy cannot contain approved differences.",
			),
		);
	if (value.mode === "approved-differences" && approvals.length === 0)
		issues.push(
			issue(
				"policy.approvals.empty",
				"compatibilityPolicy.approvedDifferences",
				"Approved-differences policy requires at least one approval.",
			),
		);
	if (issues.some((item) => item.path.startsWith("compatibilityPolicy")))
		return null;
	return {
		mode: value.mode,
		approvedDifferences: approvals,
		policyDigest: value.policyDigest,
	} as ForbinShadowComparisonInput["compatibilityPolicy"];
}

function compareDecisions(
	legacy: ForbinShadowDecision[],
	executable: ForbinShadowDecision[],
): ForbinShadowComparisonDifference[] {
	const differences: ForbinShadowComparisonDifference[] = [];
	for (const domain of FORBIN_SHADOW_DECISION_DOMAINS) {
		const legacyItems = legacy.filter((item) => item.domain === domain);
		const executableItems = executable.filter((item) => item.domain === domain);
		const legacyDecisionDigest = forbinShadowComparisonDigest(legacyItems);
		const executableDecisionDigest =
			forbinShadowComparisonDigest(executableItems);
		if (legacyDecisionDigest !== executableDecisionDigest)
			differences.push({
				domain,
				legacyDecisionDigest,
				executableDecisionDigest,
			});
	}
	return differences;
}

function matchingApproval(
	input: ForbinShadowComparisonInput,
	differences: ForbinShadowComparisonDifference[],
): ForbinShadowApprovedDifference | null {
	if (input.compatibilityPolicy.mode !== "approved-differences") return null;
	const domains = differences.map((item) => item.domain);
	return (
		input.compatibilityPolicy.approvedDifferences.find(
			(approval) =>
				canonicalForbinShadowComparisonJson(approval.domains) ===
					canonicalForbinShadowComparisonJson(domains) &&
				approval.ownerRequestDigest === input.ownerRequest.requestDigest &&
				approval.observationDigest === input.observations.observationDigest &&
				approval.legacyProposalDigest === input.legacyProposal.proposalDigest &&
				approval.executableProposalDigest ===
					input.executableProposal.proposalDigest,
		) ?? null
	);
}

function invalid(
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowComparisonResult {
	const body = {
		version:
			FORBIN_SHADOW_COMPARISON_VERSION as typeof FORBIN_SHADOW_COMPARISON_VERSION,
		valid: false as const,
		classification: null,
		reasonCode: "comparison.invalid" as const,
		envelopeDigest: null,
		ownerRequestDigest: null,
		observationDigest: null,
		legacyProposalDigest: null,
		executableProposalDigest: null,
		comparedDomains: [] as [],
		differences: [] as [],
		approvalEvidenceDigest: null,
		authority: AUTHORITY,
		issues,
		limitations: LIMITATIONS,
	};
	return { ...body, evidenceDigest: forbinShadowComparisonDigest(body) };
}

function domainArray(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): ForbinShadowDecisionDomain[] {
	if (!Array.isArray(value)) {
		issues.push(issue("domains.invalid", path, "Domains must be an array."));
		return [];
	}
	const domains = value.filter((item): item is ForbinShadowDecisionDomain =>
		FORBIN_SHADOW_DECISION_DOMAINS.includes(item as never),
	);
	if (domains.length !== value.length)
		issues.push(
			issue(
				"domains.unsupported",
				path,
				"Domains contain an unsupported value.",
			),
		);
	if (domains.length === 0)
		issues.push(issue("domains.empty", path, "Domains must not be empty."));
	if (new Set(domains).size !== domains.length)
		issues.push(issue("domains.duplicate", path, "Domains must be unique."));
	return domainOrder(new Set(domains));
}

function domainOrder(
	domains: Set<ForbinShadowDecisionDomain>,
): ForbinShadowDecisionDomain[] {
	return FORBIN_SHADOW_DECISION_DOMAINS.filter((domain) => domains.has(domain));
}

function compareDecision(
	left: ForbinShadowDecision,
	right: ForbinShadowDecision,
): number {
	return (
		FORBIN_SHADOW_DECISION_DOMAINS.indexOf(left.domain) -
			FORBIN_SHADOW_DECISION_DOMAINS.indexOf(right.domain) ||
		canonicalForbinShadowComparisonJson(left).localeCompare(
			canonicalForbinShadowComparisonJson(right),
		)
	);
}

function record(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): Record<string, unknown> | null {
	if (!isRecord(value)) {
		issues.push(issue("field.required", path, `${path} must be an object.`));
		return null;
	}
	return value;
}

function stringArray(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): string[] {
	if (
		!Array.isArray(value) ||
		value.some((item) => typeof item !== "string" || item.length === 0)
	) {
		issues.push(
			issue(
				"array.invalid",
				path,
				`${path} must be an array of non-empty strings.`,
			),
		);
		return [];
	}
	return [...value];
}

function validateText(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): void {
	if (typeof value !== "string" || value.trim().length === 0)
		issues.push(
			issue("field.required", path, `${path} must be a non-empty string.`),
		);
}

function validateDigest(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): void {
	if (typeof value !== "string" || !DIGEST.test(value))
		issues.push(
			issue(
				"digest.invalid",
				path,
				`${path} must be a canonical SHA-256 digest.`,
			),
		);
}

function validateRunId(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): void {
	if (typeof value !== "string" || !RUN_ID.test(value))
		issues.push(
			issue("run-id.invalid", path, `${path} must be a safe run ID.`),
		);
}

function validateTimestamp(
	value: unknown,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): void {
	if (
		typeof value !== "string" ||
		!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value) ||
		Number.isNaN(Date.parse(value))
	)
		issues.push(
			issue(
				"timestamp.invalid",
				path,
				`${path} must be an RFC3339 UTC timestamp.`,
			),
		);
}

function oneOf(
	value: unknown,
	allowed: readonly string[],
	path: string,
	issues: ForbinShadowComparisonIssue[],
): void {
	if (!allowed.includes(value as string))
		issues.push(
			issue(
				"value.unsupported",
				path,
				`${path} must be one of: ${allowed.join(", ")}.`,
			),
		);
}

function checkDigest(
	actual: string,
	expected: string,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): void {
	if (actual !== expected)
		issues.push(
			issue(
				"digest.mismatch",
				path,
				`${path} does not bind its canonical value.`,
			),
		);
}

function checkBinding(
	actual: string,
	expected: string,
	path: string,
	issues: ForbinShadowComparisonIssue[],
): void {
	if (actual !== expected)
		issues.push(
			issue(
				"identity.mismatch",
				path,
				`${path} does not match the normalized envelope identity.`,
			),
		);
}

function rejectUnknown(
	value: Record<string, unknown>,
	allowed: string[],
	path: string,
	issues: ForbinShadowComparisonIssue[],
): void {
	for (const key of Object.keys(value).sort())
		if (!allowed.includes(key))
			issues.push(
				issue(
					"field.unknown",
					path,
					`${path} contains unknown field "${key}".`,
				),
			);
}

function issue(
	code: string,
	path: string,
	message: string,
): ForbinShadowComparisonIssue {
	return { code, path, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
