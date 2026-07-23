import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
	validateForbinResume,
	validateForbinResumeInput,
} from "../src/commands/forbin-resume.js";
import { FORBIN_LOOP_CONTROLLER_BASH_PERMISSIONS } from "../src/features/permissions.js";
import { createProgram, runCli } from "../src/program.js";

function validEnvelope() {
	return {
		version: 1,
		proposal: {
			correction: { taskId: "TASK-68", requiredResult: "done" },
			originalQueue: {
				requestedTaskIds: ["TASK-68", "TASK-70"],
				options: {
					reviewMode: "auto",
					splitMode: "bounded",
					repairMode: "bounded",
				},
			},
		},
		authorization: {
			currentUserInstruction: "Resume the approved queue.",
			approvedAt: "2026-07-23T12:34:56Z",
		},
	};
}

function codes(value: unknown): string[] {
	return validateForbinResume(value).errors.map((error) => error.code);
}

function unknownKeyErrors(
	path: string,
): ReturnType<typeof validateForbinResume>["errors"] {
	const envelope = validEnvelope();
	if (path === "$")
		return validateForbinResume({ ...envelope, extra: true }).errors;
	if (path === "proposal")
		return validateForbinResume({
			...envelope,
			proposal: { ...envelope.proposal, extra: true },
		}).errors;
	if (path === "proposal.correction")
		envelope.proposal.correction = {
			...envelope.proposal.correction,
			extra: true,
		} as typeof envelope.proposal.correction;
	if (path === "proposal.originalQueue")
		envelope.proposal.originalQueue = {
			...envelope.proposal.originalQueue,
			extra: true,
		} as typeof envelope.proposal.originalQueue;
	if (path === "proposal.originalQueue.options")
		envelope.proposal.originalQueue.options = {
			...envelope.proposal.originalQueue.options,
			extra: true,
		} as typeof envelope.proposal.originalQueue.options;
	if (path === "authorization")
		envelope.authorization = {
			...envelope.authorization,
			extra: true,
		} as typeof envelope.authorization;
	return validateForbinResume(envelope).errors;
}

describe("Forbin resume validator", () => {
	it("accepts a valid envelope deterministically without inventing a run ID", () => {
		const first = validateForbinResume(validEnvelope());
		expect(first).toEqual(validateForbinResume(validEnvelope()));
		expect(first).toEqual({
			version: 1,
			valid: true,
			errors: [],
			limitations: expect.any(Array),
		});
		expect(JSON.stringify(first)).not.toContain("runId");
		expect(first.limitations.join(" ")).toContain("current-user");
		expect(first.limitations.join(" ")).toContain("replay safety");
	});

	it.each([
		[
			"malformed JSON",
			() => validateForbinResumeInput("{").errors,
			"input.malformed-json",
		],
		[
			"non-object envelope",
			() => validateForbinResume(null).errors,
			"envelope.invalid",
		],
		[
			"unsupported version",
			() => validateForbinResume({ ...validEnvelope(), version: 2 }).errors,
			"version.unsupported",
		],
		...[
			"$",
			"proposal",
			"proposal.correction",
			"proposal.originalQueue",
			"proposal.originalQueue.options",
			"authorization",
		].map(
			(path) =>
				[
					`unknown ${path} key`,
					() => unknownKeyErrors(path),
					"field.unknown",
				] as const,
		),
	] as const)("rejects %s", (_name, makeErrors, expected) => {
		expect(makeErrors().map((error) => error.code)).toContain(expected);
	});

	it("preserves ordered unique task roots while rejecting malformed, empty, and duplicate IDs", () => {
		const valid = validateForbinResume(validEnvelope());
		expect(valid.valid).toBe(true);
		for (const taskId of ["TASK-0", "TASK-1.0", "task-1", "TASK-x"])
			expect(
				codes({
					...validEnvelope(),
					proposal: {
						...validEnvelope().proposal,
						originalQueue: {
							...validEnvelope().proposal.originalQueue,
							requestedTaskIds: [taskId],
						},
					},
				}),
			).toContain("task-id.invalid");
		expect(
			codes({
				...validEnvelope(),
				proposal: {
					...validEnvelope().proposal,
					originalQueue: {
						...validEnvelope().proposal.originalQueue,
						requestedTaskIds: [],
					},
				},
			}),
		).toContain("queue.empty");
		expect(
			codes({
				...validEnvelope(),
				proposal: {
					...validEnvelope().proposal,
					originalQueue: {
						...validEnvelope().proposal.originalQueue,
						requestedTaskIds: ["TASK-70", "TASK-70"],
					},
				},
			}),
		).toContain("queue.duplicate");
	});

	it.each([
		["reviewMode", "always", true],
		["splitMode", "ask", true],
		["repairMode", "off", true],
		["reviewMode", "bounded", false],
		["splitMode", "always", false],
		["repairMode", "auto", false],
	] as const)("validates %s mode %s", (key, mode, valid) => {
		const envelope = validEnvelope();
		envelope.proposal.originalQueue.options[key] = mode as never;
		expect(validateForbinResume(envelope).valid).toBe(valid);
	});

	it("requires a done correction result plus non-empty authorization and RFC3339 approval", () => {
		const invalidResult = validEnvelope();
		invalidResult.proposal.correction.requiredResult = "passed";
		expect(codes(invalidResult)).toContain("required-result.invalid");
		const blankInstruction = validEnvelope();
		blankInstruction.authorization.currentUserInstruction = " ";
		expect(codes(blankInstruction)).toContain("field.required");
		for (const timestamp of [
			"2026-07-23",
			"2026-02-29T12:34:56Z",
			"2026-07-23T12:34:56",
			"2026-07-23T24:00:00Z",
		])
			expect(
				codes({
					...validEnvelope(),
					authorization: {
						...validEnvelope().authorization,
						approvedAt: timestamp,
					},
				}),
			).toContain("timestamp.invalid");
	});

	it("rejects an absent authorization record", () => {
		const { authorization: _authorization, ...withoutAuthorization } =
			validEnvelope();
		const result = validateForbinResume(withoutAuthorization);
		expect(result.valid).toBe(false);
		expect(result.errors).toContainEqual(
			expect.objectContaining({
				code: "field.required",
				path: "authorization",
			}),
		);
	});

	it("rejects malformed correction and ordered-root identity fields", () => {
		const wrongCorrection = validEnvelope();
		wrongCorrection.proposal.correction.taskId = "TASK-wrong";
		expect(codes(wrongCorrection)).toContain("task-id.invalid");

		const wrongRoot = validEnvelope();
		wrongRoot.proposal.originalQueue.requestedTaskIds = ["TASK-68", "wrong"];
		expect(codes(wrongRoot)).toContain("task-id.invalid");
	});

	it("emits one JSON result, stable invalid exits, and makes no writes", async () => {
		const directory = await mkdtemp(join(tmpdir(), "ghostbox-resume-"));
		const originalCwd = process.cwd();
		const originalExitCode = process.exitCode;
		const output = vi.spyOn(console, "log").mockImplementation(() => undefined);
		try {
			process.chdir(directory);
			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"loop",
				"validate-resume",
				"--input",
				JSON.stringify(validEnvelope()),
			]);
			expect(process.exitCode).toBeUndefined();
			expect(output).toHaveBeenCalledTimes(1);
			expect(JSON.parse(output.mock.calls[0][0] as string)).toMatchObject({
				valid: true,
			});
			process.exitCode = undefined;
			await runCli(["node", "gb", "loop", "validate-resume", "--input", "{"]);
			expect(process.exitCode).toBe(1);
			expect(JSON.parse(output.mock.calls[1][0] as string)).toMatchObject({
				valid: false,
			});
			expect(await readdir(directory)).toEqual([]);
		} finally {
			output.mockRestore();
			process.exitCode = originalExitCode;
			process.chdir(originalCwd);
			await rm(directory, { recursive: true, force: true });
		}
	});

	it("exposes help and permits only the exact controller invocation form", () => {
		expect(
			createProgram()
				.commands.find((command) => command.name() === "loop")
				?.helpInformation(),
		).toContain("validate-resume");
		expect(FORBIN_LOOP_CONTROLLER_BASH_PERMISSIONS).toContain(
			'"gb loop validate-resume --input *": allow',
		);
		expect(FORBIN_LOOP_CONTROLLER_BASH_PERMISSIONS).not.toContain(
			'"gb loop validate-resume*": allow',
		);
	});
});
