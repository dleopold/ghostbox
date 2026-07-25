import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	validateForbinManifest,
	validateForbinManifestInput,
} from "../src/commands/forbin-manifest.js";
import { forbinManifestV1EnvelopeExample } from "../src/features/forbin-policy.js";
import { createProgram, runCli } from "../src/program.js";

function validManifest() {
	return {
		version: 1,
		splitMode: "bounded",
		lineage: { rootTaskId: "TASK-1", immediateParentTaskId: "TASK-1" },
		splitDepth: 1,
		invocationGeneratedTaskUsage: 10,
		rationale: "Bounded implementation slices.",
		parentCriteria: ["1", "2"],
		children: [
			{
				id: "one",
				outcome: "First outcome",
				criteria: ["1"],
				scopeExclusions: ["No unrelated changes"],
				verification: ["Focused test"],
				dependsOn: [],
				inheritedPrerequisites: [],
			},
			{
				id: "two",
				outcome: "Second outcome",
				criteria: ["2"],
				scopeExclusions: ["No unrelated changes"],
				verification: ["Focused test"],
				dependsOn: ["one"],
				inheritedPrerequisites: [],
			},
		],
		executionOrder: ["one", "two"],
		resultingQueue: ["one", "two", "TASK-1"],
	};
}

function manifestWithChildren(childCount: number) {
	const criteria = Array.from({ length: childCount }, (_, index) =>
		String(index + 1),
	);
	const children = criteria.map((criterion, index) => ({
		id: `child-${index + 1}`,
		outcome: `Outcome ${index + 1}`,
		criteria: [criterion],
		scopeExclusions: ["No unrelated changes"],
		verification: ["Focused test"],
		dependsOn: [],
		inheritedPrerequisites: [],
	}));
	return {
		...validManifest(),
		parentCriteria: criteria,
		children,
		executionOrder: children.map((child) => child.id),
		resultingQueue: [...children.map((child) => child.id), "TASK-1"],
	};
}

function codes(value: unknown): string[] {
	return validateForbinManifest(value).errors.map((error) => error.code);
}

describe("Forbin split-manifest validator", () => {
	it("accepts a valid boundary manifest with deterministic output", () => {
		const first = validateForbinManifest(validManifest());
		const second = validateForbinManifest(validManifest());
		expect(first).toEqual(second);
		expect(first).toMatchObject({
			valid: true,
			automaticEligible: true,
			revisionClassification: "not-needed",
			revisionEligible: false,
			revisionBlockers: [],
			projectedGeneratedTaskUsage: 12,
			errors: [],
			policyFailures: [],
		});
	});

	it("reports every failure with an explicit split-lifecycle disposition", () => {
		const revisable = validManifest();
		revisable.children[0].criteria = ["1", "1"];
		expect(validateForbinManifest(revisable).issues).toContainEqual(
			expect.objectContaining({
				code: "criterion.duplicate-within-child",
				disposition: "split-reviser-fixable",
			}),
		);
		expect(
			validateForbinManifest({ ...validManifest(), splitMode: "ask" }).issues,
		).toContainEqual(
			expect.objectContaining({
				code: "split-mode.requires-approval",
				disposition: "owner-required",
			}),
		);
		expect(
			validateForbinManifest({}).issues.every((entry) => entry.disposition),
		).toBe(true);
	});

	it("accepts the canonical v1 envelope example", () => {
		expect(
			validateForbinManifest(JSON.parse(forbinManifestV1EnvelopeExample())),
		).toMatchObject({ valid: true, automaticEligible: true });
	});

	it.each(["TASK-20", "TASK-20.5", "TASK-20.5.1"])(
		"accepts lineage task ID %s in both lineage fields",
		(taskId) => {
			const result = validateForbinManifest({
				...validManifest(),
				lineage: { rootTaskId: taskId, immediateParentTaskId: taskId },
			});
			expect(result.errors).toEqual([]);
			expect(result.valid).toBe(true);
		},
	);

	it.each(["TASK-20.", "TASK-20..5", "TASK-20.child"])(
		"rejects malformed hierarchical lineage task ID %s",
		(taskId) => {
			for (const path of ["rootTaskId", "immediateParentTaskId"] as const) {
				const result = validateForbinManifest({
					...validManifest(),
					lineage: { ...validManifest().lineage, [path]: taskId },
				});
				expect(result.errors).toContainEqual({
					code: "lineage.invalid-task-id",
					path: `lineage.${path}`,
					message:
						"Task IDs must use the NAME-123 form with optional positive numeric hierarchy segments (for example, NAME-123.4.5).",
				});
			}
		},
	);

	it.each([
		[
			"malformed input",
			() => validateForbinManifestInput("{").errors.map((error) => error.code),
			"input.malformed-json",
		],
		[
			"unsupported version",
			() => codes({ ...validManifest(), version: 2 }),
			"version.unsupported",
		],
		[
			"invalid split mode",
			() => codes({ ...validManifest(), splitMode: "unbounded" }),
			"split-mode.invalid",
		],
		[
			"missing lineage",
			() => codes({ ...validManifest(), lineage: undefined }),
			"field.required",
		],
		[
			"invalid lineage",
			() =>
				codes({
					...validManifest(),
					lineage: { rootTaskId: "bad", immediateParentTaskId: "TASK-1" },
				}),
			"lineage.invalid-task-id",
		],
		[
			"missing child id",
			() =>
				codes({
					...validManifest(),
					children: [{ ...validManifest().children[0], id: "" }],
				}),
			"child-id.missing",
		],
		[
			"duplicate child id",
			() =>
				codes({
					...validManifest(),
					children: [
						{ ...validManifest().children[0] },
						{ ...validManifest().children[1], id: "one" },
					],
				}),
			"child-id.duplicate",
		],
		[
			"unknown criterion",
			() =>
				codes({
					...validManifest(),
					children: [
						{ ...validManifest().children[0], criteria: ["3"] },
						validManifest().children[1],
					],
				}),
			"criterion.unknown",
		],
		[
			"uncovered criterion",
			() =>
				codes({
					...validManifest(),
					children: [{ ...validManifest().children[0], criteria: ["1"] }],
				}),
			"criterion.uncovered",
		],
		[
			"multiply mapped criterion",
			() =>
				codes({
					...validManifest(),
					children: [
						{ ...validManifest().children[0] },
						{ ...validManifest().children[1], criteria: ["1", "2"] },
					],
				}),
			"criterion.multiply-mapped",
		],
		[
			"empty child criterion mapping",
			() =>
				codes({
					...validManifest(),
					children: [
						{ ...validManifest().children[0], criteria: [] },
						validManifest().children[1],
					],
				}),
			"criterion.empty",
		],
		[
			"dangling dependency",
			() =>
				codes({
					...validManifest(),
					children: [
						{ ...validManifest().children[0], dependsOn: ["gone"] },
						validManifest().children[1],
					],
				}),
			"dependency.dangling",
		],
		[
			"cycle",
			() =>
				codes({
					...validManifest(),
					children: [
						{ ...validManifest().children[0], dependsOn: ["two"] },
						validManifest().children[1],
					],
				}),
			"dependency.cycle",
		],
		[
			"incomplete order",
			() => codes({ ...validManifest(), executionOrder: ["one"] }),
			"execution-order.incomplete",
		],
		[
			"inconsistent order",
			() => codes({ ...validManifest(), executionOrder: ["two", "one"] }),
			"execution-order.dependency",
		],
	] as const)("rejects %s", (_name, makeResult, expected) => {
		expect(makeResult()).toContain(expected);
	});

	it.each([
		["non-object envelope", () => codes(null), "envelope.invalid"],
		[
			"invalid depth",
			() => codes({ ...validManifest(), splitDepth: 0 }),
			"split-depth.invalid",
		],
		[
			"invalid usage",
			() => codes({ ...validManifest(), invocationGeneratedTaskUsage: -1 }),
			"invocation-usage.invalid",
		],
		[
			"missing rationale",
			() => codes({ ...validManifest(), rationale: "" }),
			"field.required",
		],
		[
			"invalid string array",
			() => codes({ ...validManifest(), resultingQueue: [""] }),
			"field.invalid-string-array",
		],
		[
			"duplicate parent criterion",
			() => codes({ ...validManifest(), parentCriteria: ["1", "1"] }),
			"parent-criteria.duplicate",
		],
		[
			"invalid children",
			() => codes({ ...validManifest(), children: {} }),
			"children.invalid",
		],
		[
			"invalid child",
			() => codes({ ...validManifest(), children: [null] }),
			"child.invalid",
		],
	] as const)(
		"rejects remaining required shape: %s",
		(_name, makeResult, expected) => {
			expect(makeResult()).toContain(expected);
		},
	);

	it("rejects duplicate criteria within one child without misreporting fan-out", () => {
		const result = validateForbinManifest({
			...validManifest(),
			children: [
				{ ...validManifest().children[0], criteria: ["1", "1"] },
				validManifest().children[1],
			],
		});
		expect(result.valid).toBe(false);
		expect(result.automaticEligible).toBe(false);
		expect(result.errors.map((error) => error.code)).toContain(
			"criterion.duplicate-within-child",
		);
		expect(result.errors.map((error) => error.code)).not.toContain(
			"criterion.multiply-mapped",
		);
		expect(result).toMatchObject({
			revisionClassification: "eligible",
			revisionEligible: true,
			revisionBlockers: [],
		});
	});

	it("keeps cross-child multiply mapped ownership terminal", () => {
		const result = validateForbinManifest({
			...validManifest(),
			children: [
				validManifest().children[0],
				{ ...validManifest().children[1], criteria: ["1", "2"] },
			],
		});
		expect(result).toMatchObject({
			valid: false,
			revisionClassification: "terminal",
			revisionEligible: false,
		});
		expect(result.revisionBlockers.map((issue) => issue.code)).toContain(
			"criterion.multiply-mapped",
		);
		expect(result.limitations.join(" ")).toContain(
			"does not prove that choosing a correction is semantically unambiguous",
		);
	});

	it("preserves ask-mode approval after mechanical correction", () => {
		const result = validateForbinManifest({
			...validManifest(),
			splitMode: "ask",
			children: [
				{ ...validManifest().children[0], criteria: ["1", "1"] },
				validManifest().children[1],
			],
		});
		expect(result).toMatchObject({
			valid: false,
			automaticEligible: false,
			revisionClassification: "eligible",
			revisionEligible: true,
			revisionBlockers: [],
		});
		expect(result.policyFailures.map((issue) => issue.code)).toContain(
			"split-mode.requires-approval",
		);
	});

	it("computes a canonical dependency-order correction and preserves queue slots", () => {
		const result = validateForbinManifest({
			...validManifest(),
			executionOrder: ["two", "one"],
			resultingQueue: ["before", "two", "middle", "one", "TASK-1"],
		});
		expect(result).toMatchObject({
			valid: false,
			revisionClassification: "eligible",
			revisionEligible: true,
			revisionBlockers: [],
			orderCorrection: {
				executionOrder: ["one", "two"],
				resultingQueue: ["before", "one", "middle", "two", "TASK-1"],
			},
		});
	});

	it("removes the exact immediate parent from a dependency-safe execution order", () => {
		const rejected = {
			...validManifest(),
			executionOrder: ["one", "two", "TASK-1"],
		};
		const result = validateForbinManifest(rejected);
		expect(result).toMatchObject({
			valid: false,
			automaticEligible: false,
			revisionClassification: "eligible",
			revisionEligible: true,
			revisionBlockers: [],
			errors: [
				{
					code: "execution-order.has-immediate-parent",
					path: "executionOrder",
				},
			],
			orderCorrection: {
				executionOrder: ["one", "two"],
				resultingQueue: ["one", "two", "TASK-1"],
			},
		});
		const corrected = validateForbinManifest({
			...rejected,
			...result.orderCorrection,
		});
		expect(corrected).toMatchObject({
			valid: true,
			automaticEligible: true,
			revisionClassification: "not-needed",
			orderCorrection: null,
		});

		const independent = manifestWithChildren(2);
		const nonCanonicalButSafe = validateForbinManifest({
			...independent,
			executionOrder: ["child-2", "child-1", "TASK-1"],
			resultingQueue: ["child-2", "child-1", "TASK-1"],
		});
		expect(nonCanonicalButSafe.orderCorrection).toEqual({
			executionOrder: ["child-2", "child-1"],
			resultingQueue: ["child-2", "child-1", "TASK-1"],
		});
		expect(nonCanonicalButSafe.revisionClassification).toBe("eligible");
	});

	it("removes the immediate parent while applying an existing canonical order correction", () => {
		const result = validateForbinManifest({
			...validManifest(),
			executionOrder: ["two", "one", "TASK-1"],
			resultingQueue: ["before", "two", "middle", "one", "TASK-1"],
		});
		expect(result.errors.map((issue) => issue.code)).toEqual([
			"execution-order.has-immediate-parent",
			"execution-order.dependency",
		]);
		expect(result).toMatchObject({
			revisionClassification: "eligible",
			revisionEligible: true,
			revisionBlockers: [],
			orderCorrection: {
				executionOrder: ["one", "two"],
				resultingQueue: ["before", "one", "middle", "two", "TASK-1"],
			},
		});
	});

	it("keeps parent-entry recovery fail-closed for malformed or unsafe shapes", () => {
		const cases = [
			["missing child", ["one", "TASK-1"]],
			["duplicate child", ["one", "one", "two", "TASK-1"]],
			["duplicate parent", ["one", "two", "TASK-1", "TASK-1"]],
			["unknown entry", ["one", "two", "other", "TASK-1"]],
		] as const;
		for (const [_name, executionOrder] of cases) {
			const result = validateForbinManifest({
				...validManifest(),
				executionOrder,
			});
			expect(result.errors.map((issue) => issue.code)).toContain(
				"execution-order.incomplete",
			);
			expect(result).toMatchObject({
				revisionClassification: "terminal",
				revisionEligible: false,
				orderCorrection: null,
			});
		}

		const wrongLineage = validateForbinManifest({
			...validManifest(),
			lineage: { rootTaskId: "TASK-1", immediateParentTaskId: "TASK-2" },
			executionOrder: ["one", "two", "TASK-1"],
		});
		expect(wrongLineage).toMatchObject({
			revisionClassification: "terminal",
			revisionEligible: false,
			orderCorrection: null,
		});
	});

	it("retains cycle, ambiguity, and policy gates for parent-entry recovery", () => {
		const cyclic = validateForbinManifest({
			...validManifest(),
			children: [
				{ ...validManifest().children[0], dependsOn: ["two"] },
				validManifest().children[1],
			],
			executionOrder: ["one", "two", "TASK-1"],
		});
		expect(cyclic.revisionBlockers.map((issue) => issue.code)).toContain(
			"dependency.cycle",
		);
		expect(cyclic).toMatchObject({
			revisionClassification: "terminal",
			orderCorrection: null,
		});

		const independent = manifestWithChildren(3);
		const dependencyInvalid = validateForbinManifest({
			...independent,
			children: [
				{ ...independent.children[0], dependsOn: ["child-3"] },
				independent.children[1],
				independent.children[2],
			],
			executionOrder: ["child-1", "child-2", "child-3", "TASK-1"],
		});
		expect(dependencyInvalid).toMatchObject({
			revisionClassification: "terminal",
			revisionEligible: false,
			orderCorrection: null,
		});

		const overBudget = validateForbinManifest({
			...validManifest(),
			invocationGeneratedTaskUsage: 11,
			executionOrder: ["one", "two", "TASK-1"],
		});
		expect(overBudget.revisionBlockers.map((issue) => issue.code)).toContain(
			"invocation-budget.exceeded",
		);
		expect(overBudget.revisionClassification).toBe("terminal");
	});

	it("keeps incomplete and dependency-unconstrained ordering ambiguous", () => {
		const incomplete = validateForbinManifest({
			...validManifest(),
			executionOrder: ["one"],
		});
		expect(incomplete).toMatchObject({
			revisionClassification: "terminal",
			revisionEligible: false,
			orderCorrection: null,
		});

		const independent = manifestWithChildren(2);
		const ambiguous = validateForbinManifest({
			...independent,
			executionOrder: ["child-2", "child-1"],
			resultingQueue: ["child-2", "child-1", "TASK-1"],
		});
		expect(ambiguous).toMatchObject({ orderCorrection: null });
	});

	it("rejects a canonical correction that would invert an unconstrained pair", () => {
		const result = validateForbinManifest({
			...manifestWithChildren(3),
			children: [
				{ ...manifestWithChildren(3).children[0], dependsOn: ["child-3"] },
				manifestWithChildren(3).children[1],
				manifestWithChildren(3).children[2],
			],
			executionOrder: ["child-1", "child-2", "child-3"],
			resultingQueue: ["child-1", "child-2", "child-3", "TASK-1"],
		});
		expect(result.errors.map((issue) => issue.code)).toContain(
			"execution-order.dependency",
		);
		expect(result).toMatchObject({
			revisionClassification: "terminal",
			revisionEligible: false,
			orderCorrection: null,
		});
	});

	it("keeps malformed, semantic-shape, and policy failures terminal for revision", () => {
		const unknownCriterion = validateForbinManifest({
			...validManifest(),
			children: [
				{ ...validManifest().children[0], criteria: ["3"] },
				validManifest().children[1],
			],
		});
		expect(unknownCriterion).toMatchObject({
			revisionClassification: "terminal",
			revisionEligible: false,
		});
		expect(
			unknownCriterion.revisionBlockers.map((issue) => issue.code),
		).toEqual(
			expect.arrayContaining(["criterion.unknown", "criterion.uncovered"]),
		);

		const overBoundEligibleShape = validateForbinManifest({
			...manifestWithChildren(6),
			invocationGeneratedTaskUsage: 0,
			executionOrder: [],
		});
		expect(overBoundEligibleShape).toMatchObject({
			revisionClassification: "terminal",
			revisionEligible: false,
		});
		expect(
			overBoundEligibleShape.revisionBlockers.map((issue) => issue.code),
		).toContain("child-count.exceeded");

		expect(validateForbinManifestInput("{")).toMatchObject({
			revisionClassification: "terminal",
			revisionEligible: false,
		});
	});

	it("accepts the exact five-child automatic boundary", () => {
		const result = validateForbinManifest({
			...manifestWithChildren(5),
			invocationGeneratedTaskUsage: 0,
		});
		expect(result).toMatchObject({
			valid: true,
			automaticEligible: true,
			projectedGeneratedTaskUsage: 5,
			policyFailures: [],
		});
	});

	it("reports each automatic policy overage in isolation", () => {
		const cases = [
			[
				"sixth child",
				{ ...manifestWithChildren(6), invocationGeneratedTaskUsage: 0 },
				"child-count.exceeded",
			],
			[
				"thirteenth generated task",
				{ ...validManifest(), invocationGeneratedTaskUsage: 11 },
				"invocation-budget.exceeded",
			],
			[
				"second split depth",
				{ ...validManifest(), splitDepth: 2 },
				"split-depth.requires-approval",
			],
		] as const;
		for (const [_name, manifest, expected] of cases) {
			const result = validateForbinManifest(manifest);
			expect(result.valid).toBe(true);
			expect(result.automaticEligible).toBe(false);
			expect(result.policyFailures.map((failure) => failure.code)).toEqual([
				expected,
			]);
		}
	});

	it("distinguishes approval-only and disabled split modes", () => {
		const ask = validateForbinManifest({
			...validManifest(),
			splitMode: "ask",
		});
		const off = validateForbinManifest({
			...validManifest(),
			splitMode: "off",
		});
		for (const result of [ask, off]) {
			expect(result.valid).toBe(true);
			expect(result.automaticEligible).toBe(false);
		}
		expect(ask.policyFailures.map((failure) => failure.code)).toEqual([
			"split-mode.requires-approval",
		]);
		expect(off.policyFailures.map((failure) => failure.code)).toEqual([
			"split-mode.disabled",
		]);
		expect(off.limitations.join(" ")).toContain("does not authorize");
	});

	it("uses structured JSON, stable exits, and no writes", async () => {
		const directory = await mkdtemp(join(tmpdir(), "ghostbox-manifest-"));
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
				"validate-manifest",
				"--input",
				JSON.stringify(validManifest()),
			]);
			expect(process.exitCode).toBeUndefined();
			expect(JSON.parse(output.mock.calls[0][0] as string)).toMatchObject({
				valid: true,
			});
			process.exitCode = undefined;
			await runCli([
				"node",
				"gb",
				"loop",
				"validate-manifest",
				"--input",
				JSON.stringify({
					...validManifest(),
					executionOrder: ["one", "two", "TASK-1"],
				}),
			]);
			expect(process.exitCode).toBe(1);
			expect(JSON.parse(output.mock.calls[1][0] as string)).toMatchObject({
				revisionClassification: "eligible",
				orderCorrection: {
					executionOrder: ["one", "two"],
					resultingQueue: ["one", "two", "TASK-1"],
				},
			});
			expect(await readdir(directory)).toEqual([]);
			process.exitCode = undefined;
			await runCli(["node", "gb", "loop", "validate-manifest", "--input", "{"]);
			expect(process.exitCode).toBe(1);
			expect(JSON.parse(output.mock.calls[2][0] as string)).toMatchObject({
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

	it("documents the non-interactive input contract in CLI help", () => {
		expect(
			createProgram()
				.commands.find((command) => command.name() === "loop")
				?.helpInformation(),
		).toContain("validate-manifest");
		expect(createProgram().helpInformation()).toContain("loop");
	});
});
