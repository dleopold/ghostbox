import { posix } from "node:path";

export const AGENT_BROWSER_RESULT_SCHEMA_VERSION = 1;

export type AgentBrowserTerminalOutcome =
	| "passed"
	| "partial"
	| "failed"
	| "blocked"
	| "unsafe"
	| "application-safety-stop";

export interface AgentBrowserResultIssue {
	code: string;
	path: string;
	message: string;
}

export interface AgentBrowserResultValidation {
	version: typeof AGENT_BROWSER_RESULT_SCHEMA_VERSION;
	valid: boolean;
	errors: readonly AgentBrowserResultIssue[];
}

/**
 * A result envelope is deliberately data-only: recording, browser execution,
 * and task finalization remain separate workflow stages.
 */
export interface AgentBrowserResultEnvelope {
	version: typeof AGENT_BROWSER_RESULT_SCHEMA_VERSION;
	identity: { taskId: string; runId: string };
	assertions: readonly AgentBrowserMachineAssertion[];
	observations: readonly AgentBrowserObservation[];
	evidence: readonly AgentBrowserEvidence[];
	approvals: readonly AgentBrowserResultApproval[];
	cleanup: AgentBrowserCleanupResult;
	outcome: AgentBrowserOutcomeClaim;
}

export interface AgentBrowserMachineAssertion {
	id: string;
	path: string;
	expected: string;
	actual: string;
	status: "passed" | "failed" | "not-run";
	evidenceIds: readonly string[];
}

export interface AgentBrowserObservation {
	id: string;
	path: string;
	summary: string;
	evidenceIds: readonly string[];
}

export interface AgentBrowserEvidence {
	id: string;
	kind: "browser" | "diagnostic" | "cleanup";
	/** A relative path beneath this run's approved artifact directory. */
	path: string;
}

export interface AgentBrowserResultApproval {
	id: string;
	decision: "approved" | "missing" | "rejected";
	source?: "explicit-current-user";
	taskId?: string;
	runId?: string;
}

export interface AgentBrowserCleanupResult {
	id: string;
	ownedResources: "none" | "released" | "unverified";
	verified: boolean;
	evidenceIds: readonly string[];
}

export interface AgentBrowserOutcomeClaim {
	status: AgentBrowserTerminalOutcome;
	/** `done` is permitted only for a fully evidenced passed result. */
	finalization: "done" | "not-eligible";
	path: string;
	assertionId?: string;
	observationId?: string;
	browserEvidenceIds: readonly string[];
	diagnosticEvidenceIds: readonly string[];
	approvalId: string;
	cleanupId: string;
}

export function validateAgentBrowserResultInput(
	input: string,
): AgentBrowserResultValidation {
	try {
		return validateAgentBrowserResult(JSON.parse(input));
	} catch {
		return validation([
			issue("input.malformed-json", "$", "Input must be a JSON envelope."),
		]);
	}
}

/** Validates the portable, structured result handoff without executing it. */
export function validateAgentBrowserResult(
	input: unknown,
): AgentBrowserResultValidation {
	const errors: AgentBrowserResultIssue[] = [];
	if (!isRecord(input)) {
		return validation([
			issue("envelope.invalid", "$", "Result envelope must be an object."),
		]);
	}
	if (input.version !== AGENT_BROWSER_RESULT_SCHEMA_VERSION) {
		errors.push(
			issue(
				"version.unsupported",
				"version",
				`Version must be ${AGENT_BROWSER_RESULT_SCHEMA_VERSION}.`,
			),
		);
	}

	const identity = requiredRecord(input, "identity", errors);
	if (identity) {
		validateNonEmptyString(identity.taskId, "identity.taskId", errors);
		validateNonEmptyString(identity.runId, "identity.runId", errors);
	}
	const assertions = validateAssertions(input.assertions, errors);
	const observations = validateObservations(input.observations, errors);
	const evidence = validateEvidence(input.evidence, errors);
	const approvals = validateApprovals(input.approvals, identity, errors);
	const cleanup = validateCleanup(input.cleanup, errors);
	const outcome = validateOutcome(input.outcome, errors);

	validateUniqueIds(assertions, "assertions", errors);
	validateUniqueIds(observations, "observations", errors);
	validateUniqueIds(evidence, "evidence", errors);
	validateUniqueIds(approvals, "approvals", errors);
	if (cleanup) validateNonEmptyString(cleanup.id, "cleanup.id", errors);
	const evidenceById = new Map(evidence.map((item) => [item.id, item]));
	if (cleanup) validateCleanupEvidenceReferences(cleanup, evidenceById, errors);

	if (outcome) {
		const assertionsById = new Map(
			assertions.map((assertion) => [assertion.id, assertion]),
		);
		const observationsById = new Map(
			observations.map((observation) => [observation.id, observation]),
		);
		const approvalById = new Map(approvals.map((item) => [item.id, item]));
		validateClaimReferences(
			outcome,
			assertionsById,
			observationsById,
			evidenceById,
			approvalById,
			cleanup,
			errors,
		);
		validateOutcomeState(
			outcome,
			assertions,
			observations,
			approvals,
			cleanup,
			errors,
		);
	}
	return validation(errors);
}

function validateAssertions(
	value: unknown,
	errors: AgentBrowserResultIssue[],
): AgentBrowserMachineAssertion[] {
	if (!Array.isArray(value)) {
		errors.push(
			issue(
				"field.invalid-array",
				"assertions",
				"assertions must be an array.",
			),
		);
		return [];
	}
	return value.flatMap((item, index) => {
		const path = `assertions[${index}]`;
		if (!isRecord(item)) {
			errors.push(
				issue("assertion.invalid", path, "Assertion must be an object."),
			);
			return [];
		}
		validateNonEmptyString(item.id, `${path}.id`, errors);
		validateNonEmptyString(item.path, `${path}.path`, errors);
		validateNonEmptyString(item.expected, `${path}.expected`, errors);
		validateNonEmptyString(item.actual, `${path}.actual`, errors);
		if (!isOneOf(item.status, ["passed", "failed", "not-run"]))
			errors.push(
				issue(
					"assertion.status.invalid",
					`${path}.status`,
					"Assertion status is invalid.",
				),
			);
		const evidenceIds = validateStringArray(
			item.evidenceIds,
			`${path}.evidenceIds`,
			errors,
		);
		return [
			{ ...item, evidenceIds } as unknown as AgentBrowserMachineAssertion,
		];
	});
}

function validateObservations(
	value: unknown,
	errors: AgentBrowserResultIssue[],
): AgentBrowserObservation[] {
	if (!Array.isArray(value)) {
		errors.push(
			issue(
				"field.invalid-array",
				"observations",
				"observations must be an array.",
			),
		);
		return [];
	}
	return value.flatMap((item, index) => {
		const path = `observations[${index}]`;
		if (!isRecord(item)) {
			errors.push(
				issue("observation.invalid", path, "Observation must be an object."),
			);
			return [];
		}
		validateNonEmptyString(item.id, `${path}.id`, errors);
		validateNonEmptyString(item.path, `${path}.path`, errors);
		validateNonEmptyString(item.summary, `${path}.summary`, errors);
		const evidenceIds = validateStringArray(
			item.evidenceIds,
			`${path}.evidenceIds`,
			errors,
		);
		return [{ ...item, evidenceIds } as unknown as AgentBrowserObservation];
	});
}

function validateEvidence(
	value: unknown,
	errors: AgentBrowserResultIssue[],
): AgentBrowserEvidence[] {
	if (!Array.isArray(value)) {
		errors.push(
			issue("field.invalid-array", "evidence", "evidence must be an array."),
		);
		return [];
	}
	return value.flatMap((item, index) => {
		const path = `evidence[${index}]`;
		if (!isRecord(item)) {
			errors.push(
				issue("evidence.invalid", path, "Evidence must be an object."),
			);
			return [];
		}
		validateNonEmptyString(item.id, `${path}.id`, errors);
		if (!isOneOf(item.kind, ["browser", "diagnostic", "cleanup"]))
			errors.push(
				issue(
					"evidence.kind.invalid",
					`${path}.kind`,
					"Evidence kind is invalid.",
				),
			);
		if (!isSafeEvidencePath(item.path))
			errors.push(
				issue(
					"evidence.path.invalid",
					`${path}.path`,
					"Evidence path must be a non-empty relative artifact path without traversal.",
				),
			);
		return [item as unknown as AgentBrowserEvidence];
	});
}

function validateApprovals(
	value: unknown,
	identity: Record<string, unknown> | null,
	errors: AgentBrowserResultIssue[],
): AgentBrowserResultApproval[] {
	if (!Array.isArray(value)) {
		errors.push(
			issue("field.invalid-array", "approvals", "approvals must be an array."),
		);
		return [];
	}
	return value.flatMap((item, index) => {
		const path = `approvals[${index}]`;
		if (!isRecord(item)) {
			errors.push(
				issue("approval.invalid", path, "Approval must be an object."),
			);
			return [];
		}
		validateNonEmptyString(item.id, `${path}.id`, errors);
		if (!isOneOf(item.decision, ["approved", "missing", "rejected"])) {
			errors.push(
				issue(
					"approval.decision.invalid",
					`${path}.decision`,
					"Approval decision is invalid.",
				),
			);
		} else if (item.decision === "approved") {
			if (item.source !== "explicit-current-user")
				errors.push(
					issue(
						"approval.source.invalid",
						`${path}.source`,
						"Approved records require explicit current user approval.",
					),
				);
			if (item.taskId !== identity?.taskId || item.runId !== identity?.runId)
				errors.push(
					issue(
						"approval.identity.mismatch",
						path,
						"Approved record task and run identities must match the result.",
					),
				);
		} else if (
			item.source !== undefined ||
			item.taskId !== undefined ||
			item.runId !== undefined
		) {
			errors.push(
				issue(
					"approval.unsupported-fields",
					path,
					"Missing or rejected approval records cannot claim an approval source or identity.",
				),
			);
		}
		return [item as unknown as AgentBrowserResultApproval];
	});
}

function validateCleanup(
	value: unknown,
	errors: AgentBrowserResultIssue[],
): AgentBrowserCleanupResult | null {
	if (!isRecord(value)) {
		errors.push(
			issue("field.required", "cleanup", "cleanup must be an object."),
		);
		return null;
	}
	validateNonEmptyString(value.id, "cleanup.id", errors);
	if (!isOneOf(value.ownedResources, ["none", "released", "unverified"]))
		errors.push(
			issue(
				"cleanup.ownership.invalid",
				"cleanup.ownedResources",
				"Cleanup ownership result is invalid.",
			),
		);
	if (typeof value.verified !== "boolean")
		errors.push(
			issue(
				"cleanup.verified.invalid",
				"cleanup.verified",
				"Cleanup verification must be boolean.",
			),
		);
	else if (
		(value.ownedResources === "none" || value.ownedResources === "released") &&
		!value.verified
	)
		errors.push(
			issue(
				"cleanup.state.contradictory",
				"cleanup",
				"None or released owned resources must have verified cleanup.",
			),
		);
	else if (value.ownedResources === "unverified" && value.verified)
		errors.push(
			issue(
				"cleanup.state.contradictory",
				"cleanup",
				"Unverified owned resources cannot claim verified cleanup.",
			),
		);
	const evidenceIds = validateStringArray(
		value.evidenceIds,
		"cleanup.evidenceIds",
		errors,
	);
	return { ...value, evidenceIds } as unknown as AgentBrowserCleanupResult;
}

function validateOutcome(
	value: unknown,
	errors: AgentBrowserResultIssue[],
): AgentBrowserOutcomeClaim | null {
	if (!isRecord(value)) {
		errors.push(
			issue("field.required", "outcome", "outcome must be an object."),
		);
		return null;
	}
	if (
		!isOneOf(value.status, [
			"passed",
			"partial",
			"failed",
			"blocked",
			"unsafe",
			"application-safety-stop",
		])
	)
		errors.push(
			issue(
				"outcome.status.invalid",
				"outcome.status",
				"Terminal outcome is invalid.",
			),
		);
	if (!isOneOf(value.finalization, ["done", "not-eligible"]))
		errors.push(
			issue(
				"outcome.finalization.invalid",
				"outcome.finalization",
				"Finalization state is invalid.",
			),
		);
	validateNonEmptyString(value.path, "outcome.path", errors);
	if (value.assertionId !== undefined)
		validateNonEmptyString(value.assertionId, "outcome.assertionId", errors);
	if (value.observationId !== undefined)
		validateNonEmptyString(
			value.observationId,
			"outcome.observationId",
			errors,
		);
	const browserEvidenceIds = validateStringArray(
		value.browserEvidenceIds,
		"outcome.browserEvidenceIds",
		errors,
	);
	const diagnosticEvidenceIds = validateStringArray(
		value.diagnosticEvidenceIds,
		"outcome.diagnosticEvidenceIds",
		errors,
	);
	validateNonEmptyString(value.approvalId, "outcome.approvalId", errors);
	validateNonEmptyString(value.cleanupId, "outcome.cleanupId", errors);
	return {
		...value,
		browserEvidenceIds,
		diagnosticEvidenceIds,
	} as unknown as AgentBrowserOutcomeClaim;
}

function validateClaimReferences(
	outcome: AgentBrowserOutcomeClaim,
	assertionsById: Map<string, AgentBrowserMachineAssertion>,
	observationsById: Map<string, AgentBrowserObservation>,
	evidenceById: Map<string, AgentBrowserEvidence>,
	approvalById: Map<string, AgentBrowserResultApproval>,
	cleanup: AgentBrowserCleanupResult | null,
	errors: AgentBrowserResultIssue[],
): void {
	if (!outcome.assertionId && !outcome.observationId)
		errors.push(
			issue(
				"outcome.claim.missing",
				"outcome",
				"Outcome must link an assertion or observation.",
			),
		);
	const referencedAssertion = outcome.assertionId
		? assertionsById.get(outcome.assertionId)
		: undefined;
	const referencedObservation = outcome.observationId
		? observationsById.get(outcome.observationId)
		: undefined;
	if (outcome.assertionId && !referencedAssertion)
		errors.push(
			issue(
				"outcome.assertion.unknown",
				"outcome.assertionId",
				"Outcome assertion does not exist.",
			),
		);
	if (outcome.observationId && !referencedObservation)
		errors.push(
			issue(
				"outcome.observation.unknown",
				"outcome.observationId",
				"Outcome observation does not exist.",
			),
		);
	for (const claim of [referencedAssertion, referencedObservation]) {
		if (claim && claim.path !== outcome.path)
			errors.push(
				issue(
					"outcome.claim.path.mismatch",
					"outcome.path",
					"Outcome path must match every referenced assertion or observation.",
				),
			);
	}
	validateEvidenceReferences(
		outcome.browserEvidenceIds,
		"browser",
		"outcome.browserEvidenceIds",
		evidenceById,
		errors,
	);
	validateClaimEvidenceReferences(
		outcome.browserEvidenceIds,
		"outcome.browserEvidenceIds",
		[referencedAssertion, referencedObservation],
		errors,
	);
	validateClaimEvidenceReferences(
		outcome.diagnosticEvidenceIds,
		"outcome.diagnosticEvidenceIds",
		[referencedAssertion, referencedObservation],
		errors,
	);
	validateEvidenceReferences(
		outcome.diagnosticEvidenceIds,
		"diagnostic",
		"outcome.diagnosticEvidenceIds",
		evidenceById,
		errors,
	);
	if (!approvalById.has(outcome.approvalId))
		errors.push(
			issue(
				"outcome.approval.unknown",
				"outcome.approvalId",
				"Outcome approval does not exist.",
			),
		);
	if (!cleanup || cleanup.id !== outcome.cleanupId)
		errors.push(
			issue(
				"outcome.cleanup.mismatch",
				"outcome.cleanupId",
				"Outcome must link its cleanup result.",
			),
		);
	if (cleanup) {
		if (outcome.finalization === "done" && cleanup.evidenceIds.length === 0)
			errors.push(
				issue(
					"finalization.cleanup.evidence-required",
					"cleanup.evidenceIds",
					"Successful finalization requires cleanup evidence.",
				),
			);
	}
}

function validateOutcomeState(
	outcome: AgentBrowserOutcomeClaim,
	assertions: AgentBrowserMachineAssertion[],
	observations: AgentBrowserObservation[],
	approvals: AgentBrowserResultApproval[],
	cleanup: AgentBrowserCleanupResult | null,
	errors: AgentBrowserResultIssue[],
): void {
	const referencedAssertion = assertions.find(
		(item) => item.id === outcome.assertionId,
	);
	const referencedApproval = approvals.find(
		(item) => item.id === outcome.approvalId,
	);
	if (outcome.status === "passed") {
		if (referencedAssertion?.status !== "passed")
			errors.push(
				issue(
					"outcome.passed.assertion-required",
					"outcome",
					"Passed outcome requires a passed machine assertion.",
				),
			);
		if (assertions.some((item) => item.status === "failed"))
			errors.push(
				issue(
					"outcome.passed.contradictory-assertion",
					"outcome",
					"Passed outcome cannot include a failed assertion.",
				),
			);
		if (referencedApproval?.decision !== "approved")
			errors.push(
				issue(
					"outcome.passed.approval-required",
					"outcome",
					"Passed outcome requires an approved record.",
				),
			);
	}
	if (outcome.status === "partial" && observations.length === 0)
		errors.push(
			issue(
				"outcome.partial.observation-required",
				"outcome",
				"Partial outcome requires an observation.",
			),
		);
	if (outcome.status === "failed" && referencedAssertion?.status !== "failed")
		errors.push(
			issue(
				"outcome.failed.assertion-required",
				"outcome",
				"Failed outcome requires a failed machine assertion.",
			),
		);
	if (
		outcome.status === "blocked" &&
		referencedApproval?.decision !== "missing" &&
		referencedApproval?.decision !== "rejected"
	)
		errors.push(
			issue(
				"outcome.blocked.approval-required",
				"outcome",
				"Blocked outcome requires missing or rejected approval.",
			),
		);
	if (outcome.finalization === "done") {
		if (outcome.status !== "passed")
			errors.push(
				issue(
					"finalization.status.invalid",
					"outcome.finalization",
					"Only passed results may finalize done.",
				),
			);
		// A verified `none` is eligible: its cleanup evidence attests that this run
		// owned no resources. All other successful results must verify release.
		if (
			!cleanup ||
			!cleanup.verified ||
			(cleanup.ownedResources !== "released" &&
				cleanup.ownedResources !== "none")
		)
			errors.push(
				issue(
					"finalization.cleanup.unverified",
					"cleanup",
					"Successful finalization requires verified release of owned resources.",
				),
			);
	}
}

function validateClaimEvidenceReferences(
	ids: readonly string[],
	path: string,
	claims: readonly (
		| AgentBrowserMachineAssertion
		| AgentBrowserObservation
		| undefined
	)[],
	errors: AgentBrowserResultIssue[],
): void {
	for (const claim of claims) {
		if (!claim) continue;
		for (const id of ids) {
			if (!claim.evidenceIds.includes(id))
				errors.push(
					issue(
						"outcome.evidence.unattached",
						path,
						`Evidence ${id} must be attached to every referenced claim.`,
					),
				);
		}
	}
}

function validateCleanupEvidenceReferences(
	cleanup: AgentBrowserCleanupResult,
	evidenceById: Map<string, AgentBrowserEvidence>,
	errors: AgentBrowserResultIssue[],
): void {
	for (const id of cleanup.evidenceIds) {
		const evidence = evidenceById.get(id);
		if (!evidence || evidence.kind !== "cleanup")
			errors.push(
				issue(
					"cleanup.evidence.invalid",
					"cleanup.evidenceIds",
					`Evidence ${id} must exist and be cleanup evidence.`,
				),
			);
	}
}

function validateEvidenceReferences(
	ids: unknown,
	kind: AgentBrowserEvidence["kind"],
	path: string,
	evidenceById: Map<string, AgentBrowserEvidence>,
	errors: AgentBrowserResultIssue[],
): void {
	if (!Array.isArray(ids)) return;
	if (ids.length === 0)
		errors.push(
			issue(
				"outcome.evidence.missing",
				path,
				"Outcome requires linked evidence.",
			),
		);
	for (const id of ids.filter(
		(item): item is string => typeof item === "string",
	)) {
		const evidence = evidenceById.get(id);
		if (!evidence || evidence.kind !== kind)
			errors.push(
				issue(
					"outcome.evidence.invalid",
					path,
					`Evidence ${id} must exist and be ${kind} evidence.`,
				),
			);
	}
}

function validateUniqueIds(
	items: readonly { id: string }[],
	path: string,
	errors: AgentBrowserResultIssue[],
): void {
	const ids = items.map((item) => item.id);
	if (new Set(ids).size !== ids.length)
		errors.push(
			issue(
				"id.duplicate",
				path,
				"Identifiers must be unique within their collection.",
			),
		);
}

function validateStringArray(
	value: unknown,
	path: string,
	errors: AgentBrowserResultIssue[],
): string[] {
	if (
		!Array.isArray(value) ||
		value.some((item) => typeof item !== "string" || item.trim() === "")
	) {
		errors.push(
			issue(
				"field.invalid-string-array",
				path,
				"Value must be an array of non-empty strings.",
			),
		);
		return [];
	}
	return value;
}

function validateNonEmptyString(
	value: unknown,
	path: string,
	errors: AgentBrowserResultIssue[],
): void {
	if (typeof value !== "string" || value.trim() === "")
		errors.push(
			issue("field.required", path, "Value must be a non-empty string."),
		);
}

function requiredRecord(
	input: Record<string, unknown>,
	key: string,
	errors: AgentBrowserResultIssue[],
): Record<string, unknown> | null {
	if (!isRecord(input[key])) {
		errors.push(issue("field.required", key, `${key} must be an object.`));
		return null;
	}
	return input[key];
}

function isSafeEvidencePath(value: unknown): boolean {
	if (
		typeof value !== "string" ||
		value.length === 0 ||
		value.includes("\\") ||
		/^[A-Za-z]:/.test(value)
	)
		return false;
	const artifactRoot = "/approved-artifacts";
	const resolved = posix.resolve(artifactRoot, value);
	return resolved.startsWith(`${artifactRoot}/`);
}

function isOneOf<T extends string>(
	value: unknown,
	options: readonly T[],
): value is T {
	return typeof value === "string" && options.includes(value as T);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(
	code: string,
	path: string,
	message: string,
): AgentBrowserResultIssue {
	return { code, path, message };
}

function validation(
	errors: AgentBrowserResultIssue[],
): AgentBrowserResultValidation {
	return {
		version: AGENT_BROWSER_RESULT_SCHEMA_VERSION,
		valid: errors.length === 0,
		errors,
	};
}
