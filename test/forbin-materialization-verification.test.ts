import { describe, expect, it } from "vitest";
import type { ForbinBacklogObservation } from "../src/commands/forbin-execution-graph.js";
import {
	buildForbinMaterializationVerificationEvidence,
	evaluateForbinMaterializationVerification,
	isForbinMaterializationVerificationEvidence,
} from "../src/commands/forbin-materialization-verification.js";
import { forbinProductionRunDigest } from "../src/commands/forbin-production-run-protocol.js";
import { splitChildProvenance } from "../src/commands/forbin-split-lifecycle.js";

const digest = (value: unknown) => forbinProductionRunDigest(value);

function manifest() {
	return {
		version: 1,
		splitMode: "bounded",
		lineage: { rootTaskId: "TASK-1", immediateParentTaskId: "TASK-1" },
		splitDepth: 1,
		invocationGeneratedTaskUsage: 0,
		rationale: "Bounded verification fixture.",
		parentCriteria: ["1", "2"],
		children: [
			{
				id: "first",
				outcome: "First bounded child.",
				criteria: ["1"],
				scopeExclusions: ["No unrelated work."],
				verification: ["Run focused tests."],
				dependsOn: [],
				inheritedPrerequisites: ["TASK-9"],
			},
			{
				id: "second",
				outcome: "Second bounded child.",
				criteria: ["2"],
				scopeExclusions: ["No unrelated work."],
				verification: ["Run focused tests."],
				dependsOn: ["first"],
				inheritedPrerequisites: ["TASK-9"],
			},
		],
		executionOrder: ["first", "second"],
		resultingQueue: ["first", "second", "TASK-1"],
	};
}

function backlog(): ForbinBacklogObservation {
	const provenance = splitChildProvenance(manifest());
	if (!provenance) throw new Error("fixture provenance required");
	const first = provenance.find((item) => item.childId === "first")?.provenance;
	const second = provenance.find(
		(item) => item.childId === "second",
	)?.provenance;
	if (!first || !second) throw new Error("fixture child provenance required");
	const tasks = [
		{
			taskId: "TASK-1",
			status: "To Do",
			parentTaskId: null,
			dependencyTaskIds: ["TASK-9"],
			subtaskIds: ["TASK-1.1", "TASK-1.2"],
			modifiedPaths: [],
			generatedChildProvenance: null,
			criteria: [],
			fingerprint: digest("parent-after-materialization"),
		},
		{
			taskId: "TASK-1.1",
			status: "To Do",
			parentTaskId: "TASK-1",
			dependencyTaskIds: ["TASK-9"],
			subtaskIds: [],
			modifiedPaths: [],
			generatedChildProvenance: first,
			criteria: [],
			fingerprint: digest("first-child"),
		},
		{
			taskId: "TASK-1.2",
			status: "To Do",
			parentTaskId: "TASK-1",
			dependencyTaskIds: ["TASK-1.1", "TASK-9"],
			subtaskIds: [],
			modifiedPaths: [],
			generatedChildProvenance: second,
			criteria: [],
			fingerprint: digest("second-child"),
		},
		{
			taskId: "TASK-9",
			status: "Done",
			parentTaskId: null,
			dependencyTaskIds: [],
			subtaskIds: [],
			modifiedPaths: [],
			generatedChildProvenance: null,
			criteria: [],
			fingerprint: digest("prerequisite"),
		},
	];
	const canonicalTasks = tasks.map(
		({ fingerprint: _fingerprint, ...task }) => ({
			...task,
			fingerprint: digest(task),
		}),
	);
	return {
		version: 1,
		requestedTaskIds: ["TASK-1"],
		tasks: canonicalTasks,
		evidenceDigest: digest({
			requestedTaskIds: ["TASK-1"],
			tasks: canonicalTasks,
		}),
	};
}

function input(overrides: Record<string, unknown> = {}) {
	const observed = backlog();
	const prerequisiteFingerprint = observed.tasks.find(
		(task) => task.taskId === "TASK-9",
	)?.fingerprint;
	return {
		version: 1 as const,
		parentTaskId: "TASK-1",
		receiptDigest: digest("receipt"),
		materializationResultDigest: digest("materialization-result"),
		manifest: manifest(),
		createdTaskIds: ["TASK-1.1", "TASK-1.2"],
		expectedState: {
			parent: { id: "TASK-1", fingerprint: digest("parent-before") },
			lineage: [],
			prerequisites: [{ id: "TASK-9", fingerprint: prerequisiteFingerprint }],
			generatedChildren: [],
			downstreamBarriers: [],
			unrelatedActiveTasks: [],
		},
		backlog: observed,
		...overrides,
	};
}

describe("materialized child provenance verification", () => {
	it("accepts the exact generated set and maps logical order to task IDs", () => {
		expect(evaluateForbinMaterializationVerification(input())).toMatchObject({
			valid: true,
			status: "verified",
			expectedChildIds: ["first", "second"],
			observedChildIds: ["TASK-1.1", "TASK-1.2"],
			executionOrder: ["TASK-1.1", "TASK-1.2"],
			issues: [],
		});
	});

	it.each([
		[
			"missing reported child",
			{ createdTaskIds: ["TASK-1.1"] },
			"verification.created-set-mismatch",
		],
		[
			"stale prerequisite",
			{
				expectedState: {
					...input().expectedState,
					prerequisites: [{ id: "TASK-9", fingerprint: digest("stale") }],
				},
			},
			"verification.relevant-state-stale",
		],
	])("rejects %s", (_name, overrides, code) => {
		expect(
			evaluateForbinMaterializationVerification(input(overrides)),
		).toMatchObject({
			valid: false,
			issues: expect.arrayContaining([expect.objectContaining({ code })]),
		});
	});

	it("rejects extra provenance, wrong parent, and dependency drift", () => {
		const observed = backlog();
		const child = observed.tasks.find((task) => task.taskId === "TASK-1.2");
		if (!child) throw new Error("child fixture required");
		child.parentTaskId = "TASK-9";
		child.dependencyTaskIds = ["TASK-9"];
		observed.tasks.push({
			...child,
			taskId: "TASK-1.3",
			parentTaskId: "TASK-1",
			generatedChildProvenance: digest("extra-provenance"),
			fingerprint: digest("extra-child"),
		});
		observed.tasks = observed.tasks.map(
			({ fingerprint: _fingerprint, ...task }) => ({
				...task,
				fingerprint: digest(task),
			}),
		);
		observed.evidenceDigest = digest({
			requestedTaskIds: observed.requestedTaskIds,
			tasks: observed.tasks,
		});
		const result = evaluateForbinMaterializationVerification(
			input({
				createdTaskIds: ["TASK-1.1", "TASK-1.2", "TASK-1.3"],
				backlog: observed,
			}),
		);
		expect(result.issues).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					code: "verification.generated-set-mismatch",
				}),
				expect.objectContaining({ code: "verification.child-parent-mismatch" }),
				expect.objectContaining({
					code: "verification.child-dependencies-mismatch",
				}),
			]),
		);
	});

	it("rejects forged journal evidence", () => {
		const evidence = buildForbinMaterializationVerificationEvidence(input());
		expect(isForbinMaterializationVerificationEvidence(evidence)).toBe(true);
		expect(
			isForbinMaterializationVerificationEvidence({
				...evidence,
				result: { ...evidence.result, observedChildIds: ["TASK-999"] },
			}),
		).toBe(false);
	});
});
