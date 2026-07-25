import { posix } from "node:path";
import { FORBIN_REMEDIATION_POLICY } from "../features/forbin-policy.js";

export const FORBIN_REMEDIATION_VERSION = 1;

export type RemediationAction =
	| "finalize"
	| "automatic-repair"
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
	version: typeof FORBIN_REMEDIATION_VERSION;
	valid: boolean;
	action: RemediationAction;
	nextAttempt: number | null;
	subsetRepair: RemediationSubsetRepair | null;
	errors: RemediationIssue[];
	warnings: RemediationIssue[];
	limitations: string[];
}

const LIMITATIONS = [
	"Mechanical evaluation cannot prove semantic criterion or policy mappings, evidence equivalence, correction boundedness, task ownership, approval freshness, or verification adequacy.",
	"The evaluator is pure and stateless: it does not authorize dispatch, persist attempts, inspect review evidence, or replace controller owner-decision gates.",
	"Subset disjointness compares only declared paths, criterion or policy mappings, and verification strings exactly; it cannot prove the absence of semantic coupling.",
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
		["version", "repairMode", "task", "review", "history", "findings"],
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
	if (errors.length > 0) return invalid(errors);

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
		nextAttempt,
		subsetRepair,
		errors: [],
		warnings,
		limitations: LIMITATIONS,
	};
}

function invalid(errors: RemediationIssue[]): RemediationEvaluationResult {
	return {
		version: FORBIN_REMEDIATION_VERSION,
		valid: false,
		action: "ineligible",
		nextAttempt: null,
		subsetRepair: null,
		errors,
		warnings: [],
		limitations: LIMITATIONS,
	};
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
