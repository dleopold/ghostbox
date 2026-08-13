import { execFile } from "node:child_process";
import {
	mkdir,
	mkdtemp,
	readFile,
	readdir,
	rm,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import {
	ForbinProductionController,
	type ForbinProductionControllerOptions,
	type ForbinProductionEffectContext,
	type ForbinProductionFreshControllerInput,
} from "../src/commands/forbin-production-controller.js";
import {
	type ForbinProductionEffect,
	type ForbinProductionObservation,
	type ForbinProductionRunState,
	type ForbinProductionWorkerResult,
	forbinProductionFileBytesDigest,
	forbinProductionRunDigest,
} from "../src/commands/forbin-production-run-protocol.js";
import { cleanupForbinRemediationBundleReceiptInput } from "../src/commands/forbin-remediation-bundle.js";
import {
	acquireForbinProductionRepositoryOwnership,
	inspectForbinProductionRun,
} from "../src/commands/forbin-run-store.js";
import { splitChildProvenance } from "../src/commands/forbin-split-lifecycle.js";
import type { OpencodeProductionWorkerHost } from "../src/commands/opencode-production-worker-host.js";

const execute = promisify(execFile);
const temporaryParents: string[] = [];
const digest = (value: unknown) => forbinProductionRunDigest(value);
const ATTESTATION = {
	version: 2,
	serverVersion: "1.18.18",
	capabilities: [
		"session.create",
		"session.get",
		"session.children",
		"session.status",
		"session.messages",
		"session.promptAsync",
		"session.abort",
	],
	directory: "/unused",
	role: "gb-task-runner",
	roleMode: "subagent",
} as const;
const ATTESTATION_DIGEST = digest(ATTESTATION);

function splitManifest() {
	return {
		version: 1,
		splitMode: "bounded",
		lineage: { rootTaskId: "TASK-88.8", immediateParentTaskId: "TASK-88.8" },
		splitDepth: 1,
		invocationGeneratedTaskUsage: 0,
		rationale: "Controller materialization routing fixture.",
		parentCriteria: ["1"],
		children: [
			{
				id: "protocol",
				outcome: "Materialize the bounded protocol child.",
				criteria: ["1"],
				scopeExclusions: ["No unrelated work."],
				verification: ["Run focused tests."],
				dependsOn: [],
				inheritedPrerequisites: [],
			},
		],
		executionOrder: ["protocol"],
		resultingQueue: ["protocol", "TASK-88.8"],
	};
}

afterEach(async () => {
	await Promise.all(
		temporaryParents
			.splice(0)
			.map((root) => rm(root, { recursive: true, force: true })),
	);
});

async function repository() {
	const parent = await mkdtemp(join(tmpdir(), "ghostbox-controller-"));
	temporaryParents.push(parent);
	const root = join(parent, "repo");
	await mkdir(root);
	await execute("git", ["init", "--quiet"], { cwd: root });
	await writeFile(join(root, ".gitignore"), ".gb/forbin/\n", "utf8");
	await writeFile(join(root, "owned.ts"), "export {};\n", "utf8");
	await execute("git", ["add", ".gitignore", "owned.ts"], { cwd: root });
	await execute(
		"git",
		[
			"-c",
			"user.name=Ghostbox Test",
			"-c",
			"user.email=ghostbox@example.invalid",
			"commit",
			"--quiet",
			"-m",
			"seed",
		],
		{ cwd: root },
	);
	return root;
}

function taskView(
	taskId: string,
	status: string,
	modifiedFiles = ["owned.ts"],
	dependencies: string[] = [],
	description = "bounded controller test",
) {
	const done = status.trim().toLowerCase() === "done";
	return JSON.stringify({
		schemaVersion: 1,
		kind: "task-view",
		task: {
			id: taskId,
			status,
			parentTaskId: null,
			dependencies,
			subtasks: [],
			modifiedFiles,
			description,
			acceptanceCriteria: [{ index: 1, text: "done", checked: done }],
			finalSummary: done ? "finalized" : null,
		},
	});
}

async function seedDocumentationOutput(root: string) {
	await mkdir(join(root, ".backlog", "docs"), { recursive: true });
	await writeFile(join(root, ".backlog", "docs", "doc-3.md"), "baseline\n");
	await execute("git", ["add", ".backlog/docs/doc-3.md"], { cwd: root });
	await execute(
		"git",
		[
			"-c",
			"user.name=Ghostbox Test",
			"-c",
			"user.email=ghostbox@example.invalid",
			"commit",
			"--quiet",
			"-m",
			"documentation baseline",
		],
		{ cwd: root },
	);
}

function documentationTaskFingerprint(
	taskId: string,
	status: string,
	dependencies: string[],
	description = "bounded controller test",
) {
	return digest({
		taskId,
		status,
		parentTaskId: null,
		dependencyTaskIds: dependencies,
		subtaskIds: [],
		modifiedPaths: ["owned.ts"],
		generatedChildProvenance: null,
		criteria: [{ index: 1, text: "done", checked: false }],
	});
}

async function liveDocumentationEvidence(
	root: string,
	taskId: string,
	implementationEvidenceDigest: string,
	tasks: Record<
		string,
		{ status: string; dependencies: string[]; description?: string }
	>,
	changedPaths: string[],
) {
	const headCommit = (
		await execute("git", ["rev-parse", "HEAD"], { cwd: root })
	).stdout.trim();
	const branch = (
		await execute("git", ["symbolic-ref", "--quiet", "--short", "HEAD"], {
			cwd: root,
		})
	).stdout.trim();
	const task = tasks[taskId];
	if (!task) throw new Error("task evidence required");
	const dependencies = task.dependencies.map((dependencyTaskId) => {
		const dependency = tasks[dependencyTaskId];
		if (!dependency) throw new Error("dependency evidence required");
		return {
			taskId: dependencyTaskId,
			status: dependency.status,
			fingerprint: documentationTaskFingerprint(
				dependencyTaskId,
				dependency.status,
				dependency.dependencies,
				dependency.description,
			),
		};
	});
	const durableContextBaselines = [
		{
			identity: "doc-3",
			path: ".backlog/docs/doc-3.md",
			baselineDigest: digest(
				await readFile(join(root, ".backlog", "docs", "doc-3.md"), "utf8"),
			),
		},
	];
	const changedPathBaselines = await Promise.all(
		changedPaths.map(async (path) => ({
			path,
			digest: forbinProductionFileBytesDigest(await readFile(join(root, path))),
		})),
	);
	const withoutDigest = {
		version: 1 as const,
		taskId,
		taskFingerprint: documentationTaskFingerprint(
			taskId,
			task.status,
			task.dependencies,
			task.description,
		),
		dependencies,
		dependencySnapshotDigest: digest(dependencies),
		headCommit,
		repositoryObservationDigest: digest({
			repositoryRoot: root,
			headCommit,
			branch: branch || null,
			changedPaths,
		}),
		changedPaths,
		changedPathBaselines,
		implementationEvidenceDigest,
		focusedVerificationDigest: digest("focused controller verification"),
		durableContextDigest: digest(durableContextBaselines),
		durableContextBaselines,
		outputBaselines: durableContextBaselines,
	};
	const generation = {
		...withoutDigest,
		generationDigest: digest(withoutDigest),
	};
	return {
		version: 1 as const,
		impact: "durable-drift" as const,
		generation,
		proposal: {
			version: 1 as const,
			taskId,
			generation,
			classifications: ["durable-doc-drift" as const],
			impact: "durable-drift" as const,
			evidence: {
				durableContextDigest: generation.durableContextDigest,
				focusedVerificationDigest: generation.focusedVerificationDigest,
			},
			requestedOutputs: durableContextBaselines,
			taskDependencySnapshot: dependencies,
		},
	};
}

function readCommand(status: string | (() => string)) {
	return async (command: string, args: string[], cwd: string) => {
		if (command === "backlog")
			return taskView(
				args[2] as string,
				typeof status === "function" ? status() : status,
			);
		const result = await execute(command, args, { cwd, encoding: "buffer" });
		return Buffer.isBuffer(result.stdout)
			? result.stdout.toString("utf8")
			: result.stdout;
	};
}

function observation(
	effect: ForbinProductionEffect,
	outcome: ForbinProductionObservation["outcome"],
	options: {
		result?: unknown;
		resultCode?: ForbinProductionObservation["resultCode"];
		sessionId?: string | null;
		writeBoundary?: "not-reached" | "crossed" | "unknown";
		writesObserved?: boolean;
		receiptDigest?: string | null;
		documentationVerification?: ForbinProductionObservation["documentationVerification"];
		workerLifecycle?: ForbinProductionObservation["workerLifecycle"];
	} = {},
): ForbinProductionObservation {
	const result = options.result ?? { outcome, effectId: effect.effectId };
	return {
		version: 2,
		observationId: `${effect.effectId}:test-observation`,
		effectId: effect.effectId,
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		kind: effect.kind,
		payloadDigest: effect.payloadDigest,
		outcome,
		resultCode: options.resultCode ?? "none",
		evidenceDigest: digest({ evidence: result }),
		resultDigest: digest(result),
		sessionId:
			options.sessionId === undefined
				? effect.kind === "worker.document"
					? `scribe-session:${effect.effectId}`
					: effect.sessionId
				: options.sessionId,
		messageId:
			effect.kind === "worker.document"
				? `scribe-message:${effect.effectId}`
				: effect.messageId,
		nextTaskId: null,
		receiptDigest: options.receiptDigest ?? null,
		writeBoundary: options.writeBoundary ?? "not-reached",
		writesObserved: options.writesObserved ?? false,
		documentationVerification: options.documentationVerification ?? null,
		...(options.workerLifecycle
			? { workerLifecycle: options.workerLifecycle }
			: {}),
	};
}

function pendingWorkerObservation(
	effect: ForbinProductionEffect,
	classification:
		| "admission-pending"
		| "admitted"
		| "running"
		| "read-transient",
): ForbinProductionObservation {
	const policy = effect.payload.workerMonitorPolicy;
	const sample = effect.payload.workerMonitorSample;
	if (!policy || !sample) throw new Error("monitoring evidence required");
	return observation(effect, "worker-pending", {
		workerLifecycle: {
			version: 1,
			dispatchEffectId: policy.dispatchEffectId,
			source: "reconcile",
			sample,
			observedAtMs: policy.startedAtMs + sample,
			classification,
			cause: classification === "read-transient" ? "read-unavailable" : null,
			admissionObserved: ["admitted", "running"].includes(classification),
			sessionStatus: classification === "running" ? "busy" : "idle",
			assistantMessageId:
				classification === "running" ? "assistant-running" : null,
			terminal: null,
			reads: {
				session: null,
				status: null,
				messageList: null,
				exactUser: null,
				exactAssistant: null,
			},
		},
	});
}

function stoppedWorkerObservation(
	effect: ForbinProductionEffect,
	classification: "admission-deadline" | "execution-deadline" | "sample-budget",
): ForbinProductionObservation {
	const policy = effect.payload.workerMonitorPolicy;
	const sample = effect.payload.workerMonitorSample;
	if (!policy || !sample) throw new Error("monitoring evidence required");
	return observation(effect, "indeterminate", {
		workerLifecycle: {
			version: 1,
			dispatchEffectId: policy.dispatchEffectId,
			source: "reconcile",
			sample,
			observedAtMs: policy.executionDeadlineMs,
			classification,
			cause: null,
			admissionObserved: effect.payload.workerAdmissionObserved === true,
			sessionStatus: "idle",
			assistantMessageId: null,
			terminal: null,
			reads: {
				session: null,
				status: null,
				messageList: null,
				exactUser: null,
				exactAssistant: null,
			},
		},
	});
}

function workerResult(
	effect: ForbinProductionEffect,
	context: ForbinProductionEffectContext,
): ForbinProductionWorkerResult {
	const binding = effect.payload.workerDispatchBinding;
	const origin = context.state.effects.find(
		(entry) => entry.effect.effectId === binding?.effectId,
	)?.effect;
	if (!origin) throw new Error("dispatch origin required");
	const controlDigest = digest({ control: origin.effectId });
	return {
		version: 2,
		resultId: `${origin.effectId}:result`,
		effectId: origin.effectId,
		runId: origin.runId,
		generation: origin.generation,
		taskId: origin.taskId as string,
		role: origin.role,
		purpose: "execute-task",
		payloadDigest: origin.payloadDigest,
		status: "review-ready",
		controlDigest,
		progressDigest: digest({ progress: origin.effectId }),
		receiptDigest: null,
		writeBoundary: "crossed",
		writesObserved: true,
		recoveryEvidence: null,
		documentationEvidence: documentationFixture(
			origin.taskId as string,
			controlDigest,
		),
	};
}

function directWorkerResult(
	effect: ForbinProductionEffect,
	status: ForbinProductionWorkerResult["status"],
	writeBoundary: "not-reached" | "crossed",
	remediationBaseline?: {
		receiptDigest: string;
		reviewRequest: ForbinProductionRunState["review"]["requests"][number];
		classification?: "meaning-preserving" | "meaning-changing";
	},
): ForbinProductionWorkerResult {
	const controlDigest = digest({ control: effect.effectId, status });
	const documentationEvidence =
		(effect.purpose === "execute-task" &&
			(status === "review-ready" || status === "done")) ||
		(effect.purpose === "remediate-task" && status === "review-ready")
			? documentationFixture(effect.taskId as string, controlDigest)
			: null;
	return {
		version: 2,
		resultId: `${effect.effectId}:result`,
		effectId: effect.effectId,
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId as string,
		role: effect.role,
		purpose: effect.purpose as ForbinProductionWorkerResult["purpose"],
		payloadDigest: effect.payloadDigest,
		status,
		controlDigest,
		progressDigest: digest({ progress: effect.effectId, status }),
		receiptDigest: remediationBaseline?.receiptDigest ?? null,
		writeBoundary,
		writesObserved: writeBoundary === "crossed",
		recoveryEvidence: null,
		reviewEvidence:
			effect.purpose === "review-task" &&
			(status === "passed" || status === "must-fix")
				? {
						version: 1,
						requestDigest: effect.payload.reviewRequestDigest as string,
						reviewerIdentity: (
							effect.payload.reviewRequest as { reviewerIdentity: string }
						).reviewerIdentity,
						outcome: status,
						findings:
							status === "must-fix"
								? [
										{
											key: "controller-remediation-finding",
											evidence: "Controller integration evidence.",
											mapping: { criterion: "1" },
											correction: "Apply the bounded controller correction.",
											scope: "owned",
											paths: ["owned.ts"],
											verification: "Run focused controller tests.",
											comparison: "new",
											ownerDecisionDomains: [],
										},
									]
								: [],
					}
				: null,
		remediationEvidence:
			effect.purpose === "remediate-task" &&
			status === "review-ready" &&
			remediationBaseline
				? {
						version: 1,
						receiptDigest: remediationBaseline.receiptDigest,
						classification:
							remediationBaseline.classification ?? "meaning-changing",
						baselineReviewRequestDigest: digest(
							remediationBaseline.reviewRequest,
						),
						baselineRepositoryDigest:
							remediationBaseline.reviewRequest.repositoryObservationDigest,
						implementationEvidenceDigest: controlDigest,
						changedPaths: ["owned.ts"],
						verificationDigest: digest("focused controller verification"),
					}
				: null,
		documentationEvidence,
		documentationResultEvidence:
			effect.purpose === "document-task" &&
			status === "documentation-completed" &&
			effect.payload.documentationEvidence?.proposal
				? documentationResultFixture(
						effect.payload.documentationEvidence.proposal,
						`scribe-session:${effect.effectId}`,
						`scribe-message:${effect.effectId}`,
					)
				: null,
	};
}

function documentationFixture(
	taskId: string,
	implementationEvidenceDigest: string,
) {
	const dependencies: Array<{
		taskId: string;
		status: string;
		fingerprint: string;
	}> = [];
	const output = {
		identity: "doc-3",
		path: ".backlog/docs/doc-3.md",
		baselineDigest: digest("controller documentation baseline"),
	};
	const durableContextBaselines = [output];
	const withoutDigest = {
		version: 1 as const,
		taskId,
		taskFingerprint: digest({ taskId, state: "controller fixture" }),
		dependencies,
		dependencySnapshotDigest: digest(dependencies),
		headCommit: "a".repeat(40),
		repositoryObservationDigest: digest("controller repository observation"),
		changedPaths: ["owned.ts"],
		changedPathBaselines: [
			{
				path: "owned.ts",
				digest: forbinProductionFileBytesDigest(
					"owned implementation baseline",
				),
			},
		],
		implementationEvidenceDigest,
		focusedVerificationDigest: digest("controller focused verification"),
		durableContextDigest: digest(durableContextBaselines),
		durableContextBaselines,
		outputBaselines: [output],
	};
	const generation = {
		...withoutDigest,
		generationDigest: digest(withoutDigest),
	};
	return {
		version: 1 as const,
		impact: "durable-drift" as const,
		generation,
		proposal: {
			version: 1 as const,
			taskId,
			generation,
			classifications: ["durable-doc-drift" as const],
			impact: "durable-drift" as const,
			evidence: {
				durableContextDigest: generation.durableContextDigest,
				focusedVerificationDigest: generation.focusedVerificationDigest,
			},
			requestedOutputs: [output],
			taskDependencySnapshot: dependencies,
		},
	};
}

function documentationResultFixture(
	proposal: NonNullable<
		NonNullable<
			ForbinProductionWorkerResult["documentationEvidence"]
		>["proposal"]
	>,
	sessionId = "scribe-session",
	messageId = "scribe-message",
) {
	return {
		version: 1 as const,
		proposalDigest: digest(proposal),
		generationDigest: proposal.generation.generationDigest,
		sessionId,
		messageId,
		classification: "review-preserving" as const,
		outputs: proposal.requestedOutputs.map((output) => ({
			...output,
			resultDigest: digest(`controller-updated:${output.identity}`),
			outcome: "updated" as const,
		})),
		changedPaths: proposal.requestedOutputs.map((output) => output.path),
		verificationDigest: digest("controller documentation verification"),
	};
}

function fakeHost() {
	return {
		async refreshCompatibility(expectedDigest: string | null) {
			return expectedDigest === null || expectedDigest === ATTESTATION_DIGEST
				? {
						version: 2 as const,
						valid: true as const,
						value: { attestation: ATTESTATION, digest: ATTESTATION_DIGEST },
						issues: [] as [],
					}
				: {
						version: 2 as const,
						valid: false as const,
						value: null,
						issues: [
							{
								code: "host.compatibility-stale",
								message: "stale",
								disposition: "blocked" as const,
							},
						],
					};
		},
	} as unknown as OpencodeProductionWorkerHost;
}

function phaseAdapters(): NonNullable<
	ForbinProductionControllerOptions["phaseAdapters"]
> {
	return {
		"documentation.observe-generation": async (
			effect: ForbinProductionEffect,
			context: ForbinProductionEffectContext,
		) => {
			const evidence = effect.payload.documentationEvidence;
			if (!evidence || !effect.payload.documentationPhase)
				throw new Error("documentation evidence required");
			const result = context.state.documentation.resultEvidence;
			const verification = {
				version: 1 as const,
				phase: effect.payload.documentationPhase,
				valid: true,
				taskFingerprint: evidence.generation.taskFingerprint,
				dependencySnapshotDigest: evidence.generation.dependencySnapshotDigest,
				headCommit: evidence.generation.headCommit,
				repositoryObservationDigest:
					evidence.generation.repositoryObservationDigest,
				changedPaths: result
					? [
							...new Set([
								...evidence.generation.changedPaths,
								...result.changedPaths,
							]),
						].sort()
					: evidence.generation.changedPaths,
				changedPathDigests: evidence.generation.changedPathBaselines.map(
					(baseline) => ({
						...baseline,
					}),
				),
				outputDigests: [
					...new Map(
						[
							...evidence.generation.durableContextBaselines,
							...evidence.generation.outputBaselines,
						].map((output) => [`${output.identity}\0${output.path}`, output]),
					).values(),
				].map((output) => ({
					identity: output.identity,
					path: output.path,
					digest:
						result?.outputs.find((item) => item.identity === output.identity)
							?.resultDigest ?? output.baselineDigest,
				})),
				issues: [],
			};
			return {
				observation: observation(effect, "read-complete", {
					result: verification,
					resultCode: "documentation-verified",
					documentationVerification: verification,
				}),
			};
		},
		"host.check-compatibility": async (effect: ForbinProductionEffect) => ({
			observation: observation(effect, "compatible", { result: ATTESTATION }),
		}),
		"worker.create-session": async (effect: ForbinProductionEffect) => ({
			observation: observation(effect, "session-created", {
				sessionId: "child-session",
				writeBoundary: "crossed",
				writesObserved: true,
			}),
		}),
		"worker.dispatch": async (effect: ForbinProductionEffect) => ({
			observation: observation(effect, "dispatch-accepted", {
				writeBoundary: "crossed",
				writesObserved: true,
			}),
		}),
		"worker.reconcile": async (
			effect: ForbinProductionEffect,
			context: ForbinProductionEffectContext,
		) => {
			const result = workerResult(effect, context);
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		},
	};
}

function fresh(runId: string): ForbinProductionFreshControllerInput {
	return {
		kind: "fresh" as const,
		runId,
		requestedTaskIds: ["TASK-88.8"],
		modes: {
			reviewMode: "auto" as const,
			splitMode: "bounded" as const,
			repairMode: "bounded" as const,
		},
		parentSessionId: "parent-session",
		authorizationDigest: digest(`${runId}:authorization`),
		materialGenerationDigest: digest(`${runId}:generation`),
	};
}

describe("Forbin production foreground controller", () => {
	it("fails closed before creating a journal when repository ownership is held", async () => {
		const root = await repository();
		const owner = await acquireForbinProductionRepositoryOwnership(root);
		if (!owner.valid) throw new Error(JSON.stringify(owner));
		let hostCreated = false;
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: () => {
				hostCreated = true;
				return fakeHost();
			},
			buildCanonicalHandoff: () => ({ version: 1 }),
			readCommand: readCommand("To Do"),
		});

		try {
			const result = await controller.run(fresh("run-owned"));
			expect(result).toMatchObject({
				status: "blocked",
				issues: [{ code: "ownership.already-held" }],
			});
			expect(hostCreated).toBe(false);
			const journal = await inspectForbinProductionRun(root, "run-owned");
			expect(journal.valid).toBe(false);
		} finally {
			await owner.value.release();
		}
	});

	it("retains ownership until cancellation is durably paused at a clean boundary", async () => {
		const root = await repository();
		const abort = new AbortController();
		let competingOwnershipBlocked = false;
		const adapters = phaseAdapters();
		adapters["worker.create-session"] = async (effect) => {
			abort.abort();
			const competing = await acquireForbinProductionRepositoryOwnership(root);
			competingOwnershipBlocked = !competing.valid;
			if (competing.valid) await competing.value.release();
			return {
				observation: observation(effect, "session-created", {
					sessionId: "child-session",
					writeBoundary: "crossed",
					writesObserved: true,
				}),
			};
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => ({ version: 2 }),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
			signal: abort.signal,
		});
		const result = await controller.run(fresh("run-cancelled"));
		expect(result.status).toBe("owner-paused");
		expect(competingOwnershipBlocked).toBe(true);
		const inspected = await inspectForbinProductionRun(root, "run-cancelled");
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(
			inspected.value.replay.state.effects.some(
				(entry) => entry.effect.kind === "worker.dispatch",
			),
		).toBe(false);
		const reacquired = await acquireForbinProductionRepositoryOwnership(root);
		expect(reacquired.valid).toBe(true);
		if (reacquired.valid) await reacquired.value.release();
	});

	it("cancels an active worker through one abort and authoritative reconciliation", async () => {
		const root = await repository();
		const abort = new AbortController();
		let aborts = 0;
		const adapters = phaseAdapters();
		const baseReconcile = adapters["worker.reconcile"];
		adapters["worker.abort"] = async (effect) => {
			aborts += 1;
			return {
				observation: observation(effect, "indeterminate", {
					writeBoundary: "unknown",
					writesObserved: true,
				}),
			};
		};
		adapters["worker.reconcile"] = async (effect, context) => {
			const abortObserved = context.state.effects.some(
				(entry) => entry.effect.kind === "worker.abort",
			);
			if (abortObserved)
				return { observation: observation(effect, "worker-aborted") };
			if (!baseReconcile) throw new Error("base reconcile adapter required");
			return baseReconcile(effect, context);
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
			signal: abort.signal,
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "worker.dispatch") abort.abort();
				},
			},
		});
		const result = await controller.run(fresh("run-cancel-active"));
		expect(result.status).toBe("aborted");
		expect(aborts).toBe(1);
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(result.state.lastWorkerResult).toBeNull();
	});

	it("reconciles an active worker when abort compatibility preflight blocks", async () => {
		const root = await repository();
		const abort = new AbortController();
		let abortCalls = 0;
		const adapters = phaseAdapters();
		const baseReconcile = adapters["worker.reconcile"];
		adapters["worker.abort"] = async () => {
			abortCalls += 1;
			throw new Error("blocked abort must not call its adapter");
		};
		adapters["worker.reconcile"] = async (effect, context) => {
			if (
				context.state.effects.some(
					(entry) => entry.effect.kind === "worker.abort",
				)
			)
				return { observation: observation(effect, "worker-aborted") };
			if (!baseReconcile) throw new Error("base reconcile adapter required");
			return baseReconcile(effect, context);
		};
		const staleOnCancellation = {
			async refreshCompatibility() {
				return abort.signal.aborted
					? {
							version: 2 as const,
							valid: false as const,
							value: null,
							issues: [
								{
									code: "host.compatibility-stale",
									message: "stale",
									disposition: "blocked" as const,
								},
							],
						}
					: {
							version: 2 as const,
							valid: true as const,
							value: { attestation: ATTESTATION, digest: ATTESTATION_DIGEST },
							issues: [] as [],
						};
			},
		} as unknown as OpencodeProductionWorkerHost;
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: () => staleOnCancellation,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
			signal: abort.signal,
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "worker.dispatch") abort.abort();
				},
			},
		});
		const result = await controller.run(fresh("run-cancel-preflight-blocked"));
		expect(result.status).toBe("aborted");
		expect(abortCalls).toBe(0);
	});

	it("records an adapter exception after write intent as indeterminate", async () => {
		const root = await repository();
		const adapters = phaseAdapters();
		adapters["worker.create-session"] = async () => {
			throw new Error("unknown create outcome");
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => ({ version: 2 }),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
		});
		const result = await controller.run(fresh("run-write-throw"));
		expect(result.status).toBe("unresolved");
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(result.state.authorization).toMatchObject({
			status: "uncertain",
			writeBoundary: "unknown",
		});
	});

	it("blocks stale task, Git, and output baselines before Scribe can run", async () => {
		const root = await repository();
		let documentCalls = 0;
		const adapters = phaseAdapters();
		adapters["documentation.observe-generation"] = undefined;
		adapters["worker.review"] = async (effect) => {
			const result = directWorkerResult(effect, "passed", "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.document"] = async () => {
			documentCalls += 1;
			throw new Error("stale documentation must not reach Scribe");
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: readCommand("To Do"),
			readDocumentationOutput: async () => "changed documentation output",
			phaseAdapters: adapters,
		});
		const result = await controller.run(fresh("run-documentation-stale"));

		expect(result.status).toBe("blocked");
		expect(documentCalls).toBe(0);
		if (!result.state) throw new Error(JSON.stringify(result));
		const verification = result.state.effects.find(
			(entry) => entry.effect.kind === "documentation.observe-generation",
		)?.observation?.documentationVerification;
		expect(verification).toMatchObject({
			phase: "pre-dispatch",
			valid: false,
			issues: expect.arrayContaining([
				"task-stale",
				"head-commit-stale",
				"repository-observation-stale",
				"changed-paths-stale",
				"output-baseline-stale:doc-3",
			]),
		});
	});

	it.each([
		["omitted", "dependency-set-mismatch"],
		["extra", "dependency-set-mismatch"],
		["status-stale", "dependency-snapshot-stale"],
		["fingerprint-stale", "dependency-snapshot-stale"],
	] as const)(
		"blocks %s authoritative dependency evidence before Scribe",
		async (change, expectedIssue) => {
			const root = await repository();
			await seedDocumentationOutput(root);
			let documentCalls = 0;
			const tasks: Record<
				string,
				{ status: string; dependencies: string[]; description?: string }
			> = {
				"TASK-88.8": { status: "To Do", dependencies: ["TASK-99"] },
				"TASK-99": { status: "Done", dependencies: [] },
				"TASK-100": { status: "Done", dependencies: [] },
			};
			const adapters = phaseAdapters();
			adapters["documentation.observe-generation"] = undefined;
			adapters["worker.reconcile"] = async (effect, context) => {
				const result = workerResult(effect, context);
				result.documentationEvidence = await liveDocumentationEvidence(
					root,
					effect.taskId as string,
					result.controlDigest,
					tasks,
					[],
				);
				return {
					observation: observation(effect, "worker-completed", { result }),
					workerResult: result,
				};
			};
			adapters["worker.review"] = async (effect) => {
				if (change === "omitted") tasks["TASK-88.8"]?.dependencies.splice(0);
				if (change === "extra")
					tasks["TASK-88.8"]?.dependencies.push("TASK-100");
				if (change === "status-stale" && tasks["TASK-99"])
					tasks["TASK-99"].status = "In Progress";
				if (change === "fingerprint-stale")
					tasks["TASK-99"]?.dependencies.push("TASK-100");
				const result = directWorkerResult(effect, "passed", "not-reached");
				return {
					observation: observation(effect, "worker-completed", { result }),
					workerResult: result,
				};
			};
			adapters["worker.document"] = async () => {
				documentCalls += 1;
				throw new Error("stale dependency evidence must not reach Scribe");
			};
			const controller = new ForbinProductionController({
				repositoryRoot: root,
				createHost: fakeHost,
				buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
				readCommand: async (command, args, cwd) => {
					if (command === "backlog") {
						const taskId = args[2] as string;
						const task = tasks[taskId];
						if (!task) throw new Error(`missing task fixture ${taskId}`);
						return taskView(
							taskId,
							task.status,
							["owned.ts"],
							task.dependencies,
							task.description,
						);
					}
					const result = await execute(command, args, {
						cwd,
						encoding: "buffer",
					});
					return Buffer.isBuffer(result.stdout)
						? result.stdout.toString("utf8")
						: result.stdout;
				},
				phaseAdapters: adapters,
			});
			const result = await controller.run(fresh(`run-dependency-${change}`));

			expect(result.status).toBe("blocked");
			expect(documentCalls).toBe(0);
			if (!result.state) throw new Error(JSON.stringify(result));
			expect(
				result.state.effects.find(
					(entry) => entry.effect.kind === "documentation.observe-generation",
				)?.observation?.documentationVerification,
			).toMatchObject({
				phase: "pre-dispatch",
				valid: false,
				issues: expect.arrayContaining([expectedIssue]),
			});
		},
	);

	it("blocks post-Scribe byte drift with identical lossy UTF-8 decoding", async () => {
		const root = await repository();
		await seedDocumentationOutput(root);
		await writeFile(join(root, "unrelated.ts"), Uint8Array.of(0x80));
		const tasks = {
			"TASK-88.8": { status: "To Do", dependencies: [] as string[] },
		};
		const adapters = phaseAdapters();
		adapters["documentation.observe-generation"] = undefined;
		adapters["worker.reconcile"] = async (effect, context) => {
			const result = workerResult(effect, context);
			result.documentationEvidence = await liveDocumentationEvidence(
				root,
				effect.taskId as string,
				result.controlDigest,
				tasks,
				["unrelated.ts"],
			);
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.review"] = async (effect) => {
			const result = directWorkerResult(effect, "passed", "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.document"] = async (effect) => {
			await writeFile(join(root, "unrelated.ts"), Uint8Array.of(0x81));
			await writeFile(join(root, ".backlog", "docs", "doc-3.md"), "updated\n");
			const result = directWorkerResult(
				effect,
				"documentation-completed",
				"crossed",
			);
			const proposal = effect.payload.documentationEvidence?.proposal;
			if (!proposal || !result.documentationResultEvidence)
				throw new Error("documentation proposal required");
			result.documentationResultEvidence = {
				...result.documentationResultEvidence,
				outputs: proposal.requestedOutputs.map((output) => ({
					...output,
					resultDigest: digest("updated\n"),
					outcome: "updated" as const,
				})),
				changedPaths: [".backlog/docs/doc-3.md"],
			};
			return {
				observation: observation(effect, "worker-completed", {
					result,
					writeBoundary: "crossed",
					writesObserved: true,
				}),
				workerResult: result,
			};
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: async (command, args, cwd) => {
				if (command === "backlog") {
					const taskId = args[2] as string;
					const task = tasks[taskId as keyof typeof tasks];
					if (!task) throw new Error(`missing task fixture ${taskId}`);
					return taskView(taskId, task.status, ["owned.ts"], task.dependencies);
				}
				const result = await execute(command, args, {
					cwd,
					encoding: "buffer",
				});
				return Buffer.isBuffer(result.stdout)
					? result.stdout.toString("utf8")
					: result.stdout;
			},
			phaseAdapters: adapters,
		});
		const result = await controller.run(fresh("run-post-scribe-content-drift"));

		expect(result.status).toBe("blocked");
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(
			result.state.effects.some(
				(entry) =>
					entry.effect.kind === "worker.dispatch" &&
					entry.effect.purpose === "finalize-task",
			),
		).toBe(false);
		const postVerification = result.state.effects
			.filter(
				(entry) => entry.effect.kind === "documentation.observe-generation",
			)
			.at(-1)?.observation?.documentationVerification;
		expect(postVerification).toMatchObject({
			phase: "post-result",
			valid: false,
			issues: expect.arrayContaining([
				"unauthorized-path-changed:unrelated.ts",
			]),
		});
		expect(result.state.review.invalidatedRequestDigests).toHaveLength(1);
	});

	it("refreshes documentation evidence on resume before Scribe dispatch", async () => {
		const root = await repository();
		await seedDocumentationOutput(root);
		const tasks = {
			"TASK-88.8": { status: "To Do", dependencies: [] as string[] },
			"TASK-88.7": { status: "Done", dependencies: [] as string[] },
		};
		let documentCalls = 0;
		const adapters = phaseAdapters();
		adapters["documentation.observe-generation"] = undefined;
		adapters["worker.reconcile"] = async (effect, context) => {
			const result = workerResult(effect, context);
			result.documentationEvidence = await liveDocumentationEvidence(
				root,
				effect.taskId as string,
				result.controlDigest,
				tasks,
				[],
			);
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.review"] = async (effect) => {
			const result = directWorkerResult(effect, "passed", "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.document"] = async () => {
			documentCalls += 1;
			throw new Error("stale documentation evidence must block before Scribe");
		};
		const options = (): ForbinProductionControllerOptions => ({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: async (command, args, cwd) => {
				if (command === "backlog") {
					const taskId = args[2] as keyof typeof tasks;
					const task = tasks[taskId];
					if (!task) throw new Error(`missing task fixture ${taskId}`);
					return taskView(taskId, task.status, [], task.dependencies);
				}
				const commandResult = await execute(command, args, {
					cwd,
					encoding: "buffer",
				});
				return Buffer.isBuffer(commandResult.stdout)
					? commandResult.stdout.toString("utf8")
					: commandResult.stdout;
			},
			phaseAdapters: adapters,
		});
		const first = new ForbinProductionController({
			...options(),
			hooks: {
				afterObservation: async (value) => {
					if (
						value.kind === "documentation.observe-generation" &&
						value.documentationVerification?.phase === "pre-dispatch"
					) {
						throw new Error("simulated pre-dispatch verification interruption");
					}
				},
			},
		});
		await expect(first.run(fresh("run-documentation-resume"))).rejects.toThrow(
			"simulated pre-dispatch verification interruption",
		);
		tasks["TASK-88.8"].dependencies = ["TASK-88.7"];

		const resumed = await new ForbinProductionController(options()).run({
			kind: "named-resume",
			runId: "run-documentation-resume",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("documentation-resume-authorization"),
			materialGenerationDigest: digest("documentation-resume-generation"),
		});
		expect(resumed.status).toBe("blocked");
		expect(documentCalls).toBe(0);
		if (!resumed.state) throw new Error(JSON.stringify(resumed));
		expect(
			resumed.state.effects
				.filter(
					(entry) => entry.effect.kind === "documentation.observe-generation",
				)
				.at(-1)?.observation?.documentationVerification,
		).toMatchObject({
			phase: "pre-dispatch",
			valid: false,
			issues: expect.arrayContaining(["task-stale"]),
		});
	});

	it("fails closed on dirty relevant worktree evidence before host or worker effects", async () => {
		const root = await repository();
		await writeFile(
			join(root, "owned.ts"),
			"export const dirty = true;\n",
			"utf8",
		);
		let hostCreated = false;
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: () => {
				hostCreated = true;
				return fakeHost();
			},
			buildCanonicalHandoff: () => ({ version: 1 }),
			readCommand: readCommand("To Do"),
		});

		const result = await controller.run(fresh("run-dirty"));
		expect(result.status).toBe("owner-paused");
		expect(hostCreated).toBe(false);
		const inspected = await inspectForbinProductionRun(root, "run-dirty");
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(
			inspected.value.replay.state.effects.map((entry) => entry.effect.kind),
		).toEqual([
			"backlog.compile-current",
			"git.observe-worktree",
			"history.check-overlap",
			"helper.evaluate-recovery",
		]);
		expect(
			inspected.value.replay.state.effects.find(
				(entry) => entry.effect.kind === "history.check-overlap",
			)?.observation,
		).toMatchObject({
			outcome: "read-complete",
			resultCode: "history-overlap",
		});
	});

	it("permits proven unrelated dirty work while retaining serial worker execution", async () => {
		const root = await repository();
		await writeFile(join(root, "unrelated.txt"), "user change\n", "utf8");
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
				role: effect.role,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
		});
		const result = await controller.run(fresh("run-unrelated-dirty"));
		expect(result.status).toBe("blocked");
		const inspected = await inspectForbinProductionRun(
			root,
			"run-unrelated-dirty",
		);
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(
			inspected.value.replay.state.effects.filter(
				(entry) => entry.effect.kind === "worker.dispatch",
			),
		).toHaveLength(1);
	});

	it("fails closed when fresh write preflight no longer finds the selected task ready", async () => {
		const root = await repository();
		let status = "To Do";
		let hostChecks = 0;
		const adapters = phaseAdapters();
		adapters["host.check-compatibility"] = async (effect) => {
			status = "Done";
			hostChecks += 1;
			return {
				observation: observation(effect, "compatible", { result: ATTESTATION }),
			};
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => ({ version: 2 }),
			readCommand: readCommand(() => status),
			phaseAdapters: adapters,
		});
		const result = await controller.run(fresh("run-stale-task"));
		expect(result.status).toBe("blocked");
		expect(hostChecks).toBe(1);
		const inspected = await inspectForbinProductionRun(root, "run-stale-task");
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(
			inspected.value.replay.state.effects.some(
				(entry) => entry.effect.kind === "worker.dispatch",
			),
		).toBe(false);
		expect(
			inspected.value.replay.state.effects.find(
				(entry) => entry.effect.kind === "worker.create-session",
			)?.observation?.outcome,
		).toBe("blocked");
	});

	it("blocks a prior mutation whose exact task evidence has no path footprint", async () => {
		const root = await repository();
		const taskReader = async (command: string, args: string[], cwd: string) => {
			if (command === "backlog") {
				const taskId = args[2] as string;
				return taskView(
					taskId,
					"To Do",
					taskId === "TASK-77" ? [] : ["owned.ts"],
				);
			}
			const result = await execute(command, args, { cwd, encoding: "buffer" });
			return Buffer.isBuffer(result.stdout)
				? result.stdout.toString("utf8")
				: result.stdout;
		};
		const prior = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: taskReader,
			phaseAdapters: phaseAdapters(),
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "worker.dispatch")
						throw new Error("leave prior dispatch unresolved");
				},
			},
		});
		const priorInput = fresh("run-prior-overlap");
		priorInput.requestedTaskIds = ["TASK-77"];
		await expect(prior.run(priorInput)).rejects.toThrow(
			"leave prior dispatch unresolved",
		);

		let hostChecks = 0;
		const adapters = phaseAdapters();
		adapters["host.check-compatibility"] = async (effect) => {
			hostChecks += 1;
			return {
				observation: observation(effect, "compatible", { result: ATTESTATION }),
			};
		};
		const current = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => ({ version: 2 }),
			readCommand: taskReader,
			phaseAdapters: adapters,
		});
		const currentInput = fresh("run-current-overlap");
		currentInput.requestedTaskIds = ["TASK-78"];
		const result = await current.run(currentInput);
		expect(result.status).toBe("owner-paused");
		expect(hostChecks).toBe(0);
	});

	it("allows only an exact persisted superseding successor to exclude a predecessor footprint", async () => {
		const root = await repository();
		const taskReader = async (command: string, args: string[], cwd: string) => {
			if (command === "backlog") {
				const taskId = args[2] as string;
				return taskView(
					taskId,
					"To Do",
					taskId === "TASK-77" ? [] : ["owned.ts"],
				);
			}
			const result = await execute(command, args, { cwd, encoding: "buffer" });
			return Buffer.isBuffer(result.stdout)
				? result.stdout.toString("utf8")
				: result.stdout;
		};
		const prior = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => ({ version: 2 }),
			readCommand: taskReader,
			phaseAdapters: phaseAdapters(),
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "worker.dispatch") throw new Error("stop prior");
				},
			},
		});
		const priorInput = fresh("run-superseded-predecessor");
		priorInput.requestedTaskIds = ["TASK-77"];
		await expect(prior.run(priorInput)).rejects.toThrow("stop prior");
		const priorInspection = await inspectForbinProductionRun(
			root,
			"run-superseded-predecessor",
		);
		if (!priorInspection.valid)
			throw new Error(JSON.stringify(priorInspection));
		const relationship = {
			runId: "run-superseded-predecessor",
			journalDigest: priorInspection.value.receipt.journalDigest,
			relation: "supersedes" as const,
		};

		const staleInput = fresh("run-stale-successor");
		staleInput.requestedTaskIds = ["TASK-78"];
		staleInput.runRelationships = [
			{ ...relationship, journalDigest: "0".repeat(64) },
		];
		const stale = await new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => ({ version: 2 }),
			readCommand: taskReader,
		}).run(staleInput);
		expect(stale).toMatchObject({
			status: "blocked",
			issues: [{ code: "controller.run-relationship-stale" }],
		});
		expect(
			await inspectForbinProductionRun(root, "run-stale-successor"),
		).toMatchObject({ valid: false });

		let historyResult: string | null = null;
		const successor = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => ({ version: 2 }),
			readCommand: taskReader,
			phaseAdapters: phaseAdapters(),
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "history.check-overlap") {
						historyResult = value.resultCode;
						throw new Error("successor history observed");
					}
				},
			},
		});
		const successorInput = fresh("run-exact-successor");
		successorInput.requestedTaskIds = ["TASK-78"];
		successorInput.runRelationships = [relationship];
		await expect(successor.run(successorInput)).rejects.toThrow(
			"successor history observed",
		);
		expect(historyResult).toBe("history-clear");
		const successorInspection = await inspectForbinProductionRun(
			root,
			"run-exact-successor",
		);
		if (!successorInspection.valid)
			throw new Error(JSON.stringify(successorInspection));
		expect(successorInspection.value.events[0]).toMatchObject({
			payload: { runRelationships: [relationship] },
		});
	});

	it("creates and terminates a fresh empty run under live repository ownership", async () => {
		const root = await repository();
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: () => {
				throw new Error("host must not be used");
			},
			buildCanonicalHandoff: () => ({ version: 1 }),
			readCommand: readCommand("Done"),
		});
		const result = await controller.run(fresh("run-empty"));
		expect(result).toMatchObject({ status: "done", runId: "run-empty" });
		const inspected = await inspectForbinProductionRun(root, "run-empty");
		expect(
			inspected.valid && inspected.value.events.map((event) => event.type),
		).toEqual([
			"run.started",
			"effect.intent-recorded",
			"effect.observed",
			"run.terminated",
		]);
		const reacquired = await acquireForbinProductionRepositoryOwnership(root);
		expect(reacquired.valid).toBe(true);
		if (reacquired.valid) await reacquired.value.release();
	});

	it("records an owner pause and continues only through an explicitly named resume", async () => {
		const root = await repository();
		let paused = false;
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: () => {
				throw new Error("host must not be used");
			},
			buildCanonicalHandoff: () => ({ version: 1 }),
			readCommand: readCommand("Done"),
			nextOwnerDecision: async (state) => {
				if (paused) return null;
				paused = true;
				return {
					version: 2,
					decisionId: "pause-decision",
					subject: "pause-run",
					decision: "pause",
					authorizationDigest: digest("pause-authorization"),
					materialGenerationDigest: state.externalDigests.materialGeneration,
					targetEffectId: null,
				};
			},
		});
		const first = await controller.run(fresh("run-owner-pause"));
		expect(first.status).toBe("owner-paused");

		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: () => {
				throw new Error("host must not be used");
			},
			buildCanonicalHandoff: () => ({ version: 1 }),
			readCommand: readCommand("Done"),
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-owner-pause",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("owner-pause-resume-authorization"),
			materialGenerationDigest: digest("owner-pause-resume-generation"),
		});
		expect(result.status, JSON.stringify(result)).toBe("done");
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(result.state.generation).toBe(2);
	});

	it("continues from a clean observed read boundary without replaying it", async () => {
		const root = await repository();
		const first = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "backlog.compile-current")
						throw new Error("simulated clean read interruption");
				},
			},
		});
		await expect(first.run(fresh("run-clean-read"))).rejects.toThrow(
			"simulated clean read interruption",
		);
		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-clean-read",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("clean-read-resume-authorization"),
			materialGenerationDigest: digest("clean-read-resume-generation"),
		});
		expect(result.status).toBe("blocked");
		const inspected = await inspectForbinProductionRun(root, "run-clean-read");
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(
			inspected.value.replay.state.effects.filter(
				(entry) => entry.effect.kind === "backlog.compile-current",
			),
		).toHaveLength(1);
	});

	it("refreshes review worktree evidence after a clean review-boundary restart", async () => {
		const root = await repository();
		const first = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
			hooks: {
				afterObservation: async (value) => {
					if (
						value.kind === "git.observe-worktree" &&
						value.purpose === "review-task"
					) {
						throw new Error("simulated review-boundary interruption");
					}
				},
			},
		});
		await expect(first.run(fresh("run-review-restart"))).rejects.toThrow(
			"simulated review-boundary interruption",
		);

		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-review-restart",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("review-restart-authorization"),
			materialGenerationDigest: digest("review-restart-generation"),
		});
		expect(result.status).toBe("blocked");
		const inspected = await inspectForbinProductionRun(
			root,
			"run-review-restart",
		);
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		const observations = inspected.value.replay.state.effects.filter(
			(entry) =>
				entry.effect.kind === "git.observe-worktree" &&
				entry.effect.purpose === "review-task",
		);
		expect(observations.map((entry) => entry.effect.generation)).toEqual([
			1, 2,
		]);
		const review = inspected.value.replay.state.effects.find(
			(entry) => entry.effect.kind === "worker.review",
		);
		expect(review?.effect.payload.reviewRequest).toMatchObject({
			generation: 2,
			repositoryObservationDigest: observations[1]?.observation?.resultDigest,
		});
	});

	it("continues after acknowledged session creation without creating another child", async () => {
		const root = await repository();
		let creates = 0;
		const adapters = phaseAdapters();
		adapters["worker.create-session"] = async (effect) => {
			creates += 1;
			return {
				observation: observation(effect, "session-created", {
					sessionId: "child-session",
					writeBoundary: "crossed",
					writesObserved: true,
				}),
			};
		};
		const first = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "worker.create-session")
						throw new Error("simulated post-create interruption");
				},
			},
		});
		await expect(first.run(fresh("run-session-created"))).rejects.toThrow(
			"simulated post-create interruption",
		);
		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: {
				...phaseAdapters(),
				"worker.create-session": async () => {
					throw new Error("resume must not create a second child");
				},
			},
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-session-created",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("session-resume-authorization"),
			materialGenerationDigest: digest("session-resume-generation"),
		});
		expect(result.status).toBe("blocked");
		expect(creates).toBe(1);
	});

	it("resumes after a recovery disposition by appending termination only", async () => {
		const root = await repository();
		const first = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
			hooks: {
				afterRecoveryDisposition: async () => {
					throw new Error("simulated pre-termination interruption");
				},
			},
		});
		await expect(first.run(fresh("run-pending-termination"))).rejects.toThrow(
			"simulated pre-termination interruption",
		);
		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => {
				throw new Error("termination resume must not dispatch");
			},
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-pending-termination",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("termination-resume-authorization"),
			materialGenerationDigest: digest("termination-resume-generation"),
		});
		expect(result.status).toBe("blocked");
		const inspected = await inspectForbinProductionRun(
			root,
			"run-pending-termination",
		);
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(
			inspected.value.events.filter(
				(event) => event.type === "recovery.disposition-recorded",
			),
		).toHaveLength(1);
	});

	it("runs one serial worker and stops explicitly at an unavailable review boundary", async () => {
		const root = await repository();
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
				role: effect.role,
				purpose: effect.purpose,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
		});
		const result = await controller.run(fresh("run-worker"));
		expect(result.status).toBe("blocked");
		const inspected = await inspectForbinProductionRun(root, "run-worker");
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		const effects = inspected.value.replay.state.effects.map(
			(entry) => entry.effect.kind,
		);
		expect(effects).toEqual([
			"backlog.compile-current",
			"git.observe-worktree",
			"history.check-overlap",
			"host.check-compatibility",
			"worker.create-session",
			"worker.dispatch",
			"worker.reconcile",
			"git.observe-worktree",
			"worker.review",
			"helper.evaluate-recovery",
		]);
		expect(inspected.value.replay.state.terminal).toMatchObject({
			outcome: "blocked",
			reconciled: true,
		});
	});

	it("records authoritative worker cancellation as a reconciled aborted outcome", async () => {
		const root = await repository();
		const adapters = phaseAdapters();
		adapters["worker.reconcile"] = async (effect) => ({
			observation: observation(effect, "worker-aborted"),
		});
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
				role: effect.role,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
		});
		const result = await controller.run(fresh("run-worker-aborted"));
		expect(result.status).toBe("aborted");
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(result.state.terminal).toMatchObject({
			outcome: "aborted",
			reconciled: true,
		});
	});

	it("leaves cleanup unresolved when post-removal reread evidence is absent", async () => {
		const root = await repository();
		const adapters = phaseAdapters();
		adapters["worker.review"] = async (effect) => {
			const result = directWorkerResult(effect, "must-fix", "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.reconcile"] = async (effect, context) => {
			const binding = effect.payload.workerDispatchBinding;
			const origin = context.state.effects.find(
				(entry) => entry.effect.effectId === binding?.effectId,
			)?.effect;
			if (!origin) throw new Error("dispatch origin required");
			const reviewRequest = context.state.review.requests.at(-1);
			const result =
				origin.purpose === "remediate-task"
					? directWorkerResult(origin, "review-ready", "crossed", {
							receiptDigest: origin.payload.receiptDigest as string,
							reviewRequest: reviewRequest as NonNullable<typeof reviewRequest>,
							classification: "meaning-preserving",
						})
					: workerResult(effect, context);
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["bundle.cleanup"] = async (effect, context) => {
			const pending = context.state.pendingCleanup.find(
				(item) => item.receiptDigest === effect.payload.receiptDigest,
			);
			if (!pending?.receipt) throw new Error("cleanup receipt required");
			const cleanup = await cleanupForbinRemediationBundleReceiptInput(
				JSON.stringify(pending.receipt),
			);
			if (!cleanup.valid) throw new Error(JSON.stringify(cleanup));
			return {
				observation: {
					...observation(effect, "cleanup-removed", {
						receiptDigest: effect.payload.receiptDigest,
						writeBoundary: "crossed",
						writesObserved: true,
					}),
					resultCode: "cleanup-removed" as const,
				},
			};
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
		});
		const result = await controller.run(fresh("run-cleanup-reread-missing"));
		expect(result.status).toBe("unresolved");
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(result.state.acknowledgementIds).toEqual([]);
		expect(
			result.state.effects.find(
				(entry) => entry.effect.kind === "bundle.cleanup",
			)?.observation,
		).toMatchObject({ outcome: "indeterminate", writeBoundary: "unknown" });
	});

	it("recovers one intent-bound remediation bundle after preparation acknowledgement loss", async () => {
		const root = await repository();
		const bundleStoreRoot = join(root, ".gb", "forbin", "test-bundles");
		let reviewCalls = 0;
		const adapters = phaseAdapters();
		adapters["worker.review"] = async (effect) => {
			reviewCalls += 1;
			const status = reviewCalls === 1 ? "must-fix" : "blocked";
			const result = directWorkerResult(effect, status, "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.reconcile"] = async (effect, context) => {
			const binding = effect.payload.workerDispatchBinding;
			const origin = context.state.effects.find(
				(entry) => entry.effect.effectId === binding?.effectId,
			)?.effect;
			if (!origin) throw new Error("dispatch origin required");
			const reviewRequest = context.state.review.requests.at(-1);
			const result =
				origin.purpose === "remediate-task"
					? directWorkerResult(origin, "review-ready", "crossed", {
							receiptDigest: origin.payload.receiptDigest as string,
							reviewRequest: reviewRequest as NonNullable<typeof reviewRequest>,
							classification: "meaning-preserving",
						})
					: workerResult(effect, context);
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};

		const first = new ForbinProductionController({
			repositoryRoot: root,
			bundleStoreRoot,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
			hooks: {
				afterEffect: async (execution) => {
					if (execution.observation.kind === "bundle.prepare-remediation") {
						throw new Error("simulated remediation preparation interruption");
					}
				},
			},
		});
		await expect(
			first.run(fresh("run-remediation-prepare-resume")),
		).rejects.toThrow("simulated remediation preparation interruption");
		expect(await readdir(bundleStoreRoot)).toHaveLength(1);
		const interrupted = await inspectForbinProductionRun(
			root,
			"run-remediation-prepare-resume",
		);
		if (!interrupted.valid) throw new Error(JSON.stringify(interrupted));
		const retainedPreparation = interrupted.value.replay.state.effects.find(
			(entry) => entry.effect.kind === "bundle.prepare-remediation",
		)?.effect;
		expect(retainedPreparation?.payload).toMatchObject({
			remediationInput: {
				task: { acceptanceCriteria: ["1"] },
				findings: [{ mapping: { criterion: "1" } }],
			},
			remediationCustody: { acceptanceCriteria: ["1"] },
		});

		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			bundleStoreRoot,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-remediation-prepare-resume",
			parentSessionId: "resumed-parent",
			authorizationDigest: digest("remediation-resume-authorization"),
			materialGenerationDigest: digest("remediation-resume-generation"),
		});
		expect(result.status).toBe("blocked");
		if (!result.state) throw new Error(JSON.stringify(result));
		const preparations = result.state.effects.filter(
			(entry) => entry.effect.kind === "bundle.prepare-remediation",
		);
		expect(preparations).toHaveLength(2);
		expect(preparations[0]?.status).toBe("resolved-by-evidence");
		expect(result.state.pendingCleanup).toEqual([]);
		expect(await readdir(bundleStoreRoot)).toEqual([]);
	});

	it("invalidates changed remediation, cleans it, and requires a fresh passing re-review", async () => {
		const root = await repository();
		const bundleStoreRoot = join(root, ".gb", "forbin", "re-review-bundles");
		const taskStatus = "To Do";
		let reviewCalls = 0;
		let remediationWrites = 0;
		const adapters = phaseAdapters();
		adapters["worker.review"] = async (effect) => {
			reviewCalls += 1;
			const result = directWorkerResult(
				effect,
				reviewCalls === 1 ? "must-fix" : "passed",
				"not-reached",
			);
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.reconcile"] = async (effect, context) => {
			const binding = effect.payload.workerDispatchBinding;
			const origin = context.state.effects.find(
				(entry) => entry.effect.effectId === binding?.effectId,
			)?.effect;
			if (!origin) throw new Error("dispatch origin required");
			if (origin.purpose !== "remediate-task") {
				const result = workerResult(effect, context);
				return {
					observation: observation(effect, "worker-completed", { result }),
					workerResult: result,
				};
			}
			remediationWrites += 1;
			await writeFile(
				join(root, "owned.ts"),
				"export const remediated = true;\n",
				"utf8",
			);
			const reviewRequest = context.state.review.requests.at(-1);
			if (!reviewRequest || !origin.payload.receiptDigest)
				throw new Error("remediation custody required");
			const result = directWorkerResult(origin, "review-ready", "crossed", {
				receiptDigest: origin.payload.receiptDigest,
				reviewRequest,
			});
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.document"] = async (effect) => {
			const result = directWorkerResult(
				effect,
				"documentation-completed",
				"crossed",
			);
			return {
				observation: observation(effect, "worker-completed", {
					result,
					writeBoundary: "crossed",
					writesObserved: true,
				}),
				workerResult: result,
			};
		};

		const controller = new ForbinProductionController({
			repositoryRoot: root,
			bundleStoreRoot,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
				purpose: effect.purpose,
			}),
			readCommand: readCommand(() => taskStatus),
			phaseAdapters: adapters,
		});
		const result = await controller.run(fresh("run-remediation-re-review"));
		expect(result.status).toBe("blocked");
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(reviewCalls).toBe(2);
		expect(remediationWrites).toBe(1);
		expect(result.state.pendingCleanup).toEqual([]);
		expect(await readdir(bundleStoreRoot)).toEqual([]);
		expect(result.state.review.requests).toHaveLength(2);
		expect(result.state.review.reviewerIdentities[1]).not.toBe(
			result.state.review.reviewerIdentities[0],
		);
		const firstRequestDigest = digest(result.state.review.requests[0]);
		expect(result.state.review.invalidatedRequestDigests).toEqual([
			firstRequestDigest,
		]);
		expect(result.state.remediation).toMatchObject({
			attempts: 1,
			authorization: null,
			outcomes: [
				{
					classification: "meaning-changing",
					invalidatedReviewRequestDigests: [firstRequestDigest],
					cleanupAcknowledgementId: expect.any(String),
					postRemediationRepositoryDigest:
						result.state.review.requests[1]?.repositoryObservationDigest,
				},
			],
		});
		const orderedKinds = result.state.effects.map((entry) => entry.effect.kind);
		const cleanupIndex = orderedKinds.indexOf("bundle.cleanup");
		const reviews = result.state.effects
			.map((entry, index) => ({ entry, index }))
			.filter(({ entry }) => entry.effect.kind === "worker.review");
		expect(cleanupIndex).toBeGreaterThan(reviews[0]?.index ?? -1);
		expect(cleanupIndex).toBeLessThan(reviews[1]?.index ?? -1);
		const terminalReasonEffect = result.state.effects.find(
			(entry) =>
				entry.observation?.resultDigest ===
				result.state?.terminal?.reasonDigest,
		);
		expect(terminalReasonEffect).toMatchObject({
			effect: { kind: "worker.document" },
			observation: { outcome: "blocked" },
		});
	});

	it("blocks same-receipt remediation redispatch when fresh repository evidence changed", async () => {
		const root = await repository();
		const bundleStoreRoot = join(root, ".gb", "forbin", "retry-bundles");
		let remediationDispatches = 0;
		const adapters = phaseAdapters();
		adapters["worker.review"] = async (effect) => {
			const result = directWorkerResult(effect, "must-fix", "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.reconcile"] = async (effect, context) => {
			const binding = effect.payload.workerDispatchBinding;
			const origin = context.state.effects.find(
				(entry) => entry.effect.effectId === binding?.effectId,
			)?.effect;
			if (!origin) throw new Error("dispatch origin required");
			if (origin.purpose !== "remediate-task") {
				const result = workerResult(effect, context);
				return {
					observation: observation(effect, "worker-completed", { result }),
					workerResult: result,
				};
			}
			remediationDispatches += 1;
			const unchangedDigest = digest({ receipt: origin.payload.receiptDigest });
			const result: ForbinProductionWorkerResult = {
				...directWorkerResult(
					origin,
					"handoff-assembly-no-write",
					"not-reached",
				),
				receiptDigest: origin.payload.receiptDigest,
				recoveryEvidence: {
					inputDigest: origin.payload.inputDigest,
					baselineStateDigest: unchangedDigest,
					currentStateDigest: unchangedDigest,
					authorizationDigest: context.state.authorization.digest,
					writeBoundary: "not-reached",
					writesObserved: false,
					authorizationConsumed: false,
				},
			};
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			bundleStoreRoot,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
			hooks: {
				afterRecoveryDisposition: async (recovery) => {
					if (
						recovery.transition === "remediation.same-receipt-no-write-retry"
					) {
						await writeFile(
							join(root, "owned.ts"),
							"export const changed = true;\n",
						);
					}
				},
			},
		});
		const result = await controller.run(fresh("run-remediation-stale-retry"));
		if (result.status !== "blocked") throw new Error(JSON.stringify(result));
		expect(result.status).toBe("blocked");
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(remediationDispatches).toBe(1);
		expect(result.state.pendingCleanup).toEqual([]);
		expect(await readdir(bundleStoreRoot)).toEqual([]);
		expect(
			result.state.effects.filter(
				(entry) =>
					entry.effect.kind === "worker.dispatch" &&
					entry.effect.purpose === "remediate-task",
			),
		).toHaveLength(1);
	});

	it("refreshes eligibility and deterministically selects newly ready roots one at a time", async () => {
		const root = await repository();
		const statuses: Record<string, string> = {
			"TASK-88.8": "To Do",
			"TASK-89": "To Do",
		};
		const selected: string[] = [];
		const adapters = phaseAdapters();
		adapters["worker.review"] = async (effect) => {
			const result = directWorkerResult(effect, "passed", "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.document"] = async (effect) => {
			const result = directWorkerResult(
				effect,
				"documentation-completed",
				"crossed",
			);
			return {
				observation: observation(effect, "worker-completed", {
					result,
					writeBoundary: "crossed",
					writesObserved: true,
				}),
				workerResult: result,
			};
		};
		const reconcile = adapters["worker.reconcile"];
		adapters["worker.reconcile"] = async (effect, context) => {
			const origin = context.state.effects.find(
				(entry) =>
					entry.effect.effectId ===
					effect.payload.workerDispatchBinding?.effectId,
			)?.effect;
			if (origin?.purpose !== "finalize-task") {
				if (!reconcile) throw new Error("reconcile adapter required");
				return reconcile(effect, context);
			}
			statuses[origin.taskId as string] = "Done";
			const authority = origin.payload.finalizationEvidence;
			if (!authority) throw new Error("finalization authority required");
			const result = directWorkerResult(origin, "done", "crossed");
			result.finalizationResultEvidence = {
				version: 1,
				finalizationIdentity: authority.finalizationIdentity,
				envelopeDigest: authority.envelopeDigest,
				checkedCriteria: authority.task.criteria.map((item) => item.index),
				finalSummaryDigest: digest("finalized"),
				taskId: authority.taskId,
				status: "Done",
				ownedResourceIds: [],
				cleanupAbsenceDigest: digest({
					version: 1,
					finalizationIdentity: authority.finalizationIdentity,
					ownedResourceIds: [],
					status: "absent",
				}),
			};
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => {
				selected.push(effect.taskId as string);
				return { version: 2, taskId: effect.taskId, role: effect.role };
			},
			readCommand: async (command, args, cwd) => {
				if (command === "backlog") {
					const taskId = args[2] as string;
					return taskView(taskId, statuses[taskId] as string);
				}
				const result = await execute(command, args, {
					cwd,
					encoding: "buffer",
				});
				return Buffer.isBuffer(result.stdout)
					? result.stdout.toString("utf8")
					: result.stdout;
			},
			phaseAdapters: adapters,
		});
		const input = fresh("run-ready-refresh");
		input.requestedTaskIds = ["TASK-88.8", "TASK-89"];
		const result = await controller.run(input);
		expect(result.status, JSON.stringify(result)).toBe("done");
		expect(selected).toEqual(["TASK-88.8", "TASK-89"]);
		const inspected = await inspectForbinProductionRun(
			root,
			"run-ready-refresh",
		);
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(
			inspected.value.replay.state.effects.filter(
				(entry) => entry.effect.kind === "worker.dispatch",
			),
		).toHaveLength(4);
	});

	it.each(["task", "git"] as const)(
		"refuses %s drift in the authoritative pre-finalization reread",
		async (drift) => {
			const root = await repository();
			let taskStatus = "To Do";
			const adapters = phaseAdapters();
			adapters["worker.review"] = async (effect) => {
				const result = directWorkerResult(effect, "passed", "not-reached");
				return {
					observation: observation(effect, "worker-completed", { result }),
					workerResult: result,
				};
			};
			adapters["worker.document"] = async (effect) => {
				const result = directWorkerResult(
					effect,
					"documentation-completed",
					"crossed",
				);
				return {
					observation: observation(effect, "worker-completed", {
						result,
						writeBoundary: "crossed",
						writesObserved: true,
					}),
					workerResult: result,
				};
			};
			const controller = new ForbinProductionController({
				repositoryRoot: root,
				createHost: fakeHost,
				buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
				readCommand: readCommand(() => taskStatus),
				phaseAdapters: adapters,
				hooks: {
					afterIntent: async (effect) => {
						if (
							effect.kind !== "finalization.observe-authority" ||
							effect.payload.finalizationPhase !== "pre-dispatch"
						) {
							return;
						}
						if (drift === "task") taskStatus = "Blocked";
						else
							await writeFile(
								join(root, "owned.ts"),
								"export const stale = true;\n",
							);
					},
				},
			});
			const result = await controller.run(
				fresh(`run-finalization-${drift}-stale`),
			);
			expect(result.status).toBe("blocked");
			if (!result.state) throw new Error(JSON.stringify(result));
			expect(result.state.finalization.status).toBe("blocked");
			expect(result.state.expectedRecovery).toBeNull();
			expect(
				result.state.effects.filter(
					(entry) =>
						entry.effect.kind === "worker.dispatch" &&
						entry.effect.purpose === "finalize-task",
				),
			).toHaveLength(0);
			const verification = result.state.effects.find(
				(entry) => entry.effect.kind === "finalization.observe-authority",
			)?.observation?.finalizationVerification;
			expect(verification).toMatchObject({
				phase: "pre-dispatch",
				valid: false,
				issues: expect.arrayContaining([
					drift === "task" ? "task-state-stale" : "changed-paths-stale",
				]),
			});
		},
	);

	it("leaves the task unfinished when the finalizer reports a Backlog write failure", async () => {
		const root = await repository();
		const adapters = phaseAdapters();
		adapters["worker.review"] = async (effect) => {
			const result = directWorkerResult(effect, "passed", "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["worker.document"] = async (effect) => {
			const result = directWorkerResult(
				effect,
				"documentation-completed",
				"crossed",
			);
			return {
				observation: observation(effect, "worker-completed", {
					result,
					writeBoundary: "crossed",
					writesObserved: true,
				}),
				workerResult: result,
			};
		};
		const reconcile = adapters["worker.reconcile"];
		adapters["worker.reconcile"] = async (effect, context) => {
			const origin = context.state.effects.find(
				(entry) =>
					entry.effect.effectId ===
					effect.payload.workerDispatchBinding?.effectId,
			)?.effect;
			if (origin?.purpose !== "finalize-task") {
				if (!reconcile) throw new Error("reconcile adapter required");
				return reconcile(effect, context);
			}
			const result = directWorkerResult(origin, "failed", "crossed");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
		});
		const result = await controller.run(
			fresh("run-finalization-write-failure"),
		);
		expect(result.status).toBe("failed");
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(result.state.finalization.status).toBe("dispatched");
		expect(
			result.state.effects.filter(
				(entry) =>
					entry.effect.kind === "worker.dispatch" &&
					entry.effect.purpose === "finalize-task",
			),
		).toHaveLength(1);
		expect(
			result.state.effects.some(
				(entry) =>
					entry.effect.kind === "finalization.observe-authority" &&
					entry.effect.payload.finalizationPhase === "post-result",
			),
		).toBe(false);
	});

	it("resumes one exact interrupted dispatch without redispatching it", async () => {
		const root = await repository();
		const first = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
				role: effect.role,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
			hooks: {
				afterIntent: async (effect) => {
					if (effect.kind === "worker.dispatch")
						throw new Error("simulated process interruption");
				},
			},
		});
		await expect(first.run(fresh("run-resume"))).rejects.toThrow(
			"simulated process interruption",
		);

		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => {
				throw new Error("resume must not dispatch");
			},
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-resume",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("resume-authorization"),
			materialGenerationDigest: digest("resume-generation"),
		});
		expect(result.status).toBe("blocked");
		const inspected = await inspectForbinProductionRun(root, "run-resume");
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		const dispatches = inspected.value.replay.state.effects.filter(
			(entry) => entry.effect.kind === "worker.dispatch",
		);
		expect(dispatches).toHaveLength(1);
		expect(inspected.value.replay.state.generation).toBe(2);
		expect(
			inspected.value.replay.state.effects.some(
				(entry) =>
					entry.effect.kind === "worker.reconcile" &&
					entry.effect.generation === 2,
			),
		).toBe(true);
	});

	it("monitors a lost dispatch acknowledgement through admission and running evidence without redispatch", async () => {
		const root = await repository();
		let dispatches = 0;
		let reconciliations = 0;
		const adapters = phaseAdapters();
		adapters["worker.dispatch"] = async (effect) => {
			dispatches += 1;
			return {
				observation: observation(effect, "indeterminate", {
					writeBoundary: "unknown",
					writesObserved: true,
				}),
			};
		};
		const complete = adapters["worker.reconcile"];
		adapters["worker.reconcile"] = async (effect, context) => {
			reconciliations += 1;
			if (reconciliations === 1)
				return { observation: pendingWorkerObservation(effect, "admitted") };
			if (reconciliations === 2)
				return { observation: pendingWorkerObservation(effect, "running") };
			if (!complete) throw new Error("complete reconciliation required");
			return complete(effect, context);
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
			sleep: async () => undefined,
		});

		const result = await controller.run(fresh("run-monitored-lost-ack"));
		expect(result.status).toBe("blocked");
		expect(dispatches).toBe(1);
		expect(reconciliations).toBe(3);
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(result.state.worker.lifecycle).toMatchObject({
			samples: 3,
			latestClassification: "terminal-completed",
			admissionObserved: true,
		});
		expect(
			result.state.effects.filter(
				(entry) => entry.effect.kind === "worker.dispatch",
			),
		).toHaveLength(1);
	});

	it("stops a monitored lifecycle at its read-only sample budget without redispatch", async () => {
		const root = await repository();
		let dispatches = 0;
		const adapters = phaseAdapters();
		adapters["worker.dispatch"] = async (effect) => {
			dispatches += 1;
			return {
				observation: observation(effect, "dispatch-accepted", {
					writeBoundary: "crossed",
					writesObserved: true,
				}),
			};
		};
		adapters["worker.reconcile"] = async (effect) => ({
			observation: stoppedWorkerObservation(effect, "sample-budget"),
		});
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
			workerMonitor: { maxSamples: 1, pollIntervalMs: 1 },
			sleep: async () => undefined,
		});

		const result = await controller.run(fresh("run-monitor-budget"));
		expect(result.status).toBe("unresolved");
		expect(dispatches).toBe(1);
		if (!result.state) throw new Error(JSON.stringify(result));
		expect(result.state.worker.lifecycle).toMatchObject({
			samples: 1,
			stopReason: "sample-budget",
		});
		expect(
			result.state.effects.filter(
				(entry) => entry.effect.kind === "worker.dispatch",
			),
		).toHaveLength(1);
	});

	it.each([
		["admission-deadline", false],
		["execution-deadline", true],
	] as const)(
		"stops at the %s while preserving one original dispatch",
		async (classification, admitted) => {
			const root = await repository();
			let dispatches = 0;
			let reconciliations = 0;
			const adapters = phaseAdapters();
			adapters["worker.dispatch"] = async (effect) => {
				dispatches += 1;
				return {
					observation: observation(effect, "dispatch-accepted", {
						writeBoundary: "crossed",
						writesObserved: true,
					}),
				};
			};
			adapters["worker.reconcile"] = async (effect) => {
				reconciliations += 1;
				if (admitted && reconciliations === 1) {
					return { observation: pendingWorkerObservation(effect, "admitted") };
				}
				return {
					observation: stoppedWorkerObservation(effect, classification),
				};
			};
			const controller = new ForbinProductionController({
				repositoryRoot: root,
				createHost: fakeHost,
				buildCanonicalHandoff: (effect) => ({ taskId: effect.taskId }),
				readCommand: readCommand("To Do"),
				phaseAdapters: adapters,
				sleep: async () => undefined,
			});

			const result = await controller.run(
				fresh(`run-monitor-${classification}`),
			);
			expect(result.status).toBe("unresolved");
			expect(dispatches).toBe(1);
			if (!result.state) throw new Error(JSON.stringify(result));
			expect(result.state.worker.lifecycle).toMatchObject({
				admissionObserved: admitted,
				stopReason: classification,
			});
			expect(
				result.state.effects.filter(
					(entry) => entry.effect.kind === "worker.dispatch",
				),
			).toHaveLength(1);
		},
	);

	it("reconciles an interrupted dispatched effect after its host acknowledgement without redispatch", async () => {
		const root = await repository();
		let dispatches = 0;
		const first = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
				role: effect.role,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: {
				...phaseAdapters(),
				"worker.dispatch": async (effect) => {
					dispatches += 1;
					return {
						observation: observation(effect, "dispatch-accepted", {
							writeBoundary: "crossed",
							writesObserved: true,
						}),
					};
				},
			},
			hooks: {
				afterEffect: async (execution) => {
					if (execution.observation.kind === "worker.dispatch")
						throw new Error("simulated acknowledgement interruption");
				},
			},
		});
		await expect(first.run(fresh("run-ack-resume"))).rejects.toThrow(
			"simulated acknowledgement interruption",
		);
		expect(dispatches).toBe(1);

		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => {
				throw new Error("resume must not dispatch");
			},
			readCommand: readCommand("To Do"),
			phaseAdapters: {
				...phaseAdapters(),
				"worker.dispatch": async () => {
					throw new Error("resume must not redispatch");
				},
			},
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-ack-resume",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("resume-authorization"),
			materialGenerationDigest: digest("resume-generation"),
		});
		expect(result.status).toBe("blocked");
		const inspected = await inspectForbinProductionRun(root, "run-ack-resume");
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		const effects = inspected.value.replay.state.effects;
		expect(
			effects.filter((entry) => entry.effect.kind === "worker.dispatch"),
		).toHaveLength(1);
		expect(
			effects.some(
				(entry) =>
					entry.effect.kind === "worker.reconcile" &&
					entry.effect.generation === 2,
			),
		).toBe(true);
	});

	it("recovers a worker-result journal gap by authoritative reconciliation only", async () => {
		const root = await repository();
		const first = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (effect) => ({
				version: 2,
				taskId: effect.taskId,
				role: effect.role,
			}),
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "worker.reconcile")
						throw new Error("simulated worker-result journal gap");
				},
			},
		});
		await expect(first.run(fresh("run-result-gap"))).rejects.toThrow(
			"simulated worker-result journal gap",
		);

		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => {
				throw new Error("resume must not dispatch");
			},
			readCommand: readCommand("To Do"),
			phaseAdapters: phaseAdapters(),
		});
		const result = await resumed.run({
			kind: "named-resume",
			runId: "run-result-gap",
			parentSessionId: "new-parent-session",
			authorizationDigest: digest("result-gap-resume-authorization"),
			materialGenerationDigest: digest("result-gap-resume-generation"),
		});
		expect(result.status).toBe("blocked");
		const inspected = await inspectForbinProductionRun(root, "run-result-gap");
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(
			inspected.value.replay.state.effects.filter(
				(entry) => entry.effect.kind === "worker.dispatch",
			),
		).toHaveLength(1);
		expect(
			inspected.value.replay.state.effects.filter(
				(entry) => entry.effect.kind === "worker.reconcile",
			),
		).toHaveLength(2);
	});

	it("pauses after materialization then rejects a missing authoritative child set", async () => {
		const root = await repository();
		const handoffs: unknown[] = [];
		const adapters = phaseAdapters();
		adapters["worker.reconcile"] = async (effect, context) => {
			const binding = effect.payload.workerDispatchBinding;
			const origin = context.state.effects.find(
				(entry) => entry.effect.effectId === binding?.effectId,
			)?.effect;
			if (!origin) throw new Error("dispatch origin required");
			if (origin.purpose === "execute-task") {
				const manifest = splitManifest();
				const worker: ForbinProductionWorkerResult = {
					...directWorkerResult(origin, "split-proposed", "not-reached"),
					purpose: "execute-task",
					writesObserved: false,
					splitProposal: {
						version: 1,
						implementationEdits: false,
						manifest,
						manifestDigest: digest(manifest),
					},
				};
				return {
					observation: observation(effect, "worker-completed", {
						result: worker,
					}),
					workerResult: worker,
				};
			}
			if (origin.purpose !== "materialize-split") {
				throw new Error(`unexpected purpose ${origin.purpose}`);
			}
			const pending = [...context.state.pendingCleanup]
				.reverse()
				.find((entry) => entry.receipt);
			const saga = context.state.splitSaga;
			if (
				!pending?.receipt ||
				pending.receipt.kind !== "forbin-materialization-receipt" ||
				!saga?.lifecycleInputDigest ||
				!saga.lifecycleResultDigest
			) {
				throw new Error("materialization custody required");
			}
			const materialization = {
				version: 1 as const,
				receipt: pending.receipt,
				receiptDigest: pending.receiptDigest,
				helperInputDigest: saga.lifecycleInputDigest,
				helperResultDigest: saga.lifecycleResultDigest,
				writeOutcome: "complete" as const,
				createdTaskIds: ["TASK-88.8.1"],
			};
			const worker: ForbinProductionWorkerResult = {
				...directWorkerResult(origin, "materialized", "crossed"),
				purpose: "materialize-split",
				receiptDigest: pending.receiptDigest,
				materialization,
			};
			return {
				observation: observation(effect, "worker-completed", {
					result: worker,
				}),
				workerResult: worker,
			};
		};
		const controller = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: (_effect, context) => {
				const handoff = { version: 2, taskId: context.state.activeTaskId };
				handoffs.push(handoff);
				return handoff;
			},
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
		});
		const result = await controller.run(fresh("run-split-materializer"));
		expect(result).toMatchObject({
			status: "recovery-paused",
			state: {
				awaiting: "materialization-verification",
				splitSaga: {
					authorization: { kind: "automatic", status: "consumed" },
				},
				pendingCleanup: [{ ready: false }],
			},
		});
		expect(handoffs).toEqual([{ version: 2, taskId: "TASK-88.8" }]);
		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => {
				throw new Error("verification-pending resume must not dispatch");
			},
			readCommand: readCommand("To Do"),
			phaseAdapters: adapters,
		});
		await expect(
			resumed.run({
				kind: "named-resume",
				runId: "run-split-materializer",
				parentSessionId: "new-parent",
				authorizationDigest: digest("materializer-resume-authorization"),
				materialGenerationDigest: digest("materializer-resume-generation"),
			}),
		).resolves.toMatchObject({
			status: "blocked",
			issues: [],
			state: {
				terminal: { outcome: "blocked", reconciled: true },
				pendingCleanup: [],
				splitSaga: {
					materializationVerification: { status: "rejected" },
				},
			},
		});
		const inspected = await inspectForbinProductionRun(
			root,
			"run-split-materializer",
		);
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		const materializationEffects = inspected.value.replay.state.effects
			.map((entry) => entry.effect.kind)
			.filter((kind) =>
				["bundle.evaluate-materialization", "bundle.cleanup"].includes(kind),
			);
		expect(materializationEffects).toEqual([
			"bundle.evaluate-materialization",
			"bundle.cleanup",
		]);
	});

	it("verifies exact children, cleans the receipt, and recompiles the fresh child queue", async () => {
		const root = await repository();
		const provenance = splitChildProvenance(splitManifest())?.[0]?.provenance;
		if (!provenance) throw new Error("generated provenance required");
		let materialized = false;
		const backlogRead: NonNullable<
			ForbinProductionControllerOptions["readCommand"]
		> = async (command, args, cwd) => {
			if (command === "backlog") {
				const taskId = args[2] as string;
				if (taskId === "TASK-88.8.1") {
					return JSON.stringify({
						schemaVersion: 1,
						kind: "task-view",
						task: {
							id: taskId,
							status: "To Do",
							parentTaskId: "TASK-88.8",
							dependencies: [],
							subtasks: [],
							modifiedFiles: [],
							description: `generated\nForbin-Generated-Child-Provenance: ${provenance}\n`,
							acceptanceCriteria: [],
						},
					});
				}
				return JSON.stringify({
					schemaVersion: 1,
					kind: "task-view",
					task: {
						id: "TASK-88.8",
						status: "To Do",
						parentTaskId: null,
						dependencies: [],
						subtasks: materialized
							? [{ id: "TASK-88.8.1", title: "generated child" }]
							: [],
						modifiedFiles: ["owned.ts"],
						description: "bounded controller test",
						acceptanceCriteria: [{ index: 1, text: "done", checked: false }],
					},
				});
			}
			const result = await execute(command, args, { cwd, encoding: "buffer" });
			return Buffer.isBuffer(result.stdout)
				? result.stdout.toString("utf8")
				: result.stdout;
		};
		const adapters = phaseAdapters();
		let freshHostsCreated = 0;
		const createFreshHost = () => {
			freshHostsCreated += 1;
			return fakeHost();
		};
		adapters["worker.reconcile"] = async (effect, context) => {
			const binding = effect.payload.workerDispatchBinding;
			const origin = context.state.effects.find(
				(entry) => entry.effect.effectId === binding?.effectId,
			)?.effect;
			if (!origin) throw new Error("dispatch origin required");
			if (origin.purpose === "execute-task") {
				const manifest = splitManifest();
				const worker: ForbinProductionWorkerResult = {
					...directWorkerResult(origin, "split-proposed", "not-reached"),
					purpose: "execute-task",
					writesObserved: false,
					splitProposal: {
						version: 1,
						implementationEdits: false,
						manifest,
						manifestDigest: digest(manifest),
					},
				};
				return {
					observation: observation(effect, "worker-completed", {
						result: worker,
					}),
					workerResult: worker,
				};
			}
			const pending = [...context.state.pendingCleanup]
				.reverse()
				.find((entry) => entry.receipt);
			const saga = context.state.splitSaga;
			if (
				origin.purpose !== "materialize-split" ||
				!pending?.receipt ||
				pending.receipt.kind !== "forbin-materialization-receipt" ||
				!saga?.lifecycleInputDigest ||
				!saga.lifecycleResultDigest
			) {
				throw new Error("materialization custody required");
			}
			materialized = true;
			const materialization = {
				version: 1 as const,
				receipt: pending.receipt,
				receiptDigest: pending.receiptDigest,
				helperInputDigest: saga.lifecycleInputDigest,
				helperResultDigest: saga.lifecycleResultDigest,
				writeOutcome: "complete" as const,
				createdTaskIds: ["TASK-88.8.1"],
			};
			const worker: ForbinProductionWorkerResult = {
				...directWorkerResult(origin, "materialized", "crossed"),
				purpose: "materialize-split",
				receiptDigest: pending.receiptDigest,
				materialization,
			};
			return {
				observation: observation(effect, "worker-completed", {
					result: worker,
				}),
				workerResult: worker,
			};
		};
		const first = new ForbinProductionController({
			repositoryRoot: root,
			createHost: createFreshHost,
			buildCanonicalHandoff: (_effect, context) => ({
				version: 2,
				taskId: context.state.activeTaskId,
			}),
			readCommand: backlogRead,
			phaseAdapters: adapters,
		});
		expect(await first.run(fresh("run-split-verified"))).toMatchObject({
			status: "recovery-paused",
			state: { awaiting: "materialization-verification" },
		});
		expect(freshHostsCreated).toBe(2);
		const cleanupInterrupted = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => {
				throw new Error("fresh queue must stop before child dispatch");
			},
			readCommand: backlogRead,
			phaseAdapters: adapters,
			hooks: {
				afterEffect: async (execution) => {
					if (execution.observation.kind === "bundle.cleanup") {
						throw new Error("simulated crash after exact cleanup removal");
					}
				},
			},
		});
		await expect(
			cleanupInterrupted.run({
				kind: "named-resume",
				runId: "run-split-verified",
				parentSessionId: "verified-resume-parent",
				authorizationDigest: digest("verified-resume-authorization"),
				materialGenerationDigest: digest("verified-resume-generation"),
			}),
		).rejects.toThrow("simulated crash after exact cleanup removal");
		const afterRemoval = await inspectForbinProductionRun(
			root,
			"run-split-verified",
		);
		if (!afterRemoval.valid) throw new Error(JSON.stringify(afterRemoval));
		expect(afterRemoval.value.replay.state).toMatchObject({
			outstandingEffectId: expect.any(String),
			pendingCleanup: [{ ready: true, cleanupEffectId: expect.any(String) }],
		});

		const resumed = new ForbinProductionController({
			repositoryRoot: root,
			createHost: fakeHost,
			buildCanonicalHandoff: () => {
				throw new Error("fresh queue must stop before child dispatch");
			},
			readCommand: backlogRead,
			phaseAdapters: adapters,
			hooks: {
				afterObservation: async (value) => {
					if (value.kind === "backlog.refresh-pending") {
						throw new Error("stop after fresh queue recompilation");
					}
				},
			},
		});
		await expect(
			resumed.run({
				kind: "named-resume",
				runId: "run-split-verified",
				parentSessionId: "verified-cleanup-retry-parent",
				authorizationDigest: digest("verified-cleanup-retry-authorization"),
				materialGenerationDigest: digest("verified-cleanup-retry-generation"),
			}),
		).rejects.toThrow("stop after fresh queue recompilation");
		const inspected = await inspectForbinProductionRun(
			root,
			"run-split-verified",
		);
		if (!inspected.valid) throw new Error(JSON.stringify(inspected));
		expect(inspected.value.replay.state).toMatchObject({
			activeTaskId: "TASK-88.8.1",
			cursor: "observe-worktree",
			touchedTaskIds: ["TASK-88.8", "TASK-88.8.1"],
			pendingCleanup: [],
			splitSaga: {
				materializationVerification: { status: "cleaned" },
			},
		});
		expect(
			inspected.value.replay.state.effects.map((entry) => entry.effect.kind),
		).toEqual(
			expect.arrayContaining([
				"bundle.evaluate-materialization",
				"bundle.cleanup",
				"backlog.refresh-pending",
			]),
		);
		expect(
			inspected.value.replay.state.effects.filter(
				(entry) => entry.effect.kind === "bundle.cleanup",
			),
		).toHaveLength(2);
	});
});
