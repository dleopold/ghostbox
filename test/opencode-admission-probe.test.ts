import { readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import {
	type AdmissionScenarioEvidence,
	classifyAdmissionEvidence,
	runOpencodeAdmissionProbe,
	snapshotMessages,
	summarizeAdmissionProbe,
	validateProbeTiming,
} from "../src/commands/opencode-admission-probe.js";

function scenario(
	name: string,
	classification: AdmissionScenarioEvidence["classification"],
): AdmissionScenarioEvidence {
	return {
		name,
		endpoint: name.startsWith("message") ? "message" : "prompt_async",
		requests: [],
		proxy: [],
		messageId: "message-1",
		exactMessage: {
			status: 200,
			body: "{}",
			error: null,
			elapsedMs: 1,
			validIdentity: true,
			partDigests: [],
		},
		snapshot: {
			userMatches: 1,
			userPartMatches: 1,
			assistantRoots: 1,
			terminalAssistants: 1,
			erroredAssistants: 0,
			abortedAssistants: 0,
			allMessageIds: ["message-1", "assistant-1"],
			userTextDigests: [],
		},
		status: {},
		providerInvocations: [],
		repositoryMutations: [],
		settlementError: null,
		classification,
	};
}

describe("OpenCode admission probe analysis", () => {
	it("never converts transport absence into negative admission proof", () => {
		expect(
			classifyAdmissionEvidence({
				userMatches: 0,
				userPartMatches: 0,
				assistantRoots: 0,
				terminalAssistants: 0,
				erroredAssistants: 0,
				abortedAssistants: 0,
				providerInvocations: 0,
				submissionCount: 1,
				requestErrors: 1,
				lastSessionStatus: null,
			}),
		).toBe("ambiguous-absence");
	});

	it("treats any duplicated durable or execution identity as decisive", () => {
		for (const duplicate of [
			{
				userMatches: 2,
				userPartMatches: 1,
				assistantRoots: 1,
				providerInvocations: 1,
			},
			{
				userMatches: 1,
				userPartMatches: 2,
				assistantRoots: 1,
				providerInvocations: 1,
			},
			{
				userMatches: 1,
				userPartMatches: 1,
				assistantRoots: 2,
				providerInvocations: 1,
			},
			{
				userMatches: 1,
				userPartMatches: 1,
				assistantRoots: 1,
				providerInvocations: 2,
			},
		]) {
			expect(
				classifyAdmissionEvidence({
					...duplicate,
					terminalAssistants: 1,
					erroredAssistants: 0,
					abortedAssistants: 0,
					submissionCount: 2,
					requestErrors: 0,
					lastSessionStatus: null,
				}),
			).toBe("duplicate-execution");
		}
	});

	it("counts exact user parts and assistant roots without inferring status", () => {
		const snapshot = snapshotMessages(
			[
				{
					info: { id: "message-1", role: "user" },
					parts: [{ type: "text" }, { type: "file" }],
				},
				{
					info: {
						id: "assistant-1",
						role: "assistant",
						parentID: "message-1",
						time: { completed: 4 },
					},
					parts: [],
				},
				{ info: { id: "other", role: "user" }, parts: [] },
			],
			"message-1",
		);
		expect(snapshot).toEqual({
			userMatches: 1,
			userPartMatches: 2,
			assistantRoots: 1,
			terminalAssistants: 1,
			erroredAssistants: 0,
			abortedAssistants: 0,
			allMessageIds: ["message-1", "assistant-1", "other"],
			userTextDigests: [],
		});
	});

	it("distinguishes provider retry and terminal abort evidence", () => {
		expect(
			classifyAdmissionEvidence({
				userMatches: 1,
				userPartMatches: 1,
				assistantRoots: 1,
				terminalAssistants: 0,
				erroredAssistants: 0,
				abortedAssistants: 0,
				providerInvocations: 4,
				submissionCount: 1,
				requestErrors: 0,
				lastSessionStatus: "retry",
			}),
		).toBe("provider-error-retrying");
		expect(
			classifyAdmissionEvidence({
				userMatches: 1,
				userPartMatches: 1,
				assistantRoots: 1,
				terminalAssistants: 1,
				erroredAssistants: 1,
				abortedAssistants: 1,
				providerInvocations: 1,
				submissionCount: 1,
				requestErrors: 0,
				lastSessionStatus: null,
			}),
		).toBe("terminal-abort");
	});

	it("keeps retry safety unproven without a duplicate counterexample", () => {
		expect(
			summarizeAdmissionProbe([
				scenario("prompt_async-normal", "terminal-success"),
			]),
		).toMatchObject({
			sameIdResubmission: "not-proven-safe",
			authoritativeNegativeAdmissionFence: "not-established",
		});
	});

	it("rejects retry and synchronous replacement on direct counterevidence", () => {
		const delayed = scenario("message-provider-delay", "terminal-success");
		delayed.requests = [
			{ status: null, body: null, error: "timeout", elapsedMs: 10_001 },
		];
		expect(
			summarizeAdmissionProbe([
				scenario("prompt_async-concurrent-duplicate", "duplicate-execution"),
				delayed,
			]),
		).toMatchObject({
			sameIdResubmission: "unsafe",
			synchronousReplacement: "not-recommended",
			duplicateScenarioNames: ["prompt_async-concurrent-duplicate"],
		});
	});

	it("keeps proxy forwarding beyond the client and provider timing experiment", () => {
		expect(
			validateProbeTiming({
				requestTimeoutMs: 10_000,
				providerDelayMs: 11_000,
				proxyTimeoutMs: 30_000,
			}),
		).toBe("valid");
		expect(
			validateProbeTiming({
				requestTimeoutMs: 10_000,
				providerDelayMs: 11_000,
				proxyTimeoutMs: 5_000,
			}),
		).toBe("proxy-timeout-can-preempt-provider");
	});

	it("rejects unknown scenarios before allocating probe resources", async () => {
		await expect(
			runOpencodeAdmissionProbe({
				opencodeBin: "opencode",
				scenarioNames: ["not-a-scenario"],
			}),
		).rejects.toThrow("Unknown probe scenario");
	});

	it("removes setup resources when the OpenCode binary is unavailable", async () => {
		const before = new Set(
			(await readdir(tmpdir())).filter((name) =>
				name.startsWith("ghostbox-opencode-admission-"),
			),
		);
		await expect(
			runOpencodeAdmissionProbe({
				opencodeBin: "/not/a/real/opencode",
				mode: "setup",
			}),
		).rejects.toThrow("ENOENT");
		const added = (await readdir(tmpdir())).filter(
			(name) =>
				name.startsWith("ghostbox-opencode-admission-") && !before.has(name),
		);
		expect(added).toEqual([]);
	});
});
