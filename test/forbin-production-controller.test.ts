import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import {
	ForbinProductionController,
	type ForbinProductionControllerOptions,
	type ForbinProductionEffectContext,
} from "../src/commands/forbin-production-controller.js";
import {
	type ForbinProductionEffect,
	type ForbinProductionObservation,
	type ForbinProductionWorkerResult,
	forbinProductionRunDigest,
} from "../src/commands/forbin-production-run-protocol.js";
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
	serverVersion: "1.18.5",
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
) {
	return JSON.stringify({
		schemaVersion: 1,
		kind: "task-view",
		task: {
			id: taskId,
			status,
			parentTaskId: null,
			dependencies: [],
			subtasks: [],
			modifiedFiles,
			description: "bounded controller test",
			acceptanceCriteria: [{ index: 1, text: "done", checked: false }],
		},
	});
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
		sessionId?: string | null;
		writeBoundary?: "not-reached" | "crossed" | "unknown";
		writesObserved?: boolean;
		receiptDigest?: string | null;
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
		resultCode: "none",
		evidenceDigest: digest({ evidence: result }),
		resultDigest: digest(result),
		sessionId:
			options.sessionId === undefined ? effect.sessionId : options.sessionId,
		messageId: effect.messageId,
		nextTaskId: null,
		receiptDigest: options.receiptDigest ?? null,
		writeBoundary: options.writeBoundary ?? "not-reached",
		writesObserved: options.writesObserved ?? false,
	};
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
		controlDigest: digest({ control: origin.effectId }),
		progressDigest: digest({ progress: origin.effectId }),
		receiptDigest: null,
		writeBoundary: "crossed",
		writesObserved: true,
		recoveryEvidence: null,
	};
}

function directWorkerResult(
	effect: ForbinProductionEffect,
	status: ForbinProductionWorkerResult["status"],
	writeBoundary: "not-reached" | "crossed",
): ForbinProductionWorkerResult {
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
		controlDigest: digest({ control: effect.effectId, status }),
		progressDigest: digest({ progress: effect.effectId, status }),
		receiptDigest: null,
		writeBoundary,
		writesObserved: writeBoundary === "crossed",
		recoveryEvidence: null,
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

function fresh(runId: string) {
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
		expect(result.status).toBe("done");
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
		const receiptDigest = digest("remediation-receipt");
		const adapters = phaseAdapters();
		adapters["worker.review"] = async (effect) => {
			const result = directWorkerResult(effect, "must-fix", "not-reached");
			return {
				observation: observation(effect, "worker-completed", { result }),
				workerResult: result,
			};
		};
		adapters["bundle.prepare-remediation"] = async (effect) => ({
			observation: observation(effect, "bundle-prepared", {
				receiptDigest,
				writeBoundary: "crossed",
				writesObserved: true,
			}),
		});
		adapters["bundle.evaluate-remediation"] = async (effect) => {
			const result = {
				...directWorkerResult(effect, "review-ready", "crossed"),
				receiptDigest,
			};
			return {
				observation: observation(effect, "worker-completed", {
					result,
					receiptDigest,
					writeBoundary: "crossed",
					writesObserved: true,
				}),
				workerResult: result,
			};
		};
		adapters["bundle.cleanup"] = async (effect) => ({
			observation: {
				...observation(effect, "cleanup-removed", {
					receiptDigest,
					writeBoundary: "crossed",
					writesObserved: true,
				}),
				resultCode: "cleanup-removed" as const,
			},
		});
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
		adapters["worker.finalize"] = async (effect) => {
			statuses[effect.taskId as string] = "Done";
			const result = directWorkerResult(effect, "done", "crossed");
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
		expect(result.status).toBe("done");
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
		).toHaveLength(2);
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
						subtasks: materialized ? ["TASK-88.8.1"] : [],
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
