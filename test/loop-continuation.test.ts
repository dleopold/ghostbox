import { describe, expect, it } from "vitest";
import {
	buildCompactionContext,
	buildContinuationPrompt,
	buildReportRequestPrompt,
	deriveLoopDirective,
	extractImplementationPlan,
	latestCheckpointNote,
} from "../src/commands/loop-continuation.js";
import {
	type DependentOutcome,
	type LoopState,
	advanceLoop,
	checkpointLoop,
	createLoopState,
	parkLoop,
	reconcileLoop,
} from "../src/commands/loop.js";
import { loopPluginTemplate } from "../src/features/loop-plugin.js";

function charter(tasks: string[] = ["task-1", "task-2"]): LoopState {
	return createLoopState({
		tasks,
		branch: "workflow/loop",
		maxIterations: 3,
		maxReviewCycles: 2,
	});
}

function dependents(state: LoopState): DependentOutcome[] {
	const activeIndex = state.tasks.findIndex((task) => task.status === "active");
	return state.charter.tasks
		.slice(activeIndex + 1)
		.map((taskId) => ({ taskId, outcome: "no-impact" as const }));
}

describe("deriveLoopDirective", () => {
	it("continues an in-progress task within budget", () => {
		const directive = deriveLoopDirective(charter());
		expect(directive).toMatchObject({
			kind: "continue",
			taskId: "task-1",
			phase: "in-progress",
		});
	});

	it("stops when the charter is complete", () => {
		let state = charter(["only-task"]);
		state = checkpointLoop(state, {});
		state = checkpointLoop(state, { review: true });
		state = checkpointLoop(state, { finalize: true });
		state = reconcileLoop(state, []);
		state = advanceLoop(state);
		expect(deriveLoopDirective(state)).toEqual({
			kind: "stop",
			reason: "charter-complete",
		});
	});

	it("stops on a parked task", () => {
		const state = parkLoop(charter(), "ask gate fired");
		expect(deriveLoopDirective(state)).toEqual({
			kind: "stop",
			reason: "parked",
		});
	});

	it("reports on iteration-budget exhaustion", () => {
		let state = charter();
		for (let index = 0; index < 3; index += 1)
			state = checkpointLoop(state, {});
		expect(deriveLoopDirective(state)).toMatchObject({
			kind: "report",
			reason: "iteration-budget",
			iteration: 3,
		});
	});

	it("reports on review-budget exhaustion while still in progress", () => {
		let state = charter();
		state = checkpointLoop(state, { review: true });
		state = checkpointLoop(state, { review: true });
		expect(deriveLoopDirective(state)).toMatchObject({
			kind: "report",
			reason: "review-budget",
			reviewCycle: 2,
		});
	});

	it("continues a finalized task even past the iteration budget", () => {
		// A finalized task still needs reconcile/advance; budget no longer applies.
		let state = charter();
		for (let index = 0; index < 3; index += 1)
			state = checkpointLoop(state, {});
		state = checkpointLoop(state, { review: true });
		state = checkpointLoop(state, { finalize: true });
		expect(deriveLoopDirective(state)).toMatchObject({
			kind: "continue",
			phase: "finalized",
		});
	});
});

describe("latestCheckpointNote", () => {
	it("returns the most recent note, skipping later note-less checkpoints", () => {
		let state = checkpointLoop(charter(), { note: "sliced the parser" });
		state = checkpointLoop(state, {});
		expect(latestCheckpointNote(state.tasks[0])).toBe("sliced the parser");
	});

	it("is null before any note is recorded", () => {
		expect(latestCheckpointNote(charter().tasks[0])).toBeNull();
	});
});

describe("buildContinuationPrompt", () => {
	it("quotes the latest checkpoint note and the plan verbatim", () => {
		const note = "wired `gb loop` CLI; next: cover permission.asked park path";
		const plan =
			"Findings:\n- hook names confirmed\n\nRuled out:\n- prose parsing";
		const state = checkpointLoop(charter(), { note });
		const prompt = buildContinuationPrompt(state, plan);
		expect(prompt).toContain(note);
		expect(prompt).toContain(plan);
		expect(prompt).toContain("verbatim");
		expect(prompt).toContain("gb loop checkpoint");
	});

	it("fences a note containing a triple-backtick run without corruption", () => {
		const note = "example:\n```\ncode block inside the note\n```\ndone";
		const state = checkpointLoop(charter(), { note });
		const prompt = buildContinuationPrompt(state, null);
		expect(prompt).toContain(note);
		// A fence longer than the inner run keeps the note intact.
		expect(prompt).toContain("````");
	});

	it("degrades gracefully when no note or plan exists", () => {
		const prompt = buildContinuationPrompt(charter(), null);
		expect(prompt).toContain("No checkpoint note recorded yet");
		expect(prompt).toContain("No implementation plan recorded in Backlog");
	});
});

describe("buildReportRequestPrompt", () => {
	it("requests a report and a park on budget exhaustion", () => {
		let state = charter();
		for (let index = 0; index < 3; index += 1)
			state = checkpointLoop(state, {});
		const prompt = buildReportRequestPrompt(state);
		expect(prompt).toContain("budget exhausted");
		expect(prompt).toContain("gb loop park");
		expect(prompt).toContain("Do not continue implementing");
	});

	it("throws when the directive is not a report", () => {
		expect(() => buildReportRequestPrompt(charter())).toThrow(
			/report directive/,
		);
	});
});

describe("buildCompactionContext", () => {
	it("carries the charter and active checkpoint note", () => {
		const state = checkpointLoop(charter(), { note: "midway through slice 2" });
		const context = buildCompactionContext(state);
		expect(context).toContain("workflow/loop");
		expect(context).toContain("task-1");
		expect(context).toContain("midway through slice 2");
		expect(context).toContain("never auto-approved");
	});

	it("reports a completed loop without an active task", () => {
		let state = charter(["only-task"]);
		state = checkpointLoop(state, {});
		state = checkpointLoop(state, { review: true });
		state = checkpointLoop(state, { finalize: true });
		state = reconcileLoop(state, []);
		state = advanceLoop(state);
		expect(buildCompactionContext(state)).toContain("No active task");
	});
});

describe("extractImplementationPlan", () => {
	const plain = [
		"Task TASK-98 - Implement plugin",
		"",
		"Description:",
		"--------------------------------------------------",
		"A small plugin.",
		"",
		"Acceptance Criteria:",
		"--------------------------------------------------",
		"- [ ] #1 does the thing",
		"",
		"Implementation Plan:",
		"--------------------------------------------------",
		"Draft Plan (advisory).",
		"",
		"Findings:",
		"- something true",
	].join("\n");

	it("extracts the plan section verbatim", () => {
		expect(extractImplementationPlan(plain)).toBe(
			"Draft Plan (advisory).\n\nFindings:\n- something true",
		);
	});

	it("stops before a following section", () => {
		const withTrailing = `${plain}\n\nDefinition of Done:\n----------\nnope`;
		const plan = extractImplementationPlan(withTrailing);
		expect(plan).not.toContain("Definition of Done");
		expect(plan).toContain("something true");
	});

	it("returns null when the section is absent", () => {
		expect(
			extractImplementationPlan("Description:\n---\nno plan here"),
		).toBeNull();
	});
});

describe("loop plugin template", () => {
	it("shells the gb loop CLI for every decision and never parses agent prose", () => {
		const template = loopPluginTemplate();
		// Observation/injection seams are wired to the CLI.
		expect(template).toContain("session.idle");
		expect(template).toContain(`["loop", "continuation"]`);
		expect(template).toContain(`["loop", "park"`);
		expect(template).toContain(`["loop", "compaction-context"]`);
		expect(template).toContain("permission");
		expect(template).toContain("session.compacting");
		// It must not read or interpret agent message text.
		expect(template).not.toMatch(/\.parts\b/);
		expect(template).not.toMatch(/message\.(text|content)/);
	});
});
