import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	type DependentOutcome,
	type LoopState,
	LoopStateError,
	advanceLoop,
	checkpointLoop,
	createLoopState,
	loopStatePath,
	parkLoop,
	readLoopState,
	reconcileLoop,
	validateLoopState,
	writeLoopState,
} from "../src/commands/loop.js";

const tempDirs: string[] = [];

afterEach(async () => {
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
});

async function tempRoot(): Promise<string> {
	const dir = await mkdtemp(join(tmpdir(), "gb-loop-"));
	tempDirs.push(dir);
	return dir;
}

function charter(tasks: string[] = ["task-1", "task-2", "task-3"]): LoopState {
	return createLoopState({
		tasks,
		branch: "workflow/loop",
		maxIterations: 3,
		maxReviewCycles: 2,
	});
}

/** Drives a task through iteration → review → finalize; returns finalized state. */
function finalizeCurrent(state: LoopState): LoopState {
	const iterated = checkpointLoop(state, {});
	const reviewed = checkpointLoop(iterated, { review: true });
	return checkpointLoop(reviewed, { finalize: true });
}

function dependents(state: LoopState): DependentOutcome[] {
	const activeIndex = state.tasks.findIndex((task) => task.status === "active");
	return state.charter.tasks
		.slice(activeIndex + 1)
		.map((taskId) => ({ taskId, outcome: "no-impact" as const }));
}

describe("createLoopState", () => {
	it("starts the first task active and validates its own output", () => {
		const state = charter();
		expect(validateLoopState(state).valid).toBe(true);
		expect(state.tasks[0]).toMatchObject({
			id: "task-1",
			status: "active",
			phase: "in-progress",
			iteration: 0,
			reviewCycle: 0,
		});
		expect(state.tasks[1]).toMatchObject({ status: "pending", phase: null });
		expect(state.charter.gitPolicy).toEqual({
			branch: "workflow/loop",
			push: false,
		});
	});

	it("rejects a non-workflow branch, duplicate tasks, and bad budgets", () => {
		expect(() =>
			createLoopState({
				tasks: ["task-1"],
				branch: "main",
				maxIterations: 1,
				maxReviewCycles: 1,
			}),
		).toThrow(/workflow/);
		expect(() =>
			createLoopState({
				tasks: ["task-1", "task-1"],
				branch: "workflow/x",
				maxIterations: 1,
				maxReviewCycles: 1,
			}),
		).toThrow(/unique/);
		expect(() =>
			createLoopState({
				tasks: ["task-1"],
				branch: "workflow/x",
				maxIterations: 0,
				maxReviewCycles: 1,
			}),
		).toThrow(/maxIterations/);
	});
});

describe("legal transition path", () => {
	it("runs a full task lifecycle: iterate, review, finalize, reconcile, advance", () => {
		let state = charter();
		state = finalizeCurrent(state);
		expect(state.tasks[0]).toMatchObject({
			status: "active",
			phase: "finalized",
		});

		state = reconcileLoop(state, dependents(state));
		expect(state.tasks[0].phase).toBe("reconciled");
		expect(state.tasks[0].reconciliation?.dependents).toEqual([
			{ taskId: "task-2", outcome: "no-impact" },
			{ taskId: "task-3", outcome: "no-impact" },
		]);

		state = advanceLoop(state);
		expect(state.tasks[0]).toMatchObject({ status: "done", phase: null });
		expect(state.tasks[1]).toMatchObject({
			status: "active",
			phase: "in-progress",
		});
		expect(validateLoopState(state).valid).toBe(true);
	});

	it("completes the loop after advancing the final task", () => {
		let state = charter(["only-task"]);
		state = finalizeCurrent(state);
		// The last task still requires an (empty) reconciliation before advancing.
		state = reconcileLoop(state, []);
		state = advanceLoop(state);
		expect(state.tasks[0].status).toBe("done");
		expect(() => advanceLoop(state)).toThrow(/no active task/i);
	});

	it("records the mixed reconciliation outcomes", () => {
		let state = finalizeCurrent(charter());
		state = reconcileLoop(state, [
			{
				taskId: "task-2",
				outcome: "bounded-edit",
				note: "updated a plan hint",
			},
			{ taskId: "task-3", outcome: "invalidated" },
		]);
		expect(state.tasks[0].reconciliation?.dependents).toEqual([
			{
				taskId: "task-2",
				outcome: "bounded-edit",
				note: "updated a plan hint",
			},
			{ taskId: "task-3", outcome: "invalidated" },
		]);
	});
});

describe("illegal transitions", () => {
	it("rejects reconcile before finalization", () => {
		const state = charter();
		try {
			reconcileLoop(state, dependents(state));
			throw new Error("expected reconcile to throw");
		} catch (error) {
			expect(error).toBeInstanceOf(LoopStateError);
			expect((error as LoopStateError).code).toBe(
				"reconcile.before-finalization",
			);
		}
	});

	it("rejects advance before a recorded reconciliation, even when finalized", () => {
		const state = finalizeCurrent(charter());
		try {
			advanceLoop(state);
			throw new Error("expected advance to throw");
		} catch (error) {
			expect(error).toBeInstanceOf(LoopStateError);
			expect((error as LoopStateError).code).toBe(
				"advance.before-reconciliation",
			);
			expect((error as LoopStateError).message).toMatch(/reconcile/i);
		}
	});

	it("rejects finalize before the mandatory review gate", () => {
		const state = checkpointLoop(charter(), {});
		expect(() => checkpointLoop(state, { finalize: true })).toThrow(
			/review gate/i,
		);
	});

	it("rejects reconcile that misses a downstream task", () => {
		const state = finalizeCurrent(charter());
		expect(() =>
			reconcileLoop(state, [{ taskId: "task-2", outcome: "no-impact" }]),
		).toThrow(/Missing: task-3/);
	});

	it("rejects an unknown or non-downstream dependent", () => {
		const state = finalizeCurrent(charter());
		expect(() =>
			reconcileLoop(state, [
				{ taskId: "task-2", outcome: "no-impact" },
				{ taskId: "task-3", outcome: "no-impact" },
				{ taskId: "task-99", outcome: "no-impact" },
			]),
		).toThrow(/not a downstream charter task/);
	});

	it("rejects an invalid reconciliation outcome", () => {
		const state = finalizeCurrent(charter());
		expect(() =>
			reconcileLoop(state, [
				{ taskId: "task-2", outcome: "rewrite" as never },
				{ taskId: "task-3", outcome: "no-impact" },
			]),
		).toThrow(/outcome/i);
	});

	it("cannot checkpoint, reconcile, or advance a parked task", () => {
		const parked = parkLoop(charter(), "ask gate fired");
		expect(parked.tasks[0]).toMatchObject({
			status: "parked",
			note: "ask gate fired",
		});
		expect(() => checkpointLoop(parked, {})).toThrow(/no active task/i);
		expect(() => advanceLoop(parked)).toThrow(/no active task/i);
	});
});

describe("forward-only counters", () => {
	it("increments counters only by one and never past the budget", () => {
		let state = charter();
		state = checkpointLoop(state, {});
		state = checkpointLoop(state, {});
		state = checkpointLoop(state, {});
		expect(state.tasks[0].iteration).toBe(3);
		expect(() => checkpointLoop(state, {})).toThrow(/budget/i);
	});

	it("bounds review cycles by the charter budget", () => {
		let state = checkpointLoop(charter(), { review: true });
		state = checkpointLoop(state, { review: true });
		expect(state.tasks[0].reviewCycle).toBe(2);
		expect(() => checkpointLoop(state, { review: true })).toThrow(/budget/i);
	});

	it("rejects a persisted state whose counters were rewound in free-form JSON", () => {
		const state = checkpointLoop(checkpointLoop(charter(), {}), {});
		// Tamper: rewind the task iteration below its checkpoint history.
		const tampered = structuredClone(state);
		tampered.tasks[0].iteration = 0;
		expect(validateLoopState(tampered).valid).toBe(false);
	});
});

describe("schema validation on read and write", () => {
	it("round-trips a valid state through the filesystem", async () => {
		const root = await tempRoot();
		const state = reconcileLoop(
			finalizeCurrent(charter()),
			dependents(charter()),
		);
		await writeLoopState(root, state);
		const loaded = await readLoopState(root);
		expect(loaded).toEqual(state);
	});

	it("refuses to write an invalid state", async () => {
		const root = await tempRoot();
		const invalid = structuredClone(charter());
		invalid.tasks[1].status = "active"; // two active tasks violates the ordering invariant
		await expect(writeLoopState(root, invalid)).rejects.toBeInstanceOf(
			LoopStateError,
		);
	});

	it("reports a missing state distinctly from an invalid one", async () => {
		const root = await tempRoot();
		await expect(readLoopState(root)).rejects.toMatchObject({
			code: "state.missing",
		});
	});

	it("rejects reading malformed or schema-invalid JSON", async () => {
		const root = await tempRoot();
		await writeLoopState(root, charter());
		await writeFile(loopStatePath(root), "{ not json", "utf8");
		await expect(readLoopState(root)).rejects.toMatchObject({
			code: "state.malformed-json",
		});

		await writeFile(
			loopStatePath(root),
			JSON.stringify({ ...charter(), version: 99 }),
			"utf8",
		);
		await expect(readLoopState(root)).rejects.toMatchObject({
			code: "state.invalid",
		});
	});

	it("rejects a done task with no reconciliation record", () => {
		const state = structuredClone(charter());
		state.tasks[0].status = "done";
		state.tasks[0].phase = null;
		state.tasks[1].status = "active";
		state.tasks[1].phase = "in-progress";
		const result = validateLoopState(state);
		expect(result.valid).toBe(false);
		expect(
			result.errors.some((e) => e.code === "reconciliation.required"),
		).toBe(true);
	});
});
