import { describe, expect, it } from "vitest";
import { validateForbinManifest } from "../src/commands/forbin-manifest.js";
import {
	type ForbinMaterializationVerificationEvidence,
	buildForbinMaterializationVerificationEvidence,
} from "../src/commands/forbin-materialization-verification.js";
import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionCleanupAcknowledgement,
	type ForbinProductionEffect,
	type ForbinProductionObservation,
	type ForbinProductionObservationOutcome,
	type ForbinProductionObservationResultCode,
	type ForbinProductionOwnerDecision,
	type ForbinProductionRecoveryRecord,
	type ForbinProductionRunEvent,
	type ForbinProductionRunResumedEvent,
	type ForbinProductionRunStartedEvent,
	type ForbinProductionRunState,
	type ForbinProductionWorkerResult,
	type ForbinProductionWorkerResultStatus,
	bindForbinProductionCanonicalHandoff,
	bindForbinProductionFinalizationEvidence,
	bindForbinProductionRemediationGeneration,
	bindForbinProductionSplitLifecycle,
	canonicalForbinProductionRunJson,
	forbinProductionEventDigest,
	forbinProductionFileBytesDigest,
	forbinProductionRunDigest,
	replayForbinProductionRun,
} from "../src/commands/forbin-production-run-protocol.js";
import type { ForbinRemediationReceipt } from "../src/commands/forbin-remediation-bundle.js";
import { evaluateForbinRemediation } from "../src/commands/forbin-remediation.js";
import { evaluateForbinSplitLifecycle } from "../src/commands/forbin-split-lifecycle.js";

const digest = (value: unknown) => forbinProductionRunDigest(value);

function remediationReceipt(seed: string, attempt = 1) {
	return {
		version: 1 as const,
		kind: "forbin-remediation-receipt" as const,
		bundleId: seed
			.padEnd(32, "a")
			.slice(0, 32)
			.replace(/[^a-f0-9]/g, "a"),
		bundleDigest: digest(`${seed}:bundle`),
		taskId: "TASK-88.3",
		attempt,
		attemptToken: `run-task-88-3:g1:TASK-88.3:remediation:${attempt}`,
	};
}

function splitManifest(splitMode: "bounded" | "ask" = "bounded") {
	return {
		version: 1,
		splitMode,
		lineage: {
			rootTaskId: "TASK-88.3",
			immediateParentTaskId: "TASK-88.3",
		},
		splitDepth: 1,
		invocationGeneratedTaskUsage: 0,
		rationale: "Protocol custody fixtures.",
		parentCriteria: ["1", "2"],
		children: [
			{
				id: "protocol",
				outcome: "Add exact protocol custody.",
				criteria: ["1"],
				scopeExclusions: ["No worker routing."],
				verification: ["Run protocol tests."],
				dependsOn: [],
				inheritedPrerequisites: [],
			},
			{
				id: "replay",
				outcome: "Defend replay boundaries.",
				criteria: ["2"],
				scopeExclusions: ["No Backlog writes."],
				verification: ["Run replay tests."],
				dependsOn: ["protocol"],
				inheritedPrerequisites: [],
			},
		],
		executionOrder: ["protocol", "replay"],
		resultingQueue: ["protocol", "replay", "TASK-88.3"],
	};
}

function splitState() {
	return {
		parent: { id: "TASK-88.3", fingerprint: "parent:g1" },
		lineage: [],
		prerequisites: [],
		generatedChildren: [],
		downstreamBarriers: [],
	};
}

function splitInput(splitMode: "bounded" | "ask" = "bounded") {
	return {
		version: 1,
		manifest: splitManifest(splitMode),
		expectedState: splitState(),
		currentState: splitState(),
		transport: {
			complete: true,
			writeBoundaryCrossed: false,
			writeOutcome: "none",
			controllerRepairAttempts: 0,
			repairKind: "none",
			deterministicRepairAvailable: false,
		},
	};
}

function started(
	modes: Partial<ForbinProductionRunStartedEvent["payload"]["modes"]> = {},
	requestedTaskIds = ["TASK-88.3"],
): ForbinProductionRunStartedEvent {
	const payload: ForbinProductionRunStartedEvent["payload"] = {
		requestedTaskIds,
		modes: {
			reviewMode: modes.reviewMode ?? "auto",
			splitMode: modes.splitMode ?? "bounded",
			repairMode: modes.repairMode ?? "bounded",
		},
		repositoryIdentityDigest: digest("repository"),
		parentSessionId: "forbin-session-1",
		authorizationDigest: digest("fresh-authorization"),
		materialGenerationDigest: digest("material-generation-1"),
	};
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		type: "run.started",
		sequence: 1,
		eventId: "event-1",
		previousDigest: null,
		runId: "run-task-88-3",
		generation: 1,
		taskId: null,
		role: "controller",
		purpose: "compile-run",
		effectId: null,
		payloadDigest: digest(payload),
		payload,
	};
}

function next(events: ForbinProductionRunEvent[]): ForbinProductionEffect {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.nextEffects[0]) {
		throw new Error(`expected next effect: ${JSON.stringify(replay)}`);
	}
	const effect = replay.nextEffects[0];
	return effect.kind === "worker.dispatch"
		? bindForbinProductionCanonicalHandoff(effect, {
				version: 2,
				effectId: effect.effectId,
				taskId: effect.taskId,
				role: effect.role,
				purpose: effect.purpose,
			})
		: effect.kind === "helper.evaluate-split"
			? bindForbinProductionSplitLifecycle(effect, {
					...splitInput(
						replay.state.modes.splitMode === "ask" ? "ask" : "bounded",
					),
					manifest:
						replay.state.splitSaga?.effectiveManifest ??
						splitManifest(
							replay.state.modes.splitMode === "ask" ? "ask" : "bounded",
						),
					...(replay.state.splitSaga?.revisionTransition
						? {
								revision: {
									requested: true,
									attempts: replay.state.splitSaga.revisionTransition.attempts,
									rejectedManifest:
										replay.state.splitSaga.revisionTransition.rejectedManifest,
									validatorIssues:
										replay.state.splitSaga.revisionTransition.validatorIssues,
									priorSignatures:
										replay.state.splitSaga.revisionTransition.priorSignatures,
									semanticScopePreserved: true,
									ownerDecisionRequired: false,
									safe: true,
									...(replay.state.splitSaga.revisionTransition
										.replacementManifest
										? {
												replacementManifest:
													replay.state.splitSaga.revisionTransition
														.replacementManifest,
											}
										: {}),
								},
							}
						: {}),
					...(replay.state.splitSaga?.authorization?.kind.startsWith(
						"approved-",
					)
						? { approvalSatisfied: true }
						: {}),
				})
			: effect.kind === "bundle.prepare-remediation"
				? bindForbinProductionRemediationGeneration(
						effect,
						{
							version: 2,
							repairMode: replay.state.modes.repairMode,
							task: {
								taskId: effect.taskId,
								acceptanceCriteria: ["done"],
							},
							review: { outcome: "must-fix" },
							history: {
								priorReviewFindingKeySets:
									replay.state.remediation.findingKeySets.slice(0, -1),
							},
							findings:
								replay.state.lastWorkerResult?.reviewEvidence?.findings ?? [],
						},
						{
							version: 1,
							runId: effect.runId,
							generation: effect.generation,
							taskFingerprint: digest("task-fingerprint"),
							reviewRequestDigest:
								replay.state.lastWorkerResult?.reviewEvidence?.requestDigest ??
								digest("review-request"),
							reviewEvidenceDigest: digest(
								replay.state.lastWorkerResult?.reviewEvidence,
							),
							repositoryIdentityDigest: replay.state.repositoryIdentityDigest,
							backlogDigest: digest("backlog"),
							worktreeDigest:
								replay.state.externalDigests.worktree ?? digest("worktree"),
							intentInputDigest: effect.payload.inputDigest,
							allowedPaths: ["src/commands/forbin-production-run-protocol.ts"],
							acceptanceCriteria: ["done"],
							maxPassesPerTask: 12,
							maxUnresolvedPassesPerFinding: 4,
						},
					)
				: effect.kind === "finalization.observe-authority" &&
						effect.payload.finalizationPhase === "pre-dispatch"
					? bindForbinProductionFinalizationEvidence(
							effect,
							finalizationFixture(replay.state),
						)
					: effect;
}

function finalizationFixture(state: ForbinProductionRunState) {
	const documentation = state.documentation.evidence?.generation;
	if (!documentation) throw new Error("documentation generation required");
	const passedRequestDigest = state.review.passedRequestDigests.at(-1);
	const review = passedRequestDigest
		? {
				kind: "passed-review" as const,
				requestDigest: passedRequestDigest,
				evidenceDigest: digest({
					requestDigest: passedRequestDigest,
					status: "passed",
				}),
			}
		: {
				kind: "review-bypass" as const,
				reviewMode: "off" as const,
				basis: "policy-off" as const,
				evidenceDigest: digest({ reviewMode: "off" }),
			};
	const task = {
		taskId: state.activeTaskId as string,
		status: "To Do",
		parentTaskId: null,
		dependencyTaskIds: [] as string[],
		subtaskIds: [] as string[],
		modifiedPaths: ["src/commands/forbin-production-run-protocol.ts"],
		generatedChildProvenance: null,
		criteria: [{ index: 1, text: "done", checked: false }],
		fingerprint: documentation.taskFingerprint,
	};
	const dependencies = documentation.dependencies;
	const withoutDigest = {
		version: 1 as const,
		runId: state.runId,
		generation: state.generation,
		taskId: state.activeTaskId as string,
		finalizationIdentity: `${state.runId}:g${state.generation}:${state.activeTaskId}:finalization`,
		repositoryIdentityDigest: state.repositoryIdentityDigest,
		task,
		dependencies,
		dependencySnapshotDigest: digest(dependencies),
		relationships: [],
		relationshipSnapshotDigest: digest([]),
		review,
		verification: {
			implementationEvidenceDigest: documentation.implementationEvidenceDigest,
			focusedVerificationDigest: documentation.focusedVerificationDigest,
		},
		documentation: {
			status: state.documentation.status as "no-drift-verified" | "verified",
			evidenceDigest: state.documentation.evidenceDigest as string,
			acknowledgementDigest: (state.documentation
				.postResultVerificationDigest ??
				state.documentation.preDispatchVerificationDigest) as string,
		},
		repository: {
			headCommit: documentation.headCommit,
			observationDigest: documentation.repositoryObservationDigest,
			changedPaths: documentation.changedPaths,
			changedPathBaselines: documentation.changedPathBaselines,
		},
	};
	return { ...withoutDigest, envelopeDigest: digest(withoutDigest) };
}

function appendIntent(
	events: ForbinProductionRunEvent[],
	effect = next(events),
): ForbinProductionRunEvent[] {
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: 2,
			type: "effect.intent-recorded",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: effect.runId,
			generation: effect.generation,
			taskId: effect.taskId,
			role: effect.role,
			purpose: effect.purpose,
			effectId: effect.effectId,
			payloadDigest: effect.payloadDigest,
			effect,
		},
	];
}

function appendObservation(
	events: ForbinProductionRunEvent[],
	effect: ForbinProductionEffect,
	options: {
		outcome: ForbinProductionObservationOutcome;
		resultCode?: ForbinProductionObservationResultCode;
		nextTaskId?: string | null;
		receiptDigest?: string | null;
		sessionId?: string | null;
		messageId?: string | null;
		writeBoundary?: "not-reached" | "crossed" | "unknown";
		writesObserved?: boolean;
		resultDigest?: string;
		splitEvaluation?: null;
		materializationReceipt?: ForbinProductionObservation["materializationReceipt"];
		materializationVerification?: ForbinMaterializationVerificationEvidence | null;
		remediationReceipt?: ForbinProductionObservation["remediationReceipt"];
		remediationEvaluation?: ForbinProductionObservation["remediationEvaluation"];
		documentationVerification?: ForbinProductionObservation["documentationVerification"];
		finalizationVerification?: ForbinProductionObservation["finalizationVerification"];
	} = { outcome: "read-complete" },
): ForbinProductionRunEvent[] {
	const previous = events.at(-1) as ForbinProductionRunEvent;
	const writeBoundary =
		options.writeBoundary ??
		(effect.kind === "bundle.evaluate-remediation"
			? "not-reached"
			: effect.writeCapable
				? "crossed"
				: "not-reached");
	const lifecycleInput = effect.payload.splitLifecycleInput;
	const lifecycleResult =
		effect.kind === "helper.evaluate-split" &&
		options.outcome === "helper-complete" &&
		options.splitEvaluation !== null
			? evaluateForbinSplitLifecycle(lifecycleInput)
			: null;
	const manifestValidation =
		lifecycleResult &&
		typeof lifecycleInput === "object" &&
		lifecycleInput !== null &&
		"manifest" in lifecycleInput
			? validateForbinManifest(lifecycleInput.manifest)
			: null;
	const splitEvaluation =
		lifecycleResult && manifestValidation
			? {
					version: 1 as const,
					input: lifecycleInput,
					inputDigest: digest(lifecycleInput),
					manifestValidation,
					manifestValidationDigest: digest(manifestValidation),
					result: lifecycleResult,
					resultDigest: digest(lifecycleResult),
				}
			: null;
	const derivedSplitCode = lifecycleResult
		? lifecycleResult.action === "proceed" ||
			lifecycleResult.action === "inspect-known-materialization-and-continue"
			? "split-materialize"
			: lifecycleResult.action === "request-owner"
				? "split-owner-required"
				: lifecycleResult.action === "dispatch-split-reviser"
					? "split-revision-required"
					: "split-stop"
		: null;
	const materializationVerification =
		options.materializationVerification ?? null;
	const replay = replayForbinProductionRun(events);
	const pendingRemediationReceipt =
		replay.valid && effect.kind === "bundle.evaluate-remediation"
			? (([...replay.state.pendingCleanup]
					.reverse()
					.find((item) => item.receipt?.kind === "forbin-remediation-receipt")
					?.receipt as ForbinRemediationReceipt | undefined) ?? null)
			: null;
	const preparationEffect =
		replay.valid && pendingRemediationReceipt
			? replay.state.effects.find(
					(entry) => entry.effect.kind === "bundle.prepare-remediation",
				)?.effect
			: null;
	const remediationInput = preparationEffect?.payload.remediationInput ?? null;
	const remediationResult = remediationInput
		? evaluateForbinRemediation(remediationInput)
		: null;
	const remediationPlan =
		remediationResult?.valid &&
		remediationResult.nextAttempt &&
		Array.isArray(remediationInput?.findings)
			? {
					taskId: effect.taskId as string,
					attempt: remediationResult.nextAttempt,
					action: remediationResult.action as
						| "automatic-repair"
						| "subset-repair"
						| "approval-required",
					findingKeys:
						remediationResult.subsetRepair?.eligibleFindingKeys ??
						remediationInput.findings.map((finding) =>
							String((finding as Record<string, unknown>).key),
						),
					findings: remediationInput.findings as Record<string, unknown>[],
				}
			: null;
	const remediationEvaluation =
		options.remediationEvaluation ??
		(pendingRemediationReceipt &&
		remediationInput &&
		remediationResult &&
		remediationPlan &&
		preparationEffect?.payload.remediationCustody
			? {
					version: 1 as const,
					valid: true,
					receipt: pendingRemediationReceipt,
					authorizationKind:
						replay.valid &&
						replay.state.remediation.authorization?.kind === "approved"
							? ("approved" as const)
							: ("automatic" as const),
					helperInputDigest: digest(remediationInput),
					helperResultDigest: digest(remediationResult),
					remediationInput,
					helperResult: remediationResult,
					remediationPlan,
					productionCustody: preparationEffect.payload.remediationCustody,
					issues: [],
				}
			: null);
	const documentationEvidence = effect.payload.documentationEvidence;
	const documentationResult = replay.valid
		? replay.state.documentation.resultEvidence
		: null;
	const documentationVerification =
		options.documentationVerification ??
		(effect.kind === "documentation.observe-generation" &&
		documentationEvidence &&
		effect.payload.documentationPhase
			? {
					version: 1 as const,
					phase: effect.payload.documentationPhase,
					valid: true,
					taskFingerprint: documentationEvidence.generation.taskFingerprint,
					dependencySnapshotDigest:
						documentationEvidence.generation.dependencySnapshotDigest,
					headCommit: documentationEvidence.generation.headCommit,
					repositoryObservationDigest:
						documentationEvidence.generation.repositoryObservationDigest,
					changedPaths: documentationResult
						? [
								...new Set([
									...documentationEvidence.generation.changedPaths,
									...documentationResult.changedPaths,
								]),
							].sort()
						: documentationEvidence.generation.changedPaths,
					changedPathDigests:
						documentationEvidence.generation.changedPathBaselines.map(
							(baseline) => ({ ...baseline }),
						),
					outputDigests: [
						...new Map(
							[
								...documentationEvidence.generation.durableContextBaselines,
								...documentationEvidence.generation.outputBaselines,
							].map((output) => [`${output.identity}\0${output.path}`, output]),
						).values(),
					].map((output) => ({
						identity: output.identity,
						path: output.path,
						digest:
							documentationResult?.outputs.find(
								(result) => result.identity === output.identity,
							)?.resultDigest ?? output.baselineDigest,
					})),
					issues: [],
				}
			: null);
	const finalizationEvidence = effect.payload.finalizationEvidence;
	const finalizationVerification =
		options.finalizationVerification ??
		(effect.kind === "finalization.observe-authority" &&
		finalizationEvidence &&
		effect.payload.finalizationPhase
			? {
					version: 1 as const,
					phase: effect.payload.finalizationPhase,
					valid: true,
					task:
						effect.payload.finalizationPhase === "post-result"
							? {
									...finalizationEvidence.task,
									status: "Done",
									criteria: finalizationEvidence.task.criteria.map(
										(criterion) => ({ ...criterion, checked: true }),
									),
									fingerprint: digest("finalized-task"),
								}
							: finalizationEvidence.task,
					dependencySnapshotDigest:
						finalizationEvidence.dependencySnapshotDigest,
					relationshipSnapshotDigest:
						finalizationEvidence.relationshipSnapshotDigest,
					repositoryObservationDigest:
						finalizationEvidence.repository.observationDigest,
					changedPaths: finalizationEvidence.repository.changedPaths,
					changedPathDigests:
						finalizationEvidence.repository.changedPathBaselines,
					finalizationIdentity: finalizationEvidence.finalizationIdentity,
					issues: [],
				}
			: null);
	const observation = {
		version: 2 as const,
		observationId: `observation-${events.length + 1}`,
		effectId: effect.effectId,
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		kind: effect.kind,
		payloadDigest: effect.payloadDigest,
		outcome:
			effect.kind === "documentation.observe-generation" ||
			effect.kind === "finalization.observe-authority"
				? "read-complete"
				: effect.kind === "bundle.evaluate-remediation" &&
						options.outcome === "worker-completed"
					? "helper-complete"
					: options.outcome,
		resultCode:
			options.resultCode ??
			derivedSplitCode ??
			(documentationVerification
				? documentationVerification.valid
					? "documentation-verified"
					: "documentation-stale"
				: null) ??
			(finalizationVerification
				? finalizationVerification.valid
					? "finalization-verified"
					: "finalization-stale"
				: null) ??
			(materializationVerification
				? materializationVerification.result.valid
					? "materialized"
					: "materialization-stopped"
				: "none"),
		evidenceDigest:
			splitEvaluation?.inputDigest ??
			materializationVerification?.inputDigest ??
			digest({ evidence: events.length + 1 }),
		resultDigest:
			options.resultDigest ??
			(documentationVerification
				? digest(documentationVerification)
				: undefined) ??
			(finalizationVerification
				? digest(finalizationVerification)
				: undefined) ??
			(remediationEvaluation ? digest(remediationEvaluation) : undefined) ??
			splitEvaluation?.resultDigest ??
			materializationVerification?.resultDigest ??
			digest({ result: events.length + 1 }),
		sessionId:
			options.sessionId === undefined
				? effect.kind === "worker.document"
					? `scribe-session:${effect.effectId}`
					: effect.sessionId
				: options.sessionId,
		messageId:
			options.messageId === undefined
				? effect.kind === "worker.document"
					? `scribe-message:${effect.effectId}`
					: effect.messageId
				: options.messageId,
		nextTaskId: options.nextTaskId ?? null,
		receiptDigest: options.receiptDigest ?? null,
		writeBoundary,
		writesObserved:
			options.writesObserved ??
			(effect.kind === "bundle.evaluate-remediation"
				? false
				: effect.writeCapable),
		splitEvaluation,
		materializationReceipt: options.materializationReceipt ?? null,
		materializationVerification,
		remediationReceipt: options.remediationReceipt ?? null,
		remediationEvaluation,
		documentationVerification,
		finalizationVerification,
	};
	return [
		...events,
		{
			version: 2,
			type: "effect.observed",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: effect.runId,
			generation: effect.generation,
			taskId: effect.taskId,
			role: effect.role,
			purpose: effect.purpose,
			effectId: effect.effectId,
			payloadDigest: effect.payloadDigest,
			observation,
		},
	];
}

function applyEffect(
	events: ForbinProductionRunEvent[],
	options: Parameters<typeof appendObservation>[2],
): { events: ForbinProductionRunEvent[]; effect: ForbinProductionEffect } {
	const effect = next(events);
	const planned = appendIntent(events, effect);
	const observed = appendObservation(
		planned,
		effect,
		effect.kind === "git.observe-worktree" && effect.purpose === "review-task"
			? { outcome: "read-complete" }
			: options,
	);
	if (
		effect.kind === "bundle.evaluate-remediation" &&
		options?.outcome === "worker-completed"
	) {
		let workerEvents = applyEffect(observed, { outcome: "compatible" }).events;
		workerEvents = applyEffect(workerEvents, {
			outcome: "session-created",
			sessionId: `remediation-session-${events.length}`,
		}).events;
		workerEvents = applyEffect(workerEvents, {
			outcome: "dispatch-accepted",
		}).events;
		return applyEffect(workerEvents, options);
	}
	if (
		effect.kind === "documentation.observe-generation" &&
		options?.outcome === "worker-completed"
	) {
		const afterDocumentation = replayForbinProductionRun(observed);
		if (
			afterDocumentation.valid &&
			afterDocumentation.state.activePurpose === "finalize-task"
		) {
			let workerEvents = applyEffect(observed, {
				outcome: "compatible",
			}).events;
			workerEvents = applyEffect(workerEvents, {
				outcome: "session-created",
				sessionId: `finalization-session-${events.length}`,
			}).events;
			workerEvents = applyEffect(workerEvents, {
				outcome: "read-complete",
			}).events;
			workerEvents = applyEffect(workerEvents, {
				outcome: "dispatch-accepted",
			}).events;
			return applyEffect(workerEvents, options);
		}
		return applyEffect(observed, options);
	}
	return effect.kind === "git.observe-worktree" &&
		effect.purpose === "review-task" &&
		options?.outcome === "worker-completed"
		? applyEffect(observed, options)
		: { events: observed, effect };
}

function throughWorkerCompleted(
	modes: Partial<ForbinProductionRunStartedEvent["payload"]["modes"]> = {},
	dispatchWriteBoundary: "crossed" | "unknown" = "crossed",
): { events: ForbinProductionRunEvent[]; effect: ForbinProductionEffect } {
	let events: ForbinProductionRunEvent[] = [started(modes)];
	({ events } = applyEffect(events, {
		outcome: "read-complete",
		nextTaskId: "TASK-88.3",
	}));
	return runWorkerFromScheduling(events, dispatchWriteBoundary);
}

function runWorkerFromScheduling(
	initialEvents: ForbinProductionRunEvent[],
	dispatchWriteBoundary: "crossed" | "unknown" = "crossed",
): { events: ForbinProductionRunEvent[]; effect: ForbinProductionEffect } {
	let events = initialEvents;
	({ events } = applyEffect(events, { outcome: "read-complete" }));
	({ events } = applyEffect(events, {
		outcome: "read-complete",
		resultCode: "history-clear",
	}));
	({ events } = applyEffect(events, { outcome: "compatible" }));
	({ events } = applyEffect(events, {
		outcome: "session-created",
		sessionId: "worker-session-1",
	}));
	({ events } = applyEffect(events, {
		outcome: "dispatch-accepted",
		writeBoundary: dispatchWriteBoundary,
		writesObserved: dispatchWriteBoundary === "crossed",
	}));
	const completed = applyEffect(events, { outcome: "worker-completed" });
	return completed;
}

function throughMaterializerStart(): {
	events: ForbinProductionRunEvent[];
	receipt: NonNullable<ForbinProductionObservation["materializationReceipt"]>;
} {
	const completed = throughWorkerCompleted();
	const proposed = appendWorkerResult(
		completed.events,
		completed.effect,
		"split-proposed",
	);
	const evaluated = applyEffect(proposed.events, {
		outcome: "helper-complete",
	});
	const replay = replayForbinProductionRun(evaluated.events);
	if (!replay.valid || !replay.state.splitSaga?.authorization) {
		throw new Error("automatic split authorization required");
	}
	const receipt = {
		version: 1 as const,
		kind: "forbin-materialization-receipt" as const,
		bundleId: "a".repeat(32),
		bundleDigest: digest("materialization-bundle"),
		taskId: "TASK-88.3",
		attemptToken: replay.state.splitSaga.authorization.attemptToken,
	};
	const prepared = applyEffect(evaluated.events, {
		outcome: "bundle-prepared",
		receiptDigest: digest(receipt),
		materializationReceipt: receipt,
	});
	return { events: prepared.events, receipt };
}

function throughRevisedMaterializerStart(progressDigest: string): {
	events: ForbinProductionRunEvent[];
	receipt: NonNullable<ForbinProductionObservation["materializationReceipt"]>;
} {
	const completed = throughWorkerCompleted();
	const rejected = splitManifest();
	rejected.children[0].criteria = ["1", "1"];
	const validator = validateForbinManifest(rejected);
	let events = appendWorkerResult(
		completed.events,
		completed.effect,
		"split-proposed",
		{
			progressDigest,
			splitProposal: {
				version: 1,
				implementationEdits: false,
				manifest: rejected,
				manifestDigest: digest(rejected),
			},
		},
	).events;
	let replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.nextEffects[0]) {
		throw new Error("revision lifecycle effect required");
	}
	const lifecycleInput = {
		...splitInput(),
		manifest: rejected,
		revision: {
			requested: true,
			attempts: 0,
			rejectedManifest: rejected,
			validatorIssues: validator.issues,
			priorSignatures: [],
			semanticScopePreserved: true,
			ownerDecisionRequired: false,
			safe: true,
		},
	};
	const lifecycleEffect = bindForbinProductionSplitLifecycle(
		replay.nextEffects[0],
		lifecycleInput,
	);
	events = appendObservation(
		appendIntent(events, lifecycleEffect),
		lifecycleEffect,
		{ outcome: "helper-complete" },
	);
	({ events } = applyEffect(events, { outcome: "compatible" }));
	({ events } = applyEffect(events, {
		outcome: "session-created",
		sessionId: "no-progress-reviser",
	}));
	({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
	const revisedWorker = applyEffect(events, { outcome: "worker-completed" });
	const replacement = splitManifest();
	events = appendWorkerResult(
		revisedWorker.events,
		revisedWorker.effect,
		"split-revised",
		{
			progressDigest,
			splitRevision: {
				version: 1,
				status: "replacement",
				attempt: 1,
				limit: 2,
				replacementManifest: replacement,
				replacementManifestDigest: digest(replacement),
				reasonCode: null,
				evidence: { correctedErrors: ["criterion.duplicate-within-child"] },
			},
		},
	).events;
	events = applyEffect(events, { outcome: "helper-complete" }).events;
	events = applyEffect(events, { outcome: "helper-complete" }).events;
	replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.state.splitSaga?.authorization) {
		throw new Error("revised materialization authorization required");
	}
	const receipt = {
		version: 1 as const,
		kind: "forbin-materialization-receipt" as const,
		bundleId: "d".repeat(32),
		bundleDigest: digest("revised-materialization-bundle"),
		taskId: "TASK-88.3",
		attemptToken: replay.state.splitSaga.authorization.attemptToken,
	};
	events = applyEffect(events, {
		outcome: "bundle-prepared",
		receiptDigest: digest(receipt),
		materializationReceipt: receipt,
	}).events;
	return { events, receipt };
}

function appendWorkerResult(
	events: ForbinProductionRunEvent[],
	effect: ForbinProductionEffect,
	status: ForbinProductionWorkerResultStatus,
	options: {
		progressDigest?: string;
		receiptDigest?: string | null;
		writeBoundary?: "not-reached" | "crossed" | "unknown";
		writesObserved?: boolean;
		recoveryEvidence?: ForbinProductionWorkerResult["recoveryEvidence"];
		splitProposal?: ForbinProductionWorkerResult["splitProposal"];
		splitRevision?: ForbinProductionWorkerResult["splitRevision"];
		materialization?: ForbinProductionWorkerResult["materialization"];
		reviewEvidence?: ForbinProductionWorkerResult["reviewEvidence"];
		remediationEvidence?: ForbinProductionWorkerResult["remediationEvidence"];
		remediationClassification?: "meaning-preserving" | "meaning-changing";
		documentationEvidence?: ForbinProductionWorkerResult["documentationEvidence"];
		documentationResultEvidence?: ForbinProductionWorkerResult["documentationResultEvidence"];
		finalizationResultEvidence?: ForbinProductionWorkerResult["finalizationResultEvidence"];
	} = {},
): {
	events: ForbinProductionRunEvent[];
	result: ForbinProductionWorkerResult;
} {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error("valid replay required");
	const dispatchBinding = effect.payload.workerDispatchBinding;
	const origin =
		effect.kind === "worker.reconcile" && dispatchBinding
			? replay.state.effects.find(
					(entry) => entry.effect.effectId === dispatchBinding.effectId,
				)?.effect
			: effect;
	if (!origin) throw new Error("worker result origin required");
	const writeBoundary =
		options.writeBoundary ??
		(origin.purpose === "review-task" ||
		origin.purpose === "revise-split" ||
		status === "handoff-assembly-no-write" ||
		status === "split-proposed"
			? "not-reached"
			: "crossed");
	const proposal =
		status === "split-proposed"
			? (options.splitProposal ?? {
					version: 1 as const,
					implementationEdits: false as const,
					manifest: splitManifest(
						replay.state.modes.splitMode === "ask" ? "ask" : "bounded",
					),
					manifestDigest: digest(
						splitManifest(
							replay.state.modes.splitMode === "ask" ? "ask" : "bounded",
						),
					),
				})
			: null;
	const noWriteStateDigest = digest({
		taskId: origin.taskId,
		inputDigest: origin.payload.inputDigest,
	});
	const controlDigest = digest({ status, event: events.length + 1 });
	const receiptDigest = options.receiptDigest ?? null;
	const baselineReviewRequest = replay.state.review.requests.at(-1);
	const documentationEvidence =
		options.documentationEvidence ??
		((origin.purpose === "execute-task" &&
			(status === "review-ready" || status === "done")) ||
		(origin.purpose === "remediate-task" && status === "review-ready")
			? documentationFixture(origin.taskId as string, controlDigest)
			: null);
	const documentationResultEvidence =
		options.documentationResultEvidence ??
		(origin.purpose === "document-task" &&
		status === "documentation-completed" &&
		origin.payload.documentationEvidence?.proposal
			? documentationResultFixture(
					origin.payload.documentationEvidence.proposal,
					`scribe-session:${origin.effectId}`,
					`scribe-message:${origin.effectId}`,
				)
			: null);
	const finalizationResultEvidence =
		options.finalizationResultEvidence ??
		(origin.purpose === "finalize-task" &&
		status === "done" &&
		origin.payload.finalizationEvidence
			? {
					version: 1 as const,
					finalizationIdentity:
						origin.payload.finalizationEvidence.finalizationIdentity,
					envelopeDigest: origin.payload.finalizationEvidence.envelopeDigest,
					checkedCriteria:
						origin.payload.finalizationEvidence.task.criteria.map(
							(criterion) => criterion.index,
						),
					finalSummaryDigest: digest("finalized"),
					taskId: origin.payload.finalizationEvidence.taskId,
					status: "Done" as const,
					ownedResourceIds: [] as [],
					cleanupAbsenceDigest: digest({
						version: 1,
						finalizationIdentity:
							origin.payload.finalizationEvidence.finalizationIdentity,
						ownedResourceIds: [],
						status: "absent",
					}),
				}
			: null);
	const result: ForbinProductionWorkerResult = {
		version: 2,
		resultId: `result-${events.length + 1}`,
		effectId: origin.effectId,
		runId: origin.runId,
		generation: origin.generation,
		taskId: origin.taskId as string,
		role: origin.role,
		purpose: origin.purpose as ForbinProductionWorkerResult["purpose"],
		payloadDigest: origin.payloadDigest,
		status,
		controlDigest,
		progressDigest:
			options.progressDigest ?? digest({ progress: events.length + 1 }),
		receiptDigest,
		writeBoundary,
		writesObserved: options.writesObserved ?? writeBoundary === "crossed",
		recoveryEvidence:
			options.recoveryEvidence !== undefined
				? options.recoveryEvidence
				: status === "handoff-assembly-no-write"
					? {
							inputDigest: origin.payload.inputDigest,
							baselineStateDigest: noWriteStateDigest,
							currentStateDigest: noWriteStateDigest,
							authorizationDigest: replay.state.authorization.digest,
							writeBoundary: "not-reached",
							writesObserved: false,
							authorizationConsumed: false,
						}
					: null,
		splitProposal: proposal,
		splitRevision: options.splitRevision ?? null,
		materialization: options.materialization ?? null,
		reviewEvidence:
			origin.purpose === "review-task" &&
			(status === "passed" || status === "must-fix")
				? (options.reviewEvidence ?? {
						version: 1 as const,
						requestDigest: origin.payload.reviewRequestDigest as string,
						reviewerIdentity: (
							origin.payload.reviewRequest as { reviewerIdentity: string }
						).reviewerIdentity,
						outcome: status,
						findings:
							status === "must-fix"
								? [
										{
											key: "protocol-remediation-finding",
											evidence: "Focused protocol evidence.",
											mapping: { criterion: "done" },
											correction: "Apply the bounded protocol correction.",
											scope: "owned",
											paths: ["src/commands/forbin-production-run-protocol.ts"],
											verification: "Run focused protocol tests.",
											comparison: "new",
											ownerDecisionDomains: [],
										},
									]
								: [],
					})
				: null,
		remediationEvidence:
			origin.purpose === "remediate-task" && status === "review-ready"
				? (options.remediationEvidence ??
					(baselineReviewRequest && receiptDigest
						? {
								version: 1 as const,
								receiptDigest,
								classification:
									options.remediationClassification ?? "meaning-changing",
								baselineReviewRequestDigest: digest(baselineReviewRequest),
								baselineRepositoryDigest:
									baselineReviewRequest.repositoryObservationDigest,
								implementationEvidenceDigest: controlDigest,
								changedPaths: [
									"src/commands/forbin-production-run-protocol.ts",
								],
								verificationDigest: digest("focused protocol verification"),
							}
						: null))
				: null,
		documentationEvidence,
		documentationResultEvidence,
		finalizationResultEvidence,
	};
	const boundEvents =
		effect.kind === "worker.reconcile"
			? events.map((event, index) =>
					index === events.length - 1 && event.type === "effect.observed"
						? {
								...event,
								observation: {
									...event.observation,
									resultDigest: digest(result),
								},
							}
						: event,
				)
			: events;
	const previous = boundEvents.at(-1) as ForbinProductionRunEvent;
	return {
		events: [
			...boundEvents,
			{
				version: 2,
				type: "worker.result-recorded",
				sequence: events.length + 1,
				eventId: `event-${events.length + 1}`,
				previousDigest: forbinProductionEventDigest(previous),
				runId: result.runId,
				generation: effect.generation,
				taskId: effect.taskId,
				role: effect.role,
				purpose: effect.purpose,
				effectId: effect.effectId,
				payloadDigest: digest(result),
				result,
			},
		],
		result,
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
		baselineDigest: digest("documentation baseline"),
	};
	const durableContextBaselines = [output];
	const withoutDigest = {
		version: 1 as const,
		taskId,
		taskFingerprint: digest({ taskId, state: "current" }),
		dependencies,
		dependencySnapshotDigest: digest(dependencies),
		headCommit: "a".repeat(40),
		repositoryObservationDigest: digest("repository observation"),
		changedPaths: ["src/commands/forbin-production-run-protocol.ts"],
		changedPathBaselines: [
			{
				path: "src/commands/forbin-production-run-protocol.ts",
				digest: forbinProductionFileBytesDigest("implementation baseline"),
			},
		],
		implementationEvidenceDigest,
		focusedVerificationDigest: digest("focused verification"),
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

function noDriftDocumentationFixture(
	taskId: string,
	implementationEvidenceDigest: string,
) {
	const dependencies: Array<{
		taskId: string;
		status: string;
		fingerprint: string;
	}> = [];
	const durableContextBaselines = [
		{
			identity: "doc-3",
			path: ".backlog/docs/doc-3.md",
			baselineDigest: digest("no-drift durable context"),
		},
	];
	const withoutDigest = {
		version: 1 as const,
		taskId,
		taskFingerprint: digest({ taskId, state: "current" }),
		dependencies,
		dependencySnapshotDigest: digest(dependencies),
		headCommit: "a".repeat(40),
		repositoryObservationDigest: digest("repository observation"),
		changedPaths: ["src/commands/forbin-production-run-protocol.ts"],
		changedPathBaselines: [
			{
				path: "src/commands/forbin-production-run-protocol.ts",
				digest: forbinProductionFileBytesDigest("implementation baseline"),
			},
		],
		implementationEvidenceDigest,
		focusedVerificationDigest: digest("focused verification"),
		durableContextDigest: digest(durableContextBaselines),
		durableContextBaselines,
		outputBaselines: [],
	};
	return {
		version: 1 as const,
		impact: "no-durable-drift" as const,
		generation: {
			...withoutDigest,
			generationDigest: digest(withoutDigest),
		},
		proposal: null,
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
			resultDigest: digest(`updated:${output.identity}`),
			outcome: "updated" as const,
		})),
		changedPaths: proposal.requestedOutputs.map((output) => output.path),
		verificationDigest: digest("documentation verification"),
	};
}

function finishCurrentTask(
	events: ForbinProductionRunEvent[],
	completedEffect: ForbinProductionEffect,
): ForbinProductionRunEvent[] {
	let result = appendWorkerResult(events, completedEffect, "review-ready");
	const reviewed = applyEffect(result.events, { outcome: "worker-completed" });
	result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
	const documented = applyEffect(result.events, {
		outcome: "worker-completed",
	});
	result = appendWorkerResult(
		documented.events,
		documented.effect,
		"documentation-completed",
	);
	const finalized = applyEffect(result.events, { outcome: "worker-completed" });
	result = appendWorkerResult(finalized.events, finalized.effect, "done");
	return applyEffect(result.events, { outcome: "read-complete" }).events;
}

function appendOwnerDecision(
	events: ForbinProductionRunEvent[],
	decision: ForbinProductionOwnerDecision,
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error("valid replay required");
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: 2,
			type: "owner.decision-recorded",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation,
			taskId: replay.state.activeTaskId,
			role: "owner",
			purpose: replay.state.activePurpose,
			effectId: decision.targetEffectId,
			payloadDigest: digest(decision),
			decision,
		},
	];
}

function appendRecovery(
	events: ForbinProductionRunEvent[],
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.state.expectedRecovery) {
		throw new Error("expected recovery required");
	}
	const expected = replay.state.expectedRecovery;
	const recovery: ForbinProductionRecoveryRecord = {
		version: 2,
		recoveryId: `recovery-${events.length + 1}`,
		transition: expected.transition,
		disposition: expected.disposition,
		inputDigest: expected.inputDigest,
		budgetKey: expected.budgetKey,
		attempt: expected.attempt,
		limit: expected.limit,
		downstream: expected.downstream,
	};
	const previous = events.at(-1) as ForbinProductionRunEvent;
	const effectId = replay.state.effects.at(-1)?.effect.effectId ?? null;
	return [
		...events,
		{
			version: 2,
			type: "recovery.disposition-recorded",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation,
			taskId: replay.state.activeTaskId,
			role: "controller",
			purpose: "evaluate-recovery",
			effectId,
			payloadDigest: digest(recovery),
			recovery,
		},
	];
}

function evaluateAndRecordRecovery(
	events: ForbinProductionRunEvent[],
): ForbinProductionRunEvent[] {
	const evaluated = applyEffect(events, {
		outcome: "helper-complete",
		resultCode: "recovery-confirmed",
	}).events;
	return appendRecovery(evaluated);
}

function appendCleanupAcknowledgement(
	events: ForbinProductionRunEvent[],
	cleanupEffect: ForbinProductionEffect,
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error("valid replay required");
	const pending = replay.state.pendingCleanup.find(
		(item) => item.cleanupEffectId === cleanupEffect.effectId,
	);
	if (!pending?.resultDigest) throw new Error("pending cleanup required");
	const cleanupObservation = replay.state.effects.find(
		(entry) => entry.effect.effectId === cleanupEffect.effectId,
	)?.observation;
	if (!cleanupObservation) throw new Error("cleanup observation required");
	const acknowledgement: ForbinProductionCleanupAcknowledgement = {
		version: 2,
		acknowledgementId: `ack-${events.length + 1}`,
		receiptDigest: pending.receiptDigest,
		sourceEffectId: pending.sourceEffectId,
		cleanupEffectId: cleanupEffect.effectId,
		resultDigest: pending.resultDigest,
		rereadDigest: cleanupObservation.evidenceDigest,
		status: "acknowledged",
	};
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: 2,
			type: "cleanup.acknowledged",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation,
			taskId: replay.state.activeTaskId,
			role: "controller",
			purpose: "cleanup-private-bundle",
			effectId: cleanupEffect.effectId,
			payloadDigest: digest(acknowledgement),
			acknowledgement,
		},
	];
}

function cleanupAndTerminate(
	events: ForbinProductionRunEvent[],
	receiptDigest: string,
) {
	const cleanup = applyEffect(events, {
		outcome: "cleanup-removed",
		resultCode: "cleanup-removed",
		receiptDigest,
	});
	let completed = appendCleanupAcknowledgement(cleanup.events, cleanup.effect);
	completed = evaluateAndRecordRecovery(completed);
	completed = appendTermination(completed);
	return replayForbinProductionRun(completed);
}

function appendTermination(
	events: ForbinProductionRunEvent[],
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid || !replay.state.pendingTerminal) {
		throw new Error("pending terminal required");
	}
	const previous = events.at(-1) as ForbinProductionRunEvent;
	const { outcome, reasonDigest } = replay.state.pendingTerminal;
	return [
		...events,
		{
			version: 2,
			type: "run.terminated",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation,
			taskId: replay.state.activeTaskId,
			role: "controller",
			purpose: "terminate-run",
			effectId: null,
			payloadDigest: digest({ outcome, reasonDigest }),
			outcome,
			reasonDigest,
		},
	];
}

function appendResume(
	events: ForbinProductionRunEvent[],
	resumeKind: "named" | "correction-plus-resume",
	authorizationDigest?: string,
): ForbinProductionRunEvent[] {
	const replay = replayForbinProductionRun(events);
	if (!replay.valid) throw new Error("valid replay required");
	const correctionTaskId =
		resumeKind === "correction-plus-resume" ? "TASK-99" : null;
	const payload: ForbinProductionRunResumedEvent["payload"] = {
		resumeKind,
		requestedTaskIds: replay.state.requestedTaskIds,
		modes: replay.state.modes,
		parentSessionId: "forbin-session-2",
		authorizationDigest:
			authorizationDigest ?? digest(`resume-authorization-${events.length}`),
		materialGenerationDigest: digest(`material-generation-${events.length}`),
		pendingStructureDigest: digest(`pending-structure-${events.length}`),
		correctionTaskId,
		resumeEnvelopeDigest:
			resumeKind === "correction-plus-resume"
				? digest("resume-envelope")
				: null,
	};
	const previous = events.at(-1) as ForbinProductionRunEvent;
	return [
		...events,
		{
			version: 2,
			type: "run.resumed",
			sequence: events.length + 1,
			eventId: `event-${events.length + 1}`,
			previousDigest: forbinProductionEventDigest(previous),
			runId: replay.state.runId,
			generation: replay.state.generation + 1,
			taskId: correctionTaskId,
			role: "owner",
			purpose: "resume-run",
			effectId: null,
			payloadDigest: digest(payload),
			payload,
		},
	];
}

describe("Forbin production run protocol v2", () => {
	it("digests exact file bytes without lossy UTF-8 normalization", () => {
		expect(forbinProductionFileBytesDigest(Uint8Array.of(0x80))).not.toBe(
			forbinProductionFileBytesDigest(Uint8Array.of(0x81)),
		);
		expect(forbinProductionFileBytesDigest("abc")).toBe(
			forbinProductionFileBytesDigest(new TextEncoder().encode("abc")),
		);
	});

	it("keeps production v2 separate, deterministic, and free of copied authority graphs", () => {
		const events = [started()];
		const first = replayForbinProductionRun(events);
		const second = replayForbinProductionRun(
			JSON.parse(JSON.stringify(events)),
		);

		expect(first).toEqual(second);
		expect(first.valid).toBe(true);
		if (!first.valid) throw new Error("valid replay expected");
		expect(canonicalForbinProductionRunJson(first.state)).toBe(
			canonicalForbinProductionRunJson(second.valid ? second.state : null),
		);
		expect(first.nextEffects[0]).toMatchObject({
			kind: "backlog.compile-current",
			writeCapable: false,
		});
		const stateJson = JSON.stringify(first.state);
		expect(stateJson).not.toContain('"queue"');
		expect(stateJson).not.toContain('"dependencies"');
		expect(stateJson).not.toContain('"gitState"');
		expect(
			replayForbinProductionRun([{ ...started(), version: 1 }]),
		).toMatchObject({
			valid: false,
			issues: [{ code: "event.invalid", disposition: "terminal-stop" }],
		});
	});

	it("derives canonical msg-prefixed dispatch IDs accepted by supported OpenCode releases", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		const dispatch = next(events);
		expect(dispatch.kind).toBe("worker.dispatch");
		expect(dispatch.messageId).toMatch(/^msg_[a-f0-9]{40}$/);
		expect(next(JSON.parse(JSON.stringify(events))).messageId).toBe(
			dispatch.messageId,
		);
	});

	it("runs the serial execution, review, documentation, finalization, and terminal path", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const documented = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(
			documented.events,
			documented.effect,
			"documentation-completed",
		);
		const finalized = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(finalized.events, finalized.effect, "done");
		const verifiedFinalization = applyEffect(result.events, {
			outcome: "read-complete",
		});
		const refreshed = applyEffect(verifiedFinalization.events, {
			outcome: "read-complete",
			nextTaskId: null,
		});
		const events = appendTermination(refreshed.events);
		const replay = replayForbinProductionRun(events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				stage: "terminal",
				terminal: { outcome: "done", reconciled: true },
				review: { passes: 1 },
			},
			nextEffects: [],
		});
		expect(
			replay.valid && replay.state.effects.map((entry) => entry.effect.kind),
		).toEqual([
			"backlog.compile-current",
			"git.observe-worktree",
			"history.check-overlap",
			"host.check-compatibility",
			"worker.create-session",
			"worker.dispatch",
			"worker.reconcile",
			"git.observe-worktree",
			"worker.review",
			"documentation.observe-generation",
			"worker.document",
			"documentation.observe-generation",
			"host.check-compatibility",
			"worker.create-session",
			"finalization.observe-authority",
			"worker.dispatch",
			"worker.reconcile",
			"finalization.observe-authority",
			"backlog.refresh-pending",
		]);
	});

	it("skips Scribe after a fresh no-durable-drift verification", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
			{
				documentationEvidence: noDriftDocumentationFixture(
					completed.effect.taskId as string,
					digest({
						status: "review-ready",
						event: completed.events.length + 1,
					}),
				),
			},
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const preDispatch = next(result.events);
		expect(preDispatch).toMatchObject({
			kind: "documentation.observe-generation",
			payload: { documentationPhase: "pre-dispatch" },
		});
		const verified = appendObservation(
			appendIntent(result.events, preDispatch),
			preDispatch,
			{ outcome: "read-complete" },
		);
		const replay = replayForbinProductionRun(verified);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				stage: "finalization",
				documentation: { status: "no-drift-verified" },
			},
			nextEffects: [{ kind: "host.check-compatibility" }],
		});
		expect(
			replay.valid &&
				replay.state.effects.some(
					(entry) => entry.effect.kind === "worker.document",
				),
		).toBe(false);
		const resumed = replayForbinProductionRun(appendResume(verified, "named"));
		expect(resumed).toMatchObject({
			valid: true,
			state: { documentation: { status: "carried" } },
			nextEffects: [
				{
					kind: "documentation.observe-generation",
					payload: { documentationPhase: "pre-dispatch" },
				},
			],
		});
	});

	it("binds a legitimate policy-off review bypass to one fresh finalizer", () => {
		const completed = throughWorkerCompleted({ reviewMode: "off" });
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
			{
				documentationEvidence: noDriftDocumentationFixture(
					completed.effect.taskId as string,
					digest({
						status: "review-ready",
						event: completed.events.length + 1,
					}),
				),
			},
		);
		const finalized = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		const replay = replayForbinProductionRun(finalized.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				activePurpose: "finalize-task",
				finalization: {
					status: "dispatched",
					evidence: {
						review: {
							kind: "review-bypass",
							reviewMode: "off",
							basis: "policy-off",
						},
					},
				},
			},
		});
		expect(
			replay.valid &&
				replay.state.effects.filter(
					(entry) =>
						entry.effect.kind === "worker.dispatch" &&
						entry.effect.purpose === "finalize-task",
				).length,
		).toBe(1);
	});

	it("rejects a finalizer that claims an unsupported criterion", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
			{
				documentationEvidence: noDriftDocumentationFixture(
					completed.effect.taskId as string,
					digest({
						status: "review-ready",
						event: completed.events.length + 1,
					}),
				),
			},
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const finalized = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		const beforeResult = replayForbinProductionRun(finalized.events);
		if (!beforeResult.valid)
			throw new Error("valid finalization replay required");
		const dispatch = beforeResult.state.effects.find(
			(entry) =>
				entry.effect.effectId ===
				finalized.effect.payload.workerDispatchBinding?.effectId,
		)?.effect;
		const authority = dispatch?.payload.finalizationEvidence;
		if (!authority) throw new Error("finalization authority required");
		const invalid = appendWorkerResult(
			finalized.events,
			finalized.effect,
			"done",
			{
				finalizationResultEvidence: {
					version: 1,
					finalizationIdentity: authority.finalizationIdentity,
					envelopeDigest: authority.envelopeDigest,
					checkedCriteria: [2],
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
				},
			},
		);
		expect(replayForbinProductionRun(invalid.events)).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});
	});

	it("refreshes post-result authority on named resume without redispatch", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
			{
				documentationEvidence: noDriftDocumentationFixture(
					completed.effect.taskId as string,
					digest({
						status: "review-ready",
						event: completed.events.length + 1,
					}),
				),
			},
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const finalized = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(finalized.events, finalized.effect, "done");
		const resumed = replayForbinProductionRun(
			appendResume(result.events, "named"),
		);
		expect(resumed).toMatchObject({
			valid: true,
			state: { finalization: { status: "reported" } },
			nextEffects: [
				{
					kind: "finalization.observe-authority",
					payload: { finalizationPhase: "post-result" },
				},
			],
		});
		expect(
			resumed.valid &&
				resumed.state.effects.filter(
					(entry) =>
						entry.effect.kind === "worker.dispatch" &&
						entry.effect.purpose === "finalize-task",
				).length,
		).toBe(1);
	});

	it("retains one exact durable proposal through pre-dispatch and post-result rereads", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const implementationEvidence = result.result.documentationEvidence;
		if (!implementationEvidence?.proposal)
			throw new Error("durable documentation proposal required");
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const preDispatch = next(result.events);
		expect(preDispatch.payload).toMatchObject({
			documentationEvidence: implementationEvidence,
			documentationEvidenceDigest: digest(implementationEvidence),
			documentationPhase: "pre-dispatch",
		});
		const preVerified = appendObservation(
			appendIntent(result.events, preDispatch),
			preDispatch,
			{ outcome: "read-complete" },
		);
		const documented = applyEffect(preVerified, {
			outcome: "worker-completed",
		});
		expect(documented.effect).toMatchObject({
			kind: "worker.document",
			role: "scribe",
			payload: {
				documentationEvidence: implementationEvidence,
				documentationEvidenceDigest: digest(implementationEvidence),
				documentationPhase: null,
			},
		});
		result = appendWorkerResult(
			documented.events,
			documented.effect,
			"documentation-completed",
		);
		const postResult = next(result.events);
		expect(postResult.payload).toMatchObject({
			documentationEvidence: implementationEvidence,
			documentationEvidenceDigest: digest(implementationEvidence),
			documentationPhase: "post-result",
		});
		const postVerified = appendObservation(
			appendIntent(result.events, postResult),
			postResult,
			{ outcome: "read-complete" },
		);
		const replay = replayForbinProductionRun(postVerified);
		const preObservation = preVerified.at(-1);
		const postObservation = postVerified.at(-1);
		if (
			preObservation?.type !== "effect.observed" ||
			postObservation?.type !== "effect.observed"
		) {
			throw new Error("documentation rereads required");
		}
		expect(replay).toMatchObject({
			valid: true,
			state: {
				documentation: {
					status: "verified",
					preDispatchVerificationDigest:
						preObservation.observation.resultDigest,
					postResultVerificationDigest:
						postObservation.observation.resultDigest,
				},
			},
		});
	});

	it("rejects mismatched Scribe result custody before post-result verification", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const documented = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		const proposal = documented.effect.payload.documentationEvidence?.proposal;
		if (!proposal) throw new Error("durable documentation proposal required");
		const baseline = documentationResultFixture(
			proposal,
			`scribe-session:${documented.effect.effectId}`,
			`scribe-message:${documented.effect.effectId}`,
		);

		for (const documentationResultEvidence of [
			{ ...baseline, proposalDigest: digest("different-proposal") },
			{
				...baseline,
				outputs: baseline.outputs.map((output) => ({
					...output,
					identity: "unexpected-document",
				})),
			},
		]) {
			const mismatched = appendWorkerResult(
				documented.events,
				documented.effect,
				"documentation-completed",
				{ documentationResultEvidence },
			);
			expect(replayForbinProductionRun(mismatched.events)).toMatchObject({
				valid: false,
				issues: [{ code: "worker-result.invalid" }],
			});
		}
	});

	it.each([
		["unknown observation with a crossed result", "unknown", false],
		["crossed observation without observed writes", "crossed", false],
	] as const)(
		"rejects Scribe %s",
		(_caseName, observationBoundary, observationWrites) => {
			const completed = throughWorkerCompleted();
			let result = appendWorkerResult(
				completed.events,
				completed.effect,
				"review-ready",
			);
			const reviewed = applyEffect(result.events, {
				outcome: "worker-completed",
			});
			result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
			const preVerified = applyEffect(result.events, {
				outcome: "read-complete",
			});
			const scribe = applyEffect(preVerified.events, {
				outcome: "worker-completed",
			});
			const completedScribe = appendWorkerResult(
				scribe.events,
				scribe.effect,
				"documentation-completed",
			);
			const events = structuredClone(completedScribe.events);
			const observation = events.find(
				(event) =>
					event.type === "effect.observed" &&
					event.observation.effectId === scribe.effect.effectId,
			);
			if (!observation || observation.type !== "effect.observed")
				throw new Error("Scribe observation required");
			observation.observation.writeBoundary = observationBoundary;
			observation.observation.writesObserved = observationWrites;
			for (let index = 1; index < events.length; index += 1) {
				const current = events[index];
				const previous = events[index - 1];
				if (current && previous)
					current.previousDigest = forbinProductionEventDigest(previous);
			}
			const replay = replayForbinProductionRun(events);

			expect(replay).toMatchObject({
				valid: false,
				issues: [{ code: "documentation.write-evidence-invalid" }],
			});
			expect(completedScribe.result).toMatchObject({
				writeBoundary: "crossed",
				writesObserved: true,
			});
		},
	);

	it("rejects a Scribe result whose write boundary differs from its observation", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const preVerified = applyEffect(result.events, {
			outcome: "read-complete",
		});
		const scribe = applyEffect(preVerified.events, {
			outcome: "worker-completed",
		});
		const mismatched = appendWorkerResult(
			scribe.events,
			scribe.effect,
			"documentation-completed",
			{ writeBoundary: "not-reached", writesObserved: false },
		);

		expect(replayForbinProductionRun(mismatched.events)).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});
	});

	it("rejects Scribe identities reused from implementation, prior Scribe, or messages", () => {
		const documentAfterReview = () => {
			const completed = throughWorkerCompleted();
			let result = appendWorkerResult(
				completed.events,
				completed.effect,
				"review-ready",
			);
			const reviewed = applyEffect(result.events, {
				outcome: "worker-completed",
			});
			result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
			const preVerified = applyEffect(result.events, {
				outcome: "read-complete",
			});
			return { completed, preVerified, scribe: next(preVerified.events) };
		};
		const first = documentAfterReview();
		for (const options of [
			{ sessionId: first.completed.effect.sessionId },
			{ messageId: first.completed.effect.messageId },
			{ sessionId: first.completed.effect.messageId },
			{ messageId: first.completed.effect.sessionId },
			{ sessionId: "forbin-session-1" },
			{ messageId: "forbin-session-1" },
			{ sessionId: "same-scribe-identity", messageId: "same-scribe-identity" },
		]) {
			const rejected = appendObservation(
				appendIntent(first.preVerified.events, first.scribe),
				first.scribe,
				{ outcome: "worker-completed", ...options },
			);
			expect(replayForbinProductionRun(rejected)).toMatchObject({
				valid: false,
				issues: [{ code: "documentation.worker-identity-reused" }],
			});
		}

		let events: ForbinProductionRunEvent[] = [
			started({}, ["TASK-88.3", "TASK-89"]),
		];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		let completed = runWorkerFromScheduling(events);
		events = finishCurrentTask(completed.events, completed.effect);
		const firstTaskReplay = replayForbinProductionRun(events);
		const firstScribeSession = firstTaskReplay.valid
			? firstTaskReplay.state.effects.find(
					(entry) => entry.effect.kind === "worker.document",
				)?.observation?.sessionId
			: null;
		if (!firstScribeSession) throw new Error("prior Scribe session required");
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-89",
		}));
		completed = runWorkerFromScheduling(events);
		let nextResult = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const nextReview = applyEffect(nextResult.events, {
			outcome: "worker-completed",
		});
		nextResult = appendWorkerResult(
			nextReview.events,
			nextReview.effect,
			"passed",
		);
		const nextPreVerified = applyEffect(nextResult.events, {
			outcome: "read-complete",
		});
		const reusedScribe = next(nextPreVerified.events);
		const rejected = appendObservation(
			appendIntent(nextPreVerified.events, reusedScribe),
			reusedScribe,
			{ outcome: "worker-completed", sessionId: firstScribeSession },
		);
		expect(replayForbinProductionRun(rejected)).toMatchObject({
			valid: false,
			issues: [{ code: "documentation.worker-identity-reused" }],
		});
	});

	it("refreshes pre-dispatch verification on resume and retains every parent identity", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const preVerified = applyEffect(result.events, {
			outcome: "read-complete",
		});
		const resumedEvents = appendResume(preVerified.events, "named");
		const resumed = replayForbinProductionRun(resumedEvents);
		expect(resumed).toMatchObject({
			valid: true,
			state: { documentation: { status: "carried" } },
			nextEffects: [
				{
					kind: "documentation.observe-generation",
					payload: { documentationPhase: "pre-dispatch" },
				},
			],
		});

		const refreshed = applyEffect(resumedEvents, { outcome: "read-complete" });
		const scribe = next(refreshed.events);
		expect(scribe.kind).toBe("worker.document");
		for (const options of [
			{ sessionId: "forbin-session-1" },
			{ messageId: "forbin-session-1" },
		]) {
			const rejected = appendObservation(
				appendIntent(refreshed.events, scribe),
				scribe,
				{ outcome: "worker-completed", ...options },
			);
			expect(replayForbinProductionRun(rejected)).toMatchObject({
				valid: false,
				issues: [{ code: "documentation.worker-identity-reused" }],
			});
		}
	});

	it("invalidates the prior review after a meaning-changing Scribe result and requires a fresh review", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		const initialReview = reviewed.effect.payload.reviewRequest;
		if (!initialReview) throw new Error("initial review request required");
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const documented = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		const proposal = documented.effect.payload.documentationEvidence?.proposal;
		if (!proposal) throw new Error("durable documentation proposal required");
		result = appendWorkerResult(
			documented.events,
			documented.effect,
			"documentation-completed",
			{
				documentationResultEvidence: {
					...documentationResultFixture(
						proposal,
						`scribe-session:${documented.effect.effectId}`,
						`scribe-message:${documented.effect.effectId}`,
					),
					classification: "review-invalidating",
				},
			},
		);
		const postResult = next(result.events);
		const postVerified = appendObservation(
			appendIntent(result.events, postResult),
			postResult,
			{ outcome: "read-complete" },
		);
		const invalidated = replayForbinProductionRun(postVerified);
		expect(invalidated).toMatchObject({
			valid: true,
			state: {
				stage: "review",
				documentation: {
					status: "review-required",
					invalidatedReviewRequestDigests: [digest(initialReview)],
				},
				review: { invalidatedRequestDigests: [digest(initialReview)] },
			},
			nextEffects: [{ kind: "git.observe-worktree", purpose: "review-task" }],
		});
		const refreshed = applyEffect(postVerified, { outcome: "read-complete" });
		const freshReview = next(refreshed.events);
		expect(freshReview.payload.reviewRequest).toMatchObject({ reviewPass: 2 });
		expect(freshReview.payload.reviewRequest?.reviewerIdentity).not.toBe(
			initialReview.reviewerIdentity,
		);
		const reReviewed = applyEffect(refreshed.events, {
			outcome: "worker-completed",
		});
		const passedAgain = appendWorkerResult(
			reReviewed.events,
			reReviewed.effect,
			"passed",
		);
		const resumed = appendResume(passedAgain.events, "named");
		expect(replayForbinProductionRun(resumed)).toMatchObject({
			valid: true,
			state: { documentation: { status: "reported" } },
			nextEffects: [
				{
					kind: "documentation.observe-generation",
					payload: { documentationPhase: "post-result" },
				},
			],
		});
		const postResumeVerified = applyEffect(resumed, {
			outcome: "read-complete",
		});
		expect(replayForbinProductionRun(postResumeVerified.events)).toMatchObject({
			valid: true,
			state: {
				documentation: { status: "verified" },
				review: { passes: 2 },
			},
			nextEffects: [{ kind: "host.check-compatibility" }],
		});
	});

	it("uses named resume to fence an interrupted Scribe intent instead of dispatching it twice", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const preVerified = applyEffect(result.events, {
			outcome: "read-complete",
		});
		const scribe = next(preVerified.events);
		expect(scribe.kind).toBe("worker.document");
		const resumedEvents = appendResume(
			appendIntent(preVerified.events, scribe),
			"named",
		);
		const resumed = replayForbinProductionRun(resumedEvents);

		expect(resumed).toMatchObject({
			valid: true,
			state: { generation: 2, resumeTargetEffectId: scribe.effectId },
			nextEffects: [
				{
					kind: "history.check-overlap",
					purpose: "resume-run",
					payload: { targetEffectId: scribe.effectId },
				},
			],
		});
		expect(
			resumed.valid &&
				resumed.state.effects.filter(
					(entry) => entry.effect.kind === "worker.document",
				),
		).toHaveLength(1);
	});

	it("binds a fresh repository observation and controller-owned identity before review", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const observed = applyEffect(result.events, { outcome: "read-complete" });
		expect(observed.effect).toMatchObject({
			kind: "git.observe-worktree",
			purpose: "review-task",
		});
		const reviewed = applyEffect(observed.events, {
			outcome: "worker-completed",
		});
		const request = reviewed.effect.payload.reviewRequest;
		const observation = observed.events.at(-1);
		if (observation?.type !== "effect.observed") {
			throw new Error("review worktree observation required");
		}
		if (!request) throw new Error("review custody required");
		expect(reviewed.effect.payload.reviewRequest).toEqual({
			version: 1,
			runId: reviewed.effect.runId,
			generation: reviewed.effect.generation,
			taskId: reviewed.effect.taskId,
			reviewPass: 1,
			repositoryObservationDigest: observation.observation.resultDigest,
			implementationEvidenceDigest: result.result.controlDigest,
			implementationWorkerIdentity: `${result.result.role}:${result.result.resultId}`,
			reviewerIdentity: `gb-reviewer:${reviewed.effect.runId}:g${reviewed.effect.generation}:review:1`,
		});
		expect(reviewed.effect.payload.reviewRequestDigest).toBe(digest(request));
	});

	it("refreshes the repository observation after approved ask-mode review", () => {
		const completed = throughWorkerCompleted({ reviewMode: "ask" });
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const replay = replayForbinProductionRun(result.events);
		if (!replay.valid || !replay.state.expectedOwnerDecision)
			throw new Error("review approval required");
		const decision: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "review-approved",
			subject: "review-approval",
			decision: "approve",
			authorizationDigest: replay.state.expectedOwnerDecision.inputDigest,
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: replay.state.expectedOwnerDecision.targetEffectId,
		};
		expect(
			replayForbinProductionRun(appendOwnerDecision(result.events, decision)),
		).toMatchObject({
			valid: true,
			state: { cursor: "observe-review-worktree" },
			nextEffects: [{ kind: "git.observe-worktree", purpose: "review-task" }],
		});
	});

	it("refreshes the review observation after a clean named resume", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const observed = applyEffect(result.events, { outcome: "read-complete" });
		expect(replayForbinProductionRun(observed.events)).toMatchObject({
			valid: true,
			state: { generation: 1, cursor: "review-task" },
		});

		const resumedEvents = appendResume(observed.events, "named");
		const resumed = replayForbinProductionRun(resumedEvents);
		expect(resumed).toMatchObject({
			valid: true,
			state: { generation: 2, cursor: "observe-review-worktree" },
			nextEffects: [
				{ kind: "git.observe-worktree", purpose: "review-task", generation: 2 },
			],
		});
		const refreshed = applyEffect(resumedEvents, { outcome: "read-complete" });
		const observation = refreshed.events.at(-1);
		if (observation?.type !== "effect.observed") {
			throw new Error("fresh review observation required");
		}
		const review = next(refreshed.events);
		expect(review.payload.reviewRequest).toMatchObject({
			generation: 2,
			repositoryObservationDigest: observation.observation.resultDigest,
		});
	});

	it("rejects malformed, stale, mismatched, and self-review evidence before a review result can progress", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "passed");
		const baseEvidence = result.result.reviewEvidence;
		const request = reviewed.effect.payload.reviewRequest;
		if (!baseEvidence || !request) throw new Error("review custody required");
		for (const evidence of [
			{
				version: 1 as const,
				requestDigest: "not-a-digest",
				reviewerIdentity: "",
				outcome: "passed" as const,
				findings: [],
			},
			{ ...baseEvidence, requestDigest: digest("stale-request") },
			{ ...baseEvidence, reviewerIdentity: "reviewer:mismatched" },
			{
				...baseEvidence,
				reviewerIdentity: request.implementationWorkerIdentity,
			},
		]) {
			const events = structuredClone(result.events);
			const event = events.at(-1);
			if (!event || event.type !== "worker.result-recorded")
				throw new Error("review result event required");
			event.result.reviewEvidence = evidence;
			event.payloadDigest = digest(event.result);
			const replay = replayForbinProductionRun(events);
			expect(replay.valid).toBe(false);
			if (replay.valid) throw new Error("invalid review evidence accepted");
			expect(replay.issues[0]?.code).toBe(
				evidence.requestDigest === "not-a-digest"
					? "event.invalid"
					: "worker-result.invalid",
			);
		}
	});

	it("routes an accepted reviewer failure to fail-closed recovery", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		const failed = appendWorkerResult(
			reviewed.events,
			reviewed.effect,
			"failed",
		);
		expect(replayForbinProductionRun(failed.events)).toMatchObject({
			valid: true,
			state: {
				stage: "review",
				expectedRecovery: {
					transition: "worker.terminal-results",
					disposition: "terminal-stop",
					terminalOutcome: "failed",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
	});

	it("fails closed on a legacy review intent without custody fields", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const observed = applyEffect(result.events, { outcome: "read-complete" });
		const review = next(observed.events);
		const legacy = appendIntent(observed.events, review);
		const event = legacy.at(-1);
		if (event?.type !== "effect.intent-recorded") {
			throw new Error("review intent required");
		}
		const {
			reviewRequest: _reviewRequest,
			reviewRequestDigest: _reviewRequestDigest,
			...legacyPayload
		} = event.effect.payload;
		event.effect = {
			...event.effect,
			payload: legacyPayload,
			payloadDigest: digest(legacyPayload),
		};
		event.payloadDigest = event.effect.payloadDigest;
		expect(replayForbinProductionRun(legacy)).toMatchObject({
			valid: false,
			issues: [{ code: "event.invalid", disposition: "terminal-stop" }],
		});
	});

	it("refreshes authoritative pending work between serial tasks before terminating", () => {
		let events: ForbinProductionRunEvent[] = [
			started({}, ["TASK-88.3", "TASK-89"]),
		];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		let completed = runWorkerFromScheduling(events);
		events = finishCurrentTask(completed.events, completed.effect);
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "backlog.refresh-pending" }],
		});
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-89",
		}));
		completed = runWorkerFromScheduling(events);
		events = finishCurrentTask(completed.events, completed.effect);
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: null,
		}));
		events = appendTermination(events);

		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: {
				touchedTaskIds: ["TASK-88.3", "TASK-89"],
				terminal: { outcome: "done", reconciled: true },
			},
		});
	});

	it("persists compatibility, active-parent, and canonical-handoff bindings before host writes", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		const attestationDigest = digest("host-attestation");
		({ events } = applyEffect(events, {
			outcome: "compatible",
			resultDigest: attestationDigest,
		}));
		let replay = replayForbinProductionRun(events);
		if (!replay.valid || !replay.nextEffects[0])
			throw new Error("create expected");
		const create = replay.nextEffects[0];
		expect(create).toMatchObject({
			kind: "worker.create-session",
			writeCapable: true,
			payload: {
				compatibilityAttestationDigest: attestationDigest,
				parentSessionId: "forbin-session-1",
				canonicalHandoffDigest: null,
			},
		});
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		replay = replayForbinProductionRun(events);
		if (!replay.valid || !replay.nextEffects[0])
			throw new Error("dispatch expected");
		const unboundDispatch = replay.nextEffects[0];
		expect(unboundDispatch.payload).toMatchObject({
			compatibilityAttestationDigest: attestationDigest,
			parentSessionId: "forbin-session-1",
			canonicalHandoffDigest: null,
		});
		expect(
			replayForbinProductionRun(appendIntent(events, unboundDispatch)),
		).toMatchObject({ valid: false, issues: [{ code: "event.invalid" }] });

		const handoff = { version: 2, taskId: "TASK-88.3", bounded: true };
		const dispatch = bindForbinProductionCanonicalHandoff(
			unboundDispatch,
			handoff,
		);
		events = appendObservation(appendIntent(events, dispatch), dispatch, {
			outcome: "dispatch-accepted",
		});
		replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			nextEffects: [
				{
					kind: "worker.reconcile",
					payload: {
						compatibilityAttestationDigest: attestationDigest,
						parentSessionId: "forbin-session-1",
						canonicalHandoffDigest: digest(handoff),
						workerDispatchBinding: {
							effectId: dispatch.effectId,
							generation: dispatch.generation,
							payloadDigest: dispatch.payloadDigest,
						},
					},
				},
			],
		});
	});

	it("fails closed when pending refresh attempts to replay a touched task", () => {
		const completed = throughWorkerCompleted();
		const finalized = finishCurrentTask(completed.events, completed.effect);
		const replayed = applyEffect(finalized, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		});
		expect(replayForbinProductionRun(replayed.events)).toMatchObject({
			valid: false,
			issues: [{ code: "backlog.refresh-touched-task" }],
		});
	});

	it("retains the exact prepared receipt and starts one fresh materializer", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const split = applyEffect(result.events, {
			outcome: "helper-complete",
			resultCode: "split-materialize",
		});
		const splitReplay = replayForbinProductionRun(split.events);
		expect(splitReplay).toMatchObject({
			valid: true,
			state: {
				splitSaga: {
					status: "authorized",
					authorization: { kind: "automatic", status: "available" },
				},
			},
		});
		const receipt = {
			version: 1 as const,
			kind: "forbin-materialization-receipt" as const,
			bundleId: "a".repeat(32),
			bundleDigest: digest("materialization-bundle"),
			taskId: "TASK-88.3",
			attemptToken:
				splitReplay.valid && splitReplay.state.splitSaga?.authorization
					? splitReplay.state.splitSaga.authorization.attemptToken
					: "missing",
		};
		const receiptDigest = digest(receipt);
		const prepared = applyEffect(split.events, {
			outcome: "bundle-prepared",
			receiptDigest,
			materializationReceipt: receipt,
		});
		const replay = replayForbinProductionRun(prepared.events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				activePurpose: "materialize-split",
				activeRole: "gb-task-runner",
				pendingCleanup: [{ receiptDigest, receipt, ready: false }],
				cursor: "check-host-compatibility",
			},
			nextEffects: [{ kind: "host.check-compatibility" }],
		});
	});

	it("permits one unchanged same-receipt no-write materializer retry", () => {
		const prepared = throughMaterializerStart();
		let events = prepared.events;
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "materializer-session-1",
		}));
		({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
		const completed = applyEffect(events, { outcome: "worker-completed" });
		const beforeRetry = replayForbinProductionRun(completed.events);
		if (!beforeRetry.valid) throw new Error("materializer replay required");
		const dispatch = [...beforeRetry.state.effects]
			.reverse()
			.find(
				(entry) =>
					entry.effect.kind === "worker.dispatch" &&
					entry.effect.purpose === "materialize-split",
			)?.effect;
		if (!dispatch) throw new Error("materializer dispatch required");
		const unchanged = digest("materializer-unchanged-state");
		for (const recoveryEvidence of [
			{
				inputDigest: digest("wrong-materializer-input"),
				baselineStateDigest: unchanged,
				currentStateDigest: unchanged,
				authorizationDigest: beforeRetry.state.authorization.digest,
				writeBoundary: "not-reached" as const,
				writesObserved: false as const,
				authorizationConsumed: false as const,
			},
			{
				inputDigest: dispatch.payload.inputDigest,
				baselineStateDigest: unchanged,
				currentStateDigest: unchanged,
				authorizationDigest: digest("wrong-materializer-authorization"),
				writeBoundary: "not-reached" as const,
				writesObserved: false as const,
				authorizationConsumed: false as const,
			},
		]) {
			expect(
				replayForbinProductionRun(
					appendWorkerResult(
						completed.events,
						completed.effect,
						"handoff-assembly-no-write",
						{
							receiptDigest: digest(prepared.receipt),
							recoveryEvidence,
						},
					).events,
				),
			).toMatchObject({
				valid: false,
				issues: [{ code: "worker-result.invalid" }],
			});
		}
		const stopped = appendWorkerResult(
			completed.events,
			completed.effect,
			"handoff-assembly-no-write",
			{ receiptDigest: digest(prepared.receipt) },
		);
		expect(replayForbinProductionRun(stopped.events)).toMatchObject({
			valid: true,
			state: {
				splitSaga: { materializationRecoveryAttempts: 1 },
				expectedRecovery: {
					transition: "materialization.same-receipt-no-write-retry",
					disposition: "automatic-recovery",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		events = evaluateAndRecordRecovery(stopped.events);
		const replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			nextEffects: [
				{
					kind: "git.observe-worktree",
					payload: { receiptDigest: digest(prepared.receipt) },
				},
			],
		});
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "materializer-session-2",
		}));
		({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
		const secondCompleted = applyEffect(events, {
			outcome: "worker-completed",
		});
		const exhausted = appendWorkerResult(
			secondCompleted.events,
			secondCompleted.effect,
			"handoff-assembly-no-write",
			{ receiptDigest: digest(prepared.receipt) },
		);
		expect(replayForbinProductionRun(exhausted.events)).toMatchObject({
			valid: true,
			state: {
				expectedRecovery: {
					transition: "materialization.no-write-recovery-exhausted",
					disposition: "terminal-stop",
				},
				pendingCleanup: [{ ready: true }],
			},
			nextEffects: [{ kind: "bundle.cleanup" }],
		});
		expect(
			cleanupAndTerminate(exhausted.events, digest(prepared.receipt)),
		).toMatchObject({
			valid: true,
			state: {
				pendingCleanup: [],
				terminal: { outcome: "blocked", reconciled: true },
			},
		});
	});

	it("preserves the full opaque receipt across named resume before materializer launch", () => {
		const prepared = throughMaterializerStart();
		const replay = replayForbinProductionRun(
			appendResume(prepared.events, "named"),
		);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				generation: 2,
				activePurpose: "materialize-split",
				pendingCleanup: [
					{
						receipt: prepared.receipt,
						receiptDigest: digest(prepared.receipt),
					},
				],
			},
			nextEffects: [
				{
					kind: "host.check-compatibility",
					payload: { receiptDigest: digest(prepared.receipt) },
				},
			],
		});
	});

	it("keeps materializer retry custody ahead of generic no-progress exhaustion", () => {
		const sharedProgress = digest("shared-revision-materializer-progress");
		const prepared = throughRevisedMaterializerStart(sharedProgress);
		let events = prepared.events;
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "materializer-no-progress-1",
		}));
		({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
		let completed = applyEffect(events, { outcome: "worker-completed" });
		let stopped = appendWorkerResult(
			completed.events,
			completed.effect,
			"handoff-assembly-no-write",
			{
				receiptDigest: digest(prepared.receipt),
				progressDigest: sharedProgress,
			},
		);
		events = evaluateAndRecordRecovery(stopped.events);
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "materializer-no-progress-2",
		}));
		({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
		completed = applyEffect(events, { outcome: "worker-completed" });
		stopped = appendWorkerResult(
			completed.events,
			completed.effect,
			"handoff-assembly-no-write",
			{
				receiptDigest: digest(prepared.receipt),
				progressDigest: sharedProgress,
			},
		);
		expect(replayForbinProductionRun(stopped.events)).toMatchObject({
			valid: true,
			state: {
				expectedRecovery: {
					transition: "materialization.no-write-recovery-exhausted",
					disposition: "terminal-stop",
				},
				pendingCleanup: [{ ready: true }],
			},
			nextEffects: [{ kind: "bundle.cleanup" }],
		});
		expect(
			cleanupAndTerminate(stopped.events, digest(prepared.receipt)),
		).toMatchObject({
			valid: true,
			state: {
				pendingCleanup: [],
				terminal: { outcome: "blocked", reconciled: true },
			},
		});
	});

	it("marks split authority uncertain and forbids retry after an unknown materializer write", () => {
		const prepared = throughMaterializerStart();
		let events = prepared.events;
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "materializer-session-unknown",
		}));
		({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
		const completed = applyEffect(events, { outcome: "worker-completed" });
		const replay = replayForbinProductionRun(completed.events);
		if (
			!replay.valid ||
			!replay.state.splitSaga?.lifecycleInputDigest ||
			!replay.state.splitSaga.lifecycleResultDigest
		) {
			throw new Error("materialization saga required");
		}
		const stopped = appendWorkerResult(
			completed.events,
			completed.effect,
			"materialization-stopped",
			{
				receiptDigest: digest(prepared.receipt),
				writeBoundary: "unknown",
				writesObserved: false,
				materialization: {
					version: 1,
					receipt: prepared.receipt,
					receiptDigest: digest(prepared.receipt),
					helperInputDigest: replay.state.splitSaga.lifecycleInputDigest,
					helperResultDigest: replay.state.splitSaga.lifecycleResultDigest,
					writeOutcome: "unknown",
					createdTaskIds: [],
				},
			},
		);
		expect(replayForbinProductionRun(stopped.events)).toMatchObject({
			valid: true,
			state: {
				splitSaga: {
					authorization: { status: "uncertain", writeBoundary: "unknown" },
				},
				expectedRecovery: {
					transition: "materialization.unknown",
					disposition: "terminal-stop",
				},
			},
			nextEffects: [{ kind: "bundle.cleanup" }],
		});
		expect(
			cleanupAndTerminate(stopped.events, digest(prepared.receipt)),
		).toMatchObject({
			valid: true,
			state: {
				pendingCleanup: [],
				terminal: { outcome: "blocked", reconciled: true },
			},
		});
	});

	it.each(["partial", "conflict", "mismatch"] as const)(
		"fail-closes consumed split authority after a %s materialization result",
		(writeOutcome) => {
			const prepared = throughMaterializerStart();
			let events = prepared.events;
			({ events } = applyEffect(events, { outcome: "compatible" }));
			({ events } = applyEffect(events, {
				outcome: "session-created",
				sessionId: `materializer-session-${writeOutcome}`,
			}));
			({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
			const completed = applyEffect(events, { outcome: "worker-completed" });
			const replay = replayForbinProductionRun(completed.events);
			if (
				!replay.valid ||
				!replay.state.splitSaga?.lifecycleInputDigest ||
				!replay.state.splitSaga.lifecycleResultDigest
			) {
				throw new Error("materialization saga required");
			}
			const stopped = appendWorkerResult(
				completed.events,
				completed.effect,
				"materialization-stopped",
				{
					receiptDigest: digest(prepared.receipt),
					materialization: {
						version: 1,
						receipt: prepared.receipt,
						receiptDigest: digest(prepared.receipt),
						helperInputDigest: replay.state.splitSaga.lifecycleInputDigest,
						helperResultDigest: replay.state.splitSaga.lifecycleResultDigest,
						writeOutcome,
						createdTaskIds: writeOutcome === "partial" ? ["TASK-88.3.1"] : [],
					},
				},
			);
			expect(replayForbinProductionRun(stopped.events)).toMatchObject({
				valid: true,
				state: {
					splitSaga: {
						authorization: { status: "consumed", writeBoundary: "crossed" },
					},
					expectedRecovery: {
						transition: `materialization.${writeOutcome}`,
						disposition: "terminal-stop",
					},
				},
				nextEffects: [{ kind: "bundle.cleanup" }],
			});
			expect(
				cleanupAndTerminate(stopped.events, digest(prepared.receipt)),
			).toMatchObject({
				valid: true,
				state: {
					pendingCleanup: [],
					terminal: { outcome: "blocked", reconciled: true },
				},
			});
		},
	);

	it("rejects a materializer result that swaps the opaque receipt", () => {
		const prepared = throughMaterializerStart();
		let events = prepared.events;
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "materializer-session-receipt-swap",
		}));
		({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
		const completed = applyEffect(events, { outcome: "worker-completed" });
		const replay = replayForbinProductionRun(completed.events);
		if (
			!replay.valid ||
			!replay.state.splitSaga?.lifecycleInputDigest ||
			!replay.state.splitSaga.lifecycleResultDigest
		) {
			throw new Error("materialization saga required");
		}
		const swappedReceipt = { ...prepared.receipt, bundleId: "b".repeat(32) };
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"materialization-stopped",
			{
				receiptDigest: digest(prepared.receipt),
				materialization: {
					version: 1,
					receipt: swappedReceipt,
					receiptDigest: digest(swappedReceipt),
					helperInputDigest: replay.state.splitSaga.lifecycleInputDigest,
					helperResultDigest: replay.state.splitSaga.lifecycleResultDigest,
					writeOutcome: "mismatch",
					createdTaskIds: [],
				},
			},
		);
		expect(replayForbinProductionRun(result.events)).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});
	});

	it("records approved-create-and-stop separately from approved-and-run", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		result.events = applyEffect(result.events, {
			outcome: "helper-complete",
		}).events;
		let replay = replayForbinProductionRun(result.events);
		if (!replay.valid || !replay.state.expectedOwnerDecision) {
			throw new Error("owner gate required");
		}
		result.events = appendOwnerDecision(result.events, {
			version: 2,
			decisionId: "decision-create-and-stop",
			subject: "split-approval",
			decision: "approve",
			splitAuthorizationKind: "approved-create-and-stop",
			authorizationDigest: replay.state.expectedOwnerDecision.inputDigest,
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: replay.state.expectedOwnerDecision.targetEffectId,
		});
		result.events = applyEffect(result.events, {
			outcome: "helper-complete",
		}).events;
		replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				cursor: "prepare-materialization",
				splitSaga: {
					authorization: { kind: "approved-create-and-stop" },
				},
			},
		});
	});

	it("builds typed verification evidence for approved-create-and-stop materialization", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		let events = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		).events;
		({ events } = applyEffect(events, { outcome: "helper-complete" }));
		let replay = replayForbinProductionRun(events);
		if (!replay.valid || !replay.state.expectedOwnerDecision) {
			throw new Error("owner gate required");
		}
		events = appendOwnerDecision(events, {
			version: 2,
			decisionId: "decision-create-stop-pause",
			subject: "split-approval",
			decision: "approve",
			splitAuthorizationKind: "approved-create-and-stop",
			authorizationDigest: replay.state.expectedOwnerDecision.inputDigest,
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: replay.state.expectedOwnerDecision.targetEffectId,
		});
		({ events } = applyEffect(events, { outcome: "helper-complete" }));
		replay = replayForbinProductionRun(events);
		if (!replay.valid || !replay.state.splitSaga?.authorization) {
			throw new Error("authorized materialization required");
		}
		const receipt = {
			version: 1 as const,
			kind: "forbin-materialization-receipt" as const,
			bundleId: "c".repeat(32),
			bundleDigest: digest("approved-create-stop-bundle"),
			taskId: "TASK-88.3",
			attemptToken: replay.state.splitSaga.authorization.attemptToken,
		};
		({ events } = applyEffect(events, {
			outcome: "bundle-prepared",
			receiptDigest: digest(receipt),
			materializationReceipt: receipt,
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "create-stop-materializer",
		}));
		({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
		const reconciled = applyEffect(events, { outcome: "worker-completed" });
		replay = replayForbinProductionRun(reconciled.events);
		if (
			!replay.valid ||
			!replay.state.splitSaga?.lifecycleInputDigest ||
			!replay.state.splitSaga.lifecycleResultDigest
		) {
			throw new Error("materialization custody required");
		}
		const materialized = appendWorkerResult(
			reconciled.events,
			reconciled.effect,
			"materialized",
			{
				receiptDigest: digest(receipt),
				materialization: {
					version: 1,
					receipt,
					receiptDigest: digest(receipt),
					helperInputDigest: replay.state.splitSaga.lifecycleInputDigest,
					helperResultDigest: replay.state.splitSaga.lifecycleResultDigest,
					writeOutcome: "complete",
					createdTaskIds: ["TASK-88.3.1", "TASK-88.3.2"],
				},
			},
		);
		const provenance = evaluateForbinSplitLifecycle({
			...splitInput("ask"),
			approvalSatisfied: true,
		}).childProvenance;
		if (provenance.length !== 2) throw new Error("child provenance required");
		const tasks = [
			{
				taskId: "TASK-88.3",
				status: "To Do",
				parentTaskId: null,
				dependencyTaskIds: [],
				subtaskIds: ["TASK-88.3.1", "TASK-88.3.2"],
				modifiedPaths: [],
				generatedChildProvenance: null,
				criteria: [],
				fingerprint: digest("materialized-parent"),
			},
			...provenance.map((entry, index) => ({
				taskId: `TASK-88.3.${index + 1}`,
				status: "To Do",
				parentTaskId: "TASK-88.3",
				dependencyTaskIds: index === 0 ? [] : ["TASK-88.3.1"],
				subtaskIds: [],
				modifiedPaths: [],
				generatedChildProvenance: entry.provenance,
				criteria: [],
				fingerprint: digest(`materialized-child-${index + 1}`),
			})),
		];
		const canonicalTasks = tasks.map(
			({ fingerprint: _fingerprint, ...task }) => ({
				...task,
				fingerprint: digest(task),
			}),
		);
		const verification = buildForbinMaterializationVerificationEvidence({
			version: 1,
			parentTaskId: "TASK-88.3",
			receiptDigest: digest(receipt),
			materializationResultDigest: materialized.result.controlDigest,
			manifest: splitManifest("ask"),
			createdTaskIds: ["TASK-88.3.1", "TASK-88.3.2"],
			expectedState: splitState(),
			backlog: {
				version: 1,
				requestedTaskIds: ["TASK-88.3"],
				tasks: canonicalTasks,
				evidenceDigest: digest({
					requestedTaskIds: ["TASK-88.3"],
					tasks: canonicalTasks,
				}),
			},
		});
		expect(verification.result).toMatchObject({
			valid: true,
			status: "verified",
		});
		expect(verification.input).toMatchObject({
			parentTaskId: "TASK-88.3",
			receiptDigest: digest(receipt),
			materializationResultDigest: materialized.result.controlDigest,
			createdTaskIds: ["TASK-88.3.1", "TASK-88.3.2"],
		});
		events = appendResume(materialized.events, "named");
		const interruptedVerification = next(events);
		events = appendIntent(events, interruptedVerification);
		events = appendResume(events, "named");
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			nextEffects: [
				{
					kind: "bundle.evaluate-materialization",
					writeCapable: false,
				},
			],
		});
		({ events } = applyEffect(events, {
			outcome: "helper-complete",
			receiptDigest: digest(receipt),
			materializationVerification: verification,
		}));
		replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				unresolvedEffectIds: [],
				pendingCleanup: [{ ready: true }],
				splitSaga: {
					materializationVerification: { status: "verified" },
				},
			},
			nextEffects: [{ kind: "bundle.cleanup" }],
		});
		events = appendResume(events, "named");
		const interruptedCleanup = next(events);
		events = appendIntent(events, interruptedCleanup);
		events = appendResume(events, "named");
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "bundle.cleanup" }],
		});
		const cleanup = applyEffect(events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest: digest(receipt),
		});
		events = appendResume(cleanup.events, "named");
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: { awaiting: "cleanup-acknowledgement" },
			nextEffects: [],
		});
		events = appendCleanupAcknowledgement(events, cleanup.effect);
		events = appendResume(events, "named");
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3.1",
		}));
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: {
				gate: "owner-paused",
				cursor: "wait",
				activeTaskId: "TASK-88.3",
				touchedTaskIds: ["TASK-88.3"],
				pendingCleanup: [],
				pause: { subject: "split.materialization-created-and-stopped" },
				splitSaga: {
					materializationVerification: {
						status: "create-and-stop-paused",
					},
				},
			},
			nextEffects: [],
		});
	});

	it("invalidates approved split authority when relevant state drifts", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		let events = applyEffect(result.events, {
			outcome: "helper-complete",
		}).events;
		let replay = replayForbinProductionRun(events);
		if (!replay.valid || !replay.state.expectedOwnerDecision) {
			throw new Error("owner gate required");
		}
		events = appendOwnerDecision(events, {
			version: 2,
			decisionId: "decision-before-drift",
			subject: "split-approval",
			decision: "approve",
			splitAuthorizationKind: "approved-and-run",
			authorizationDigest: replay.state.expectedOwnerDecision.inputDigest,
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: replay.state.expectedOwnerDecision.targetEffectId,
		});
		replay = replayForbinProductionRun(events);
		if (!replay.valid || !replay.nextEffects[0])
			throw new Error("split effect");
		const drifted = {
			...splitInput("ask"),
			approvalSatisfied: true,
			currentState: {
				...splitState(),
				parent: { id: "TASK-88.3", fingerprint: "parent:g2" },
			},
		};
		const effect = bindForbinProductionSplitLifecycle(
			replay.nextEffects[0],
			drifted,
		);
		events = appendObservation(appendIntent(events, effect), effect, {
			outcome: "helper-complete",
		});
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: {
				splitSaga: {
					authorization: { status: "invalidated" },
				},
				expectedRecovery: {
					transition: "split.stop",
					disposition: "terminal-stop",
				},
			},
		});
	});

	it("rejects forged validator evidence and fail-closes a legacy helper evaluation", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const evaluated = applyEffect(result.events, {
			outcome: "helper-complete",
		}).events;

		const forged = structuredClone(evaluated);
		const forgedObservation = forged.at(-1);
		if (
			forgedObservation?.type !== "effect.observed" ||
			!forgedObservation.observation.splitEvaluation
		) {
			throw new Error("split evaluation evidence required");
		}
		forgedObservation.observation.splitEvaluation.manifestValidation.automaticEligible = false;
		forgedObservation.observation.splitEvaluation.manifestValidationDigest =
			digest(forgedObservation.observation.splitEvaluation.manifestValidation);
		expect(replayForbinProductionRun(forged)).toMatchObject({
			valid: false,
			issues: [{ code: "split.evaluation-derived-evidence-mismatch" }],
		});

		const legacy = structuredClone(evaluated);
		const legacyObservation = legacy.at(-1);
		if (legacyObservation?.type !== "effect.observed") {
			throw new Error("split evaluation observation required");
		}
		const { splitEvaluation: _splitEvaluation, ...legacyObservationValue } =
			legacyObservation.observation;
		legacyObservation.observation = legacyObservationValue;
		expect(replayForbinProductionRun(legacy)).toMatchObject({
			valid: true,
			state: {
				splitSaga: { status: "legacy-evidence-blocked" },
				expectedRecovery: {
					transition: "split.legacy-evaluation-unavailable",
					disposition: "terminal-stop",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
	});

	it("keeps legacy digest-only split results inspectable but fail-closed", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const legacy = structuredClone(result.events);
		const event = legacy.at(-1);
		if (!event || event.type !== "worker.result-recorded") {
			throw new Error("worker result event required");
		}
		const { splitProposal: _splitProposal, ...legacyResult } = event.result;
		event.result = legacyResult;
		event.payloadDigest = digest(event.result);
		const observationEvent = legacy.at(-2);
		if (!observationEvent || observationEvent.type !== "effect.observed") {
			throw new Error("worker observation required");
		}
		observationEvent.observation.resultDigest = digest(event.result);
		event.previousDigest = forbinProductionEventDigest(observationEvent);
		const replay = replayForbinProductionRun(legacy);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				splitSaga: null,
				expectedRecovery: {
					transition: "split.legacy-evidence-unavailable",
					disposition: "terminal-stop",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
	});

	it("rejects lifecycle intent that does not match the durable proposal", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const replay = replayForbinProductionRun(result.events);
		if (!replay.valid || !replay.nextEffects[0])
			throw new Error("split effect");
		const mismatched = splitInput();
		mismatched.manifest.rationale = "A different unapproved proposal.";
		const effect = bindForbinProductionSplitLifecycle(
			replay.nextEffects[0],
			mismatched,
		);
		expect(
			replayForbinProductionRun(appendIntent(result.events, effect)),
		).toMatchObject({
			valid: false,
			issues: [{ code: "split.lifecycle-intent-invalid" }],
		});
	});

	it("preserves exact split custody across clean and interrupted named resume", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const beforeIntent = replayForbinProductionRun(
			appendResume(result.events, "named"),
		);
		expect(beforeIntent).toMatchObject({
			valid: true,
			state: {
				generation: 2,
				splitSaga: {
					origin: { generation: 1, taskId: "TASK-88.3" },
					status: "proposed",
				},
			},
		});

		const effect = next(result.events);
		const intended = appendIntent(result.events, effect);
		const afterIntent = replayForbinProductionRun(
			appendResume(intended, "named"),
		);
		expect(afterIntent).toMatchObject({
			valid: true,
			state: {
				generation: 2,
				splitSaga: { status: "proposed" },
				unresolvedEffectIds: [effect.effectId],
			},
		});
	});

	it("requires exact owner authority for ask-mode split approval", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		result.events = applyEffect(result.events, {
			outcome: "helper-complete",
		}).events;
		let replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: { gate: "owner-paused", awaiting: "owner-decision" },
			nextEffects: [],
		});
		if (!replay.valid || !replay.state.expectedOwnerDecision) {
			throw new Error("owner gate required");
		}
		const expected = replay.state.expectedOwnerDecision;
		const wrong: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "decision-wrong",
			subject: "split-approval",
			decision: "approve",
			splitAuthorizationKind: "approved-and-run",
			authorizationDigest: digest("wrong"),
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: expected.targetEffectId,
		};
		expect(
			replayForbinProductionRun(appendOwnerDecision(result.events, wrong)),
		).toMatchObject({
			valid: false,
			issues: [{ code: "owner-decision.not-expected" }],
		});

		const approved = {
			...wrong,
			decisionId: "decision-approved",
			authorizationDigest: expected.inputDigest,
		};
		result.events = appendOwnerDecision(result.events, approved);
		replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: { gate: "running", cursor: "evaluate-split" },
			nextEffects: [{ kind: "helper.evaluate-split" }],
		});
		result.events = applyEffect(result.events, {
			outcome: "helper-complete",
		}).events;
		replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				gate: "running",
				cursor: "prepare-materialization",
				splitSaga: {
					authorization: { kind: "approved-and-run", status: "available" },
				},
			},
			nextEffects: [{ kind: "bundle.prepare-materialization" }],
		});
	});

	it("rejects named and correction resumes while an exact owner decision is pending", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const evaluated = applyEffect(result.events, {
			outcome: "helper-complete",
		});
		for (const resumeKind of ["named", "correction-plus-resume"] as const) {
			expect(
				replayForbinProductionRun(appendResume(evaluated.events, resumeKind)),
			).toMatchObject({
				valid: false,
				issues: [{ code: "resume.invalid-state" }],
			});
		}
	});

	it("models remediation approval, decline, and owner deferral without bypass", () => {
		const completed = throughWorkerCompleted({ repairMode: "ask" });
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const replay = replayForbinProductionRun(result.events);
		if (!replay.valid || !replay.state.expectedOwnerDecision) {
			throw new Error("remediation owner gate required");
		}
		const expected = replay.state.expectedOwnerDecision;
		const baseDecision: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "remediation-decision",
			subject: "remediation-approval",
			decision: "approve",
			authorizationDigest: expected.inputDigest,
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: expected.targetEffectId,
		};
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(result.events, baseDecision),
			),
		).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "bundle.prepare-remediation" }],
		});
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(result.events, {
					...baseDecision,
					decisionId: "remediation-declined",
					decision: "decline",
				}),
			),
		).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		let deferred = appendOwnerDecision(result.events, {
			...baseDecision,
			decisionId: "remediation-deferred",
			decision: "defer",
		});
		expect(replayForbinProductionRun(deferred)).toMatchObject({
			valid: true,
			state: {
				gate: "owner-paused",
				awaiting: "owner-decision",
				pause: { kind: "deferred-approval" },
			},
			nextEffects: [],
		});
		deferred = appendResume(deferred, "named");
		const resumed = replayForbinProductionRun(deferred);
		expect(resumed).toMatchObject({
			valid: true,
			state: { gate: "owner-paused", awaiting: "owner-decision" },
			nextEffects: [],
		});
		if (!resumed.valid || !resumed.state.expectedOwnerDecision) {
			throw new Error("deferred owner gate must survive resume");
		}
		const resumedApproval: ForbinProductionOwnerDecision = {
			...baseDecision,
			decisionId: "remediation-approved-after-resume",
			materialGenerationDigest:
				resumed.state.externalDigests.materialGeneration,
			targetEffectId: resumed.state.expectedOwnerDecision.targetEffectId,
			authorizationDigest: resumed.state.expectedOwnerDecision.inputDigest,
		};
		expect(
			replayForbinProductionRun(appendOwnerDecision(deferred, resumedApproval)),
		).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "bundle.prepare-remediation" }],
		});
	});

	it("rejects authority-invalid owner subject and decision combinations", () => {
		const completed = throughWorkerCompleted({ splitMode: "ask" });
		const proposed = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
		);
		const split = applyEffect(proposed.events, { outcome: "helper-complete" });
		const splitReplay = replayForbinProductionRun(split.events);
		if (!splitReplay.valid || !splitReplay.state.expectedOwnerDecision) {
			throw new Error("split owner gate required");
		}
		const expected = splitReplay.state.expectedOwnerDecision;
		const invalidApprovalPause: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "invalid-approval-pause",
			subject: "split-approval",
			decision: "pause",
			authorizationDigest: expected.inputDigest,
			materialGenerationDigest:
				splitReplay.state.externalDigests.materialGeneration,
			targetEffectId: expected.targetEffectId,
		};
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(split.events, invalidApprovalPause),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "owner-decision.combination-invalid" }],
		});

		let cleanEvents: ForbinProductionRunEvent[] = [started()];
		({ events: cleanEvents } = applyEffect(cleanEvents, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		const cleanReplay = replayForbinProductionRun(cleanEvents);
		if (!cleanReplay.valid) throw new Error("clean owner boundary required");
		const invalidPauseApprove: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "invalid-pause-approve",
			subject: "pause-run",
			decision: "approve",
			authorizationDigest: digest("invalid-pause"),
			materialGenerationDigest:
				cleanReplay.state.externalDigests.materialGeneration,
			targetEffectId: null,
		};
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(cleanEvents, invalidPauseApprove),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "owner-decision.combination-invalid" }],
		});
	});

	it("models remediation, review return, and acknowledgement-gated bundle cleanup", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receipt = remediationReceipt("remediation");
		const receiptDigest = digest(receipt);
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
			remediationReceipt: receipt,
		});
		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		const lifecycle = replayForbinProductionRun(remediated.events);
		if (!lifecycle.valid) throw new Error(JSON.stringify(lifecycle));
		const preparation = lifecycle.state.effects.find(
			(entry) => entry.effect.kind === "bundle.prepare-remediation",
		)?.effect;
		const evaluation = lifecycle.state.effects.find(
			(entry) => entry.effect.kind === "bundle.evaluate-remediation",
		)?.observation?.remediationEvaluation;
		const remediationDispatch = lifecycle.state.effects.find(
			(entry) =>
				entry.effect.kind === "worker.dispatch" &&
				entry.effect.purpose === "remediate-task",
		)?.effect;
		expect(preparation?.payload).toMatchObject({
			remediationInput: {
				version: 2,
				history: { priorReviewFindingKeySets: [] },
			},
			remediationCustody: {
				reviewRequestDigest: result.result.reviewEvidence?.requestDigest,
				allowedPaths: ["src/commands/forbin-production-run-protocol.ts"],
				maxPassesPerTask: 12,
				maxUnresolvedPassesPerFinding: 4,
			},
		});
		expect(evaluation).toMatchObject({
			valid: true,
			receipt,
			helperResult: { action: "automatic-repair", nextAttempt: 1 },
			remediationPlan: { findingKeys: ["protocol-remediation-finding"] },
		});
		expect(remediationDispatch?.payload.receiptDigest).toBe(receiptDigest);
		result = appendWorkerResult(
			remediated.events,
			remediated.effect,
			"review-ready",
			{
				receiptDigest,
				remediationClassification: "meaning-preserving",
			},
		);
		const cleanup = applyEffect(result.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const mismatched = appendCleanupAcknowledgement(
			cleanup.events,
			cleanup.effect,
		);
		const mismatchedAck = mismatched.at(-1);
		if (mismatchedAck?.type !== "cleanup.acknowledged")
			throw new Error("cleanup acknowledgement required");
		mismatchedAck.acknowledgement.rereadDigest = digest("wrong-reread");
		mismatchedAck.payloadDigest = digest(mismatchedAck.acknowledgement);
		expect(replayForbinProductionRun(mismatched)).toMatchObject({
			valid: false,
			issues: [{ code: "cleanup.acknowledgement-invalid" }],
		});
		const events = appendCleanupAcknowledgement(cleanup.events, cleanup.effect);
		const replay = replayForbinProductionRun(events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				stage: "review",
				cursor: "observe-review-worktree",
				remediation: {
					attempts: 1,
					outcomes: [
						{
							receiptDigest,
							classification: "meaning-preserving",
							invalidatedReviewRequestDigests: [],
							cleanupAcknowledgementId: expect.any(String),
							postRemediationRepositoryDigest: null,
						},
					],
				},
				review: { invalidatedRequestDigests: [] },
				pendingCleanup: [],
			},
			nextEffects: [
				{
					kind: "git.observe-worktree",
					purpose: "review-task",
					role: "controller",
				},
			],
		});
	});

	it("rejects first-pass review evidence against a fresh second pass", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const firstReview = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(
			firstReview.events,
			firstReview.effect,
			"must-fix",
		);
		const firstEvidence = result.result.reviewEvidence;
		if (!firstEvidence) throw new Error("first review evidence required");

		const receipt = remediationReceipt("second-pass");
		const receiptDigest = digest(receipt);
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
			remediationReceipt: receipt,
		});
		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		result = appendWorkerResult(
			remediated.events,
			remediated.effect,
			"review-ready",
			{ receiptDigest },
		);
		const cleaned = applyEffect(result.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const acknowledged = appendCleanupAcknowledgement(
			cleaned.events,
			cleaned.effect,
		);
		const resumed = appendResume(acknowledged, "named");
		const secondReview = applyEffect(resumed, {
			outcome: "worker-completed",
		});
		const secondRequest = secondReview.effect.payload.reviewRequest;
		if (!secondRequest) throw new Error("second review request required");
		expect(secondRequest).toMatchObject({ generation: 2, reviewPass: 2 });
		expect(secondRequest.reviewerIdentity).not.toBe(
			(firstReview.effect.payload.reviewRequest as { reviewerIdentity: string })
				.reviewerIdentity,
		);
		const secondPassReplay = replayForbinProductionRun(secondReview.events);
		if (!secondPassReplay.valid)
			throw new Error(JSON.stringify(secondPassReplay));
		const priorRequestDigest = digest(firstReview.effect.payload.reviewRequest);
		expect(secondPassReplay.state).toMatchObject({
			review: { invalidatedRequestDigests: [priorRequestDigest] },
			remediation: {
				authorization: null,
				outcomes: [
					{
						classification: "meaning-changing",
						invalidatedReviewRequestDigests: [priorRequestDigest],
						cleanupAcknowledgementId: expect.any(String),
						postRemediationRepositoryDigest: expect.any(String),
					},
				],
			},
		});
		expect(secondRequest.implementationEvidenceDigest).toBe(
			result.result.controlDigest,
		);

		const replayed = appendWorkerResult(
			secondReview.events,
			secondReview.effect,
			"passed",
			{ reviewEvidence: firstEvidence },
		);
		expect(replayForbinProductionRun(replayed.events)).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});
	});

	it("fails closed on absent, stale, or ambiguous remediation meaning evidence", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receipt = remediationReceipt("meaning-evidence");
		const receiptDigest = digest(receipt);
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
			remediationReceipt: receipt,
		});
		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		const successful = appendWorkerResult(
			remediated.events,
			remediated.effect,
			"review-ready",
			{ receiptDigest },
		);

		for (const mutate of [
			(value: ForbinProductionWorkerResult) => {
				value.remediationEvidence = undefined;
			},
			(value: ForbinProductionWorkerResult) => {
				if (!value.remediationEvidence) throw new Error("evidence required");
				value.remediationEvidence.baselineReviewRequestDigest = digest("stale");
			},
			(value: ForbinProductionWorkerResult) => {
				if (!value.remediationEvidence) throw new Error("evidence required");
				(
					value.remediationEvidence as { classification: string }
				).classification = "ambiguous";
			},
		]) {
			const events = structuredClone(successful.events);
			const event = events.at(-1);
			if (event?.type !== "worker.result-recorded")
				throw new Error("remediation result required");
			mutate(event.result);
			event.payloadDigest = digest(event.result);
			expect(replayForbinProductionRun(events)).toMatchObject({
				valid: false,
				issues: [
					{
						code: expect.stringMatching(/event.invalid|worker-result.invalid/),
					},
				],
			});
		}

		const cleanup = applyEffect(successful.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const acknowledged = appendCleanupAcknowledgement(
			cleanup.events,
			cleanup.effect,
		);
		const acknowledgedReplay = replayForbinProductionRun(acknowledged);
		if (!acknowledgedReplay.valid)
			throw new Error(JSON.stringify(acknowledgedReplay));
		expect(acknowledgedReplay.state.remediation.outcomes.at(-1)).toMatchObject({
			classification: "meaning-changing",
			cleanupAcknowledgementId: expect.any(String),
			postRemediationRepositoryDigest: null,
		});
		const baselineRepositoryDigest =
			successful.result.remediationEvidence?.baselineRepositoryDigest;
		if (!baselineRepositoryDigest)
			throw new Error("baseline remediation repository evidence required");
		const unchangedEffect = next(acknowledged);
		const unchangedEvents = appendObservation(
			appendIntent(acknowledged, unchangedEffect),
			unchangedEffect,
			{ outcome: "read-complete", resultDigest: baselineRepositoryDigest },
		);
		expect(unchangedEffect).toMatchObject({
			kind: "git.observe-worktree",
			purpose: "review-task",
		});
		const unchangedObservation = unchangedEvents.at(-1);
		if (unchangedObservation?.type !== "effect.observed")
			throw new Error("post-remediation observation required");
		expect(unchangedObservation.observation.resultDigest).toBe(
			baselineRepositoryDigest,
		);
		expect(replayForbinProductionRun(unchangedEvents)).toMatchObject({
			valid: false,
			issues: [{ code: "remediation.meaning-change-unproven" }],
		});
	});

	it("pauses blocked receipt cleanup and retries it only after named resume", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receipt = remediationReceipt("blocked-cleanup");
		const receiptDigest = digest(receipt);
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
			remediationReceipt: receipt,
		});
		const evaluationFailed = applyEffect(prepared.events, {
			outcome: "blocked",
			receiptDigest,
			writeBoundary: "not-reached",
			writesObserved: false,
		});
		const cleanup = applyEffect(evaluationFailed.events, {
			outcome: "blocked",
			receiptDigest,
			writeBoundary: "not-reached",
			writesObserved: false,
		});
		expect(
			replayForbinProductionRun(
				appendResume(cleanup.events, "correction-plus-resume"),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "resume.invalid-state" }],
		});
		const paused = evaluateAndRecordRecovery(cleanup.events);
		expect(replayForbinProductionRun(paused)).toMatchObject({
			valid: true,
			state: { gate: "recovery-paused", pendingCleanup: [{ ready: true }] },
			nextEffects: [],
		});
		expect(
			replayForbinProductionRun(appendResume(paused, "correction-plus-resume")),
		).toMatchObject({
			valid: false,
			issues: [{ code: "resume.invalid-state" }],
		});
		const resumed = appendResume(paused, "named");
		expect(replayForbinProductionRun(resumed)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "bundle.cleanup", payload: { receiptDigest } }],
		});
		const retriedCleanup = applyEffect(resumed, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const acknowledged = appendCleanupAcknowledgement(
			retriedCleanup.events,
			retriedCleanup.effect,
		);
		expect(replayForbinProductionRun(acknowledged)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		const recovered = evaluateAndRecordRecovery(acknowledged);
		expect(replayForbinProductionRun(recovered)).toMatchObject({
			valid: true,
			state: { awaiting: "termination", pendingCleanup: [] },
		});
		expect(
			replayForbinProductionRun(appendTermination(recovered)),
		).toMatchObject({
			valid: true,
			state: { terminal: { outcome: "blocked", reconciled: true } },
		});
	});

	it("binds abort authority to the exact active worker and never repeats abort", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		const dispatched = applyEffect(events, { outcome: "dispatch-accepted" });
		let replay = replayForbinProductionRun(dispatched.events);
		if (!replay.valid) throw new Error("valid dispatch expected");
		const decision: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "abort-decision",
			subject: "abort-worker",
			decision: "approve",
			authorizationDigest: digest("abort-approved"),
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: dispatched.effect.effectId,
		};
		events = appendOwnerDecision(dispatched.events, decision);
		replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({ nextEffects: [{ kind: "worker.abort" }] });
		const aborted = applyEffect(events, { outcome: "abort-accepted" });
		expect(replayForbinProductionRun(aborted.events)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "worker.reconcile" }],
		});
		expect(
			replayForbinProductionRun(
				appendOwnerDecision(aborted.events, {
					...decision,
					decisionId: "repeat",
				}),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "owner-decision.abort-invalid" }],
		});
		const completedRace = applyEffect(aborted.events, {
			outcome: "worker-completed",
		});
		const completedResult = appendWorkerResult(
			completedRace.events,
			completedRace.effect,
			"review-ready",
		);
		const completedReplay = replayForbinProductionRun(completedResult.events);
		expect(completedReplay).toMatchObject({
			valid: true,
			state: { stage: "review", cursor: "observe-review-worktree" },
			nextEffects: [{ kind: "git.observe-worktree" }],
		});
		expect(
			completedReplay.valid &&
				completedReplay.state.effects.filter(
					(entry) => entry.effect.kind === "worker.abort",
				),
		).toHaveLength(1);
		const reconciled = applyEffect(aborted.events, {
			outcome: "worker-aborted",
		});
		events = evaluateAndRecordRecovery(reconciled.events);
		events = appendTermination(events);
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: { terminal: { outcome: "aborted" } },
		});
	});

	it("routes worker errors directly through explicit failed recovery", () => {
		const completed = throughWorkerCompleted();
		const events = structuredClone(completed.events);
		const last = events.at(-1);
		if (last?.type !== "effect.observed")
			throw new Error("observation expected");
		last.observation.outcome = "worker-error";
		const replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				awaiting: null,
				expectedRecovery: { transition: "worker.error" },
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
	});

	it("preserves unresolved intent across named resume and derives read-only reconciliation", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		const dispatch = next(events);
		events = appendIntent(events, dispatch);
		events = appendResume(events, "named");
		const replay = replayForbinProductionRun(events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				generation: 2,
				unresolvedEffectIds: [dispatch.effectId],
				resumeTargetEffectId: dispatch.effectId,
			},
			nextEffects: [
				{
					kind: "worker.reconcile",
					writeCapable: false,
					payload: { targetEffectId: dispatch.effectId },
				},
			],
		});
		expect(
			replay.valid &&
				replay.nextEffects.some((effect) => effect.kind === "worker.dispatch"),
		).toBe(false);
	});

	it("keeps the root uncertain write through repeated resume and resolves the full chain", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			resultCode: "history-clear",
		}));
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "worker-session-1",
		}));
		const dispatch = next(events);
		events = appendIntent(events, dispatch);
		events = appendResume(events, "named");
		const firstReconciliation = next(events);
		events = appendIntent(events, firstReconciliation);
		events = appendResume(events, "named");
		let replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				rootUnresolvedEffectId: dispatch.effectId,
				unresolvedEffectIds: [dispatch.effectId, firstReconciliation.effectId],
			},
			nextEffects: [
				{
					kind: "worker.reconcile",
					payload: { targetEffectId: dispatch.effectId },
				},
			],
		});
		const resolved = applyEffect(events, { outcome: "worker-completed" });
		const result = appendWorkerResult(
			resolved.events,
			resolved.effect,
			"review-ready",
		);
		expect(result.result).toMatchObject({
			effectId: dispatch.effectId,
			generation: dispatch.generation,
			payloadDigest: dispatch.payloadDigest,
		});
		const resultEvent = result.events.at(-1);
		expect(resultEvent).toMatchObject({
			type: "worker.result-recorded",
			generation: resolved.effect.generation,
			effectId: resolved.effect.effectId,
		});
		replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				rootUnresolvedEffectId: null,
				unresolvedEffectIds: [],
			},
		});
		const forged = structuredClone(result.events);
		const forgedObservation = forged.at(-2);
		const forgedResultEvent = forged.at(-1);
		if (
			forgedObservation?.type !== "effect.observed" ||
			forgedResultEvent?.type !== "worker.result-recorded"
		) {
			throw new Error("result evidence expected");
		}
		forgedResultEvent.result.effectId = resolved.effect.effectId;
		forgedResultEvent.result.generation = resolved.effect.generation;
		forgedResultEvent.result.payloadDigest = resolved.effect.payloadDigest;
		forgedObservation.observation.resultDigest = digest(
			forgedResultEvent.result,
		);
		forgedResultEvent.previousDigest =
			forbinProductionEventDigest(forgedObservation);
		forgedResultEvent.payloadDigest = digest(forgedResultEvent.result);
		expect(replayForbinProductionRun(forged)).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});
	});

	it("resumes only the exact safe boundaries of a required recovery transition", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"blocked",
		);
		const withRecoveryIntent = appendIntent(result.events);
		const afterRecoveryObservation = applyEffect(result.events, {
			outcome: "helper-complete",
			resultCode: "recovery-confirmed",
		}).events;
		for (const resumeKind of ["named", "correction-plus-resume"] as const) {
			expect(
				replayForbinProductionRun(appendResume(result.events, resumeKind)),
			).toMatchObject({
				valid: true,
				nextEffects: [{ kind: "helper.evaluate-recovery" }],
			});
			expect(
				replayForbinProductionRun(appendResume(withRecoveryIntent, resumeKind)),
			).toMatchObject({
				valid: false,
				issues: [{ code: "resume.invalid-state" }],
			});
			expect(
				replayForbinProductionRun(
					appendResume(afterRecoveryObservation, resumeKind),
				),
			).toMatchObject({
				valid: true,
				state: { awaiting: "recovery-disposition" },
			});
		}
	});

	it("consumes correction-plus-resume authority on the first resumed transition", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		const replay = replayForbinProductionRun(events);
		if (!replay.valid) throw new Error("valid replay expected");
		const pause: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "pause-decision",
			subject: "pause-run",
			decision: "pause",
			authorizationDigest: digest("pause"),
			materialGenerationDigest: replay.state.externalDigests.materialGeneration,
			targetEffectId: null,
		};
		events = appendOwnerDecision(events, pause);
		events = appendResume(events, "correction-plus-resume");
		let resumed = replayForbinProductionRun(events);
		expect(resumed).toMatchObject({
			valid: true,
			state: {
				correctionResume: { status: "available", correctionTaskId: "TASK-99" },
			},
			nextEffects: [{ kind: "git.observe-worktree" }],
		});
		const continuation = next(events);
		events = appendIntent(events, continuation);
		resumed = replayForbinProductionRun(events);
		expect(resumed).toMatchObject({
			valid: true,
			state: { correctionResume: { status: "consumed" } },
			nextEffects: [],
		});
		events = appendObservation(events, continuation, {
			outcome: "read-complete",
		});
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "history.check-overlap" }],
		});
	});

	it("rejects resume reuse of consumed and uncertain authorization identities", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const consumedReplay = replayForbinProductionRun(result.events);
		if (!consumedReplay.valid) throw new Error("consumed boundary required");
		const consumedDigest = consumedReplay.state.authorization.digest;
		const pause: ForbinProductionOwnerDecision = {
			version: 2,
			decisionId: "pause-after-consumed",
			subject: "pause-run",
			decision: "pause",
			authorizationDigest: digest("pause-after-consumed"),
			materialGenerationDigest:
				consumedReplay.state.externalDigests.materialGeneration,
			targetEffectId: null,
		};
		const paused = appendOwnerDecision(result.events, pause);
		expect(
			replayForbinProductionRun(appendResume(paused, "named", consumedDigest)),
		).toMatchObject({
			valid: false,
			issues: [{ code: "resume.authorization-reuse" }],
		});

		const uncertainCompleted = throughWorkerCompleted({}, "unknown");
		const uncertainEvents = structuredClone(uncertainCompleted.events);
		const last = uncertainEvents.at(-1);
		if (last?.type !== "effect.observed") {
			throw new Error("uncertain reconciliation observation required");
		}
		last.observation.outcome = "indeterminate";
		const uncertainReplay = replayForbinProductionRun(uncertainEvents);
		if (!uncertainReplay.valid) throw new Error("uncertain boundary required");
		expect(
			replayForbinProductionRun(
				appendResume(
					uncertainEvents,
					"named",
					uncertainReplay.state.authorization.digest,
				),
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "resume.authorization-reuse" }],
		});
	});

	it("records explicit terminal recovery dispositions instead of trusting worker prose", () => {
		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"blocked",
		);
		let replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		result.events = evaluateAndRecordRecovery(result.events);
		replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				awaiting: "termination",
				pendingTerminal: { outcome: "blocked" },
			},
		});

		const withProse = structuredClone(completed.events);
		const bad = appendWorkerResult(
			withProse,
			completed.effect,
			"blocked",
		).events;
		const last = bad.at(-1) as unknown as { result: Record<string, unknown> };
		last.result.prose = "I think the controller should continue";
		expect(replayForbinProductionRun(bad)).toMatchObject({
			valid: false,
			issues: [{ code: "event.invalid" }],
		});
	});

	it("durably records bounded revision evidence and starts one fresh reviser", () => {
		const completed = throughWorkerCompleted();
		const rejected = splitManifest();
		rejected.children[0].criteria = ["1", "1"];
		const validator = validateForbinManifest(rejected);
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"split-proposed",
			{
				splitProposal: {
					version: 1,
					implementationEdits: false,
					manifest: rejected,
					manifestDigest: digest(rejected),
				},
			},
		);
		const replay = replayForbinProductionRun(result.events);
		if (!replay.valid || !replay.nextEffects[0])
			throw new Error("split effect");
		const lifecycleInput = {
			...splitInput(),
			manifest: rejected,
			revision: {
				requested: true,
				attempts: 0,
				rejectedManifest: rejected,
				validatorIssues: validator.issues,
				priorSignatures: [],
				semanticScopePreserved: true,
				ownerDecisionRequired: false,
				safe: true,
			},
		};
		const effect = bindForbinProductionSplitLifecycle(
			replay.nextEffects[0],
			lifecycleInput,
		);
		const intended = appendIntent(result.events, effect);
		let events = appendObservation(intended, effect, {
			outcome: "helper-complete",
		});
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: {
				splitSaga: {
					status: "revision-required",
					revisionEvidence: [{ revisionAttempt: "1/2" }],
				},
				activeRole: "gb-split-reviser",
				activePurpose: "revise-split",
				cursor: "check-host-compatibility",
			},
			nextEffects: [{ kind: "host.check-compatibility" }],
		});
		({ events } = applyEffect(events, { outcome: "compatible" }));
		({ events } = applyEffect(events, {
			outcome: "session-created",
			sessionId: "split-reviser-session",
		}));
		({ events } = applyEffect(events, { outcome: "dispatch-accepted" }));
		const revisedWorker = applyEffect(events, { outcome: "worker-completed" });
		const replacement = splitManifest();
		const semanticMutations = [
			(current: ReturnType<typeof splitManifest>) => {
				current.lineage.rootTaskId = "TASK-99";
			},
			(current: ReturnType<typeof splitManifest>) => {
				current.children[0].outcome = "Changed semantic outcome";
			},
			(current: ReturnType<typeof splitManifest>) => {
				current.children[0].criteria = ["2"];
			},
			(current: ReturnType<typeof splitManifest>) => {
				Object.assign(current.children[0], {
					inheritedPrerequisites: ["TASK-77"],
				});
			},
			(current: ReturnType<typeof splitManifest>) => {
				current.children[0].scopeExclusions = ["Changed scope exclusion"];
			},
		];
		for (const mutate of semanticMutations) {
			const changed = splitManifest();
			mutate(changed);
			expect(
				replayForbinProductionRun(
					appendWorkerResult(
						revisedWorker.events,
						revisedWorker.effect,
						"split-revised",
						{
							splitRevision: {
								version: 1,
								status: "replacement",
								attempt: 1,
								limit: 2,
								replacementManifest: changed,
								replacementManifestDigest: digest(changed),
								reasonCode: null,
								evidence: null,
							},
						},
					).events,
				),
			).toMatchObject({
				valid: false,
				issues: [{ code: "worker-result.invalid" }],
			});
		}
		events = appendWorkerResult(
			revisedWorker.events,
			revisedWorker.effect,
			"split-revised",
			{
				splitRevision: {
					version: 1,
					status: "replacement",
					attempt: 1,
					limit: 2,
					replacementManifest: replacement,
					replacementManifestDigest: digest(replacement),
					reasonCode: null,
					evidence: { correctedErrors: ["criterion.duplicate-within-child"] },
				},
			},
		).events;
		events = applyEffect(events, { outcome: "helper-complete" }).events;
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: {
				splitSaga: {
					status: "proposed",
					manifestDigest: digest(replacement),
					revisionTransition: null,
				},
				cursor: "evaluate-split",
			},
			nextEffects: [{ kind: "helper.evaluate-split" }],
		});
		events = applyEffect(events, { outcome: "helper-complete" }).events;
		expect(replayForbinProductionRun(events)).toMatchObject({
			valid: true,
			state: {
				splitSaga: {
					status: "authorized",
					authorization: { kind: "automatic" },
				},
			},
		});
	});

	it("stops repeated worker cycles when the no-progress budget is exhausted", () => {
		const progressDigest = digest("no-progress");
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
			{ progressDigest },
		);
		let reviewed = applyEffect(result.events, { outcome: "worker-completed" });
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix", {
			progressDigest,
		});
		const receipt = remediationReceipt("no-progress");
		const receiptDigest = digest(receipt);
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
			remediationReceipt: receipt,
		});
		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		result = appendWorkerResult(
			remediated.events,
			remediated.effect,
			"review-ready",
			{ progressDigest, receiptDigest },
		);
		const cleanup = applyEffect(result.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		const cleaned = appendCleanupAcknowledgement(
			cleanup.events,
			cleanup.effect,
		);
		reviewed = applyEffect(cleaned, { outcome: "worker-completed" });
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix", {
			progressDigest,
		});
		const replay = replayForbinProductionRun(result.events);

		expect(replay).toMatchObject({
			valid: true,
			state: {
				noProgressCounts: { "TASK-88.3": 3 },
				expectedRecovery: {
					transition: "worker.no-progress-exhausted",
					limit: 3,
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
	});

	it("retains no-write reports as fail-closed evidence without renewing uncertain or consumed authority", () => {
		const crossed = throughWorkerCompleted();
		const crossedResult = appendWorkerResult(
			crossed.events,
			crossed.effect,
			"handoff-assembly-no-write",
		);
		expect(replayForbinProductionRun(crossedResult.events)).toMatchObject({
			valid: true,
			state: {
				authorization: { status: "consumed", writeBoundary: "crossed" },
				expectedRecovery: {
					transition: "handoff.no-write-assembly-stop",
					disposition: "terminal-stop",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});

		const noWrite = throughWorkerCompleted({}, "unknown");
		const replayBeforeEvidence = replayForbinProductionRun(noWrite.events);
		if (!replayBeforeEvidence.valid)
			throw new Error("valid no-write boundary expected");
		const changedEvidence = {
			inputDigest: noWrite.effect.payload.inputDigest,
			baselineStateDigest: digest("baseline"),
			currentStateDigest: digest("changed"),
			authorizationDigest: replayBeforeEvidence.state.authorization.digest,
			writeBoundary: "not-reached" as const,
			writesObserved: false as const,
			authorizationConsumed: false as const,
		};
		expect(
			replayForbinProductionRun(
				appendWorkerResult(
					noWrite.events,
					noWrite.effect,
					"handoff-assembly-no-write",
					{ recoveryEvidence: changedEvidence },
				).events,
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});

		const stateDigest = digest("unchanged");
		const wrongInputEvidence = {
			...changedEvidence,
			inputDigest: digest("wrong-input"),
			baselineStateDigest: stateDigest,
			currentStateDigest: stateDigest,
		};
		expect(
			replayForbinProductionRun(
				appendWorkerResult(
					noWrite.events,
					noWrite.effect,
					"handoff-assembly-no-write",
					{ recoveryEvidence: wrongInputEvidence },
				).events,
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});

		const result = appendWorkerResult(
			noWrite.events,
			noWrite.effect,
			"handoff-assembly-no-write",
		);
		expect(replayForbinProductionRun(result.events)).toMatchObject({
			valid: true,
			state: {
				authorization: { status: "uncertain", writeBoundary: "unknown" },
				expectedRecovery: {
					transition: "handoff.no-write-assembly-stop",
					disposition: "terminal-stop",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		const stopped = evaluateAndRecordRecovery(result.events);
		expect(replayForbinProductionRun(stopped)).toMatchObject({
			valid: true,
			state: { pendingTerminal: { outcome: "blocked" } },
			nextEffects: [],
		});
	});

	it("requires exact remediation receipts before result handling or cleanup", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receipt = remediationReceipt("receipt-correct");
		const receiptDigest = digest(receipt);
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
			remediationReceipt: receipt,
		});
		const wrongEffect = next(prepared.events);
		const wrongObservation = appendObservation(
			appendIntent(prepared.events, wrongEffect),
			wrongEffect,
			{
				outcome: "worker-completed",
				receiptDigest: digest("receipt-wrong"),
			},
		);
		expect(replayForbinProductionRun(wrongObservation)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.receipt-mismatch" }],
		});

		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		expect(
			replayForbinProductionRun(
				appendWorkerResult(
					remediated.events,
					remediated.effect,
					"review-ready",
					{ receiptDigest: digest("receipt-wrong") },
				).events,
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.invalid" }],
		});
	});

	it("retries one unchanged remediation receipt once before cleanup and terminal recovery", () => {
		const completed = throughWorkerCompleted();
		let result = appendWorkerResult(
			completed.events,
			completed.effect,
			"review-ready",
		);
		const reviewed = applyEffect(result.events, {
			outcome: "worker-completed",
		});
		result = appendWorkerResult(reviewed.events, reviewed.effect, "must-fix");
		const receipt = remediationReceipt("no-write");
		const receiptDigest = digest(receipt);
		const prepared = applyEffect(result.events, {
			outcome: "bundle-prepared",
			receiptDigest,
			remediationReceipt: receipt,
		});
		const remediated = applyEffect(prepared.events, {
			outcome: "worker-completed",
			receiptDigest,
		});
		result = appendWorkerResult(
			remediated.events,
			remediated.effect,
			"handoff-assembly-no-write",
			{ receiptDigest },
		);
		let replay = replayForbinProductionRun(result.events);
		expect(replay).toMatchObject({
			valid: true,
			state: {
				expectedRecovery: {
					transition: "remediation.same-receipt-no-write-retry",
				},
			},
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		const retryEvents = evaluateAndRecordRecovery(result.events);
		const retried = applyEffect(retryEvents, {
			outcome: "worker-completed",
			receiptDigest,
		});
		result = appendWorkerResult(
			retried.events,
			retried.effect,
			"handoff-assembly-no-write",
			{ receiptDigest },
		);
		expect(replayForbinProductionRun(result.events)).toMatchObject({
			valid: true,
			state: {
				expectedRecovery: {
					transition: "remediation.no-write-recovery-exhausted",
				},
			},
			nextEffects: [{ kind: "bundle.cleanup" }],
		});
		const cleanup = applyEffect(result.events, {
			outcome: "cleanup-removed",
			resultCode: "cleanup-removed",
			receiptDigest,
		});
		let events = appendCleanupAcknowledgement(cleanup.events, cleanup.effect);
		replay = replayForbinProductionRun(events);
		expect(replay).toMatchObject({
			valid: true,
			state: { pendingCleanup: [] },
			nextEffects: [{ kind: "helper.evaluate-recovery" }],
		});
		events = evaluateAndRecordRecovery(events);
		const finalReplay = replayForbinProductionRun(events);
		if (!finalReplay.valid) throw new Error(JSON.stringify(finalReplay));
		expect(finalReplay).toMatchObject({
			valid: true,
			state: { pendingTerminal: { outcome: "blocked" } },
			nextEffects: [],
		});
	});

	it("rejects invalid result-code authority and mismatched recovery task identity", () => {
		let events: ForbinProductionRunEvent[] = [started()];
		({ events } = applyEffect(events, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events } = applyEffect(events, { outcome: "read-complete" }));
		const history = next(events);
		const invalidHistory = appendObservation(
			appendIntent(events, history),
			history,
			{ outcome: "read-complete", resultCode: "none" },
		);
		expect(replayForbinProductionRun(invalidHistory)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.result-code-invalid" }],
		});

		const completed = throughWorkerCompleted();
		const result = appendWorkerResult(
			completed.events,
			completed.effect,
			"blocked",
		);
		events = applyEffect(result.events, {
			outcome: "helper-complete",
			resultCode: "recovery-confirmed",
		}).events;
		const wrongTaskRecovery = appendRecovery(events);
		const last = wrongTaskRecovery.at(-1);
		if (last?.type !== "recovery.disposition-recorded") {
			throw new Error("recovery event expected");
		}
		last.taskId = "TASK-other";
		expect(replayForbinProductionRun(wrongTaskRecovery)).toMatchObject({
			valid: false,
			issues: [{ code: "recovery.disposition-invalid" }],
		});
	});

	it("fails closed on malformed, duplicate, stale, out-of-order, and post-terminal inputs", () => {
		const base: ForbinProductionRunEvent[] = [started()];
		const extra = { ...started(), queue: ["TASK-88.3"] };
		expect(replayForbinProductionRun([extra])).toMatchObject({
			valid: false,
			issues: [{ code: "event.invalid" }],
		});

		const effect = next(base);
		const planned = appendIntent(base, effect);
		const gap = structuredClone(planned);
		if (gap[1]) gap[1].sequence = 3;
		expect(replayForbinProductionRun(gap)).toMatchObject({
			valid: false,
			issues: [{ code: "journal.sequence-gap" }],
		});

		const stale = appendObservation(planned, effect, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		});
		if (stale[2]?.type === "effect.observed")
			stale[2].observation.generation = 2;
		expect(replayForbinProductionRun(stale)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.identity-mismatch" }],
		});

		let duplicateEvents: ForbinProductionRunEvent[] = [started()];
		({ events: duplicateEvents } = applyEffect(duplicateEvents, {
			outcome: "read-complete",
			nextTaskId: "TASK-88.3",
		}));
		({ events: duplicateEvents } = applyEffect(duplicateEvents, {
			outcome: "read-complete",
		}));
		const observations = duplicateEvents.filter(
			(event) => event.type === "effect.observed",
		);
		if (
			observations[0]?.type === "effect.observed" &&
			observations[1]?.type === "effect.observed"
		) {
			observations[1].observation.observationId =
				observations[0].observation.observationId;
		}
		expect(replayForbinProductionRun(duplicateEvents)).toMatchObject({
			valid: false,
			issues: [{ code: "observation.duplicate-identity" }],
		});

		let emptyEvents: ForbinProductionRunEvent[] = [started()];
		const compiled = applyEffect(emptyEvents, {
			outcome: "read-complete",
			nextTaskId: null,
		});
		emptyEvents = appendTermination(compiled.events);
		const postTerminal = [
			...emptyEvents,
			{
				...emptyEvents.at(-1),
				sequence: emptyEvents.length + 1,
				eventId: "after-terminal",
				previousDigest: forbinProductionEventDigest(
					emptyEvents.at(-1) as ForbinProductionRunEvent,
				),
			},
		] as ForbinProductionRunEvent[];
		expect(replayForbinProductionRun(postTerminal)).toMatchObject({
			valid: false,
			issues: [{ code: "transition.after-terminal" }],
		});
	});
});
