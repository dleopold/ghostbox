import { createHash } from "node:crypto";
import type {
	ForbinBacklogObservation,
	ForbinBacklogTaskEvidence,
} from "./forbin-execution-graph.js";
import { validateForbinManifest } from "./forbin-manifest.js";
import { splitChildProvenance } from "./forbin-split-lifecycle.js";

export const FORBIN_MATERIALIZATION_VERIFICATION_VERSION = 1;

export interface ForbinMaterializationVerificationInput {
	version: typeof FORBIN_MATERIALIZATION_VERIFICATION_VERSION;
	parentTaskId: string;
	receiptDigest: string;
	materializationResultDigest: string;
	manifest: unknown;
	createdTaskIds: string[];
	expectedState: unknown;
	backlog: ForbinBacklogObservation;
}

export interface ForbinMaterializationVerificationIssue {
	code: string;
	path: string;
	message: string;
}

export interface ForbinMaterializationVerificationResult {
	version: typeof FORBIN_MATERIALIZATION_VERIFICATION_VERSION;
	valid: boolean;
	status: "verified" | "rejected";
	parentTaskId: string | null;
	receiptDigest: string | null;
	materializationResultDigest: string | null;
	expectedChildIds: string[];
	observedChildIds: string[];
	executionOrder: string[];
	backlogEvidenceDigest: string | null;
	relevantStateDigest: string | null;
	issues: ForbinMaterializationVerificationIssue[];
}

export interface ForbinMaterializationVerificationEvidence {
	version: typeof FORBIN_MATERIALIZATION_VERIFICATION_VERSION;
	input: ForbinMaterializationVerificationInput;
	inputDigest: string;
	result: ForbinMaterializationVerificationResult;
	resultDigest: string;
}

const DIGEST = /^[a-f0-9]{64}$/;
const PROVENANCE = /^(?:forbin-split:v1:)?[a-f0-9]{64}$/;

export function evaluateForbinMaterializationVerification(
	input: unknown,
): ForbinMaterializationVerificationResult {
	if (!isVerificationInput(input)) {
		return rejected(
			"verification.input-invalid",
			"$",
			"The complete version-1 verification input is required.",
		);
	}
	const validation = validateForbinManifest(input.manifest);
	const manifest = isRecord(input.manifest) ? input.manifest : null;
	const lineage =
		manifest && isRecord(manifest.lineage) ? manifest.lineage : null;
	const children =
		manifest && Array.isArray(manifest.children) ? manifest.children : [];
	const executionOrder =
		manifest && Array.isArray(manifest.executionOrder)
			? manifest.executionOrder.filter(
					(value): value is string => typeof value === "string",
				)
			: [];
	const expectedProvenance = splitChildProvenance(input.manifest);
	if (
		!validation.valid ||
		!lineage ||
		lineage.immediateParentTaskId !== input.parentTaskId ||
		!expectedProvenance
	) {
		return rejected(
			"verification.manifest-invalid",
			"manifest",
			"Verification requires the exact valid manifest for the active immediate parent.",
			input,
		);
	}

	const byId = new Map(input.backlog.tasks.map((task) => [task.taskId, task]));
	const parent = byId.get(input.parentTaskId);
	if (!parent) {
		return rejected(
			"verification.parent-missing",
			"backlog.tasks",
			"The authoritative reread does not contain the materialized parent.",
			input,
		);
	}
	const expectedById = new Map(
		expectedProvenance.map((item) => [item.childId, item.provenance]),
	);
	const expectedChildIds = [...expectedById.keys()].sort();
	const createdTaskIds = [...input.createdTaskIds].sort();
	const generatedChildren = input.backlog.tasks
		.filter(
			(task) =>
				task.parentTaskId === input.parentTaskId &&
				task.generatedChildProvenance !== null,
		)
		.sort((left, right) => left.taskId.localeCompare(right.taskId));
	const observedChildIds = generatedChildren.map((task) => task.taskId);
	const parentProvenance = new Set(
		generatedChildren.map((task) => task.generatedChildProvenance),
	);
	const observedByProvenance = new Map(
		input.backlog.tasks
			.filter((task) => task.generatedChildProvenance !== null)
			.map((task) => [task.generatedChildProvenance, task]),
	);
	const taskIdByLogicalId = new Map(
		expectedProvenance.flatMap((item) => {
			const task = observedByProvenance.get(item.provenance);
			return task ? [[item.childId, task.taskId] as const] : [];
		}),
	);
	const issues: ForbinMaterializationVerificationIssue[] = [];
	if (!sameStrings(createdTaskIds, [...observedChildIds].sort())) {
		issues.push(
			issue(
				"verification.created-set-mismatch",
				"createdTaskIds",
				"The materializer-reported task set must exactly match the authoritative generated-child task set.",
			),
		);
	}
	if (
		generatedChildren.length !== expectedProvenance.length ||
		parentProvenance.size !== expectedProvenance.length ||
		expectedProvenance.some((item) => !parentProvenance.has(item.provenance))
	) {
		issues.push(
			issue(
				"verification.generated-set-mismatch",
				"backlog.tasks",
				"The authoritative generated-child provenance set must contain every expected logical child and no extra child.",
			),
		);
	}
	const parentGeneratedIds = parent.subtaskIds
		.filter((id) => byId.get(id)?.generatedChildProvenance !== null)
		.sort();
	if (!sameStrings(parentGeneratedIds, [...observedChildIds].sort())) {
		issues.push(
			issue(
				"verification.parent-subtasks-mismatch",
				"backlog.parent.subtasks",
				"The parent must name the exact generated-child set.",
			),
		);
	}

	for (const childValue of children) {
		if (!isRecord(childValue) || typeof childValue.id !== "string") continue;
		const expectedChildProvenance = expectedById.get(childValue.id);
		const child = expectedChildProvenance
			? observedByProvenance.get(expectedChildProvenance)
			: undefined;
		if (!child) continue;
		if (child.parentTaskId !== input.parentTaskId) {
			issues.push(
				issue(
					"verification.child-parent-mismatch",
					`children.${childValue.id}.parent`,
					"The generated child must retain the exact immediate parent.",
				),
			);
		}
		if (child.generatedChildProvenance !== expectedChildProvenance) {
			issues.push(
				issue(
					"verification.child-provenance-mismatch",
					`children.${childValue.id}.provenance`,
					"The generated child provenance must equal the deterministic manifest value.",
				),
			);
		}
		const expectedDependencies = uniqueStrings([
			...stringArray(childValue.dependsOn).flatMap((logicalId) => {
				const taskId = taskIdByLogicalId.get(logicalId);
				return taskId ? [taskId] : [];
			}),
			...stringArray(childValue.inheritedPrerequisites),
		]).sort();
		if (
			!sameStrings([...child.dependencyTaskIds].sort(), expectedDependencies)
		) {
			issues.push(
				issue(
					"verification.child-dependencies-mismatch",
					`children.${childValue.id}.dependencies`,
					"The generated child dependencies must exactly preserve child edges and inherited prerequisites.",
				),
			);
		}
	}

	const rootTaskId =
		typeof lineage.rootTaskId === "string" ? lineage.rootTaskId : null;
	if (!rootTaskId || !lineageReaches(parent, rootTaskId, byId)) {
		issues.push(
			issue(
				"verification.lineage-mismatch",
				"manifest.lineage",
				"The materialized parent lineage must reach the exact declared root without a cycle.",
			),
		);
	}
	if (hasChildCycle(observedChildIds, byId)) {
		issues.push(
			issue(
				"verification.child-cycle",
				"backlog.tasks",
				"The authoritative generated-child dependencies must remain acyclic.",
			),
		);
	}

	const currentState = relevantState(input.backlog, input.parentTaskId);
	if (!currentState) {
		issues.push(
			issue(
				"verification.relevant-state-incomplete",
				"backlog",
				"The authoritative reread cannot assemble complete relevant split state.",
			),
		);
	} else if (!stableRelevantState(input.expectedState, currentState)) {
		issues.push(
			issue(
				"verification.relevant-state-stale",
				"backlog",
				"Lineage, prerequisite, or downstream-barrier evidence changed across materialization.",
			),
		);
	}

	return {
		version: FORBIN_MATERIALIZATION_VERIFICATION_VERSION,
		valid: issues.length === 0,
		status: issues.length === 0 ? "verified" : "rejected",
		parentTaskId: input.parentTaskId,
		receiptDigest: input.receiptDigest,
		materializationResultDigest: input.materializationResultDigest,
		expectedChildIds,
		observedChildIds,
		executionOrder: executionOrder.flatMap((logicalId) => {
			if (logicalId === input.parentTaskId) return [logicalId];
			const taskId = taskIdByLogicalId.get(logicalId);
			return taskId ? [taskId] : [];
		}),
		backlogEvidenceDigest: input.backlog.evidenceDigest,
		relevantStateDigest: currentState ? digest(currentState) : null,
		issues,
	};
}

export function buildForbinMaterializationVerificationEvidence(
	input: ForbinMaterializationVerificationInput,
): ForbinMaterializationVerificationEvidence {
	const result = evaluateForbinMaterializationVerification(input);
	return {
		version: FORBIN_MATERIALIZATION_VERIFICATION_VERSION,
		input,
		inputDigest: digest(input),
		result,
		resultDigest: digest(result),
	};
}

export function isForbinMaterializationVerificationEvidence(
	value: unknown,
): value is ForbinMaterializationVerificationEvidence {
	if (
		!isRecord(value) ||
		value.version !== FORBIN_MATERIALIZATION_VERIFICATION_VERSION ||
		!isVerificationInput(value.input) ||
		!DIGEST.test(String(value.inputDigest)) ||
		!isRecord(value.result) ||
		!DIGEST.test(String(value.resultDigest))
	)
		return false;
	const result = evaluateForbinMaterializationVerification(value.input);
	return (
		value.inputDigest === digest(value.input) &&
		value.resultDigest === digest(result) &&
		canonical(value.result) === canonical(result)
	);
}

function isVerificationInput(
	value: unknown,
): value is ForbinMaterializationVerificationInput {
	return (
		isRecord(value) &&
		value.version === FORBIN_MATERIALIZATION_VERIFICATION_VERSION &&
		typeof value.parentTaskId === "string" &&
		DIGEST.test(String(value.receiptDigest)) &&
		DIGEST.test(String(value.materializationResultDigest)) &&
		Array.isArray(value.createdTaskIds) &&
		value.createdTaskIds.every(
			(item) => typeof item === "string" && item.length > 0,
		) &&
		new Set(value.createdTaskIds).size === value.createdTaskIds.length &&
		isBacklogObservation(value.backlog)
	);
}

function isBacklogObservation(
	value: unknown,
): value is ForbinBacklogObservation {
	if (
		!isRecord(value) ||
		value.version !== 1 ||
		!Array.isArray(value.requestedTaskIds) ||
		!value.requestedTaskIds.every(
			(item) => typeof item === "string" && item.length > 0,
		) ||
		new Set(value.requestedTaskIds).size !== value.requestedTaskIds.length ||
		!Array.isArray(value.tasks) ||
		!value.tasks.every(isTaskEvidence) ||
		new Set(value.tasks.map((task) => task.taskId)).size !==
			value.tasks.length ||
		!DIGEST.test(String(value.evidenceDigest))
	) {
		return false;
	}
	return (
		value.tasks.every(
			(task) =>
				task.fingerprint ===
				digest({
					taskId: task.taskId,
					status: task.status,
					parentTaskId: task.parentTaskId,
					dependencyTaskIds: task.dependencyTaskIds,
					subtaskIds: task.subtaskIds,
					modifiedPaths: task.modifiedPaths,
					generatedChildProvenance: task.generatedChildProvenance,
					criteria: task.criteria,
				}),
		) &&
		value.evidenceDigest ===
			digest({
				requestedTaskIds: value.requestedTaskIds,
				tasks: value.tasks,
			})
	);
}

function isTaskEvidence(value: unknown): value is ForbinBacklogTaskEvidence {
	return (
		isRecord(value) &&
		typeof value.taskId === "string" &&
		typeof value.status === "string" &&
		(value.parentTaskId === null || typeof value.parentTaskId === "string") &&
		Array.isArray(value.dependencyTaskIds) &&
		value.dependencyTaskIds.every((item) => typeof item === "string") &&
		Array.isArray(value.subtaskIds) &&
		value.subtaskIds.every((item) => typeof item === "string") &&
		Array.isArray(value.modifiedPaths) &&
		value.modifiedPaths.every((item) => typeof item === "string") &&
		(value.generatedChildProvenance === null ||
			PROVENANCE.test(String(value.generatedChildProvenance))) &&
		Array.isArray(value.criteria) &&
		value.criteria.every(
			(criterion) =>
				isRecord(criterion) &&
				typeof criterion.index === "number" &&
				typeof criterion.text === "string" &&
				typeof criterion.checked === "boolean",
		) &&
		typeof value.fingerprint === "string"
	);
}

function relevantState(
	backlog: ForbinBacklogObservation,
	parentTaskId: string,
): Record<string, unknown> | null {
	const byId = new Map(backlog.tasks.map((task) => [task.taskId, task]));
	const parent = byId.get(parentTaskId);
	if (!parent) return null;
	const lineage: Array<{ id: string; fingerprint: string }> = [];
	const seen = new Set<string>();
	let cursor = parent.parentTaskId;
	while (cursor) {
		if (seen.has(cursor)) return null;
		seen.add(cursor);
		const task = byId.get(cursor);
		if (!task) return null;
		lineage.push({ id: task.taskId, fingerprint: task.fingerprint });
		cursor = task.parentTaskId;
	}
	const prerequisiteIds = new Set(parent.dependencyTaskIds);
	const pending = [...prerequisiteIds];
	while (pending.length > 0) {
		const task = byId.get(pending.shift() as string);
		if (!task) return null;
		for (const dependency of task.dependencyTaskIds) {
			if (!prerequisiteIds.has(dependency)) {
				prerequisiteIds.add(dependency);
				pending.push(dependency);
			}
		}
	}
	const generatedChildren = parent.subtaskIds.flatMap((id) => {
		const task = byId.get(id);
		return task?.generatedChildProvenance
			? [
					{
						id,
						taskId: id,
						fingerprint: task.fingerprint,
						provenance: task.generatedChildProvenance,
					},
				]
			: [];
	});
	const relevantIds = new Set([
		parentTaskId,
		...lineage.map((item) => item.id),
		...prerequisiteIds,
		...parent.subtaskIds,
	]);
	const downstreamBarriers = backlog.tasks
		.filter(
			(task) =>
				!relevantIds.has(task.taskId) &&
				task.dependencyTaskIds.some((id) =>
					[parentTaskId, ...parent.subtaskIds].includes(id),
				),
		)
		.map((task) => ({ id: task.taskId, fingerprint: task.fingerprint }))
		.sort(byIdField);
	return {
		parent: { id: parent.taskId, fingerprint: parent.fingerprint },
		lineage,
		prerequisites: [...prerequisiteIds]
			.sort()
			.map((id) => ({ id, fingerprint: byId.get(id)?.fingerprint })),
		generatedChildren: generatedChildren.sort((left, right) =>
			left.taskId.localeCompare(right.taskId),
		),
		downstreamBarriers,
	};
}

function stableRelevantState(
	expected: unknown,
	current: Record<string, unknown>,
): boolean {
	if (!isRecord(expected)) return false;
	return ["lineage", "prerequisites", "downstreamBarriers"].every(
		(key) => canonical(expected[key]) === canonical(current[key]),
	);
}

function lineageReaches(
	parent: ForbinBacklogTaskEvidence,
	rootTaskId: string,
	byId: Map<string, ForbinBacklogTaskEvidence>,
): boolean {
	if (parent.taskId === rootTaskId) return true;
	const seen = new Set<string>([parent.taskId]);
	let cursor = parent.parentTaskId;
	while (cursor) {
		if (seen.has(cursor)) return false;
		if (cursor === rootTaskId) return true;
		seen.add(cursor);
		cursor = byId.get(cursor)?.parentTaskId ?? null;
	}
	return false;
}

function hasChildCycle(
	childIds: string[],
	byId: Map<string, ForbinBacklogTaskEvidence>,
): boolean {
	const childSet = new Set(childIds);
	const visiting = new Set<string>();
	const visited = new Set<string>();
	const visit = (id: string): boolean => {
		if (visiting.has(id)) return true;
		if (visited.has(id)) return false;
		visiting.add(id);
		for (const dependency of byId.get(id)?.dependencyTaskIds ?? []) {
			if (childSet.has(dependency) && visit(dependency)) return true;
		}
		visiting.delete(id);
		visited.add(id);
		return false;
	};
	return childIds.some(visit);
}

function rejected(
	code: string,
	path: string,
	message: string,
	input?: ForbinMaterializationVerificationInput,
): ForbinMaterializationVerificationResult {
	return {
		version: FORBIN_MATERIALIZATION_VERIFICATION_VERSION,
		valid: false,
		status: "rejected",
		parentTaskId: input?.parentTaskId ?? null,
		receiptDigest: input?.receiptDigest ?? null,
		materializationResultDigest: input?.materializationResultDigest ?? null,
		expectedChildIds: [],
		observedChildIds: [],
		executionOrder: [],
		backlogEvidenceDigest: input?.backlog.evidenceDigest ?? null,
		relevantStateDigest: null,
		issues: [issue(code, path, message)],
	};
}

function issue(
	code: string,
	path: string,
	message: string,
): ForbinMaterializationVerificationIssue {
	return { code, path, message };
}

function stringArray(value: unknown): string[] {
	return Array.isArray(value)
		? value.filter((item): item is string => typeof item === "string")
		: [];
}

function uniqueStrings(values: string[]): string[] {
	return [...new Set(values)];
}

function sameStrings(left: string[], right: string[]): boolean {
	return canonical(left) === canonical(right);
}

function byIdField(left: { id: string }, right: { id: string }): number {
	return left.id.localeCompare(right.id);
}

function digest(value: unknown): string {
	return createHash("sha256").update(canonical(value), "utf8").digest("hex");
}

function canonical(value: unknown): string {
	return JSON.stringify(canonicalize(value));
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

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
