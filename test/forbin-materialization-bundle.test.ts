import {
	chmod,
	lstat,
	mkdir,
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
import { afterEach, describe, expect, it, vi } from "vitest";
import { validateForbinManifest } from "../src/commands/forbin-manifest.js";
import {
	cleanupForbinMaterializationBundleReceiptInput,
	evaluateForbinMaterializationBundleReceiptInput,
	prepareForbinMaterializationBundle,
	prepareForbinMaterializationBundleInput,
} from "../src/commands/forbin-materialization-bundle.js";
import { createProgram } from "../src/program.js";

const roots: string[] = [];

afterEach(async () => {
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true })),
	);
});

async function temporaryRoot(): Promise<string> {
	const root = await mkdtemp(join(tmpdir(), "ghostbox-forbin-bundle-"));
	roots.push(root);
	return root;
}

function manifest() {
	return {
		version: 1,
		splitMode: "bounded",
		lineage: { rootTaskId: "TASK-79", immediateParentTaskId: "TASK-79" },
		splitDepth: 1,
		invocationGeneratedTaskUsage: 0,
		rationale: "Machine-bound TASK-79 transport regression.",
		parentCriteria: ["1", "2"],
		children: [
			{
				id: "implementation",
				outcome: "Implement the bounded change.",
				criteria: ["1"],
				scopeExclusions: ["No unrelated work."],
				verification: ["Run focused tests."],
				dependsOn: [],
				inheritedPrerequisites: ["TASK-78"],
			},
			{
				id: "documentation",
				outcome: "Synchronize established guidance.",
				criteria: ["2"],
				scopeExclusions: ["No product changes."],
				verification: ["Run template tests."],
				dependsOn: ["implementation"],
				inheritedPrerequisites: ["TASK-78"],
			},
		],
		executionOrder: ["implementation", "documentation"],
		resultingQueue: ["implementation", "documentation", "TASK-79"],
	};
}

function state() {
	return {
		parent: { id: "TASK-79", fingerprint: "parent:g1" },
		lineage: [{ id: "TASK-79", fingerprint: "lineage:g1" }],
		prerequisites: [{ id: "TASK-78", fingerprint: "done:g1" }],
		generatedChildren: [],
		downstreamBarriers: [{ id: "TASK-80", fingerprint: "blocked-by:TASK-79" }],
	};
}

function preparationInput() {
	return {
		version: 1,
		taskId: "TASK-79",
		attemptToken: "TASK-79:split-depth-1:materialization-attempt-1",
		authorization: {
			kind: "automatic",
			approvalEvidence: null,
			approvedManifest: null,
			approvedValidatorResult: null,
		},
		lifecycleInput: {
			version: 1,
			manifest: manifest(),
			expectedState: state(),
			currentState: state(),
			transport: {
				complete: true,
				writeBoundaryCrossed: false,
				writeOutcome: "none",
				controllerRepairAttempts: 0,
				repairKind: null,
				deterministicRepairAvailable: false,
			},
			approvalSatisfied: true,
		},
	};
}

describe("Forbin materialization bundles", () => {
	it("publishes receipt-based preparation, evaluation, and cleanup commands", () => {
		const help = createProgram()
			.commands.find((command) => command.name() === "loop")
			?.helpInformation();
		expect(help).toContain("prepare-materialization");
		expect(help).toContain("evaluate-materialization");
		expect(help).toContain("cleanup-materialization");
	});

	it("passes no-argument support-command options to the JSON helpers", async () => {
		const output = vi.spyOn(console, "log").mockImplementation(() => {});
		try {
			await createProgram().parseAsync([
				"node",
				"gb",
				"loop",
				"validate-manifest",
				"--input",
				JSON.stringify(manifest()),
			]);
			const result = JSON.parse(String(output.mock.calls.at(-1)?.[0]));
			expect(result).toMatchObject({ valid: true, automaticEligible: true });
		} finally {
			output.mockRestore();
		}
	});

	it("keeps the exact TASK-79 proceed generation machine-bound across a receipt", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinMaterializationBundleInput(
			JSON.stringify(preparationInput()),
			{ root, bundleId: "11111111111111111111111111111111" },
		);
		expect(prepared).toMatchObject({
			valid: true,
			helperResult: { action: "proceed", issues: [] },
		});
		expect(prepared.receipt).not.toHaveProperty("manifest");
		expect(prepared.receipt).not.toHaveProperty("lifecycleInput");

		const evaluated = await evaluateForbinMaterializationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{ root },
		);
		expect(evaluated).toMatchObject({
			valid: true,
			authorizationKind: "automatic",
			helperInputDigest: prepared.helperInputDigest,
			helperResultDigest: prepared.helperResultDigest,
			helperResult: { action: "proceed", issues: [] },
		});
		expect(evaluated.helperResult?.issues).not.toContainEqual(
			expect.objectContaining({
				code: "manifest.revision-evidence-required",
			}),
		);
		expect(evaluated.childProvenance).toHaveLength(2);
		expect(evaluated.materializationPlan).toMatchObject({
			lineage: {
				rootTaskId: "TASK-79",
				immediateParentTaskId: "TASK-79",
			},
			executionOrder: ["implementation", "documentation"],
			children: [
				expect.objectContaining({
					id: "implementation",
					provenance: evaluated.childProvenance[0]?.provenance,
				}),
				expect.objectContaining({
					id: "documentation",
					provenance: evaluated.childProvenance[1]?.provenance,
				}),
			],
		});
	});

	it("derives the same helper input identity from differently ordered JSON keys", async () => {
		const firstRoot = await temporaryRoot();
		const secondRoot = await temporaryRoot();
		const input = preparationInput();
		const reordered = {
			lifecycleInput: input.lifecycleInput,
			authorization: input.authorization,
			attemptToken: input.attemptToken,
			taskId: input.taskId,
			version: input.version,
		};
		const first = await prepareForbinMaterializationBundle(input, {
			root: firstRoot,
			bundleId: "22222222222222222222222222222222",
		});
		const second = await prepareForbinMaterializationBundle(reordered, {
			root: secondRoot,
			bundleId: "33333333333333333333333333333333",
		});
		expect(first.helperInputDigest).toBe(second.helperInputDigest);
		expect(first.helperResultDigest).toBe(second.helperResultDigest);
	});

	it("binds approved authorization to the exact manifest and validator result", async () => {
		const root = await temporaryRoot();
		const base = preparationInput();
		const askManifest = { ...base.lifecycleInput.manifest, splitMode: "ask" };
		const validation = validateForbinManifest(askManifest);
		const input = {
			...base,
			lifecycleInput: { ...base.lifecycleInput, manifest: askManifest },
			authorization: {
				kind: "approved-and-run",
				approvalEvidence: { approvedBy: "owner", generation: "g1" },
				approvedManifest: askManifest,
				approvedValidatorResult: validation,
			},
		};
		const prepared = await prepareForbinMaterializationBundle(input, {
			root,
			bundleId: "99999999999999999999999999999999",
		});
		expect(prepared).toMatchObject({
			valid: true,
			manifestValidation: { automaticEligible: false },
			helperResult: { action: "proceed" },
		});

		const mismatchedInput = {
			...input,
			authorization: {
				...input.authorization,
				approvedValidatorResult: {
					...validation,
					projectedGeneratedTaskUsage: 999,
				},
			},
		};
		expect(
			await prepareForbinMaterializationBundle(mismatchedInput, {
				root,
				bundleId: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
			}),
		).toMatchObject({
			valid: false,
			issues: [
				expect.objectContaining({ code: "authorization.approved-mismatch" }),
			],
		});
	});

	it("rejects revision-bearing materialization input instead of mixing effective manifests", async () => {
		const root = await temporaryRoot();
		const base = preparationInput();
		const replacementManifest = {
			...base.lifecycleInput.manifest,
			children: base.lifecycleInput.manifest.children.map((child) => ({
				...child,
				outcome: `${child.outcome} Replacement semantics.`,
			})),
		};
		const input = {
			...base,
			lifecycleInput: {
				...base.lifecycleInput,
				revision: {
					requested: true,
					attempts: 1,
					rejectedManifest: base.lifecycleInput.manifest,
					validatorIssues: [
						{
							code: "criterion.duplicate-within-child",
							path: "children[0].criteria",
							message: "Synthetic rejected evidence.",
							disposition: "split-reviser-fixable",
						},
					],
					priorSignatures: [],
					semanticScopePreserved: true,
					ownerDecisionRequired: false,
					safe: true,
					replacementManifest,
				},
			},
		};
		expect(
			await prepareForbinMaterializationBundle(input, {
				root,
				bundleId: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
			}),
		).toMatchObject({
			valid: false,
			issues: [
				expect.objectContaining({
					code: "bundle.revision-input-not-materializable",
				}),
			],
		});
	});

	it("rejects digest tampering and never reconstructs missing canonical bytes", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{
				root,
				bundleId: "44444444444444444444444444444444",
			},
		);
		const receipt = {
			...prepared.receipt,
			bundleDigest: "0".repeat(64),
		};
		const result = await evaluateForbinMaterializationBundleReceiptInput(
			JSON.stringify(receipt),
			{ root },
		);
		expect(result).toMatchObject({
			valid: false,
			issues: [
				{
					code: "bundle.digest-mismatch",
					disposition: "terminal",
				},
			],
		});
	});

	it("rejects expanded receipts and mismatched materialization task identity", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{
				root,
				bundleId: "77777777777777777777777777777777",
			},
		);
		const expandedReceipt = {
			...prepared.receipt,
			manifest: manifest(),
		};
		expect(
			await evaluateForbinMaterializationBundleReceiptInput(
				JSON.stringify(expandedReceipt),
				{ root },
			),
		).toMatchObject({
			valid: false,
			issues: [expect.objectContaining({ code: "receipt.invalid" })],
		});

		const mismatched = preparationInput();
		mismatched.taskId = "TASK-80";
		expect(
			await prepareForbinMaterializationBundle(mismatched, {
				root,
				bundleId: "88888888888888888888888888888888",
			}),
		).toMatchObject({
			valid: false,
			issues: [
				expect.objectContaining({ code: "bundle.task-identity-mismatch" }),
			],
		});
	});

	it("rejects a symlinked bundle before helper evaluation", async () => {
		const root = await temporaryRoot();
		const bundleId = "55555555555555555555555555555555";
		const prepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{ root, bundleId },
		);
		const path = join(root, `${bundleId}.json`);
		const content = await readFile(path, "utf8");
		const target = join(root, "target.json");
		await writeFile(target, content, { mode: 0o600 });
		await rm(path);
		await symlink(target, path);

		const result = await evaluateForbinMaterializationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{ root },
		);
		expect(result).toMatchObject({
			valid: false,
			issues: [
				{
					code: "bundle.ownership-invalid",
					disposition: "terminal",
				},
			],
		});
	});

	it("rejects a root replaced by a symlink and a symlinked ancestor", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{
				root,
				bundleId: "cccccccccccccccccccccccccccccccc",
			},
		);
		const movedRoot = `${root}-moved`;
		roots.push(movedRoot);
		await rename(root, movedRoot);
		await symlink(movedRoot, root);
		expect(
			await evaluateForbinMaterializationBundleReceiptInput(
				JSON.stringify(prepared.receipt),
				{ root },
			),
		).toMatchObject({
			valid: false,
			issues: [expect.objectContaining({ code: "bundle.unavailable" })],
		});

		const container = await temporaryRoot();
		const actual = join(container, "actual");
		const linked = join(container, "linked");
		await mkdir(actual);
		await symlink(actual, linked);
		expect(
			await prepareForbinMaterializationBundle(preparationInput(), {
				root: join(linked, "handoffs"),
				bundleId: "dddddddddddddddddddddddddddddddd",
			}),
		).toMatchObject({
			valid: false,
			issues: [expect.objectContaining({ code: "bundle.write-failed" })],
		});
		await expect(lstat(join(actual, "handoffs"))).rejects.toMatchObject({
			code: "ENOENT",
		});
	});

	it("does not touch replacement roots during preparation or evaluation", async () => {
		const writeRoot = await temporaryRoot();
		const movedWriteRoot = `${writeRoot}-moved`;
		roots.push(movedWriteRoot);
		const writeResult = await prepareForbinMaterializationBundle(
			preparationInput(),
			{
				root: writeRoot,
				bundleId: "12121212121212121212121212121212",
				beforeBundleWrite: async () => {
					await rename(writeRoot, movedWriteRoot);
					await mkdir(writeRoot, { mode: 0o700 });
				},
			},
		);
		expect(writeResult).toMatchObject({
			valid: false,
			issues: [expect.objectContaining({ code: "bundle.write-failed" })],
		});
		expect(await readdir(writeRoot)).toEqual([]);
		expect(await readdir(movedWriteRoot)).toEqual([]);

		const readRoot = await temporaryRoot();
		const bundleId = "13131313131313131313131313131313";
		const prepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{ root: readRoot, bundleId },
		);
		const movedReadRoot = `${readRoot}-moved`;
		roots.push(movedReadRoot);
		const readResult = await evaluateForbinMaterializationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{
				root: readRoot,
				beforeBundleRead: async () => {
					await rename(readRoot, movedReadRoot);
					await mkdir(readRoot, { mode: 0o700 });
				},
			},
		);
		expect(readResult).toMatchObject({
			valid: false,
			issues: [expect.objectContaining({ code: "bundle.unavailable" })],
		});
		expect(await readdir(readRoot)).toEqual([]);
		expect(await readdir(movedReadRoot)).toEqual([`${bundleId}.json`]);
	});

	it("fails cleanup after root replacement without touching either hierarchy", async () => {
		const root = await temporaryRoot();
		const bundleId = "14141414141414141414141414141414";
		const prepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{ root, bundleId },
		);
		const movedRoot = `${root}-moved`;
		roots.push(movedRoot);
		const cleanup = await cleanupForbinMaterializationBundleReceiptInput(
			JSON.stringify(prepared.receipt),
			{
				root,
				beforeCleanupRename: async () => {
					await rename(root, movedRoot);
					await mkdir(root, { mode: 0o700 });
				},
			},
		);
		expect(cleanup).toMatchObject({
			valid: false,
			removed: false,
			issues: [expect.objectContaining({ code: "bundle.cleanup-failed" })],
		});
		expect(await readdir(root)).toEqual([]);
		expect(await readdir(movedRoot)).toEqual([`${bundleId}.json`]);
	});

	it("rejects a non-private root and refuses cleanup after path replacement", async () => {
		const privateRoot = await temporaryRoot();
		const privatePrepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{
				root: privateRoot,
				bundleId: "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
			},
		);
		await chmod(privateRoot, 0o755);
		expect(
			await evaluateForbinMaterializationBundleReceiptInput(
				JSON.stringify(privatePrepared.receipt),
				{ root: privateRoot },
			),
		).toMatchObject({
			valid: false,
			issues: [expect.objectContaining({ code: "bundle.unavailable" })],
		});

		const cleanupRoot = await temporaryRoot();
		const bundleId = "ffffffffffffffffffffffffffffffff";
		const cleanupPrepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{ root: cleanupRoot, bundleId },
		);
		const path = join(cleanupRoot, `${bundleId}.json`);
		const cleanup = await cleanupForbinMaterializationBundleReceiptInput(
			JSON.stringify(cleanupPrepared.receipt),
			{
				root: cleanupRoot,
				beforeCleanupRename: async () => {
					await rm(path);
					await writeFile(path, "replacement", { mode: 0o600 });
				},
			},
		);
		expect(cleanup).toMatchObject({
			valid: false,
			removed: false,
			issues: [
				expect.objectContaining({
					code: "bundle.cleanup-identity-mismatch",
				}),
			],
		});
	});

	it("removes only the exact digest-verified owned bundle", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{
				root,
				bundleId: "66666666666666666666666666666666",
			},
		);
		const receipt = JSON.stringify(prepared.receipt);
		expect(
			await cleanupForbinMaterializationBundleReceiptInput(receipt, { root }),
		).toMatchObject({ valid: true, removed: true });
		expect(
			await evaluateForbinMaterializationBundleReceiptInput(receipt, { root }),
		).toMatchObject({
			valid: false,
			issues: [expect.objectContaining({ code: "bundle.unavailable" })],
		});
	});

	it("accepts an exact same-receipt cleanup retry only after authoritative absence", async () => {
		const root = await temporaryRoot();
		const prepared = await prepareForbinMaterializationBundle(
			preparationInput(),
			{
				root,
				bundleId: "abababababababababababababababab",
			},
		);
		const receipt = JSON.stringify(prepared.receipt);
		expect(
			await cleanupForbinMaterializationBundleReceiptInput(receipt, { root }),
		).toMatchObject({
			valid: true,
			removed: true,
			absenceVerified: true,
			alreadyAbsent: false,
		});
		expect(
			await cleanupForbinMaterializationBundleReceiptInput(receipt, { root }),
		).toMatchObject({ valid: false, removed: false, alreadyAbsent: false });
		expect(
			await cleanupForbinMaterializationBundleReceiptInput(receipt, {
				root,
				allowAlreadyAbsent: true,
			}),
		).toMatchObject({
			valid: true,
			removed: true,
			absenceVerified: true,
			alreadyAbsent: true,
			issues: [],
		});
	});
});
