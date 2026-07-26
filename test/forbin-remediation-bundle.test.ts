import {
	chmod,
	mkdtemp,
	readFile,
	readdir,
	rename,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	cleanupForbinRemediationBundleReceiptInput,
	evaluateForbinRemediationBundleReceiptInput,
	prepareForbinRemediationBundle,
	prepareForbinRemediationBundleInput,
} from "../src/commands/forbin-remediation-bundle.js";
import { evaluateForbinRemediation } from "../src/commands/forbin-remediation.js";
import { createProgram } from "../src/program.js";

const roots: string[] = [];

afterEach(async () => {
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

async function temporaryRoot(): Promise<string> {
	const root = await mkdtemp(join(tmpdir(), "ghostbox-remediation-bundle-"));
	roots.push(root);
	return root;
}

function finding(key = "TASK-87-machine-bound") {
	return {
		key,
		evidence: "Prompt reconstruction omitted the canonical envelope.",
		mapping: { criterion: "4" },
		correction: "Pass only an opaque receipt.",
		scope: "owned",
		paths: ["src/commands/forbin-remediation-bundle.ts"],
		verification: "Run focused remediation bundle tests.",
		comparison: "new",
		ownerDecisionDomains: [] as string[],
	};
}

function remediationInput(version: 1 | 2 = 2) {
	if (version === 2) {
		return {
			version: 2,
			repairMode: "bounded",
			task: { taskId: "TASK-87", acceptanceCriteria: ["4"] },
			review: { outcome: "must-fix" },
			history: { priorReviewFindingKeySets: [] as string[][] },
			findings: [finding()],
		};
	}
	return {
		version: 1,
		repairMode: "bounded",
		task: { taskId: "TASK-87", acceptanceCriteria: ["4"] },
		review: { outcome: "must-fix" },
		history: {
			completedPasses: 0,
			previousPassMadeProgress: false,
			resolvedFindingKeys: [] as string[],
			immediatelyPriorFindingKeys: [] as string[],
			newFindingKeyStreak: 0,
		},
		findings: [{ ...finding(), remediationPasses: 0 }],
	};
}

function preparationInput(version: 1 | 2 = 2) {
	const input = remediationInput(version);
	return {
		version: 1,
		taskId: "TASK-87",
		attempt: 1,
		attemptToken: "TASK-87:remediation-attempt-1",
		authorization: { kind: "automatic", approvalEvidence: null },
		remediationInput: input,
		evaluatorResult: evaluateForbinRemediation(input),
	};
}

describe("Forbin remediation bundles", () => {
	it("publishes receipt-based remediation commands without replacing the pure evaluator", () => {
		const help = createProgram()
			.commands.find((command) => command.name() === "loop")
			?.helpInformation();
		for (const command of [
			"evaluate-remediation",
			"prepare-remediation-bundle",
			"evaluate-remediation-bundle",
			"cleanup-remediation-bundle",
		])
			expect(help).toContain(command);
	});

	it("keeps a complete v2 remediation generation machine-bound across one receipt", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinRemediationBundleInput(
			JSON.stringify(preparationInput()),
			{ root, bundleId: "11111111111111111111111111111111" },
		);
		expect(prepared).toMatchObject({
			valid: true,
			helperResult: { action: "automatic-repair", nextAttempt: 1 },
			remediationPlan: {
				taskId: "TASK-87",
				attempt: 1,
				findingKeys: ["TASK-87-machine-bound"],
			},
		});
		expect(prepared.receipt).not.toHaveProperty("remediationInput");
		expect(prepared.receipt).not.toHaveProperty("evaluatorResult");

		const evaluated = await evaluateForbinRemediationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{ root },
		);
		expect(evaluated).toMatchObject({
			valid: true,
			authorizationKind: "automatic",
			helperInputDigest: prepared.helperInputDigest,
			helperResultDigest: prepared.helperResultDigest,
			helperResult: { action: "automatic-repair", nextAttempt: 1 },
			remediationPlan: {
				findingKeys: ["TASK-87-machine-bound"],
			},
		});
		expect(evaluated.remediationInput).toEqual(
			preparationInput().remediationInput,
		);
	});

	it("accepts a canonical v1 remediation input without changing evaluator compatibility", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinRemediationBundle(preparationInput(1), {
			root,
			bundleId: "22222222222222222222222222222222",
		});
		expect(prepared).toMatchObject({
			valid: true,
			helperResult: { version: 1, action: "automatic-repair" },
		});
		const evaluated = await evaluateForbinRemediationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{ root },
		);
		expect(evaluated).toMatchObject({
			valid: true,
			helperResult: { version: 1, action: "automatic-repair" },
		});
	});

	it("binds explicit approval evidence to an ask-mode remediation generation", async () => {
		const root = await temporaryRoot();
		const input = remediationInput();
		input.repairMode = "ask";
		const preparation = {
			...preparationInput(),
			authorization: {
				kind: "approved",
				approvalEvidence: {
					instruction: "approve this exact repair",
					approvedAt: "2026-07-26T00:00:00Z",
				},
			},
			remediationInput: input,
			evaluatorResult: evaluateForbinRemediation(input),
		};
		const prepared = await prepareForbinRemediationBundle(preparation, {
			root,
			bundleId: "88888888888888888888888888888888",
		});
		expect(prepared).toMatchObject({
			valid: true,
			helperResult: { action: "approval-required" },
			remediationPlan: { action: "approval-required" },
		});
		await expect(
			evaluateForbinRemediationBundleReceiptInput(
				JSON.stringify(prepared.receipt),
				{ root },
			),
		).resolves.toMatchObject({
			valid: true,
			authorizationKind: "approved",
			remediationPlan: { findingKeys: ["TASK-87-machine-bound"] },
		});
	});

	it("derives only the evaluator-approved disjoint subset", async () => {
		const root = await temporaryRoot();
		const input = remediationInput();
		input.task.acceptanceCriteria = ["4", "5"];
		input.findings = [
			finding("eligible-receipt-fix"),
			{
				...finding("owner-blocked-policy"),
				mapping: { criterion: "5" },
				scope: "expanded",
				paths: ["src/features/forbin-policy.ts"],
				verification: "Run recovery tests.",
				ownerDecisionDomains: ["scope-expansion"],
			},
		];
		const preparation = {
			...preparationInput(),
			remediationInput: input,
			evaluatorResult: evaluateForbinRemediation(input),
		};
		const prepared = await prepareForbinRemediationBundle(preparation, {
			root,
			bundleId: "99999999999999999999999999999999",
		});
		expect(prepared).toMatchObject({
			valid: true,
			helperResult: {
				action: "subset-repair",
				subsetRepair: {
					eligibleFindingKeys: ["eligible-receipt-fix"],
					blockedFindingKeys: ["owner-blocked-policy"],
				},
			},
			remediationPlan: { findingKeys: ["eligible-receipt-fix"] },
		});
	});

	it("requires exact fresh evaluator, task, attempt, and authorization binding", async () => {
		const root = await temporaryRoot();
		const mismatchedResult = preparationInput();
		mismatchedResult.evaluatorResult = {
			...mismatchedResult.evaluatorResult,
			nextAttempt: 2,
		};
		await expect(
			prepareForbinRemediationBundle(mismatchedResult, { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "bundle.evaluator-result-mismatch" }],
		});

		const wrongTask = preparationInput();
		wrongTask.taskId = "TASK-OTHER";
		await expect(
			prepareForbinRemediationBundle(wrongTask, { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "bundle.task-identity-mismatch" }],
		});

		const wrongAuthorization = {
			...preparationInput(),
			authorization: {
				kind: "approved",
				approvalEvidence: { instruction: "approve" },
			},
		};
		await expect(
			prepareForbinRemediationBundle(wrongAuthorization, { root }),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "authorization.approved-invalid" }],
		});
	});

	it("evaluates the same receipt repeatedly before the proven write boundary", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinRemediationBundle(preparationInput(), {
			root,
			bundleId: "33333333333333333333333333333333",
		});
		const first = await evaluateForbinRemediationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{ root },
		);
		const second = await evaluateForbinRemediationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{ root },
		);
		expect(second).toEqual(first);
		expect(await readdir(root)).toEqual([
			"33333333333333333333333333333333.json",
		]);
		await expect(
			evaluateForbinRemediationBundleReceiptInput(
				JSON.stringify({ ...prepared.receipt, taskId: "TASK-OTHER" }),
				{ root },
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "bundle.identity-mismatch" }],
		});
	});

	it("rejects tampered, non-private, and cross-kind receipts", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinRemediationBundle(preparationInput(), {
			root,
			bundleId: "44444444444444444444444444444444",
		});
		const path = join(root, "44444444444444444444444444444444.json");
		const original = await readFile(path, "utf8");
		await writeFile(path, `${original} `, "utf8");
		await expect(
			evaluateForbinRemediationBundleReceiptInput(
				JSON.stringify(prepared.receipt),
				{ root },
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "bundle.digest-mismatch" }],
		});

		await writeFile(path, original, { encoding: "utf8", mode: 0o600 });
		await chmod(path, 0o644);
		await expect(
			evaluateForbinRemediationBundleReceiptInput(
				JSON.stringify(prepared.receipt),
				{ root },
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "bundle.ownership-invalid" }],
		});

		await expect(
			evaluateForbinRemediationBundleReceiptInput(
				JSON.stringify({
					...prepared.receipt,
					kind: "forbin-materialization-receipt",
				}),
				{ root },
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "receipt.invalid" }],
		});
	});

	it("rejects symlinked roots and missing bundles without reconstruction", async () => {
		const parent = await temporaryRoot();
		const target = await temporaryRoot();
		const linkedRoot = join(parent, "linked");
		await symlink(target, linkedRoot);
		await expect(
			prepareForbinRemediationBundle(preparationInput(), {
				root: linkedRoot,
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "bundle.write-failed" }],
		});

		const missingReceipt = {
			version: 1,
			kind: "forbin-remediation-receipt",
			bundleId: "55555555555555555555555555555555",
			bundleDigest: "a".repeat(64),
			taskId: "TASK-87",
			attempt: 1,
			attemptToken: "TASK-87:remediation-attempt-1",
		};
		await expect(
			evaluateForbinRemediationBundleReceiptInput(
				JSON.stringify(missingReceipt),
				{ root: parent },
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "bundle.unavailable" }],
		});
	});

	it("cleans up only the digest-verified inode and refuses a replacement race", async () => {
		const root = await temporaryRoot();
		const bundleId = "66666666666666666666666666666666";
		const prepared = await prepareForbinRemediationBundle(preparationInput(), {
			root,
			bundleId,
		});
		const path = join(root, `${bundleId}.json`);
		const replacement = join(root, "replacement.json");
		await writeFile(replacement, await readFile(path, "utf8"), {
			mode: 0o600,
		});
		const cleanup = await cleanupForbinRemediationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{
				root,
				beforeCleanupRename: async () => {
					await rename(path, join(root, "original.json"));
					await rename(replacement, path);
				},
			},
		);
		expect(cleanup).toMatchObject({
			valid: false,
			removed: false,
			issues: [{ code: "bundle.cleanup-identity-mismatch" }],
		});
		expect(await readFile(path, "utf8")).not.toBe("");
	});

	it("removes one exact verified bundle after acknowledgement", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinRemediationBundle(preparationInput(), {
			root,
			bundleId: "77777777777777777777777777777777",
		});
		const cleanup = await cleanupForbinRemediationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{ root },
		);
		expect(cleanup).toEqual({
			version: 1,
			valid: true,
			removed: true,
			issues: [],
		});
		expect(await readdir(root)).toEqual([]);
	});
});
