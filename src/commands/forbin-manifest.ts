import {
	FORBIN_SPLIT_POLICY,
	type ForbinSplitIssueDisposition,
} from "../features/forbin-policy.js";

export const FORBIN_MANIFEST_VERSION = 1;

export interface ManifestValidationIssue {
	code: string;
	path: string;
	message: string;
}

export interface ManifestLifecycleIssue extends ManifestValidationIssue {
	disposition: ForbinSplitIssueDisposition;
}

export interface ForbinOrderCorrection {
	executionOrder: string[];
	resultingQueue: string[];
}

export interface ManifestValidationResult {
	version: typeof FORBIN_MANIFEST_VERSION;
	valid: boolean;
	automaticEligible: boolean;
	revisionClassification: "not-needed" | "eligible" | "terminal";
	revisionEligible: boolean;
	revisionBlockers: ManifestValidationIssue[];
	orderCorrection: ForbinOrderCorrection | null;
	projectedGeneratedTaskUsage: number | null;
	errors: ManifestValidationIssue[];
	policyFailures: ManifestValidationIssue[];
	issues: ManifestLifecycleIssue[];
	limitations: string[];
}

const LIMITATIONS = [
	"Mechanical validation does not prove semantic scope preservation, intent clarity, approval freshness, one-attempt consumption, or race-free queue accounting.",
	"Validation is stateless and does not authorize materialization, persist usage, lock a queue, or provide replay protection.",
	"Revision eligibility only identifies a narrow mechanically correctable error class; it does not prove that choosing a correction is semantically unambiguous, in scope, fresh, or safe.",
	"A computed order correction proves only canonical mechanical determinism from the manifest itself, not semantic ordering intent, current task or queue state, or approval freshness.",
];
const taskIdPattern = /^[A-Za-z][A-Za-z0-9_-]*-[1-9]\d*(?:\.[1-9]\d*)*$/;

export function validateForbinManifestInput(
	input: string,
): ManifestValidationResult {
	try {
		return validateForbinManifest(JSON.parse(input));
	} catch {
		return result(
			[
				issue(
					"input.malformed-json",
					"$",
					"Input must be a single JSON envelope.",
				),
			],
			[],
			null,
			null,
		);
	}
}

export function validateForbinManifest(
	input: unknown,
): ManifestValidationResult {
	const errors: ManifestValidationIssue[] = [];
	const policyFailures: ManifestValidationIssue[] = [];
	if (!isRecord(input)) {
		return result(
			[issue("envelope.invalid", "$", "Envelope must be an object.")],
			[],
			null,
			null,
		);
	}
	if (input.version !== FORBIN_MANIFEST_VERSION) {
		errors.push(
			issue(
				"version.unsupported",
				"version",
				`Version must be ${FORBIN_MANIFEST_VERSION}.`,
			),
		);
	}
	if (!FORBIN_SPLIT_POLICY.modes.includes(input.splitMode as never)) {
		errors.push(
			issue(
				"split-mode.invalid",
				"splitMode",
				`splitMode must be one of: ${FORBIN_SPLIT_POLICY.modes.join(", ")}.`,
			),
		);
	}

	const lineage = requiredRecord(input, "lineage", errors);
	if (lineage) {
		validateTaskId(lineage.rootTaskId, "lineage.rootTaskId", errors);
		validateTaskId(
			lineage.immediateParentTaskId,
			"lineage.immediateParentTaskId",
			errors,
		);
	}
	const splitDepth = input.splitDepth;
	if (!isPositiveInteger(splitDepth)) {
		errors.push(
			issue(
				"split-depth.invalid",
				"splitDepth",
				"splitDepth must be a positive integer.",
			),
		);
	}
	const usage = input.invocationGeneratedTaskUsage;
	if (!isNonNegativeInteger(usage)) {
		errors.push(
			issue(
				"invocation-usage.invalid",
				"invocationGeneratedTaskUsage",
				"invocationGeneratedTaskUsage must be a non-negative integer.",
			),
		);
	}
	validateNonEmptyString(input.rationale, "rationale", errors);
	const resultingQueue = validateStringArray(
		input.resultingQueue,
		"resultingQueue",
		errors,
	);

	const parentCriteria = validateStringArray(
		input.parentCriteria,
		"parentCriteria",
		errors,
	);
	const parentCriteriaSet = new Set(parentCriteria);
	if (parentCriteriaSet.size !== parentCriteria.length) {
		errors.push(
			issue(
				"parent-criteria.duplicate",
				"parentCriteria",
				"parentCriteria must contain unique identifiers.",
			),
		);
	}
	const children = Array.isArray(input.children) ? input.children : null;
	if (!children)
		errors.push(
			issue("children.invalid", "children", "children must be an array."),
		);
	const childIds: string[] = [];
	const criteriaCounts = new Map<string, number>();
	const dependencies = new Map<string, string[]>();
	for (const [index, child] of (children ?? []).entries()) {
		const path = `children[${index}]`;
		if (!isRecord(child)) {
			errors.push(
				issue("child.invalid", path, "Each child must be an object."),
			);
			continue;
		}
		if (typeof child.id !== "string" || child.id.length === 0) {
			errors.push(
				issue(
					"child-id.missing",
					`${path}.id`,
					"Each child needs a non-empty id.",
				),
			);
			continue;
		}
		childIds.push(child.id);
		validateNonEmptyString(child.outcome, `${path}.outcome`, errors);
		validateStringArray(
			child.scopeExclusions,
			`${path}.scopeExclusions`,
			errors,
		);
		validateStringArray(child.verification, `${path}.verification`, errors);
		validateStringArray(
			child.inheritedPrerequisites,
			`${path}.inheritedPrerequisites`,
			errors,
		);
		const criteria = validateStringArray(
			child.criteria,
			`${path}.criteria`,
			errors,
		);
		if (criteria.length === 0)
			errors.push(
				issue(
					"criterion.empty",
					`${path}.criteria`,
					"Each child must map at least one parent criterion.",
				),
			);
		const childCriteriaSet = new Set(criteria);
		if (childCriteriaSet.size !== criteria.length)
			errors.push(
				issue(
					"criterion.duplicate-within-child",
					`${path}.criteria`,
					"Each child criterion identifier must be unique.",
				),
			);
		for (const criterion of childCriteriaSet) {
			if (!parentCriteriaSet.has(criterion))
				errors.push(
					issue(
						"criterion.unknown",
						`${path}.criteria`,
						`Criterion "${criterion}" is not a parent criterion.`,
					),
				);
			criteriaCounts.set(criterion, (criteriaCounts.get(criterion) ?? 0) + 1);
		}
		const dependsOn = validateStringArray(
			child.dependsOn,
			`${path}.dependsOn`,
			errors,
		);
		dependencies.set(child.id, dependsOn);
	}

	const childIdSet = new Set(childIds);
	if (childIdSet.size !== childIds.length)
		errors.push(
			issue("child-id.duplicate", "children", "Child ids must be unique."),
		);
	for (const [childId, dependsOn] of dependencies) {
		for (const dependency of dependsOn) {
			if (!childIdSet.has(dependency))
				errors.push(
					issue(
						"dependency.dangling",
						`children.${childId}.dependsOn`,
						`Dependency "${dependency}" is not a child id.`,
					),
				);
		}
	}
	for (const criterion of parentCriteria) {
		const count = criteriaCounts.get(criterion) ?? 0;
		if (count === 0)
			errors.push(
				issue(
					"criterion.uncovered",
					"parentCriteria",
					`Criterion "${criterion}" is not mapped to a child.`,
				),
			);
		if (count > 1)
			errors.push(
				issue(
					"criterion.multiply-mapped",
					"parentCriteria",
					`Criterion "${criterion}" is mapped to multiple children.`,
				),
			);
	}
	if (hasCycle(childIds, dependencies))
		errors.push(
			issue(
				"dependency.cycle",
				"children",
				"Child dependencies must be acyclic.",
			),
		);

	const executionOrder = validateStringArray(
		input.executionOrder,
		"executionOrder",
		errors,
	);
	const executionOrderSet = new Set(executionOrder);
	const immediateParentTaskId = lineage?.immediateParentTaskId;
	const hasSingleImmediateParentEntry =
		typeof immediateParentTaskId === "string" &&
		!childIdSet.has(immediateParentTaskId) &&
		executionOrder.length === childIds.length + 1 &&
		executionOrderSet.size === executionOrder.length &&
		executionOrderSet.has(immediateParentTaskId) &&
		[...childIdSet].every((id) => executionOrderSet.has(id));
	const childExecutionOrder = hasSingleImmediateParentEntry
		? executionOrder.filter((id) => id !== immediateParentTaskId)
		: executionOrder;
	const hasCompleteChildExecutionOrder =
		executionOrderSet.size === executionOrder.length &&
		executionOrder.length === childIdSet.size &&
		[...childIdSet].every((id) => executionOrderSet.has(id));
	if (hasSingleImmediateParentEntry) {
		errors.push(
			issue(
				"execution-order.has-immediate-parent",
				"executionOrder",
				"executionOrder must omit the immediate parent fan-in task.",
			),
		);
	} else if (!hasCompleteChildExecutionOrder) {
		errors.push(
			issue(
				"execution-order.incomplete",
				"executionOrder",
				"executionOrder must list every child exactly once.",
			),
		);
	}
	if (hasSingleImmediateParentEntry || hasCompleteChildExecutionOrder) {
		const position = new Map(
			childExecutionOrder.map((id, index) => [id, index]),
		);
		for (const [childId, dependsOn] of dependencies) {
			for (const dependency of dependsOn) {
				const childPosition = position.get(childId);
				const dependencyPosition = position.get(dependency);
				if (
					childPosition !== undefined &&
					dependencyPosition !== undefined &&
					dependencyPosition >= childPosition
				)
					errors.push(
						issue(
							"execution-order.dependency",
							"executionOrder",
							`Dependency "${dependency}" must precede "${childId}".`,
						),
					);
			}
		}
	}

	const projected =
		isNonNegativeInteger(usage) && children ? usage + children.length : null;
	if (children && children.length > FORBIN_SPLIT_POLICY.maxChildrenPerProposal)
		policyFailures.push(
			issue(
				"child-count.exceeded",
				"children",
				`At most ${FORBIN_SPLIT_POLICY.maxChildrenPerProposal} children are eligible for automatic handling.`,
			),
		);
	if (
		projected !== null &&
		projected > FORBIN_SPLIT_POLICY.maxGeneratedTasksPerInvocation
	)
		policyFailures.push(
			issue(
				"invocation-budget.exceeded",
				"invocationGeneratedTaskUsage",
				`Projected usage ${projected} exceeds ${FORBIN_SPLIT_POLICY.maxGeneratedTasksPerInvocation}.`,
			),
		);
	if (input.splitMode === "ask")
		policyFailures.push(
			issue(
				"split-mode.requires-approval",
				"splitMode",
				"ask mode requires proposal-specific approval.",
			),
		);
	if (input.splitMode === "off")
		policyFailures.push(
			issue(
				"split-mode.disabled",
				"splitMode",
				"off mode disables split handling; no split materialization is allowed.",
			),
		);
	if (
		isPositiveInteger(splitDepth) &&
		splitDepth > FORBIN_SPLIT_POLICY.automaticDepth
	)
		policyFailures.push(
			issue(
				"split-depth.requires-approval",
				"splitDepth",
				`Depth ${splitDepth} exceeds automatic depth ${FORBIN_SPLIT_POLICY.automaticDepth}.`,
			),
		);
	const orderCorrection = computeCanonicalOrderCorrection(
		childIds,
		dependencies,
		childExecutionOrder,
		resultingQueue,
		hasSingleImmediateParentEntry,
	);
	return result(errors, policyFailures, projected, orderCorrection);
}

function computeCanonicalOrderCorrection(
	childIds: string[],
	dependencies: Map<string, string[]>,
	executionOrder: string[],
	resultingQueue: string[],
	removeImmediateParent: boolean,
): ForbinOrderCorrection | null {
	const childIdSet = new Set(childIds);
	if (
		childIds.length === 0 ||
		executionOrder.length !== childIds.length ||
		new Set(executionOrder).size !== childIds.length ||
		executionOrder.some((id) => !childIdSet.has(id)) ||
		hasCycle(childIds, dependencies)
	)
		return null;
	for (const id of childIds)
		if (resultingQueue.filter((entry) => entry === id).length !== 1)
			return null;
	const dependencySafe = [...dependencies].every(([childId, dependsOn]) => {
		const childPosition = executionOrder.indexOf(childId);
		return dependsOn.every(
			(dependency) =>
				!dependencies.has(dependency) ||
				executionOrder.indexOf(dependency) < childPosition,
		);
	});
	if (removeImmediateParent && dependencySafe)
		return {
			executionOrder: [...executionOrder],
			resultingQueue: [...resultingQueue],
		};
	const declarationIndex = new Map(
		childIds.map((id, index) => [id, index] as const),
	);
	const reaches = new Map<string, Set<string>>();
	const collect = (id: string): Set<string> => {
		const cached = reaches.get(id);
		if (cached) return cached;
		const transitive = new Set<string>();
		reaches.set(id, transitive);
		for (const dependency of dependencies.get(id) ?? []) {
			if (!dependencies.has(dependency)) continue;
			transitive.add(dependency);
			for (const ancestor of collect(dependency)) transitive.add(ancestor);
		}
		return transitive;
	};
	for (const id of childIds) collect(id);
	const placed = new Set<string>();
	const canonical: string[] = [];
	while (canonical.length < childIds.length) {
		const available = childIds
			.filter(
				(id) =>
					!placed.has(id) &&
					(dependencies.get(id) ?? []).every(
						(dependency) =>
							!dependencies.has(dependency) || placed.has(dependency),
					),
			)
			.sort(
				(a, b) =>
					(declarationIndex.get(a) as number) -
					(declarationIndex.get(b) as number),
			);
		const next = available[0];
		if (next === undefined) return null;
		canonical.push(next);
		placed.add(next);
	}
	if (canonical.every((id, index) => executionOrder[index] === id)) return null;
	const declaredPosition = new Map(
		executionOrder.map((id, index) => [id, index] as const),
	);
	const canonicalPosition = new Map(
		canonical.map((id, index) => [id, index] as const),
	);
	for (const [index, a] of childIds.entries()) {
		for (const b of childIds.slice(index + 1)) {
			if (
				(reaches.get(b)?.has(a) ?? false) ||
				(reaches.get(a)?.has(b) ?? false)
			)
				continue;
			if (
				(declaredPosition.get(a) as number) >
				(declaredPosition.get(b) as number)
			)
				return null;
			if (
				(canonicalPosition.get(a) as number) >
				(canonicalPosition.get(b) as number)
			)
				return null;
		}
	}
	let childPosition = 0;
	const correctedQueue = resultingQueue.map((entry) =>
		childIdSet.has(entry) ? (canonical[childPosition++] as string) : entry,
	);
	return { executionOrder: canonical, resultingQueue: correctedQueue };
}

function result(
	errors: ManifestValidationIssue[],
	policyFailures: ManifestValidationIssue[],
	projectedGeneratedTaskUsage: number | null,
	orderCorrection: ForbinOrderCorrection | null,
): ManifestValidationResult {
	const revisionBlockers =
		errors.length === 0
			? []
			: [
					...errors.filter(
						(error) =>
							!FORBIN_SPLIT_POLICY.revisionEligibleErrorCodes.includes(
								error.code as never,
							) &&
							!(
								[
									"execution-order.dependency",
									"execution-order.has-immediate-parent",
								].includes(error.code) && orderCorrection !== null
							),
					),
					...policyFailures.filter(
						(failure) => failure.code !== "split-mode.requires-approval",
					),
				];
	const revisionEligible = errors.length > 0 && revisionBlockers.length === 0;
	const issues: ManifestLifecycleIssue[] = [
		...errors.map((error) => ({
			...error,
			disposition: (revisionEligible
				? "split-reviser-fixable"
				: "terminal") as ForbinSplitIssueDisposition,
		})),
		...policyFailures.map((failure) => ({
			...failure,
			disposition: (failure.code === "split-mode.requires-approval" ||
			failure.code === "split-depth.requires-approval" ||
			failure.code === "child-count.exceeded" ||
			failure.code === "invocation-budget.exceeded"
				? "owner-required"
				: "terminal") as ForbinSplitIssueDisposition,
		})),
	];
	return {
		version: FORBIN_MANIFEST_VERSION,
		valid: errors.length === 0,
		automaticEligible: errors.length === 0 && policyFailures.length === 0,
		revisionClassification:
			errors.length === 0
				? "not-needed"
				: revisionEligible
					? "eligible"
					: "terminal",
		revisionEligible,
		revisionBlockers,
		orderCorrection,
		projectedGeneratedTaskUsage,
		errors,
		policyFailures,
		issues,
		limitations: LIMITATIONS,
	};
}
function issue(
	code: string,
	path: string,
	message: string,
): ManifestValidationIssue {
	return { code, path, message };
}
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isNonNegativeInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0;
}
function isPositiveInteger(value: unknown): value is number {
	return isNonNegativeInteger(value) && value > 0;
}
function requiredRecord(
	input: Record<string, unknown>,
	key: string,
	errors: ManifestValidationIssue[],
): Record<string, unknown> | null {
	if (!isRecord(input[key])) {
		errors.push(issue("field.required", key, `${key} must be an object.`));
		return null;
	}
	return input[key];
}
function validateTaskId(
	value: unknown,
	path: string,
	errors: ManifestValidationIssue[],
): void {
	if (typeof value !== "string" || !taskIdPattern.test(value))
		errors.push(
			issue(
				"lineage.invalid-task-id",
				path,
				"Task IDs must use the NAME-123 form with optional positive numeric hierarchy segments (for example, NAME-123.4.5).",
			),
		);
}
function validateNonEmptyString(
	value: unknown,
	path: string,
	errors: ManifestValidationIssue[],
): void {
	if (typeof value !== "string" || value.trim().length === 0)
		errors.push(
			issue("field.required", path, `${path} must be a non-empty string.`),
		);
}
function validateStringArray(
	value: unknown,
	path: string,
	errors: ManifestValidationIssue[],
): string[] {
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
function hasCycle(
	childIds: string[],
	dependencies: Map<string, string[]>,
): boolean {
	const visiting = new Set<string>();
	const visited = new Set<string>();
	const visit = (id: string): boolean => {
		if (visiting.has(id)) return true;
		if (visited.has(id)) return false;
		visiting.add(id);
		for (const dependency of dependencies.get(id) ?? [])
			if (dependencies.has(dependency) && visit(dependency)) return true;
		visiting.delete(id);
		visited.add(id);
		return false;
	};
	return childIds.some(visit);
}
