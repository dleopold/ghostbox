import { describe, expect, it, vi } from "vitest";
import {
	type AgentBrowserResultEnvelope,
	validateAgentBrowserResult,
	validateAgentBrowserResultInput,
} from "../src/commands/agent-browser-result.js";
import { createProgram, runCli } from "../src/program.js";

function validResult(): AgentBrowserResultEnvelope {
	return {
		version: 1,
		identity: { taskId: "TASK-64", runId: "run-64" },
		assertions: [
			{
				id: "assertion-ready",
				path: "/expected",
				expected: "visible outcome",
				actual: "visible outcome",
				status: "passed",
				evidenceIds: ["browser-snapshot", "diagnostic-log"],
			},
		],
		observations: [],
		evidence: [
			{ id: "browser-snapshot", kind: "browser", path: "snapshot.json" },
			{ id: "diagnostic-log", kind: "diagnostic", path: "console.json" },
			{ id: "cleanup-report", kind: "cleanup", path: "cleanup.json" },
		],
		approvals: [
			{
				id: "approval-current",
				decision: "approved",
				source: "explicit-current-user",
				taskId: "TASK-64",
				runId: "run-64",
			},
		],
		cleanup: {
			id: "cleanup-current",
			ownedResources: "released",
			verified: true,
			evidenceIds: ["cleanup-report"],
		},
		outcome: {
			status: "passed",
			finalization: "done",
			path: "/expected",
			assertionId: "assertion-ready",
			browserEvidenceIds: ["browser-snapshot"],
			diagnosticEvidenceIds: ["diagnostic-log"],
			approvalId: "approval-current",
			cleanupId: "cleanup-current",
		},
	};
}

describe("agent-browser result envelope validation", () => {
	it("exposes a fail-closed JSON CLI validator without reading repository state", async () => {
		const originalExitCode = process.exitCode;
		const output = vi.spyOn(console, "log").mockImplementation(() => undefined);
		try {
			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"ui-check",
				"validate-result",
				"--input",
				JSON.stringify(validResult()),
			]);
			expect(JSON.parse(output.mock.calls[0][0] as string)).toMatchObject({
				version: 1,
				valid: true,
			});
			expect(process.exitCode).toBeUndefined();

			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"ui-check",
				"validate-result",
				"--input",
				"{",
			]);
			expect(JSON.parse(output.mock.calls[1][0] as string)).toMatchObject({
				valid: false,
			});
			expect(process.exitCode).toBe(1);
			expect(
				createProgram()
					.commands.find((command) => command.name() === "ui-check")
					?.helpInformation(),
			).toContain("validate-result");
		} finally {
			output.mockRestore();
			process.exitCode = originalExitCode;
		}
	});

	it("accepts a fully evidenced, identity-bound passed result", () => {
		expect(validateAgentBrowserResult(validResult())).toEqual({
			version: 1,
			valid: true,
			errors: [],
		});
	});

	it("covers the required assertion, diagnostic, safety, malformed, identity, and cleanup matrix", () => {
		const diagnosticMismatch = validResult();
		diagnosticMismatch.outcome.diagnosticEvidenceIds = ["browser-snapshot"];
		const identityMismatch = validResult();
		identityMismatch.approvals[0].runId = "run-other";
		const missingCleanupEvidence = validResult();
		missingCleanupEvidence.cleanup.evidenceIds = [];

		for (const [name, validation, code] of [
			[
				"assertion success",
				validateAgentBrowserResult(validResult()),
				undefined,
			],
			[
				"browser diagnostic kind",
				validateAgentBrowserResult(diagnosticMismatch),
				"outcome.evidence.invalid",
			],
			[
				"application safety stop",
				validateAgentBrowserResult({
					...validResult(),
					outcome: {
						...validResult().outcome,
						status: "application-safety-stop",
						finalization: "not-eligible",
					},
				}),
				undefined,
			],
			[
				"malformed result",
				validateAgentBrowserResultInput("{"),
				"input.malformed-json",
			],
			[
				"identity mismatch",
				validateAgentBrowserResult(identityMismatch),
				"approval.identity.mismatch",
			],
			[
				"missing cleanup evidence",
				validateAgentBrowserResult(missingCleanupEvidence),
				"finalization.cleanup.evidence-required",
			],
		] as const) {
			expect(validation.valid, name).toBe(code === undefined);
			if (code)
				expect(validation.errors, name).toEqual(
					expect.arrayContaining([expect.objectContaining({ code })]),
				);
		}
	});

	it("keeps observations distinct for an observation-only partial result", () => {
		const result = validResult();
		result.assertions = [];
		result.observations = [
			{
				id: "observation-layout",
				path: "/expected",
				summary: "Content rendered but comparison is inconclusive.",
				evidenceIds: ["browser-snapshot", "diagnostic-log"],
			},
		];
		result.outcome = {
			...result.outcome,
			status: "partial",
			finalization: "not-eligible",
			assertionId: undefined,
			observationId: "observation-layout",
		};
		expect(validateAgentBrowserResult(result).valid).toBe(true);
	});

	it.each(["unsafe", "application-safety-stop"] as const)(
		"represents %s as a distinct non-finalizable terminal outcome",
		(status) => {
			const result = validResult();
			result.outcome = {
				...result.outcome,
				status,
				finalization: "not-eligible",
			};
			expect(validateAgentBrowserResult(result).valid).toBe(true);
		},
	);

	it("represents a blocked outcome only with a missing or rejected approval", () => {
		const result = validResult();
		result.approvals = [{ id: "approval-current", decision: "missing" }];
		result.outcome = {
			...result.outcome,
			status: "blocked",
			finalization: "not-eligible",
		};
		expect(validateAgentBrowserResult(result).valid).toBe(true);
	});

	it("represents a failed outcome with a failed machine assertion", () => {
		const result = validResult();
		result.assertions = [
			{
				...result.assertions[0],
				actual: "missing outcome",
				status: "failed",
			},
		];
		result.outcome = {
			...result.outcome,
			status: "failed",
			finalization: "not-eligible",
		};
		expect(validateAgentBrowserResult(result).valid).toBe(true);
	});

	it("permits a verified no-owned-resources finalization with cleanup evidence", () => {
		const result = validResult();
		result.cleanup.ownedResources = "none";
		expect(validateAgentBrowserResult(result).valid).toBe(true);
	});

	it.each([
		[
			"missing cleanup evidence ids",
			(result: AgentBrowserResultEnvelope) => {
				(result.cleanup as { evidenceIds?: unknown }).evidenceIds = undefined;
			},
		],
		[
			"invalid cleanup evidence ids",
			(result: AgentBrowserResultEnvelope) => {
				(result.cleanup as { evidenceIds: unknown }).evidenceIds =
					"cleanup-report";
			},
		],
		[
			"missing assertion evidence ids",
			(result: AgentBrowserResultEnvelope) => {
				(result.assertions[0] as { evidenceIds?: unknown }).evidenceIds =
					undefined;
			},
		],
		[
			"invalid observation evidence ids",
			(result: AgentBrowserResultEnvelope) => {
				result.observations = [
					{
						id: "observation-ready",
						path: "/expected",
						summary: "A malformed observation evidence list.",
						evidenceIds: ["browser-snapshot"],
					},
				];
				(result.observations[0] as { evidenceIds: unknown }).evidenceIds = 1;
			},
		],
	] as const)("rejects %s without throwing", (_name, mutate) => {
		const result = validResult();
		mutate(result);
		expect(() => validateAgentBrowserResult(result)).not.toThrow();
		expect(validateAgentBrowserResult(result).valid).toBe(false);
	});

	it.each([
		["malformed input", () => validateAgentBrowserResultInput("{")],
		[
			"a malformed envelope without throwing",
			() => validateAgentBrowserResult({ version: 1 }),
		],
		[
			"identity mismatch",
			() => {
				const result = validResult();
				result.approvals[0].runId = "run-other";
				return validateAgentBrowserResult(result);
			},
		],
		[
			"unsafe evidence path",
			() => {
				const result = validResult();
				result.evidence[0].path = "../outside.json";
				return validateAgentBrowserResult(result);
			},
		],
		[
			"POSIX absolute evidence path",
			() => {
				const result = validResult();
				result.evidence[0].path = "/outside.json";
				return validateAgentBrowserResult(result);
			},
		],
		[
			"Windows drive-qualified evidence path",
			() => {
				const result = validResult();
				result.evidence[0].path = "C:/outside.json";
				return validateAgentBrowserResult(result);
			},
		],
		[
			"evidence path escaping after normalization",
			() => {
				const result = validResult();
				result.evidence[0].path = "nested/../../outside.json";
				return validateAgentBrowserResult(result);
			},
		],
		[
			"unsupported approval",
			() => {
				const result = validResult();
				result.approvals[0].source = "persisted-default" as never;
				return validateAgentBrowserResult(result);
			},
		],
		[
			"contradictory passed state",
			() => {
				const result = validResult();
				result.assertions = [
					...result.assertions,
					{
						...result.assertions[0],
						id: "assertion-failed",
						status: "failed",
					},
				];
				return validateAgentBrowserResult(result);
			},
		],
		[
			"successful finalization without verified cleanup",
			() => {
				const result = validResult();
				result.cleanup.verified = false;
				return validateAgentBrowserResult(result);
			},
		],
		[
			"successful finalization without cleanup evidence",
			() => {
				const result = validResult();
				result.cleanup.evidenceIds = [];
				return validateAgentBrowserResult(result);
			},
		],
		[
			"dangling cleanup evidence",
			() => {
				const result = validResult();
				result.cleanup.evidenceIds = ["missing-cleanup"];
				return validateAgentBrowserResult(result);
			},
		],
		[
			"wrong-kind cleanup evidence",
			() => {
				const result = validResult();
				result.cleanup.evidenceIds = ["browser-snapshot"];
				return validateAgentBrowserResult(result);
			},
		],
		[
			"contradictory cleanup state",
			() => {
				const result = validResult();
				result.cleanup.ownedResources = "unverified";
				return validateAgentBrowserResult(result);
			},
		],
		[
			"outcome path not matching its assertion",
			() => {
				const result = validResult();
				result.outcome.path = "/other";
				return validateAgentBrowserResult(result);
			},
		],
		[
			"outcome evidence unattached to its assertion",
			() => {
				const result = validResult();
				result.assertions[0].evidenceIds = ["browser-snapshot"];
				return validateAgentBrowserResult(result);
			},
		],
		[
			"passed result without browser evidence",
			() => {
				const result = validResult();
				result.outcome.browserEvidenceIds = [];
				return validateAgentBrowserResult(result);
			},
		],
	] as const)("rejects %s", (_name, validation) => {
		expect(validation().valid).toBe(false);
	});

	it("requires a failed assertion for a failed terminal result", () => {
		const result = validResult();
		result.outcome = {
			...result.outcome,
			status: "failed",
			finalization: "not-eligible",
		};
		expect(validateAgentBrowserResult(result).errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: "outcome.failed.assertion-required" }),
			]),
		);
	});

	it("requires matching paths and shared evidence when both claim types are referenced", () => {
		const result = validResult();
		result.observations = [
			{
				id: "observation-ready",
				path: "/different",
				summary: "A conflicting observation.",
				evidenceIds: ["browser-snapshot"],
			},
		];
		result.outcome.observationId = "observation-ready";
		expect(validateAgentBrowserResult(result).errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: "outcome.claim.path.mismatch" }),
				expect.objectContaining({ code: "outcome.evidence.unattached" }),
			]),
		);
	});
});
