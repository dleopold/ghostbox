import { captureCommand } from "../lib/exec.js";
import {
	type ForbinProductionRunEvent,
	type ForbinProductionRunState,
	forbinProductionRunDigest,
} from "./forbin-production-run-protocol.js";

export const FORBIN_EXECUTION_GRAPH_VERSION = 1;
export const FORBIN_OPERATIONAL_PATH = ".gb/forbin";

export type ForbinReadCommand = (
	command: string,
	args: string[],
	cwd: string,
) => Promise<string>;

export interface ForbinBacklogCriterionEvidence {
	index: number;
	text: string;
	checked: boolean;
}

export interface ForbinBacklogTaskEvidence {
	taskId: string;
	status: string;
	parentTaskId: string | null;
	dependencyTaskIds: string[];
	subtaskIds: string[];
	modifiedPaths: string[];
	generatedChildProvenance: string | null;
	criteria: ForbinBacklogCriterionEvidence[];
	finalSummary?: string | null;
	fingerprint: string;
}

export interface ForbinBacklogObservation {
	version: typeof FORBIN_EXECUTION_GRAPH_VERSION;
	requestedTaskIds: string[];
	tasks: ForbinBacklogTaskEvidence[];
	evidenceDigest: string;
}

export interface ForbinWorktreeObservation {
	version: typeof FORBIN_EXECUTION_GRAPH_VERSION;
	repositoryRoot: string;
	headCommit: string;
	branch: string | null;
	changedPaths: string[];
	evidenceDigest: string;
}

export interface ForbinExecutionRecord {
	taskId: string;
	state: "completed" | "partial" | "uncertain" | "pending";
	authorizationConsumed: boolean;
	writeBoundary: "not-reached" | "crossed" | "unknown";
	taskEvidence: ForbinBacklogTaskEvidence;
}

/**
 * Reconstructs authority-free execution history for fresh graph compilation.
 * The production controller and read-only shadow comparison share this pure
 * projection so resume evidence cannot drift between the two paths.
 */
export function buildForbinExecutionRecords(
	state: ForbinProductionRunState,
	backlog: ForbinBacklogObservation,
	events: ForbinProductionRunEvent[],
): ForbinExecutionRecord[] {
	const results = events.flatMap((event) =>
		event.type === "worker.result-recorded" ? [event.result] : [],
	);
	return state.touchedTaskIds.flatMap((taskId) => {
		const taskEvidence = backlog.tasks.find((task) => task.taskId === taskId);
		if (!taskEvidence) return [];
		const taskEffects = state.effects
			.filter((entry) => entry.effect.taskId === taskId)
			.map((entry) => entry.effect.effectId);
		const taskResults = results.filter((result) => result.taskId === taskId);
		const completed = taskResults.some(
			(result) =>
				result.purpose === "finalize-task" && result.status === "done",
		);
		const uncertain = state.unresolvedEffectIds.some((effectId) =>
			taskEffects.includes(effectId),
		);
		const partial = taskResults.some((result) =>
			[
				"partial",
				"blocked",
				"failed",
				"unsafe",
				"application-safety-stop",
			].includes(result.status),
		);
		return [
			{
				taskId,
				state: completed
					? "completed"
					: uncertain
						? "uncertain"
						: partial
							? "partial"
							: "pending",
				authorizationConsumed: state.authorization.status === "consumed",
				writeBoundary: state.authorization.writeBoundary,
				taskEvidence,
			},
		];
	});
}

export interface ForbinExecutionGraphNode {
	taskId: string;
	kind: "root" | "prerequisite" | "generated-child" | "parent-fan-in";
	rootTaskId: string;
	status: string;
	dependsOn: string[];
	parentTaskId: string | null;
	provenance: string | null;
	wave: string | null;
}

export interface ForbinExecutionGraph {
	version: typeof FORBIN_EXECUTION_GRAPH_VERSION;
	mode: "fresh" | "resume";
	requestedTaskIds: string[];
	nodes: ForbinExecutionGraphNode[];
	executionOrder: string[];
	externalPrerequisites: Array<{ taskId: string; status: string }>;
	readyTaskIds: string[];
	skips: Array<{ taskId: string; blockedByTaskId: string }>;
	preservedRecords: ForbinExecutionRecord[];
	evidenceDigest: string;
}

export type ForbinGraphCompilationInput =
	| {
			mode: "fresh";
			requestedTaskIds: string[];
			observation: ForbinBacklogObservation;
			ownerGateTaskIds?: string[];
			overlapBlockedTaskIds?: string[];
			safetyBlockedTaskIds?: string[];
			waves?: Record<string, string>;
	  }
	| {
			mode: "resume";
			requestedTaskIds: string[];
			observation: ForbinBacklogObservation;
			previousRecords: ForbinExecutionRecord[];
			ownerGateTaskIds?: string[];
			overlapBlockedTaskIds?: string[];
			safetyBlockedTaskIds?: string[];
			waves?: Record<string, string>;
	  };

export type ForbinGraphRefreshInput =
	ForbinGraphCompilationInput extends infer Input
		? Input extends ForbinGraphCompilationInput
			? Omit<Input, "observation">
			: never
		: never;

export type ForbinEligibilityRefreshReason =
	| "task-completed"
	| "task-failed"
	| "dependency-or-status-changed"
	| "generated-child-materialized"
	| "skip-propagated"
	| "owner-decision"
	| "resume"
	| "recovery";

export interface ForbinMutationFootprint {
	runId: string;
	effectId: string;
	taskIds: string[];
	paths: string[];
	completeness: "complete" | "unknown";
	effect: "executed" | "uncertain";
	writeBoundary: "not-reached" | "crossed" | "unknown";
	writesObserved: boolean;
}

export interface ForbinOverlapEvaluation {
	version: typeof FORBIN_EXECUTION_GRAPH_VERSION;
	clear: boolean;
	relevantTaskIds: string[];
	relevantPaths: string[];
	issues: Array<{
		code:
			| "history-ambiguous"
			| "task-overlap"
			| "path-overlap"
			| "dirty-overlap";
		runId: string | null;
		effectId: string | null;
		taskIds: string[];
		paths: string[];
	}>;
	evidenceDigest: string;
}

const GENERATED_PROVENANCE_PATTERN =
	/(?:^|\n)Forbin-Generated-Child-Provenance:\s*((?:forbin-split:v1:)?[a-f0-9]{64})(?:\n|$)/;

export async function observeForbinBacklog(
	cwd: string,
	requestedTaskIds: string[],
	readCommand: ForbinReadCommand = defaultReadCommand,
): Promise<ForbinBacklogObservation> {
	assertUniqueTaskIds(requestedTaskIds);
	const pending = [...requestedTaskIds];
	const tasks = new Map<string, ForbinBacklogTaskEvidence>();
	while (pending.length > 0) {
		const taskId = pending.shift() as string;
		if (tasks.has(taskId)) continue;
		const output = await readCommand(
			"backlog",
			["task", "view", taskId, "--json"],
			cwd,
		);
		const task = parseBacklogTask(output, taskId);
		tasks.set(taskId, task);
		for (const relatedId of [
			...task.dependencyTaskIds,
			...task.subtaskIds,
			...(task.parentTaskId ? [task.parentTaskId] : []),
		]) {
			if (!tasks.has(relatedId) && !pending.includes(relatedId)) {
				pending.push(relatedId);
			}
		}
	}
	const ordered = [...tasks.values()].sort((left, right) =>
		left.taskId.localeCompare(right.taskId),
	);
	return {
		version: FORBIN_EXECUTION_GRAPH_VERSION,
		requestedTaskIds: [...requestedTaskIds],
		tasks: ordered,
		evidenceDigest: forbinProductionRunDigest({
			requestedTaskIds,
			tasks: ordered,
		}),
	};
}

export async function observeForbinWorktree(
	cwd: string,
	readCommand: ForbinReadCommand = defaultReadCommand,
): Promise<ForbinWorktreeObservation> {
	const [repositoryRoot, headCommit, branch, status] = await Promise.all([
		readCommand("git", ["rev-parse", "--show-toplevel"], cwd),
		readCommand("git", ["rev-parse", "HEAD"], cwd),
		readCommand(
			"git",
			["symbolic-ref", "--quiet", "--short", "HEAD"],
			cwd,
		).catch(() => ""),
		readCommand(
			"git",
			["status", "--porcelain=v1", "-z", "--untracked-files=all"],
			cwd,
		),
	]);
	const changedPaths = parsePorcelainPaths(status).sort();
	const evidence = {
		repositoryRoot: repositoryRoot.trim(),
		headCommit: headCommit.trim(),
		branch: branch.trim() || null,
		changedPaths,
	};
	if (!evidence.repositoryRoot || !evidence.headCommit) {
		throw new Error(
			"Git observation did not return an exact repository root and HEAD.",
		);
	}
	return {
		version: FORBIN_EXECUTION_GRAPH_VERSION,
		...evidence,
		evidenceDigest: forbinProductionRunDigest(evidence),
	};
}

export async function refreshForbinExecutionGraph(
	cwd: string,
	input: ForbinGraphRefreshInput,
	reason: ForbinEligibilityRefreshReason,
	readCommand: ForbinReadCommand = defaultReadCommand,
): Promise<{
	reason: ForbinEligibilityRefreshReason;
	observation: ForbinBacklogObservation;
	graph: ForbinExecutionGraph;
}> {
	const observation = await observeForbinBacklog(
		cwd,
		input.requestedTaskIds,
		readCommand,
	);
	const graph =
		input.mode === "fresh"
			? compileForbinExecutionGraph({ ...input, observation })
			: compileForbinExecutionGraph({ ...input, observation });
	return { reason, observation, graph };
}

export function compileForbinExecutionGraph(
	input: ForbinGraphCompilationInput,
): ForbinExecutionGraph {
	assertUniqueTaskIds(input.requestedTaskIds);
	if (
		!sameStrings(input.requestedTaskIds, input.observation.requestedTaskIds)
	) {
		throw new Error(
			"The observation must bind the exact requested root order.",
		);
	}
	const freshTasks = new Map(
		input.observation.tasks.map((task) => [task.taskId, task]),
	);
	const previousRecords = input.mode === "resume" ? input.previousRecords : [];
	const preservedRecords = previousRecords.filter(isPreservedRecord);
	const preservedByTask = new Map(
		preservedRecords.map((record) => [record.taskId, record.taskEvidence]),
	);
	const taskFor = (taskId: string) =>
		preservedByTask.get(taskId) ?? freshTasks.get(taskId);

	const nodes = new Map<string, ForbinExecutionGraphNode>();
	const order: string[] = [];
	const visiting = new Set<string>();
	const visited = new Set<string>();
	const external = new Map<string, string>();

	const visit = (
		taskId: string,
		rootTaskId: string,
		kind: ForbinExecutionGraphNode["kind"],
		inheritedPrerequisites: string[] = [],
	) => {
		if (visiting.has(taskId))
			throw new Error(`Backlog dependency cycle includes ${taskId}.`);
		if (visited.has(taskId)) return;
		const task = taskFor(taskId);
		if (!task) {
			external.set(taskId, "unknown");
			return;
		}
		visiting.add(taskId);
		for (const dependencyId of task.dependencyTaskIds) {
			const dependency = taskFor(dependencyId);
			if (dependency && !isDone(dependency.status)) {
				visit(dependencyId, rootTaskId, "prerequisite");
			} else {
				external.set(dependencyId, dependency?.status ?? "unknown");
			}
		}

		const generatedChildren = task.subtaskIds
			.map((childId) => taskFor(childId))
			.filter(
				(child): child is ForbinBacklogTaskEvidence =>
					child?.parentTaskId === taskId &&
					child.generatedChildProvenance !== null,
			)
			.sort((left, right) => {
				const byProvenance = (
					left.generatedChildProvenance as string
				).localeCompare(right.generatedChildProvenance as string);
				return byProvenance || left.taskId.localeCompare(right.taskId);
			});
		for (const child of generatedChildren) {
			visit(
				child.taskId,
				rootTaskId,
				"generated-child",
				unique([...inheritedPrerequisites, ...task.dependencyTaskIds]),
			);
		}

		const dependsOn = unique([
			...task.dependencyTaskIds,
			...inheritedPrerequisites,
			...generatedChildren.map((child) => child.taskId),
		]);
		nodes.set(taskId, {
			taskId,
			kind: generatedChildren.length > 0 ? "parent-fan-in" : kind,
			rootTaskId,
			status: task.status,
			dependsOn,
			parentTaskId: task.parentTaskId,
			provenance: task.generatedChildProvenance,
			wave: input.waves?.[taskId] ?? null,
		});
		order.push(taskId);
		visiting.delete(taskId);
		visited.add(taskId);
	};

	for (const rootTaskId of input.requestedTaskIds)
		visit(rootTaskId, rootTaskId, "root");

	const recordByTask = new Map(
		previousRecords.map((record) => [record.taskId, record]),
	);
	const terminalFailure = new Set(
		previousRecords
			.filter(
				(record) => record.state === "partial" || record.state === "uncertain",
			)
			.map((record) => record.taskId),
	);
	const skips: Array<{ taskId: string; blockedByTaskId: string }> = [];
	for (const taskId of order) {
		const node = nodes.get(taskId) as ForbinExecutionGraphNode;
		const blocker = node.dependsOn.find(
			(dependencyId) =>
				terminalFailure.has(dependencyId) ||
				skips.some((skip) => skip.taskId === dependencyId),
		);
		if (blocker) skips.push({ taskId, blockedByTaskId: blocker });
	}

	const blocked = new Set([
		...(input.ownerGateTaskIds ?? []),
		...(input.overlapBlockedTaskIds ?? []),
		...(input.safetyBlockedTaskIds ?? []),
	]);
	const completed = (taskId: string) => {
		const record = recordByTask.get(taskId);
		return (
			record?.state === "completed" || isDone(taskFor(taskId)?.status ?? "")
		);
	};
	const readyTaskIds = order.filter((taskId) => {
		const node = nodes.get(taskId) as ForbinExecutionGraphNode;
		if (completed(taskId) || blocked.has(taskId)) return false;
		if (skips.some((skip) => skip.taskId === taskId)) return false;
		const record = recordByTask.get(taskId);
		if (record && record.state !== "pending") return false;
		if (!node.dependsOn.every(completed)) return false;
		const rootIndex = input.requestedTaskIds.indexOf(node.rootTaskId);
		return input.requestedTaskIds
			.slice(0, rootIndex)
			.every((rootId) =>
				order
					.filter((candidate) => nodes.get(candidate)?.rootTaskId === rootId)
					.every(
						(candidate) =>
							completed(candidate) ||
							skips.some((skip) => skip.taskId === candidate),
					),
			);
	});

	const graphWithoutDigest: Omit<ForbinExecutionGraph, "evidenceDigest"> = {
		version: FORBIN_EXECUTION_GRAPH_VERSION,
		mode: input.mode,
		requestedTaskIds: [...input.requestedTaskIds],
		nodes: order.map((taskId) => nodes.get(taskId) as ForbinExecutionGraphNode),
		executionOrder: order,
		externalPrerequisites: [...external]
			.map(([taskId, status]) => ({ taskId, status }))
			.sort((left, right) => left.taskId.localeCompare(right.taskId)),
		readyTaskIds,
		skips,
		preservedRecords,
	};
	return {
		...graphWithoutDigest,
		evidenceDigest: forbinProductionRunDigest(graphWithoutDigest),
	};
}

export function evaluateForbinRelevantOverlap(input: {
	footprints: ForbinMutationFootprint[];
	graph: ForbinExecutionGraph;
	backlog: ForbinBacklogObservation;
	worktree: ForbinWorktreeObservation;
}): ForbinOverlapEvaluation {
	const relevantTaskIds = unique(
		input.graph.nodes.map((node) => node.taskId),
	).sort();
	const relevantTaskSet = new Set(relevantTaskIds);
	const relevantPaths = canonicalRelevantPaths(
		input.backlog.tasks
			.filter((task) => relevantTaskSet.has(task.taskId))
			.flatMap((task) => task.modifiedPaths),
	);
	const issues: ForbinOverlapEvaluation["issues"] = [];

	for (const footprint of input.footprints) {
		const paths = canonicalRelevantPaths(footprint.paths);
		const taskIds = unique(footprint.taskIds).sort();
		if (
			footprint.completeness === "unknown" ||
			footprint.writeBoundary === "unknown" ||
			((footprint.effect === "uncertain" || footprint.writesObserved) &&
				taskIds.length === 0 &&
				paths.length === 0)
		) {
			issues.push({
				code: "history-ambiguous",
				runId: footprint.runId,
				effectId: footprint.effectId,
				taskIds,
				paths,
			});
			continue;
		}
		const overlappingTasks = taskIds.filter((taskId) =>
			relevantTaskSet.has(taskId),
		);
		if (overlappingTasks.length > 0) {
			issues.push({
				code: "task-overlap",
				runId: footprint.runId,
				effectId: footprint.effectId,
				taskIds: overlappingTasks,
				paths: [],
			});
		}
		const overlappingPaths = paths.filter((path) =>
			relevantPaths.some((relevantPath) => pathsOverlap(path, relevantPath)),
		);
		if (overlappingPaths.length > 0) {
			issues.push({
				code: "path-overlap",
				runId: footprint.runId,
				effectId: footprint.effectId,
				taskIds: [],
				paths: overlappingPaths,
			});
		}
	}

	const dirtyOverlap = canonicalRelevantPaths(
		input.worktree.changedPaths,
	).filter((path) =>
		relevantPaths.some((relevantPath) => pathsOverlap(path, relevantPath)),
	);
	if (dirtyOverlap.length > 0) {
		issues.push({
			code: "dirty-overlap",
			runId: null,
			effectId: null,
			taskIds: [],
			paths: dirtyOverlap,
		});
	}
	const result: Omit<ForbinOverlapEvaluation, "evidenceDigest"> = {
		version: FORBIN_EXECUTION_GRAPH_VERSION,
		clear: issues.length === 0,
		relevantTaskIds,
		relevantPaths,
		issues,
	};
	return { ...result, evidenceDigest: forbinProductionRunDigest(result) };
}

function parseBacklogTask(
	output: string,
	expectedTaskId: string,
): ForbinBacklogTaskEvidence {
	let parsed: unknown;
	try {
		parsed = JSON.parse(output);
	} catch {
		throw new Error(`Backlog returned malformed JSON for ${expectedTaskId}.`);
	}
	if (
		!isRecord(parsed) ||
		parsed.schemaVersion !== 1 ||
		parsed.kind !== "task-view"
	) {
		throw new Error(
			`Backlog returned an unsupported task-view envelope for ${expectedTaskId}.`,
		);
	}
	const task = parsed.task;
	if (
		!isRecord(task) ||
		task.id !== expectedTaskId ||
		typeof task.status !== "string"
	) {
		throw new Error(
			`Backlog task identity or status did not match ${expectedTaskId}.`,
		);
	}
	const dependencyTaskIds = stringArray(
		task.dependencies,
		"dependencies",
		expectedTaskId,
	);
	const subtaskIds = subtaskIdArray(task.subtasks, expectedTaskId);
	const modifiedPaths = stringArray(
		task.modifiedFiles,
		"modifiedFiles",
		expectedTaskId,
	);
	const parentTaskId = task.parentTaskId;
	if (parentTaskId !== null && typeof parentTaskId !== "string") {
		throw new Error(
			`Backlog parentTaskId was malformed for ${expectedTaskId}.`,
		);
	}
	if (!Array.isArray(task.acceptanceCriteria)) {
		throw new Error(
			`Backlog acceptance criteria were malformed for ${expectedTaskId}.`,
		);
	}
	const criteria = task.acceptanceCriteria.map((criterion, index) => {
		if (
			!isRecord(criterion) ||
			typeof criterion.index !== "number" ||
			typeof criterion.text !== "string" ||
			typeof criterion.checked !== "boolean"
		) {
			throw new Error(
				`Backlog criterion ${index} was malformed for ${expectedTaskId}.`,
			);
		}
		return {
			index: criterion.index,
			text: criterion.text,
			checked: criterion.checked,
		};
	});
	const description =
		typeof task.description === "string" ? task.description : "";
	const finalSummary =
		typeof task.finalSummary === "string" && task.finalSummary.trim().length > 0
			? task.finalSummary
			: null;
	const generatedChildProvenance =
		description.match(GENERATED_PROVENANCE_PATTERN)?.[1] ?? null;
	const evidence = {
		taskId: expectedTaskId,
		status: task.status,
		parentTaskId,
		dependencyTaskIds: unique(dependencyTaskIds),
		subtaskIds: unique(subtaskIds),
		modifiedPaths: canonicalRelevantPaths(modifiedPaths),
		generatedChildProvenance,
		criteria,
	};
	return {
		...evidence,
		finalSummary,
		fingerprint: forbinProductionRunDigest(evidence),
	};
}

function parsePorcelainPaths(output: string): string[] {
	const fields = output.split("\0").filter(Boolean);
	const paths: string[] = [];
	for (let index = 0; index < fields.length; index += 1) {
		const field = fields[index];
		if (field.length < 4 || field[2] !== " ") {
			throw new Error("Git status returned malformed porcelain-v1 evidence.");
		}
		paths.push(field.slice(3));
		if (
			field[0] === "R" ||
			field[0] === "C" ||
			field[1] === "R" ||
			field[1] === "C"
		) {
			const source = fields[index + 1];
			if (!source) throw new Error("Git rename evidence was incomplete.");
			paths.push(source);
			index += 1;
		}
	}
	return unique(paths);
}

function isPreservedRecord(record: ForbinExecutionRecord): boolean {
	return (
		record.state === "completed" ||
		record.state === "partial" ||
		record.state === "uncertain" ||
		record.authorizationConsumed ||
		record.writeBoundary !== "not-reached"
	);
}

function canonicalRelevantPaths(paths: string[]): string[] {
	return unique(
		paths
			.map((path) =>
				path.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/$/, ""),
			)
			.filter(Boolean)
			.filter(
				(path) =>
					path !== FORBIN_OPERATIONAL_PATH &&
					!path.startsWith(`${FORBIN_OPERATIONAL_PATH}/`),
			),
	).sort();
}

function pathsOverlap(left: string, right: string): boolean {
	return (
		left === right ||
		left.startsWith(`${right}/`) ||
		right.startsWith(`${left}/`)
	);
}

function isDone(status: string): boolean {
	return status.trim().toLowerCase() === "done";
}

function assertUniqueTaskIds(taskIds: string[]) {
	if (
		taskIds.length === 0 ||
		taskIds.some((taskId) => !/^TASK-[1-9]\d*(?:\.[1-9]\d*)*$/.test(taskId))
	) {
		throw new Error("Requested roots must contain valid Backlog task IDs.");
	}
	if (new Set(taskIds).size !== taskIds.length) {
		throw new Error(
			"Requested roots must be unique and preserve explicit order.",
		);
	}
}

function stringArray(value: unknown, field: string, taskId: string): string[] {
	if (
		!Array.isArray(value) ||
		value.some((entry) => typeof entry !== "string")
	) {
		throw new Error(`Backlog ${field} were malformed for ${taskId}.`);
	}
	return value as string[];
}

function subtaskIdArray(value: unknown, taskId: string): string[] {
	if (
		!Array.isArray(value) ||
		value.some(
			(entry) =>
				!isRecord(entry) ||
				typeof entry.id !== "string" ||
				entry.id.trim().length === 0,
		)
	) {
		throw new Error(`Backlog subtasks were malformed for ${taskId}.`);
	}
	return value.map((entry) => (entry as { id: string }).id);
}

function unique<T>(values: T[]): T[] {
	return [...new Set(values)];
}

function sameStrings(left: string[], right: string[]): boolean {
	return (
		left.length === right.length &&
		left.every((value, index) => value === right[index])
	);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function defaultReadCommand(
	command: string,
	args: string[],
	cwd: string,
) {
	return captureCommand(command, args, { cwd });
}
