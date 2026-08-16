import { describe, expect, it } from "vitest";
import {
	buildCompactionContext,
	buildContinuationPrompt,
	buildFinalizePrompt,
	buildInjectionCapNotice,
	buildReportRequestPrompt,
	deriveLoopDirective,
	extractImplementationPlan,
	latestCheckpointNote,
} from "../src/commands/loop-continuation.js";
import {
	type DependentOutcome,
	LOOP_MAX_IDLE_INJECTIONS,
	type LoopState,
	advanceLoop,
	checkpointLoop,
	createLoopState,
	parkLoop,
	reconcileLoop,
	recordInjection,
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
		const state = parkLoop(charter(), "required operation rejected");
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

	it("stops on the injection cap so an idle spin cannot re-inject forever", () => {
		let state = charter();
		for (let index = 0; index < LOOP_MAX_IDLE_INJECTIONS; index += 1) {
			expect(deriveLoopDirective(state).kind).toBe("continue");
			state = recordInjection(state);
		}
		expect(deriveLoopDirective(state)).toEqual({
			kind: "stop",
			reason: "injection-cap",
		});
		// A recorded transition clears the count and the loop continues.
		expect(
			deriveLoopDirective(checkpointLoop(state, { note: "progress" })).kind,
		).toBe("continue");
	});

	it("asks for a finalize when the newest checkpoint is a passed review", () => {
		let state = charter();
		state = checkpointLoop(state, { note: "slice" });
		state = checkpointLoop(state, { review: true, reviewPassed: true });
		expect(deriveLoopDirective(state)).toMatchObject({
			kind: "finalize",
			taskId: "task-1",
		});
	});

	it("finalizes rather than parks at an exhausted budget after a passed review", () => {
		// The kill window: the last budgeted review passed, then the session died
		// before --finalize. Resuming must not report budget exhaustion.
		let state = charter();
		for (let index = 0; index < 3; index += 1)
			state = checkpointLoop(state, { note: `slice ${index}` });
		state = checkpointLoop(state, { review: true });
		state = checkpointLoop(state, { review: true, reviewPassed: true });
		expect(deriveLoopDirective(state).kind).toBe("finalize");
		expect(buildFinalizePrompt(state)).toContain(
			"gb loop checkpoint --finalize",
		);
	});

	it("reports budget exhaustion when the passed review is stale", () => {
		// Work recorded after the verdict means the pass no longer covers the diff.
		let state = charter();
		state = checkpointLoop(state, { review: true, reviewPassed: true });
		state = checkpointLoop(state, { review: true, note: "findings" });
		expect(deriveLoopDirective(state)).toMatchObject({
			kind: "report",
			reason: "review-budget",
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
	it("returns the newest checkpoint's note", () => {
		let state = checkpointLoop(charter(), { note: "sliced the parser" });
		state = checkpointLoop(state, { note: "wired the CLI" });
		expect(latestCheckpointNote(state.tasks[0])).toBe("wired the CLI");
	});

	it("is null when the newest checkpoint has no note, never a stale older one", () => {
		let state = checkpointLoop(charter(), { note: "sliced the parser" });
		state = checkpointLoop(state, {});
		expect(latestCheckpointNote(state.tasks[0])).toBeNull();
	});

	it("is null before any note is recorded", () => {
		expect(latestCheckpointNote(charter().tasks[0])).toBeNull();
	});
});

describe("buildInjectionCapNotice", () => {
	it("names the parked task, the resume command, and the intact ledger", () => {
		const notice = buildInjectionCapNotice(charter(), "task-1", 3);
		expect(notice).toContain("task-1");
		expect(notice).toContain("gb loop resume");
		expect(notice).toContain(".gb/loop/state.json");
		expect(notice).toContain("3 continuation prompt(s)");
	});
});

describe("buildContinuationPrompt", () => {
	it("quotes the latest checkpoint note and the plan verbatim", () => {
		const note = "wired `gb loop` CLI; next: cover normal permission flow";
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

	it("states the charter-scoped auto-approval boundary when enabled", () => {
		const state = createLoopState({
			tasks: ["task-1"],
			branch: "workflow/auto",
			maxIterations: 1,
			maxReviewCycles: 1,
			autoApprove: true,
		});
		const prompt = buildContinuationPrompt(state, null);
		expect(prompt).toContain("auto-approved");
		expect(prompt).toContain("driver and child-session tree");
		expect(buildCompactionContext(state)).toContain("bound loop session tree");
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
		expect(context).toContain("normal approval flow");
		expect(context).toContain("do not themselves park");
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
		expect(template).toContain(`["loop", "continuation"`);
		expect(template).toContain(`["loop", "compaction-context"]`);
		expect(template).toContain("session.compacting");
		// Explicitly opted-in charters allow asks through the synchronous hook.
		expect(template).toContain('"permission.ask"');
		expect(template).toContain('if (output.status !== "ask") return');
		expect(template).toContain('output.status = "allow"');
		expect(template).toContain('"loop", "permission-policy"');
		expect(template).not.toContain("permission.asked");
		expect(template).not.toContain("permission.updated");
		expect(template).not.toContain("permission.replied");
		// It must not read or interpret agent message text.
		expect(template).not.toMatch(/\.parts\b/);
		expect(template).not.toMatch(/message\.(text|content)/);
	});

	it("activates only when the worktree has a loop ledger", () => {
		const template = loopPluginTemplate();
		expect(template).toContain('import { existsSync } from "node:fs"');
		expect(template).toContain("client, directory, worktree, $");
		expect(template).toContain('join(worktree, ".gb", "loop", "state.json")');
		expect(template.match(/if \(!hasLoopState\(\)\) return/g)).toHaveLength(3);
		expect(template).not.toContain("readFile(loopStatePath");
		expect(template).not.toContain("JSON.parse");
	});

	it("scopes continuation observation to the event's session", () => {
		const template = loopPluginTemplate();
		expect(template).toContain(
			`["loop", "continuation", "--session", sessionID]`,
		);
	});

	it("resolves child sessions to the bound root before auto approval", () => {
		const template = loopPluginTemplate();
		expect(template).toContain("client.session.get");
		expect(template).toContain("session.parentID");
		expect(template).toContain("usesAutoApprove(input.sessionID)");
		expect(template).toContain('"tool.execute.after"');
	});

	it("surfaces a CLI failure instead of swallowing it, and latches the report", () => {
		const template = loopPluginTemplate();
		// A non-zero exit is distinguishable from a clean empty continuation.
		expect(template).toContain("Loop halted — gb loop CLI failure");
		expect(template).toContain("result.stderr.toString()");
		expect(template).toContain("if (reportedFailure) return");
		expect(template).toContain("reportedFailure = false");
		// The notice is code-built from the invocation, not from model output.
		expect(template).toContain("exited with code ${code}");
	});
});
