import { describe, expect, it } from "vitest";
import {
	type ForbinBacklogObservation,
	type ForbinBacklogTaskEvidence,
	type ForbinExecutionRecord,
	compileForbinExecutionGraph,
	evaluateForbinRelevantOverlap,
	observeForbinBacklog,
	observeForbinWorktree,
	refreshForbinExecutionGraph,
} from "../src/commands/forbin-execution-graph.js";

function task(
	taskId: string,
	options: Partial<ForbinBacklogTaskEvidence> = {},
): ForbinBacklogTaskEvidence {
	const evidence = {
		taskId,
		status: "To Do",
		parentTaskId: null,
		dependencyTaskIds: [],
		subtaskIds: [],
		modifiedPaths: [],
		generatedChildProvenance: null,
		criteria: [{ index: 1, text: `${taskId} criterion`, checked: false }],
		...options,
	};
	return {
		...evidence,
		fingerprint: options.fingerprint ?? `fingerprint:${taskId}`,
	};
}

function observation(
	requestedTaskIds: string[],
	tasks: ForbinBacklogTaskEvidence[],
): ForbinBacklogObservation {
	return {
		version: 1,
		requestedTaskIds,
		tasks,
		evidenceDigest: "observation-digest",
	};
}

function record(
	taskEvidence: ForbinBacklogTaskEvidence,
	state: ForbinExecutionRecord["state"],
	options: Partial<ForbinExecutionRecord> = {},
): ForbinExecutionRecord {
	return {
		taskId: taskEvidence.taskId,
		state,
		authorizationConsumed: false,
		writeBoundary: "not-reached",
		taskEvidence,
		...options,
	};
}

describe("fresh authoritative observations", () => {
	it("reads exact Backlog task, relationship, criteria, status, and generated provenance evidence", async () => {
		const calls: string[] = [];
		const tasks: Record<string, Record<string, unknown>> = {
			"TASK-1": {
				id: "TASK-1",
				status: "To Do",
				parentTaskId: null,
				dependencies: ["TASK-2"],
				subtasks: [{ id: "TASK-1.1", title: "generated child" }],
				modifiedFiles: ["src/root.ts"],
				description: "root",
				acceptanceCriteria: [
					{ index: 1, text: "root criterion", checked: false },
				],
			},
			"TASK-2": {
				id: "TASK-2",
				status: "Done",
				parentTaskId: null,
				dependencies: [],
				subtasks: [],
				modifiedFiles: [],
				description: "dependency",
				acceptanceCriteria: [],
			},
			"TASK-1.1": {
				id: "TASK-1.1",
				status: "To Do",
				parentTaskId: "TASK-1",
				dependencies: [],
				subtasks: [],
				modifiedFiles: ["src/child.ts"],
				description: `child\nForbin-Generated-Child-Provenance: forbin-split:v1:${"a".repeat(64)}\n`,
				acceptanceCriteria: [
					{ index: 1, text: "child criterion", checked: false },
				],
			},
		};
		const result = await observeForbinBacklog(
			"/repo",
			["TASK-1"],
			async (command, args) => {
				calls.push(`${command} ${args.join(" ")}`);
				const value = tasks[args[2]];
				return JSON.stringify({
					schemaVersion: 1,
					kind: "task-view",
					task: value,
				});
			},
		);

		expect(calls).toEqual([
			"backlog task view TASK-1 --json",
			"backlog task view TASK-2 --json",
			"backlog task view TASK-1.1 --json",
		]);
		expect(result.tasks).toHaveLength(3);
		expect(
			result.tasks.find((entry) => entry.taskId === "TASK-1.1"),
		).toMatchObject({
			parentTaskId: "TASK-1",
			generatedChildProvenance: `forbin-split:v1:${"a".repeat(64)}`,
			criteria: [{ index: 1, text: "child criterion", checked: false }],
		});
		expect(result.evidenceDigest).toMatch(/^[a-f0-9]{64}$/);
	});

	it("reads Git identity and all changed paths, including both sides of a rename", async () => {
		const result = await observeForbinWorktree(
			"/repo",
			async (_command, args) => {
				switch (args.join(" ")) {
					case "rev-parse --show-toplevel":
						return "/repo\n";
					case "rev-parse HEAD":
						return `${"b".repeat(40)}\n`;
					case "symbolic-ref --quiet --short HEAD":
						return "main\n";
					default:
						return " M src/a.ts\0R  src/new.ts\0src/old.ts\0?? notes.txt\0";
				}
			},
		);

		expect(result).toMatchObject({
			repositoryRoot: "/repo",
			branch: "main",
			changedPaths: ["notes.txt", "src/a.ts", "src/new.ts", "src/old.ts"],
		});
	});
});

describe("ephemeral execution graph compilation", () => {
	it.each([
		"task-completed",
		"task-failed",
		"dependency-or-status-changed",
		"generated-child-materialized",
		"skip-propagated",
		"owner-decision",
		"resume",
		"recovery",
	] as const)(
		"rereads authoritative state and recomputes all readiness after %s",
		async (reason) => {
			let status = "To Do";
			let reads = 0;
			const read = async () => {
				reads += 1;
				return JSON.stringify({
					schemaVersion: 1,
					kind: "task-view",
					task: {
						id: "TASK-1",
						status,
						parentTaskId: null,
						dependencies: [],
						subtasks: [],
						modifiedFiles: ["src/task.ts"],
						description: "task",
						acceptanceCriteria: [],
					},
				});
			};
			const initial = await refreshForbinExecutionGraph(
				"/repo",
				{ mode: "fresh", requestedTaskIds: ["TASK-1"] },
				reason,
				read,
			);
			status = "Done";
			const refreshed = await refreshForbinExecutionGraph(
				"/repo",
				{ mode: "fresh", requestedTaskIds: ["TASK-1"] },
				reason,
				read,
			);

			expect(reads).toBe(2);
			expect(initial.graph.readyTaskIds).toEqual(["TASK-1"]);
			expect(refreshed.graph.readyTaskIds).toEqual([]);
			expect(refreshed.reason).toBe(reason);
		},
	);

	it("preserves root order, expands dependencies, inserts generated children, and enforces fan-in", () => {
		const root1 = task("TASK-1", {
			dependencyTaskIds: ["TASK-3", "TASK-9"],
			subtaskIds: ["TASK-1.2", "TASK-1.1"],
		});
		const root2 = task("TASK-2");
		const prerequisite = task("TASK-3");
		const externalDone = task("TASK-9", { status: "Done" });
		const child1 = task("TASK-1.1", {
			parentTaskId: "TASK-1",
			generatedChildProvenance: `forbin-split:v1:${"b".repeat(64)}`,
		});
		const child2 = task("TASK-1.2", {
			parentTaskId: "TASK-1",
			dependencyTaskIds: ["TASK-1.1"],
			generatedChildProvenance: `forbin-split:v1:${"c".repeat(64)}`,
		});
		const graph = compileForbinExecutionGraph({
			mode: "fresh",
			requestedTaskIds: ["TASK-1", "TASK-2"],
			observation: observation(
				["TASK-1", "TASK-2"],
				[root1, root2, prerequisite, externalDone, child1, child2],
			),
			waves: { "TASK-1.1": "wave-a", "TASK-1.2": "wave-a" },
		});

		expect(graph.executionOrder).toEqual([
			"TASK-3",
			"TASK-1.1",
			"TASK-1.2",
			"TASK-1",
			"TASK-2",
		]);
		expect(graph.externalPrerequisites).toEqual([
			{ taskId: "TASK-9", status: "Done" },
		]);
		expect(graph.readyTaskIds).toEqual(["TASK-3"]);
		expect(
			graph.nodes.find((node) => node.taskId === "TASK-1.1")?.dependsOn,
		).toEqual(["TASK-3", "TASK-9"]);
		expect(graph.nodes.find((node) => node.taskId === "TASK-1")).toMatchObject({
			kind: "parent-fan-in",
			dependsOn: ["TASK-3", "TASK-9", "TASK-1.1", "TASK-1.2"],
		});
		expect(graph.nodes.find((node) => node.taskId === "TASK-1.1")?.wave).toBe(
			"wave-a",
		);
	});

	it("recomputes the complete ready set and derives downstream skips from current evidence", () => {
		const first = task("TASK-1");
		const second = task("TASK-2", { dependencyTaskIds: ["TASK-1"] });
		const initial = compileForbinExecutionGraph({
			mode: "fresh",
			requestedTaskIds: ["TASK-2"],
			observation: observation(["TASK-2"], [first, second]),
		});
		expect(initial.readyTaskIds).toEqual(["TASK-1"]);

		const refreshed = compileForbinExecutionGraph({
			mode: "fresh",
			requestedTaskIds: ["TASK-2"],
			observation: observation(
				["TASK-2"],
				[task("TASK-1", { status: "Done" }), second],
			),
		});
		expect(refreshed.readyTaskIds).toEqual(["TASK-2"]);

		const failed = compileForbinExecutionGraph({
			mode: "resume",
			requestedTaskIds: ["TASK-2"],
			observation: observation(["TASK-2"], [first, second]),
			previousRecords: [record(first, "partial")],
		});
		expect(failed.skips).toEqual([
			{ taskId: "TASK-2", blockedByTaskId: "TASK-1" },
		]);
		expect(failed.readyTaskIds).toEqual([]);
	});

	it("refreshes only untouched pending structure on resume and imports no graph on fresh runs", () => {
		const locked = task("TASK-1", {
			status: "In Progress",
			fingerprint: "old",
		});
		const changedLocked = task("TASK-1", {
			status: "Done",
			fingerprint: "new",
		});
		const pending = task("TASK-2", { dependencyTaskIds: ["TASK-1"] });
		const resume = compileForbinExecutionGraph({
			mode: "resume",
			requestedTaskIds: ["TASK-2"],
			observation: observation(["TASK-2"], [changedLocked, pending]),
			previousRecords: [
				record(locked, "completed", {
					authorizationConsumed: true,
					writeBoundary: "crossed",
				}),
			],
		});
		expect(resume.nodes.find((node) => node.taskId === "TASK-1")?.status).toBe(
			"In Progress",
		);
		expect(resume.preservedRecords).toHaveLength(1);
		expect(resume.readyTaskIds).toEqual(["TASK-2"]);

		const fresh = compileForbinExecutionGraph({
			mode: "fresh",
			requestedTaskIds: ["TASK-2"],
			observation: observation(["TASK-2"], [changedLocked, pending]),
		});
		expect(
			fresh.nodes.find((node) => node.taskId === "TASK-1"),
		).toBeUndefined();
		expect(fresh.preservedRecords).toEqual([]);
		expect(fresh.readyTaskIds).toEqual(["TASK-2"]);
	});

	it("treats waves as metadata and explicit owner, overlap, and safety gates as blockers", () => {
		const first = task("TASK-1");
		const second = task("TASK-2");
		const graph = compileForbinExecutionGraph({
			mode: "fresh",
			requestedTaskIds: ["TASK-1", "TASK-2"],
			observation: observation(["TASK-1", "TASK-2"], [first, second]),
			waves: { "TASK-1": "same", "TASK-2": "same" },
			overlapBlockedTaskIds: ["TASK-1"],
		});
		expect(graph.readyTaskIds).toEqual([]);
	});
});

describe("relevant history overlap", () => {
	const worktree = {
		version: 1 as const,
		repositoryRoot: "/repo",
		headCommit: "head",
		branch: "main",
		changedPaths: ["docs/unrelated.md", ".gb/forbin/run.jsonl"],
		evidenceDigest: "worktree",
	};
	const context = (modifiedPath: string) => {
		const backlog = observation(
			["TASK-1"],
			[task("TASK-1", { modifiedPaths: [modifiedPath] })],
		);
		return {
			backlog,
			graph: compileForbinExecutionGraph({
				mode: "fresh" as const,
				requestedTaskIds: ["TASK-1"],
				observation: backlog,
			}),
		};
	};

	it("permits proven unrelated history and dirty changes and excludes only the operational subtree", () => {
		const result = evaluateForbinRelevantOverlap({
			footprints: [
				{
					runId: "old",
					effectId: "effect-1",
					taskIds: ["TASK-9"],
					paths: ["src/unrelated.ts", ".gb/forbin/old.jsonl"],
					completeness: "complete",
					effect: "executed",
					writeBoundary: "crossed",
					writesObserved: true,
				},
			],
			...context("src/commands"),
			worktree,
		});
		expect(result.clear).toBe(true);
		expect(result.relevantPaths).toEqual(["src/commands"]);
	});

	it("blocks concrete task, path, and dirty-worktree overlap", () => {
		const result = evaluateForbinRelevantOverlap({
			footprints: [
				{
					runId: "old",
					effectId: "effect-1",
					taskIds: ["TASK-1"],
					paths: ["src/commands/graph.ts"],
					completeness: "complete",
					effect: "executed",
					writeBoundary: "crossed",
					writesObserved: true,
				},
			],
			...context("src/commands"),
			worktree: { ...worktree, changedPaths: ["src/commands/dirty.ts"] },
		});
		expect(result.clear).toBe(false);
		expect(result.issues.map((issue) => issue.code)).toEqual([
			"task-overlap",
			"path-overlap",
			"dirty-overlap",
		]);
	});

	it.each([
		{ completeness: "unknown" as const, writeBoundary: "crossed" as const },
		{ completeness: "complete" as const, writeBoundary: "unknown" as const },
	])(
		"blocks ambiguous history and unknown writes",
		({ completeness, writeBoundary }) => {
			const result = evaluateForbinRelevantOverlap({
				footprints: [
					{
						runId: "old",
						effectId: "effect-unknown",
						taskIds: [],
						paths: [],
						completeness,
						effect: "uncertain",
						writeBoundary,
						writesObserved: false,
					},
				],
				...context("src"),
				worktree,
			});
			expect(result.clear).toBe(false);
			expect(result.issues).toMatchObject([{ code: "history-ambiguous" }]);
		},
	);
});
