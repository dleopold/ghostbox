import { createHash } from "node:crypto";
import { posix } from "node:path";
import { FORBIN_REMEDIATION_POLICY } from "../features/forbin-policy.js";

export const FORBIN_REMEDIATION_VERSION = 1;
export const FORBIN_REMEDIATION_EVENT_VERSION = 2;

export type RemediationAction =
	| "finalize"
	| "automatic-repair"
	| "repair-controller-and-retry"
	| "subset-repair"
	| "approval-required"
	| "disabled"
	| "owner-required"
	| "ineligible"
	| "no-progress"
	| "regression"
	| "per-finding-exhausted"
	| "task-budget-exhausted";

export interface RemediationIssue {
	code: string;
	path: string;
	message: string;
}

export interface RemediationSubsetRepair {
	eligibleFindingKeys: string[];
	blockedFindingKeys: string[];
}

export interface RemediationEvaluationResult {
	version:
		| typeof FORBIN_REMEDIATION_VERSION
		| typeof FORBIN_REMEDIATION_EVENT_VERSION;
	valid: boolean;
	action: RemediationAction;
	disposition: "proceed" | "controller-fixable" | "owner-required" | "terminal";
	nextAttempt: number | null;
	subsetRepair: RemediationSubsetRepair | null;
	correction: RemediationControllerCorrection | null;
	normalizedHistory: RemediationNormalizedHistory | null;
	historyDigest: string | null;
	errors: RemediationIssue[];
	warnings: RemediationIssue[];
	limitations: string[];
}

export interface RemediationControllerCorrection {
	kind: "replace-transition-resolved-keys";
	path: "history.resolvedFindingKeys";
	value: string[];
	retryAttempt: "1/1";
	requires: [
		"canonical-review-record",
		"unchanged-state-digests",
		"write-boundary-not-reached",
		"authorization-not-consumed",
	];
}

export interface RemediationNormalizedHistory {
	completedPasses: number;
	previousPassMadeProgress: boolean;
	resolvedFindingKeys: string[];
	immediatelyPriorFindingKeys: string[];
	newFindingKeyStreak: number;
	remediationPassesByFinding: Record<string, number>;
}

const LIMITATIONS = [
	"Mechanical evaluation cannot prove semantic criterion or policy mappings, evidence equivalence, correction boundedness, task ownership, approval freshness, or verification adequacy.",
	"The evaluator is pure and stateless: it does not authorize dispatch, persist attempts, inspect review evidence, or replace controller owner-decision gates.",
	"Subset disjointness compares only declared paths, criterion or policy mappings, and verification strings exactly; it cannot prove the absence of semantic coupling.",
	"Version 2 derives transition history mechanically from ordered prior-review finding-key snapshots; semantic re-keying and finding equivalence remain reviewer/controller responsibilities.",
];

const comparisonValues = ["new", "narrowed", "unchanged", "regressed"] as const;

export function evaluateForbinRemediationInput(
	input: string,
): RemediationEvaluationResult {
	try {
		return evaluateForbinRemediation(JSON.parse(input));
	} catch {
		return invalid([
			issue(
				"input.malformed-json",
				"$",
				"Input must be a single JSON envelope.",
			),
		]);
	}
}

export function evaluateForbinRemediation(
	input: unknown,
): RemediationEvaluationResult {
	if (isRecord(input) && input.version === FORBIN_REMEDIATION_EVENT_VERSION)
		return evaluateEventDerivedRemediation(input);
	return evaluateForbinRemediationV1(input);
}

function evaluateForbinRemediationV1(
	input: unknown,
): RemediationEvaluationResult {
	const errors: RemediationIssue[] = [];
	if (!isRecord(input))
		return invalid([
			issue("envelope.invalid", "$", "Envelope must be an object."),
		]);
	if (input.version !== FORBIN_REMEDIATION_VERSION)
		errors.push(
			issue(
				"version.unsupported",
				"version",
				`Version must be ${FORBIN_REMEDIATION_VERSION}.`,
			),
		);
	rejectUnknownKeys(
		input,
		[
			"version",
			"repairMode",
			"task",
			"review",
			"history",
			"findings",
			"recovery",
		],
		"$",
		errors,
	);

	const repairMode = Object.hasOwn(input, "repairMode")
		? input.repairMode
		: FORBIN_REMEDIATION_POLICY.defaultMode;
	if (!FORBIN_REMEDIATION_POLICY.modes.includes(repairMode as never))
		errors.push(
			issue(
				"repair-mode.invalid",
				"repairMode",
				`repairMode must be one of: ${FORBIN_REMEDIATION_POLICY.modes.join(", ")}.`,
			),
		);

	const task = requiredRecord(input, "task", errors);
	if (task)
		rejectUnknownKeys(task, ["taskId", "acceptanceCriteria"], "task", errors);
	const criteria = task
		? validateStringArray(
				task.acceptanceCriteria,
				"task.acceptanceCriteria",
				errors,
			)
		: [];
	if (task) validateNonEmptyString(task.taskId, "task.taskId", errors);

	const review = requiredRecord(input, "review", errors);
	if (review) rejectUnknownKeys(review, ["outcome"], "review", errors);
	const outcome = review?.outcome;
	if (outcome !== "passed" && outcome !== "must-fix")
		errors.push(
			issue(
				"review-outcome.invalid",
				"review.outcome",
				'review.outcome must be "passed" or "must-fix".',
			),
		);

	const history = requiredRecord(input, "history", errors);
	if (history)
		rejectUnknownKeys(
			history,
			[
				"completedPasses",
				"previousPassMadeProgress",
				"resolvedFindingKeys",
				"immediatelyPriorFindingKeys",
				"newFindingKeyStreak",
				"priorReviewFindingKeySets",
			],
			"history",
			errors,
		);
	const completedPasses = history?.completedPasses;
	if (!isNonNegativeInteger(completedPasses))
		errors.push(
			issue(
				"history.completed-passes.invalid",
				"history.completedPasses",
				"history.completedPasses must be a non-negative integer.",
			),
		);
	const previousPassMadeProgress = history?.previousPassMadeProgress;
	if (typeof previousPassMadeProgress !== "boolean")
		errors.push(
			issue(
				"history.previous-progress.invalid",
				"history.previousPassMadeProgress",
				"history.previousPassMadeProgress must be a boolean.",
			),
		);
	const resolvedFindingKeys = history
		? validateStringArray(
				history.resolvedFindingKeys,
				"history.resolvedFindingKeys",
				errors,
			)
		: [];
	if (new Set(resolvedFindingKeys).size !== resolvedFindingKeys.length)
		errors.push(
			issue(
				"history.resolved-keys.duplicate",
				"history.resolvedFindingKeys",
				"history.resolvedFindingKeys must be unique.",
			),
		);
	const immediatelyPriorFindingKeys = history
		? validateStringArray(
				history.immediatelyPriorFindingKeys,
				"history.immediatelyPriorFindingKeys",
				errors,
			)
		: [];
	if (
		new Set(immediatelyPriorFindingKeys).size !==
		immediatelyPriorFindingKeys.length
	)
		errors.push(
			issue(
				"history.immediately-prior-keys.duplicate",
				"history.immediatelyPriorFindingKeys",
				"history.immediatelyPriorFindingKeys must be unique.",
			),
		);
	const newFindingKeyStreak = history?.newFindingKeyStreak;
	if (!isNonNegativeInteger(newFindingKeyStreak))
		errors.push(
			issue(
				"history.new-finding-streak.invalid",
				"history.newFindingKeyStreak",
				"history.newFindingKeyStreak must be a non-negative integer.",
			),
		);
	const priorReviewFindingKeySets =
		history && Object.hasOwn(history, "priorReviewFindingKeySets")
			? validateFindingKeyHistory(history.priorReviewFindingKeySets, errors)
			: null;

	const findings = Array.isArray(input.findings) ? input.findings : null;
	if (!findings)
		errors.push(
			issue("findings.invalid", "findings", "findings must be an array."),
		);
	const parsedFindings = (findings ?? []).map((finding, index) =>
		parseFinding(finding, index, criteria, errors),
	);
	if (outcome === "passed" && findings && findings.length !== 0)
		errors.push(
			issue(
				"findings.unexpected-for-pass",
				"findings",
				"A passed review must not include must-fix findings.",
			),
		);
	if (outcome === "must-fix" && findings && findings.length === 0)
		errors.push(
			issue(
				"findings.required-for-must-fix",
				"findings",
				"A must-fix review requires at least one finding.",
			),
		);
	const findingKeys = parsedFindings.flatMap((finding) =>
		finding ? [finding.key] : [],
	);
	if (new Set(findingKeys).size !== findingKeys.length)
		errors.push(
			issue(
				"finding-key.duplicate",
				"findings",
				"Finding keys must be unique.",
			),
		);
	const currentFindingKeys = new Set(findingKeys);
	if (priorReviewFindingKeySets) {
		validateChronologicalFindingHistory(
			[...priorReviewFindingKeySets, findingKeys],
			errors,
		);
		const provenanceImmediate = priorReviewFindingKeySets.at(-1) ?? [];
		if (!sameKeySet(provenanceImmediate, immediatelyPriorFindingKeys))
			errors.push(
				issue(
					"history.provenance.immediate-mismatch",
					"history.priorReviewFindingKeySets",
					"The final canonical prior-review snapshot must exactly match history.immediatelyPriorFindingKeys.",
				),
			);
	}
	for (const key of resolvedFindingKeys) {
		if (currentFindingKeys.has(key))
			errors.push(
				issue(
					"history.resolved-keys.current-overlap",
					"history.resolvedFindingKeys",
					`Resolved finding key "${key}" must not remain a current finding.`,
				),
			);
		if (!immediatelyPriorFindingKeys.includes(key))
			errors.push(
				issue(
					"history.resolved-keys.not-immediately-prior",
					"history.resolvedFindingKeys",
					`Resolved finding key "${key}" must be present in history.immediatelyPriorFindingKeys.`,
				),
			);
	}
	const recovery = parseRecoveryEvidence(input.recovery, errors);
	if (errors.length > 0) {
		const correction = controllerHistoryCorrection({
			errors,
			resolvedFindingKeys,
			immediatelyPriorFindingKeys,
			currentFindingKeys,
			priorReviewFindingKeySets,
			recovery,
		});
		if (correction) return controllerFixable(errors, correction);
		return invalid(errors);
	}

	const validCompletedPasses = completedPasses as number;
	const nextAttempt = outcome === "must-fix" ? validCompletedPasses + 1 : null;
	const warnings: RemediationIssue[] = [];
	if (nextAttempt === FORBIN_REMEDIATION_POLICY.passFiveWarning)
		warnings.push(
			issue(
				"attempt.extended-remediation-checkpoint",
				"history.completedPasses",
				`Attempt ${nextAttempt} is the visible extended-remediation checkpoint; bounded handling remains available.`,
			),
		);
	if (
		(newFindingKeyStreak as number) >= 3 &&
		parsedFindings.some((finding) => finding?.comparison === "new")
	)
		warnings.push(
			issue(
				"finding.novelty-streak",
				"history.newFindingKeyStreak",
				"New finding keys appeared in three consecutive re-reviews; this is a warning, not a terminal condition.",
			),
		);
	if (outcome === "passed") return result("finalize", null, warnings, null);
	if (repairMode === "off")
		return result("disabled", nextAttempt, warnings, null);

	const validFindings = parsedFindings as ParsedFinding[];
	if (validFindings.some((finding) => finding.comparison === "regressed"))
		return result("regression", nextAttempt, warnings, null);
	if (validCompletedPasses >= FORBIN_REMEDIATION_POLICY.maxPassesPerTask)
		return result("task-budget-exhausted", nextAttempt, warnings, null);
	if (
		validFindings.some(
			(finding) =>
				finding.remediationPasses >=
				FORBIN_REMEDIATION_POLICY.maxUnresolvedPassesPerFinding,
		)
	)
		return result("per-finding-exhausted", nextAttempt, warnings, null);

	const currentProgress =
		resolvedFindingKeys.length > 0 ||
		validFindings.some((finding) => finding.comparison === "narrowed");
	if (validCompletedPasses > 0 && !currentProgress)
		return result("no-progress", nextAttempt, warnings, null);
	if (
		validCompletedPasses > 0 &&
		validFindings.some((finding) => finding.comparison === "new") &&
		!previousPassMadeProgress
	)
		return result("no-progress", nextAttempt, warnings, null);

	const eligibleFindings = validFindings.filter(
		(finding) =>
			finding.scope === "owned" && finding.ownerDecisionDomains.length === 0,
	);
	const blockedFindings = validFindings.filter(
		(finding) => !eligibleFindings.includes(finding),
	);
	if (blockedFindings.length === 0) {
		if (repairMode === "ask")
			return result("approval-required", nextAttempt, warnings, null);
		return result("automatic-repair", nextAttempt, warnings, null);
	}
	if (
		eligibleFindings.length === 0 ||
		!subsetsDisjoint(eligibleFindings, blockedFindings)
	) {
		if (
			blockedFindings.some((finding) => finding.ownerDecisionDomains.length > 0)
		)
			return result("owner-required", nextAttempt, warnings, null);
		return result("ineligible", nextAttempt, warnings, null);
	}
	const subsetRepair = {
		eligibleFindingKeys: eligibleFindings.map((finding) => finding.key),
		blockedFindingKeys: blockedFindings.map((finding) => finding.key),
	};
	if (repairMode === "ask")
		return result("approval-required", nextAttempt, warnings, subsetRepair);
	return result("subset-repair", nextAttempt, warnings, subsetRepair);
}

function evaluateEventDerivedRemediation(
	input: Record<string, unknown>,
): RemediationEvaluationResult {
	const errors: RemediationIssue[] = [];
	rejectUnknownKeys(
		input,
		["version", "repairMode", "task", "review", "history", "findings"],
		"$",
		errors,
	);
	const history = requiredRecord(input, "history", errors);
	if (history)
		rejectUnknownKeys(
			history,
			["priorReviewFindingKeySets"],
			"history",
			errors,
		);
	const priorReviewFindingKeySets = validateFindingKeyHistory(
		history?.priorReviewFindingKeySets,
		errors,
	);
	const findings = Array.isArray(input.findings) ? input.findings : null;
	if (!findings)
		errors.push(
			issue("findings.invalid", "findings", "findings must be an array."),
		);
	const currentFindingKeys: string[] = [];
	for (const [index, finding] of (findings ?? []).entries()) {
		if (!isRecord(finding)) continue;
		rejectUnknownKeys(
			finding,
			[
				"key",
				"evidence",
				"mapping",
				"correction",
				"scope",
				"paths",
				"verification",
				"comparison",
				"ownerDecisionDomains",
			],
			`findings[${index}]`,
			errors,
		);
		if (typeof finding.key === "string" && finding.key.trim().length > 0)
			currentFindingKeys.push(finding.key);
	}
	if (new Set(currentFindingKeys).size !== currentFindingKeys.length)
		errors.push(
			issue(
				"finding-key.duplicate",
				"findings",
				"Finding keys must be unique.",
			),
		);

	const immediatelyPriorFindingKeys = priorReviewFindingKeySets.at(-1) ?? [];
	const currentFindingKeySet = new Set(currentFindingKeys);
	const resolvedFindingKeys = immediatelyPriorFindingKeys.filter(
		(key) => !currentFindingKeySet.has(key),
	);
	validateChronologicalFindingHistory(
		[...priorReviewFindingKeySets, currentFindingKeys],
		errors,
	);
	const allEarlierKeys = new Set(priorReviewFindingKeySets.flat());
	for (const [index, finding] of (findings ?? []).entries()) {
		if (!isRecord(finding) || typeof finding.key !== "string") continue;
		if (allEarlierKeys.has(finding.key) && finding.comparison === "new")
			errors.push(
				issue(
					"finding.comparison.historical-key-new",
					`findings[${index}].comparison`,
					`Historical finding key "${finding.key}" cannot be classified as new.`,
				),
			);
	}
	if (errors.length > 0)
		return invalid(errors, FORBIN_REMEDIATION_EVENT_VERSION);

	const remediationPassesByFinding = Object.fromEntries(
		currentFindingKeys.map((key) => [
			key,
			countConsecutivePriorPasses(priorReviewFindingKeySets, key),
		]),
	);
	const previousPassMadeProgress =
		resolvedFindingKeys.length > 0 ||
		(findings ?? []).some(
			(finding) => isRecord(finding) && finding.comparison === "narrowed",
		);
	const normalizedHistory: RemediationNormalizedHistory = {
		completedPasses: priorReviewFindingKeySets.length,
		previousPassMadeProgress,
		resolvedFindingKeys,
		immediatelyPriorFindingKeys,
		newFindingKeyStreak: deriveNewFindingKeyStreak([
			...priorReviewFindingKeySets,
			currentFindingKeys,
		]),
		remediationPassesByFinding,
	};
	const normalizedFindings = (findings ?? []).map((finding) => ({
		...(finding as Record<string, unknown>),
		remediationPasses:
			remediationPassesByFinding[
				(finding as Record<string, unknown>).key as string
			] ?? 0,
	}));
	const normalizedEnvelope = {
		version: FORBIN_REMEDIATION_VERSION,
		...(Object.hasOwn(input, "repairMode")
			? { repairMode: input.repairMode }
			: {}),
		task: input.task,
		review: input.review,
		history: {
			completedPasses: normalizedHistory.completedPasses,
			previousPassMadeProgress: normalizedHistory.previousPassMadeProgress,
			resolvedFindingKeys: normalizedHistory.resolvedFindingKeys,
			immediatelyPriorFindingKeys:
				normalizedHistory.immediatelyPriorFindingKeys,
			newFindingKeyStreak: normalizedHistory.newFindingKeyStreak,
		},
		findings: normalizedFindings,
	};
	const evaluated = evaluateForbinRemediationV1(normalizedEnvelope);
	return {
		...evaluated,
		version: FORBIN_REMEDIATION_EVENT_VERSION,
		normalizedHistory,
		historyDigest: canonicalDigest({
			priorReviewFindingKeySets,
			currentFindingKeys,
			normalizedHistory,
		}),
	};
}

interface RecoveryEvidence {
	attempt: 1;
	baselineStateDigest: string;
	currentStateDigest: string;
	canonicalReviewRecordId: string;
	canonicalReviewRecordDigest: string;
	canonicalRecordAvailable: boolean;
	writeBoundaryReached: false;
	writesObserved: false;
	authorizationConsumed: false;
}

function parseRecoveryEvidence(
	value: unknown,
	errors: RemediationIssue[],
): RecoveryEvidence | null {
	if (value === undefined) return null;
	if (!isRecord(value)) {
		errors.push(
			issue("recovery.invalid", "recovery", "recovery must be an object."),
		);
		return null;
	}
	rejectUnknownKeys(
		value,
		[
			"attempt",
			"baselineStateDigest",
			"currentStateDigest",
			"canonicalReviewRecordId",
			"canonicalReviewRecordDigest",
			"canonicalRecordAvailable",
			"writeBoundaryReached",
			"writesObserved",
			"authorizationConsumed",
		],
		"recovery",
		errors,
	);
	if (value.attempt !== 1)
		errors.push(
			issue(
				"recovery.attempt.invalid",
				"recovery.attempt",
				"A controller correction must be the sole retry attempt 1/1.",
			),
		);
	for (const key of [
		"baselineStateDigest",
		"currentStateDigest",
		"canonicalReviewRecordId",
	] as const)
		validateNonEmptyString(value[key], `recovery.${key}`, errors);
	for (const key of [
		"baselineStateDigest",
		"currentStateDigest",
		"canonicalReviewRecordDigest",
	] as const)
		if (typeof value[key] !== "string" || !/^[a-f0-9]{64}$/.test(value[key]))
			errors.push(
				issue(
					"recovery.digest.invalid",
					`recovery.${key}`,
					`${key} must be a lowercase SHA-256 digest.`,
				),
			);
	if (value.baselineStateDigest !== value.currentStateDigest)
		errors.push(
			issue(
				"recovery.state-changed",
				"recovery.currentStateDigest",
				"Controller correction requires identical baseline and current state digests.",
			),
		);
	if (value.canonicalRecordAvailable !== true)
		errors.push(
			issue(
				"recovery.canonical-record-unavailable",
				"recovery.canonicalRecordAvailable",
				"The exact canonical review record must remain available.",
			),
		);
	for (const key of [
		"writeBoundaryReached",
		"writesObserved",
		"authorizationConsumed",
	] as const)
		if (value[key] !== false)
			errors.push(
				issue(
					`recovery.${key}.unsafe`,
					`recovery.${key}`,
					`${key} must be false for controller correction.`,
				),
			);
	if (errors.some((error) => error.path.startsWith("recovery"))) return null;
	return value as unknown as RecoveryEvidence;
}

function controllerHistoryCorrection(input: {
	errors: RemediationIssue[];
	resolvedFindingKeys: string[];
	immediatelyPriorFindingKeys: string[];
	currentFindingKeys: Set<string>;
	priorReviewFindingKeySets: string[][] | null;
	recovery: RecoveryEvidence | null;
}): RemediationControllerCorrection | null {
	if (
		input.recovery !== null ||
		input.errors.length === 0 ||
		input.errors.some(
			(error) => error.code !== "history.resolved-keys.not-immediately-prior",
		)
	)
		return null;
	if (input.priorReviewFindingKeySets === null) return null;
	const olderCanonicalKeys = new Set(
		input.priorReviewFindingKeySets.slice(0, -1).flat(),
	);
	const removedKeys = input.resolvedFindingKeys.filter(
		(key) => !input.immediatelyPriorFindingKeys.includes(key),
	);
	if (
		removedKeys.length === 0 ||
		removedKeys.some((key) => !olderCanonicalKeys.has(key))
	)
		return null;
	const value = input.resolvedFindingKeys.filter(
		(key) =>
			input.immediatelyPriorFindingKeys.includes(key) &&
			!input.currentFindingKeys.has(key),
	);
	return {
		kind: "replace-transition-resolved-keys",
		path: "history.resolvedFindingKeys",
		value,
		retryAttempt: "1/1",
		requires: [
			"canonical-review-record",
			"unchanged-state-digests",
			"write-boundary-not-reached",
			"authorization-not-consumed",
		],
	};
}

function validateFindingKeyHistory(
	value: unknown,
	errors: RemediationIssue[],
): string[][] {
	if (!Array.isArray(value)) {
		errors.push(
			issue(
				"history.prior-reviews.invalid",
				"history.priorReviewFindingKeySets",
				"history.priorReviewFindingKeySets must be an array of prior-review finding-key arrays.",
			),
		);
		return [];
	}
	return value.map((entry, index) => {
		const keys = validateStringArray(
			entry,
			`history.priorReviewFindingKeySets[${index}]`,
			errors,
		);
		if (new Set(keys).size !== keys.length)
			errors.push(
				issue(
					"history.prior-review-keys.duplicate",
					`history.priorReviewFindingKeySets[${index}]`,
					"Each prior-review finding-key set must contain unique keys.",
				),
			);
		return keys;
	});
}

function validateChronologicalFindingHistory(
	snapshots: string[][],
	errors: RemediationIssue[],
): void {
	const seen = new Set<string>();
	let active = new Set<string>();
	for (const [index, snapshot] of snapshots.entries()) {
		const path =
			index === snapshots.length - 1
				? "findings"
				: `history.priorReviewFindingKeySets[${index}]`;
		if (index < snapshots.length - 1 && snapshot.length === 0)
			errors.push(
				issue(
					"history.review-after-passed",
					path,
					"An empty passed-review snapshot is terminal and cannot be followed by another review.",
				),
			);
		for (const key of snapshot)
			if (seen.has(key) && !active.has(key))
				errors.push(
					issue(
						"history.finding-reappeared",
						path,
						`Finding key "${key}" reappeared after an earlier review resolved it; semantic lineage requires explicit owner/controller judgment.`,
					),
				);
		for (const key of snapshot) seen.add(key);
		active = new Set(snapshot);
	}
}

function sameKeySet(left: string[], right: string[]): boolean {
	return (
		left.length === right.length &&
		left.every((key) => right.includes(key)) &&
		right.every((key) => left.includes(key))
	);
}

function countConsecutivePriorPasses(history: string[][], key: string): number {
	let count = 0;
	for (let index = history.length - 1; index >= 0; index -= 1) {
		if (!history[index].includes(key)) break;
		count += 1;
	}
	return count;
}

function deriveNewFindingKeyStreak(snapshots: string[][]): number {
	const seen = new Set<string>();
	let streak = 0;
	for (const snapshot of snapshots) {
		const introduced = snapshot.some((key) => !seen.has(key));
		for (const key of snapshot) seen.add(key);
		streak = introduced ? streak + 1 : 0;
	}
	return streak;
}

function findingMappingId(finding: ParsedFinding): string {
	return finding.criterion !== null
		? `criterion:${finding.criterion}`
		: `policy:${finding.policy}`;
}

function subsetsDisjoint(
	eligibleFindings: ParsedFinding[],
	blockedFindings: ParsedFinding[],
): boolean {
	const blockedPaths = blockedFindings.flatMap((finding) => finding.paths);
	const blockedMappings = new Set(blockedFindings.map(findingMappingId));
	const blockedVerifications = new Set(
		blockedFindings.map((finding) => finding.verification),
	);
	return eligibleFindings.every(
		(finding) =>
			finding.paths.every(
				(path) =>
					!blockedPaths.some((blockedPath) => pathsOverlap(path, blockedPath)),
			) &&
			!blockedMappings.has(findingMappingId(finding)) &&
			!blockedVerifications.has(finding.verification),
	);
}

function pathsOverlap(left: string, right: string): boolean {
	return (
		left === right ||
		left.startsWith(`${right}/`) ||
		right.startsWith(`${left}/`)
	);
}

interface ParsedFinding {
	key: string;
	scope: string;
	paths: string[];
	verification: string;
	criterion: string | null;
	policy: string | null;
	comparison: (typeof comparisonValues)[number];
	remediationPasses: number;
	ownerDecisionDomains: string[];
}

function parseFinding(
	value: unknown,
	index: number,
	criteria: string[],
	errors: RemediationIssue[],
): ParsedFinding | null {
	const path = `findings[${index}]`;
	if (!isRecord(value)) {
		errors.push(
			issue("finding.invalid", path, "Each finding must be an object."),
		);
		return null;
	}
	rejectUnknownKeys(
		value,
		[
			"key",
			"evidence",
			"mapping",
			"correction",
			"scope",
			"paths",
			"verification",
			"comparison",
			"remediationPasses",
			"ownerDecisionDomains",
		],
		path,
		errors,
	);
	validateNonEmptyString(value.key, `${path}.key`, errors);
	validateNonEmptyString(value.evidence, `${path}.evidence`, errors);
	validateNonEmptyString(value.correction, `${path}.correction`, errors);
	validateNonEmptyString(value.verification, `${path}.verification`, errors);
	const paths = validateStringArray(value.paths, `${path}.paths`, errors);
	if (Array.isArray(value.paths) && paths.length === 0)
		errors.push(
			issue(
				"finding.paths.empty",
				`${path}.paths`,
				"finding.paths must name at least one exact path.",
			),
		);
	for (const [pathIndex, findingPath] of paths.entries())
		if (!isCanonicalRepositoryPath(findingPath))
			errors.push(
				issue(
					"finding.path.non-canonical",
					`${path}.paths[${pathIndex}]`,
					"finding paths must be canonical repository-relative POSIX paths without aliases, traversal, or trailing separators.",
				),
			);
	let criterion: string | null = null;
	let policy: string | null = null;
	const mapping = requiredRecord(value, "mapping", errors, path);
	if (mapping) {
		rejectUnknownKeys(
			mapping,
			["criterion", "policy"],
			`${path}.mapping`,
			errors,
		);
		const hasCriterion = typeof mapping.criterion === "string";
		const hasPolicy = typeof mapping.policy === "string";
		if (hasCriterion === hasPolicy)
			errors.push(
				issue(
					"finding.mapping.invalid",
					`${path}.mapping`,
					"A finding mapping must contain exactly one of criterion or policy.",
				),
			);
		if (hasCriterion && !criteria.includes(mapping.criterion as string))
			errors.push(
				issue(
					"finding.mapping.unknown-criterion",
					`${path}.mapping.criterion`,
					"The criterion mapping must name task.acceptanceCriteria.",
				),
			);
		if (hasCriterion) criterion = mapping.criterion as string;
		if (hasPolicy) {
			validateNonEmptyString(mapping.policy, `${path}.mapping.policy`, errors);
			policy = mapping.policy as string;
		}
	}
	const scope = value.scope;
	if (scope !== "owned" && scope !== "expanded")
		errors.push(
			issue(
				"finding.scope.invalid",
				`${path}.scope`,
				'finding.scope must be "owned" or "expanded".',
			),
		);
	const comparison = value.comparison;
	if (!comparisonValues.includes(comparison as never))
		errors.push(
			issue(
				"finding.comparison.invalid",
				`${path}.comparison`,
				`finding.comparison must be one of: ${comparisonValues.join(", ")}.`,
			),
		);
	const remediationPasses = value.remediationPasses;
	if (!isNonNegativeInteger(remediationPasses))
		errors.push(
			issue(
				"finding.remediation-passes.invalid",
				`${path}.remediationPasses`,
				"finding.remediationPasses must be a non-negative integer.",
			),
		);
	const ownerDecisionDomains = validateStringArray(
		value.ownerDecisionDomains,
		`${path}.ownerDecisionDomains`,
		errors,
	);
	for (const domain of ownerDecisionDomains)
		if (
			!FORBIN_REMEDIATION_POLICY.ownerDecisionDomains.includes(domain as never)
		)
			errors.push(
				issue(
					"finding.owner-domain.invalid",
					`${path}.ownerDecisionDomains`,
					`Unknown owner-decision domain "${domain}".`,
				),
			);
	if (
		typeof value.key !== "string" ||
		(scope !== "owned" && scope !== "expanded") ||
		!comparisonValues.includes(comparison as never) ||
		!isNonNegativeInteger(remediationPasses) ||
		paths.length === 0 ||
		typeof value.verification !== "string"
	)
		return null;
	return {
		key: value.key,
		scope,
		paths,
		verification: value.verification as string,
		criterion,
		policy,
		comparison: comparison as ParsedFinding["comparison"],
		remediationPasses,
		ownerDecisionDomains,
	};
}

function isCanonicalRepositoryPath(value: string): boolean {
	return (
		value !== "." &&
		!value.includes("\\") &&
		!posix.isAbsolute(value) &&
		!value.endsWith("/") &&
		posix.normalize(value) === value &&
		!value.startsWith("../")
	);
}

function result(
	action: RemediationAction,
	nextAttempt: number | null,
	warnings: RemediationIssue[],
	subsetRepair: RemediationSubsetRepair | null,
): RemediationEvaluationResult {
	return {
		version: FORBIN_REMEDIATION_VERSION,
		valid: true,
		action,
		disposition:
			action === "owner-required"
				? "owner-required"
				: [
							"disabled",
							"ineligible",
							"no-progress",
							"regression",
							"per-finding-exhausted",
							"task-budget-exhausted",
						].includes(action)
					? "terminal"
					: "proceed",
		nextAttempt,
		subsetRepair,
		correction: null,
		normalizedHistory: null,
		historyDigest: null,
		errors: [],
		warnings,
		limitations: LIMITATIONS,
	};
}

function controllerFixable(
	errors: RemediationIssue[],
	correction: RemediationControllerCorrection,
): RemediationEvaluationResult {
	return {
		version: FORBIN_REMEDIATION_VERSION,
		valid: false,
		action: "repair-controller-and-retry",
		disposition: "controller-fixable",
		nextAttempt: null,
		subsetRepair: null,
		correction,
		normalizedHistory: null,
		historyDigest: null,
		errors,
		warnings: [],
		limitations: LIMITATIONS,
	};
}

function invalid(
	errors: RemediationIssue[],
	version:
		| typeof FORBIN_REMEDIATION_VERSION
		| typeof FORBIN_REMEDIATION_EVENT_VERSION = FORBIN_REMEDIATION_VERSION,
): RemediationEvaluationResult {
	return {
		version,
		valid: false,
		action: "ineligible",
		disposition: "terminal",
		nextAttempt: null,
		subsetRepair: null,
		correction: null,
		normalizedHistory: null,
		historyDigest: null,
		errors,
		warnings: [],
		limitations: LIMITATIONS,
	};
}

function canonicalDigest(value: unknown): string {
	return createHash("sha256")
		.update(JSON.stringify(canonicalize(value)))
		.digest("hex");
}

function canonicalize(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(canonicalize);
	if (!isRecord(value)) return value ?? null;
	return Object.fromEntries(
		Object.keys(value)
			.sort()
			.map((key) => [key, canonicalize(value[key])]),
	);
}

function issue(code: string, path: string, message: string): RemediationIssue {
	return { code, path, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function requiredRecord(
	input: Record<string, unknown>,
	key: string,
	errors: RemediationIssue[],
	prefix = "",
): Record<string, unknown> | null {
	const path = prefix ? `${prefix}.${key}` : key;
	if (!isRecord(input[key])) {
		errors.push(issue("field.required", path, `${path} must be an object.`));
		return null;
	}
	return input[key];
}

function validateNonEmptyString(
	value: unknown,
	path: string,
	errors: RemediationIssue[],
): void {
	if (typeof value !== "string" || value.trim().length === 0)
		errors.push(
			issue("field.required", path, `${path} must be a non-empty string.`),
		);
}

function validateStringArray(
	value: unknown,
	path: string,
	errors: RemediationIssue[],
	required = true,
): string[] {
	if (value === undefined && !required) return [];
	if (
		!Array.isArray(value) ||
		value.some((item) => typeof item !== "string" || item.trim().length === 0)
	) {
		errors.push(
			issue(
				"field.invalid-string-array",
				path,
				`${path} must be an array of non-empty strings.`,
			),
		);
		return [];
	}
	return value;
}

function rejectUnknownKeys(
	value: Record<string, unknown>,
	allowedKeys: readonly string[],
	path: string,
	errors: RemediationIssue[],
): void {
	const allowed = new Set(allowedKeys);
	for (const key of Object.keys(value))
		if (!allowed.has(key))
			errors.push(
				issue(
					"field.unknown",
					path === "$" ? key : `${path}.${key}`,
					`Unknown field "${key}" is not allowed.`,
				),
			);
}
