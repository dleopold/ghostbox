import { describe, expect, it, vi } from "vitest";
import {
	executeForbinProductionInput,
	isForbinProductionExecutionSuccess,
} from "../src/commands/forbin-production-execution.js";
import { createProgram } from "../src/program.js";

function envelope(kind: "fresh" | "named-resume") {
	return {
		version: 1,
		serverBaseUrl: "http://127.0.0.1:8080",
		authorization: {
			currentUserInstruction: "Run TASK-1 in loop mode",
			approvedAt: "2026-07-27T18:00:00.000Z",
		},
		request:
			kind === "fresh"
				? {
						kind,
						runId: "run-1",
						requestedTaskIds: ["TASK-1"],
						modes: {
							reviewMode: "auto",
							splitMode: "bounded",
							repairMode: "bounded",
						},
						parentSessionId: "session-parent",
					}
				: {
						kind,
						runId: "run-1",
						parentSessionId: "session-parent",
					},
		ownerDecision: null,
	};
}

describe("production-v2 execution route", () => {
	it("registers execution beside rather than inside the runs namespace", () => {
		const loop = createProgram().commands.find(
			(command) => command.name() === "loop",
		);
		const runs = loop?.commands.find((command) => command.name() === "runs");
		expect(loop?.commands.map((command) => command.name())).toContain(
			"execute",
		);
		expect(runs?.commands.map((command) => command.name())).not.toContain(
			"execute",
		);
	});

	it.each(["fresh", "named-resume"] as const)(
		"routes one exact %s request to the production controller",
		async (kind) => {
			const runController = vi.fn(async () => ({
				version: 1 as const,
				status: "done" as const,
				runId: "run-1",
				state: {} as never,
				issues: [] as [],
			}));
			const result = await executeForbinProductionInput(
				"/repo",
				JSON.stringify(envelope(kind)),
				{ runController },
			);

			expect(result).toMatchObject({
				valid: true,
				route: "production-v2",
				requestKind: kind,
				result: { status: "done" },
			});
			expect(isForbinProductionExecutionSuccess(result)).toBe(true);
			expect(runController).toHaveBeenCalledOnce();
			expect(runController).toHaveBeenCalledWith(
				expect.objectContaining({
					kind,
					authorizationDigest: expect.stringMatching(/^[a-f0-9]{64}$/),
					materialGenerationDigest: expect.stringMatching(/^[a-f0-9]{64}$/),
				}),
				envelope(kind),
				"/repo",
			);
		},
	);

	it("transports exact supersedes relationships only on fresh requests", async () => {
		const input = envelope("fresh");
		if (input.request.kind !== "fresh") throw new Error("fresh input expected");
		const runRelationships = [
			{
				runId: "run-predecessor",
				journalDigest: "a".repeat(64),
				relation: "supersedes" as const,
			},
		];
		const runController = vi.fn(async () => ({
			version: 1 as const,
			status: "done" as const,
			runId: "run-1",
			state: {} as never,
			issues: [] as [],
		}));
		const result = await executeForbinProductionInput(
			"/repo",
			JSON.stringify({
				...input,
				authorization: {
					...input.authorization,
					currentUserInstruction: `Run TASK-1 and supersede run-predecessor at journal digest ${"a".repeat(64)}`,
				},
				request: { ...input.request, runRelationships },
			}),
			{ runController },
		);

		expect(result.valid).toBe(true);
		expect(runController).toHaveBeenCalledWith(
			expect.objectContaining({ runRelationships }),
			expect.anything(),
			"/repo",
		);
	});

	it.each([
		"{",
		JSON.stringify({ ...envelope("fresh"), extra: true }),
		JSON.stringify({
			...envelope("fresh"),
			serverBaseUrl: "http://user:secret@127.0.0.1:8080",
		}),
		JSON.stringify({
			...envelope("fresh"),
			request: { ...envelope("fresh").request, kind: "shadow" },
		}),
		...[
			[],
			[
				{
					runId: "run-1",
					journalDigest: "a".repeat(64),
					relation: "supersedes",
				},
			],
			[
				{
					runId: "run-predecessor",
					journalDigest: "a".repeat(64),
					relation: "depends-on",
				},
			],
			[
				{
					runId: "run-predecessor",
					journalDigest: "bad",
					relation: "supersedes",
				},
			],
			[
				{
					runId: "run-predecessor",
					journalDigest: "a".repeat(64),
					relation: "supersedes",
				},
				{
					runId: "run-other-predecessor",
					journalDigest: "a".repeat(64),
					relation: "supersedes",
				},
			],
			[
				{
					runId: "run-predecessor",
					journalDigest: "a".repeat(64),
					relation: "supersedes",
				},
			],
		].map((runRelationships) => {
			const input = envelope("fresh");
			return JSON.stringify({
				...input,
				request: { ...input.request, runRelationships },
			});
		}),
		...["run-other", "b".repeat(64), `${"a".repeat(64)}0`].map((marker) => {
			const input = envelope("fresh");
			const runRelationships = [
				{
					runId: "run-predecessor",
					journalDigest: "a".repeat(64),
					relation: "supersedes",
				},
			];
			const instruction = marker.startsWith("run-")
				? `supersede ${marker} at journal digest ${"a".repeat(64)}`
				: `supersede run-predecessor at journal digest ${marker}`;
			return JSON.stringify({
				...input,
				authorization: {
					...input.authorization,
					currentUserInstruction: instruction,
				},
				request: { ...input.request, runRelationships },
			});
		}),
	])(
		"refuses malformed or non-production input without a fallback",
		async (input) => {
			const runController = vi.fn();
			const result = await executeForbinProductionInput("/repo", input, {
				runController,
			});
			expect(result).toMatchObject({
				valid: false,
				route: "production-v2",
				result: null,
				issues: [{ code: "execution.input-malformed" }],
			});
			expect(isForbinProductionExecutionSuccess(result)).toBe(false);
			expect(runController).not.toHaveBeenCalled();
		},
	);

	it.each(["blocked", "failed", "unsafe", "aborted", "unresolved"] as const)(
		"returns a refusing exit disposition for %s",
		async (status) => {
			const result = await executeForbinProductionInput(
				"/repo",
				JSON.stringify(envelope("named-resume")),
				{
					runController: async () => ({
						version: 1,
						status,
						runId: "run-1",
						state: {} as never,
						issues: [],
					}),
				},
			);
			expect(isForbinProductionExecutionSuccess(result)).toBe(false);
		},
	);
});
