import { Buffer } from "node:buffer";
import {
	type ManifestValidationResult,
	validateForbinManifest,
} from "./forbin-manifest.js";
import type { ForbinMaterializationReceipt } from "./forbin-materialization-bundle.js";
import {
	type ForbinMaterializationVerificationEvidence,
	evaluateForbinMaterializationVerification,
	isForbinMaterializationVerificationEvidence,
} from "./forbin-materialization-verification.js";
import {
	canonicalBundleDigest,
	canonicalBundleJson,
} from "./forbin-private-bundle-store.js";
import type {
	ForbinRemediationBundleEvaluationResult,
	ForbinRemediationProductionCustody,
	ForbinRemediationReceipt,
} from "./forbin-remediation-bundle.js";
import {
	type ForbinSplitLifecycleResult,
	evaluateForbinSplitLifecycle,
} from "./forbin-split-lifecycle.js";

export const FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION = 2;
const PRODUCTION_RUN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export type ForbinProductionRunStage =
	| "entry"
	| "scheduling"
	| "task-work"
	| "review"
	| "documentation"
	| "finalization"
	| "terminal";

export type ForbinProductionRunGate =
	| "running"
	| "owner-paused"
	| "recovery-paused"
	| "unresolved";

export type ForbinProductionRunCursor =
	| "compile-current-backlog"
	| "refresh-pending-backlog"
	| "observe-worktree"
	| "observe-review-worktree"
	| "check-history-overlap"
	| "check-host-compatibility"
	| "create-worker-session"
	| "dispatch-worker"
	| "reconcile-worker"
	| "abort-worker"
	| "evaluate-recovery"
	| "evaluate-split"
	| "prepare-materialization"
	| "evaluate-materialization"
	| "review-task"
	| "prepare-remediation"
	| "evaluate-remediation"
	| "observe-documentation-generation"
	| "route-documentation"
	| "verify-documentation-result"
	| "observe-finalization-authority"
	| "verify-finalization-result"
	| "wait"
	| "terminate";

export interface ForbinProductionRunModes {
	reviewMode: "auto" | "ask" | "off";
	splitMode: "bounded" | "ask" | "off";
	repairMode: "bounded" | "ask" | "off";
}

export interface ForbinProductionRunRelationship {
	runId: string;
	journalDigest: string;
	relation: "depends-on" | "supersedes";
}

export type ForbinProductionPurpose =
	| "compile-run"
	| "resume-run"
	| "execute-task"
	| "reconcile-worker"
	| "abort-worker"
	| "evaluate-recovery"
	| "split-task"
	| "revise-split"
	| "materialize-split"
	| "review-task"
	| "remediate-task"
	| "document-task"
	| "finalize-task"
	| "cleanup-private-bundle"
	| "terminate-run";

export type ForbinProductionEffectKind =
	| "backlog.compile-current"
	| "backlog.refresh-pending"
	| "git.observe-worktree"
	| "history.check-overlap"
	| "host.check-compatibility"
	| "worker.create-session"
	| "worker.dispatch"
	| "worker.reconcile"
	| "worker.abort"
	| "helper.evaluate-recovery"
	| "helper.evaluate-split"
	| "bundle.prepare-materialization"
	| "bundle.evaluate-materialization"
	| "worker.review"
	| "bundle.prepare-remediation"
	| "bundle.evaluate-remediation"
	| "documentation.observe-generation"
	| "finalization.observe-authority"
	| "worker.document"
	| "bundle.cleanup";

export type ForbinProductionObservationOutcome =
	| "read-complete"
	| "compatible"
	| "session-created"
	| "dispatch-accepted"
	| "worker-pending"
	| "worker-completed"
	| "worker-aborted"
	| "worker-error"
	| "abort-accepted"
	| "helper-complete"
	| "bundle-prepared"
	| "cleanup-removed"
	| "blocked"
	| "failed"
	| "indeterminate"
	| "partial"
	| "conflict"
	| "mismatch";

export type ForbinProductionObservationResultCode =
	| "none"
	| "history-clear"
	| "history-overlap"
	| "recovery-confirmed"
	| "split-materialize"
	| "split-owner-required"
	| "split-revision-required"
	| "split-stop"
	| "materialized"
	| "materialization-stopped"
	| "documentation-verified"
	| "documentation-stale"
	| "finalization-verified"
	| "finalization-stale"
	| "cleanup-removed";

export type ForbinProductionWorkerResultStatus =
	| "done"
	| "review-ready"
	| "split-proposed"
	| "split-revised"
	| "revision-stopped"
	| "needs-split"
	| "partial"
	| "blocked"
	| "failed"
	| "unsafe"
	| "application-safety-stop"
	| "handoff-assembly-no-write"
	| "passed"
	| "must-fix"
	| "materialized"
	| "materialization-stopped"
	| "documentation-completed";

export type ForbinProductionRecoveryDisposition =
	| "automatic-recovery"
	| "pause-resume"
	| "owner-deferral"
	| "terminal-stop";

export type ForbinProductionTerminalOutcome =
	| "done"
	| "blocked"
	| "failed"
	| "unsafe"
	| "aborted";

export interface ForbinProductionEffectPayload {
	materialGenerationDigest: string;
	inputDigest: string;
	authorizationDigest: string | null;
	targetEffectId: string | null;
	receiptDigest: string | null;
	compatibilityAttestationDigest: string | null;
	parentSessionId: string | null;
	canonicalHandoffDigest: string | null;
	workerDispatchBinding: {
		effectId: string;
		generation: number;
		payloadDigest: string;
	} | null;
	/** Absolute, intent-bound monitoring policy; absent only in legacy journals. */
	workerMonitorPolicy?: ForbinProductionWorkerMonitorPolicy | null;
	/** One-based read-only reconciliation sample; absent outside monitored reads. */
	workerMonitorSample?: number | null;
	/** Durable admission history carried into each read-only sample. */
	workerAdmissionObserved?: boolean | null;
	/** Additive v2 field; absent only in journals created before split custody. */
	splitLifecycleInput?: unknown;
	/** Additive v2 field; absent only in journals created before split custody. */
	splitLifecycleInputDigest?: string | null;
	reviewRequest?: ForbinProductionReviewRequest | null;
	reviewRequestDigest?: string | null;
	remediationInput?: Record<string, unknown> | null;
	remediationInputDigest?: string | null;
	remediationCustody?: ForbinRemediationProductionCustody | null;
	remediationCustodyDigest?: string | null;
	documentationEvidence?: ForbinProductionDocumentationEvidence | null;
	documentationEvidenceDigest?: string | null;
	documentationPhase?: "pre-dispatch" | "post-result" | null;
	finalizationEvidence?: ForbinProductionFinalizationEvidence | null;
	finalizationEvidenceDigest?: string | null;
	finalizationPhase?: "pre-dispatch" | "post-result" | null;
}

export interface ForbinProductionWorkerMonitorPolicy {
	version: 1;
	dispatchEffectId: string;
	startedAtMs: number;
	admissionDeadlineMs: number;
	executionDeadlineMs: number;
	pollIntervalMs: number;
	maxSamples: number;
	resubmissionAllowed: false;
}

export type ForbinProductionWorkerLifecycleClassification =
	| "dispatch-acknowledged"
	| "acknowledgement-lost"
	| "admission-pending"
	| "admitted"
	| "running"
	| "read-transient"
	| "terminal-completed"
	| "terminal-aborted"
	| "terminal-error"
	| "ambiguous"
	| "admission-deadline"
	| "execution-deadline"
	| "sample-budget";

export interface ForbinProductionWorkerReadEvidence {
	status:
		| "ok"
		| "not-found"
		| "timeout"
		| "network-error"
		| "response-too-large"
		| "unexpected-status"
		| "unexpected-content-type"
		| "malformed";
	httpStatus: number | null;
	bytes: number | null;
	bodyDigest: string | null;
}

export interface ForbinProductionWorkerLifecycleEvidence {
	version: 1;
	dispatchEffectId: string;
	source: "dispatch" | "reconcile";
	sample: number;
	observedAtMs: number;
	classification: ForbinProductionWorkerLifecycleClassification;
	cause:
		| "timeout"
		| "network-error"
		| "response-too-large"
		| "unexpected-status"
		| "unexpected-body"
		| "read-unavailable"
		| "identity-mismatch"
		| "duplicate-identity"
		| "malformed-evidence"
		| null;
	admissionObserved: boolean;
	sessionStatus: "busy" | "retry" | "idle" | "unknown";
	assistantMessageId: string | null;
	terminal: "completed" | "aborted" | "error" | null;
	reads: {
		session: ForbinProductionWorkerReadEvidence | null;
		status: ForbinProductionWorkerReadEvidence | null;
		messageList: ForbinProductionWorkerReadEvidence | null;
		exactUser: ForbinProductionWorkerReadEvidence | null;
		exactAssistant: ForbinProductionWorkerReadEvidence | null;
	};
}

export type ForbinProductionDurableDocumentationClassification =
	| "durable-doc-drift"
	| "durable-decision-drift"
	| "managed-agents-drift";

export interface ForbinProductionDocumentationOutput {
	identity: string;
	path: string;
	baselineDigest: string;
}

export interface ForbinProductionDocumentationDependency {
	taskId: string;
	status: string;
	fingerprint: string;
}

export interface ForbinProductionDocumentationGeneration {
	version: 1;
	taskId: string;
	taskFingerprint: string;
	dependencies: ForbinProductionDocumentationDependency[];
	dependencySnapshotDigest: string;
	headCommit: string;
	repositoryObservationDigest: string;
	changedPaths: string[];
	changedPathBaselines: Array<{ path: string; digest: string }>;
	implementationEvidenceDigest: string;
	focusedVerificationDigest: string;
	durableContextDigest: string;
	durableContextBaselines: ForbinProductionDocumentationOutput[];
	outputBaselines: ForbinProductionDocumentationOutput[];
	generationDigest: string;
}

export interface ForbinProductionDocumentationProposal {
	version: 1;
	taskId: string;
	generation: ForbinProductionDocumentationGeneration;
	classifications: ForbinProductionDurableDocumentationClassification[];
	impact: "durable-drift";
	evidence: {
		durableContextDigest: string;
		focusedVerificationDigest: string;
	};
	requestedOutputs: ForbinProductionDocumentationOutput[];
	taskDependencySnapshot: ForbinProductionDocumentationDependency[];
}

export interface ForbinProductionDocumentationEvidence {
	version: 1;
	impact: "no-durable-drift" | "durable-drift";
	generation: ForbinProductionDocumentationGeneration;
	proposal: ForbinProductionDocumentationProposal | null;
}

export interface ForbinProductionDocumentationResultEvidence {
	version: 1;
	proposalDigest: string;
	generationDigest: string;
	sessionId: string;
	messageId: string;
	classification: "review-preserving" | "review-invalidating";
	outputs: Array<{
		identity: string;
		path: string;
		baselineDigest: string;
		resultDigest: string;
		outcome: "updated" | "verified-current";
	}>;
	changedPaths: string[];
	verificationDigest: string;
}

export interface ForbinProductionDocumentationVerification {
	version: 1;
	phase: "pre-dispatch" | "post-result";
	valid: boolean;
	taskFingerprint: string;
	dependencySnapshotDigest: string;
	headCommit: string;
	repositoryObservationDigest: string;
	changedPaths: string[];
	changedPathDigests: Array<{ path: string; digest: string }>;
	outputDigests: Array<{ identity: string; path: string; digest: string }>;
	issues: string[];
}

export interface ForbinProductionFinalizationTaskSnapshot {
	taskId: string;
	status: string;
	parentTaskId: string | null;
	dependencyTaskIds: string[];
	subtaskIds: string[];
	modifiedPaths: string[];
	generatedChildProvenance: string | null;
	criteria: Array<{ index: number; text: string; checked: boolean }>;
	fingerprint: string;
}

export interface ForbinProductionFinalizationEvidence {
	version: 1;
	runId: string;
	generation: number;
	taskId: string;
	finalizationIdentity: string;
	repositoryIdentityDigest: string;
	task: ForbinProductionFinalizationTaskSnapshot;
	dependencies: ForbinProductionDocumentationDependency[];
	dependencySnapshotDigest: string;
	relationships: ForbinProductionDocumentationDependency[];
	relationshipSnapshotDigest: string;
	review:
		| { kind: "passed-review"; requestDigest: string; evidenceDigest: string }
		| {
				kind: "review-bypass";
				reviewMode: "off";
				basis: "policy-off";
				evidenceDigest: string;
		  };
	verification: {
		implementationEvidenceDigest: string;
		focusedVerificationDigest: string;
	};
	documentation: {
		status: "no-drift-verified" | "verified";
		evidenceDigest: string;
		acknowledgementDigest: string;
	};
	repository: {
		headCommit: string;
		observationDigest: string;
		changedPaths: string[];
		changedPathBaselines: Array<{ path: string; digest: string }>;
	};
	envelopeDigest: string;
}

export interface ForbinProductionFinalizationVerification {
	version: 1;
	phase: "pre-dispatch" | "post-result";
	valid: boolean;
	task: ForbinProductionFinalizationTaskSnapshot;
	dependencySnapshotDigest: string;
	relationshipSnapshotDigest: string;
	repositoryObservationDigest: string;
	changedPaths: string[];
	changedPathDigests: Array<{ path: string; digest: string }>;
	finalizationIdentity: string;
	issues: string[];
}

export interface ForbinProductionFinalizationResultEvidence {
	version: 1;
	finalizationIdentity: string;
	envelopeDigest: string;
	checkedCriteria: number[];
	finalSummaryDigest: string;
	taskId: string;
	status: "Done";
	ownedResourceIds: [];
	cleanupAbsenceDigest: string;
}

export interface ForbinProductionReviewRequest {
	version: 1;
	runId: string;
	generation: number;
	taskId: string;
	reviewPass: number;
	repositoryObservationDigest: string;
	implementationEvidenceDigest: string;
	implementationWorkerIdentity: string;
	reviewerIdentity: string;
}

export interface ForbinProductionReviewEvidence {
	version: 1;
	requestDigest: string;
	reviewerIdentity: string;
	outcome: "passed" | "must-fix";
	findings: Record<string, unknown>[];
}

export interface ForbinProductionRemediationEvidence {
	version: 1;
	receiptDigest: string;
	classification: "meaning-preserving" | "meaning-changing";
	baselineReviewRequestDigest: string;
	baselineRepositoryDigest: string;
	implementationEvidenceDigest: string;
	changedPaths: string[];
	verificationDigest: string;
}

export interface ForbinProductionSplitProposalEvidence {
	version: 1;
	implementationEdits: false;
	manifest: unknown;
	manifestDigest: string;
}

export interface ForbinProductionSplitEvaluationEvidence {
	version: 1;
	input: unknown;
	inputDigest: string;
	manifestValidation: ManifestValidationResult;
	manifestValidationDigest: string;
	result: ForbinSplitLifecycleResult;
	resultDigest: string;
}

export type ForbinProductionSplitAuthorizationKind =
	| "automatic"
	| "approved-and-run"
	| "approved-create-and-stop";

export interface ForbinProductionSplitAuthorization {
	kind: ForbinProductionSplitAuthorizationKind;
	attemptToken: string;
	manifestDigest: string;
	validatorResultDigest: string;
	relevantStateDigest: string;
	authorizationDigest: string;
	status: "available" | "consumed" | "uncertain" | "invalidated";
	writeBoundary: "not-reached" | "crossed" | "unknown";
}

export interface ForbinProductionEffect {
	version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
	effectId: string;
	runId: string;
	generation: number;
	sequence: number;
	taskId: string | null;
	role: string;
	purpose: ForbinProductionPurpose;
	kind: ForbinProductionEffectKind;
	sessionId: string | null;
	messageId: string | null;
	payload: ForbinProductionEffectPayload;
	payloadDigest: string;
	writeCapable: boolean;
}

export interface ForbinProductionObservation {
	version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
	observationId: string;
	effectId: string;
	runId: string;
	generation: number;
	taskId: string | null;
	role: string;
	purpose: ForbinProductionPurpose;
	kind: ForbinProductionEffectKind;
	payloadDigest: string;
	outcome: ForbinProductionObservationOutcome;
	resultCode: ForbinProductionObservationResultCode;
	evidenceDigest: string;
	resultDigest: string;
	sessionId: string | null;
	messageId: string | null;
	nextTaskId: string | null;
	receiptDigest: string | null;
	writeBoundary: "not-reached" | "crossed" | "unknown";
	writesObserved: boolean;
	/** Exact helper evidence; absent only in legacy production-v2 journals. */
	splitEvaluation?: ForbinProductionSplitEvaluationEvidence | null;
	/** Exact opaque receipt; present only after materialization preparation. */
	materializationReceipt?: ForbinMaterializationReceipt | null;
	/** Exact authoritative child-provenance reread and deterministic result. */
	materializationVerification?: ForbinMaterializationVerificationEvidence | null;
	/** Exact opaque receipt; present only after remediation preparation. */
	remediationReceipt?: ForbinRemediationReceipt | null;
	/** Exact receipt evaluation consumed before remediation worker dispatch. */
	remediationEvaluation?: ForbinRemediationBundleEvaluationResult | null;
	documentationVerification?: ForbinProductionDocumentationVerification | null;
	finalizationVerification?: ForbinProductionFinalizationVerification | null;
	/** Bounded readable dispatch/reconciliation evidence; no response bodies. */
	workerLifecycle?: ForbinProductionWorkerLifecycleEvidence | null;
}

export interface ForbinProductionSplitRevisionResult {
	version: 1;
	status: "replacement" | "revision-stopped";
	attempt: number;
	limit: number;
	replacementManifest: unknown | null;
	replacementManifestDigest: string | null;
	reasonCode: string | null;
	evidence: unknown | null;
}

export interface ForbinProductionMaterializationResult {
	version: 1;
	receipt: ForbinMaterializationReceipt;
	receiptDigest: string;
	helperInputDigest: string;
	helperResultDigest: string;
	writeOutcome:
		| "none"
		| "complete"
		| "partial"
		| "conflict"
		| "mismatch"
		| "unknown";
	createdTaskIds: string[];
}

export interface ForbinProductionWorkerResult {
	version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
	resultId: string;
	effectId: string;
	runId: string;
	generation: number;
	taskId: string;
	role: string;
	purpose:
		| "execute-task"
		| "revise-split"
		| "materialize-split"
		| "review-task"
		| "remediate-task"
		| "document-task"
		| "finalize-task";
	payloadDigest: string;
	status: ForbinProductionWorkerResultStatus;
	controlDigest: string;
	progressDigest: string;
	receiptDigest: string | null;
	writeBoundary: "not-reached" | "crossed" | "unknown";
	writesObserved: boolean;
	recoveryEvidence: {
		inputDigest: string;
		baselineStateDigest: string;
		currentStateDigest: string;
		authorizationDigest: string;
		writeBoundary: "not-reached";
		writesObserved: false;
		authorizationConsumed: false;
	} | null;
	/** Exact pre-edit proposal; absent only in legacy production-v2 journals. */
	splitProposal?: ForbinProductionSplitProposalEvidence | null;
	splitRevision?: ForbinProductionSplitRevisionResult | null;
	materialization?: ForbinProductionMaterializationResult | null;
	reviewEvidence?: ForbinProductionReviewEvidence | null;
	remediationEvidence?: ForbinProductionRemediationEvidence | null;
	documentationEvidence?: ForbinProductionDocumentationEvidence | null;
	documentationResultEvidence?: ForbinProductionDocumentationResultEvidence | null;
	finalizationResultEvidence?: ForbinProductionFinalizationResultEvidence | null;
}

export interface ForbinProductionOwnerDecision {
	version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
	decisionId: string;
	subject:
		| "pause-run"
		| "abort-worker"
		| "split-approval"
		| "review-approval"
		| "remediation-approval";
	decision: "approve" | "decline" | "defer" | "pause";
	authorizationDigest: string;
	materialGenerationDigest: string;
	targetEffectId: string | null;
	/** Required for split approval and forbidden for every other subject. */
	splitAuthorizationKind?:
		| "approved-and-run"
		| "approved-create-and-stop"
		| null;
}

export interface ForbinProductionRecoveryRecord {
	version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
	recoveryId: string;
	transition: string;
	disposition: ForbinProductionRecoveryDisposition;
	inputDigest: string;
	budgetKey: string;
	attempt: number;
	limit: number | null;
	downstream: "preserves" | "skips" | "barrier";
}

export interface ForbinProductionCleanupAcknowledgement {
	version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
	acknowledgementId: string;
	receiptDigest: string;
	sourceEffectId: string;
	cleanupEffectId: string;
	resultDigest: string;
	rereadDigest: string;
	status: "acknowledged";
}

interface ForbinProductionEventBase {
	version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
	type: string;
	sequence: number;
	eventId: string;
	previousDigest: string | null;
	runId: string;
	generation: number;
	taskId: string | null;
	role: string;
	purpose: ForbinProductionPurpose;
	effectId: string | null;
	payloadDigest: string;
}

export interface ForbinProductionRunStartedEvent
	extends ForbinProductionEventBase {
	type: "run.started";
	sequence: 1;
	previousDigest: null;
	taskId: null;
	role: "controller";
	purpose: "compile-run";
	effectId: null;
	payload: {
		requestedTaskIds: string[];
		modes: ForbinProductionRunModes;
		repositoryIdentityDigest: string;
		parentSessionId: string;
		authorizationDigest: string;
		materialGenerationDigest: string;
		/** Explicit retention relationships; absent in legacy production-v2 journals. */
		runRelationships?: ForbinProductionRunRelationship[];
	};
}

export interface ForbinProductionRunResumedEvent
	extends ForbinProductionEventBase {
	type: "run.resumed";
	role: "owner";
	purpose: "resume-run";
	effectId: null;
	payload: {
		resumeKind: "named" | "correction-plus-resume";
		requestedTaskIds: string[];
		modes: ForbinProductionRunModes;
		parentSessionId: string;
		authorizationDigest: string;
		materialGenerationDigest: string;
		pendingStructureDigest: string;
		correctionTaskId: string | null;
		resumeEnvelopeDigest: string | null;
	};
}

export interface ForbinProductionEffectIntentEvent
	extends ForbinProductionEventBase {
	type: "effect.intent-recorded";
	effect: ForbinProductionEffect;
}

export interface ForbinProductionEffectObservedEvent
	extends ForbinProductionEventBase {
	type: "effect.observed";
	observation: ForbinProductionObservation;
}

export interface ForbinProductionWorkerResultEvent
	extends ForbinProductionEventBase {
	type: "worker.result-recorded";
	result: ForbinProductionWorkerResult;
}

export interface ForbinProductionOwnerDecisionEvent
	extends ForbinProductionEventBase {
	type: "owner.decision-recorded";
	role: "owner";
	decision: ForbinProductionOwnerDecision;
}

export interface ForbinProductionRecoveryDispositionEvent
	extends ForbinProductionEventBase {
	type: "recovery.disposition-recorded";
	role: "controller";
	purpose: "evaluate-recovery";
	recovery: ForbinProductionRecoveryRecord;
}

export interface ForbinProductionCleanupAcknowledgedEvent
	extends ForbinProductionEventBase {
	type: "cleanup.acknowledged";
	role: "controller";
	purpose: "cleanup-private-bundle";
	acknowledgement: ForbinProductionCleanupAcknowledgement;
}

export interface ForbinProductionRunTerminatedEvent
	extends ForbinProductionEventBase {
	type: "run.terminated";
	role: "controller";
	purpose: "terminate-run";
	effectId: null;
	outcome: ForbinProductionTerminalOutcome;
	reasonDigest: string;
}

export type ForbinProductionRunEvent =
	| ForbinProductionRunStartedEvent
	| ForbinProductionRunResumedEvent
	| ForbinProductionEffectIntentEvent
	| ForbinProductionEffectObservedEvent
	| ForbinProductionWorkerResultEvent
	| ForbinProductionOwnerDecisionEvent
	| ForbinProductionRecoveryDispositionEvent
	| ForbinProductionCleanupAcknowledgedEvent
	| ForbinProductionRunTerminatedEvent;

interface ForbinProductionExpectedRecovery {
	transition: string;
	disposition: ForbinProductionRecoveryDisposition;
	inputDigest: string;
	budgetKey: string;
	attempt: number;
	limit: number | null;
	downstream: "preserves" | "skips" | "barrier";
	nextCursor: ForbinProductionRunCursor | null;
	terminalOutcome: ForbinProductionTerminalOutcome | null;
	reasonDigest: string;
}

interface ForbinProductionExpectedOwnerDecision {
	subject: "split-approval" | "review-approval" | "remediation-approval";
	targetEffectId: string;
	inputDigest: string;
}

export interface ForbinProductionSplitSagaState {
	origin: {
		runId: string;
		generation: number;
		effectId: string;
		taskId: string;
		resultId: string;
	};
	proposal: ForbinProductionSplitProposalEvidence;
	effectiveManifest: unknown;
	manifestDigest: string;
	manifestValidation: ManifestValidationResult | null;
	lifecycleInput: unknown | null;
	lifecycleInputDigest: string | null;
	lifecycleResult: ForbinSplitLifecycleResult | null;
	lifecycleResultDigest: string | null;
	revisionEvidence: Array<{
		inputDigest: string;
		resultDigest: string;
		revisionAttempt: string | null;
	}>;
	revisionTransition: {
		rejectedManifest: unknown;
		validatorIssues: unknown[];
		attempts: number;
		priorSignatures: string[];
		replacementManifest: unknown | null;
	} | null;
	materializationRecoveryAttempts: number;
	materializationVerification: {
		receiptDigest: string;
		materializationResultDigest: string;
		createdTaskIds: string[];
		verificationResultDigest: string | null;
		backlogEvidenceDigest: string | null;
		status:
			| "reported"
			| "verified"
			| "rejected"
			| "cleaned"
			| "create-and-stop-paused";
	} | null;
	authorization: ForbinProductionSplitAuthorization | null;
	status:
		| "proposed"
		| "evaluated"
		| "revision-required"
		| "authorized"
		| "legacy-evidence-blocked";
}

interface ForbinProductionPendingCleanup {
	receiptDigest: string;
	receipt?: ForbinMaterializationReceipt | ForbinRemediationReceipt;
	sourceEffectId: string;
	resultDigest: string | null;
	ready: boolean;
	afterCursor: ForbinProductionRunCursor;
	cleanupEffectId: string | null;
	suspendedRecovery: ForbinProductionExpectedRecovery | null;
}

export interface ForbinProductionRunState {
	version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
	runId: string;
	generation: number;
	requestedTaskIds: string[];
	modes: ForbinProductionRunModes;
	repositoryIdentityDigest: string;
	parentSessionId: string;
	stage: ForbinProductionRunStage;
	gate: ForbinProductionRunGate;
	cursor: ForbinProductionRunCursor;
	sequence: number;
	lastEventDigest: string;
	eventIds: string[];
	observationIds: string[];
	resultIds: string[];
	decisionIds: string[];
	recoveryIds: string[];
	acknowledgementIds: string[];
	authorization: {
		digest: string;
		status: "available" | "reserved" | "consumed" | "uncertain";
		writeBoundary: "not-reached" | "crossed" | "unknown";
	};
	terminalAuthorizationDigests: string[];
	correctionResume: {
		correctionTaskId: string;
		envelopeDigest: string;
		status: "available" | "consumed";
	} | null;
	effects: Array<{
		effect: ForbinProductionEffect;
		status:
			| "intent-recorded"
			| "observed"
			| "unresolved"
			| "resolved-by-evidence";
		observation: ForbinProductionObservation | null;
		resolutionEffectId: string | null;
	}>;
	outstandingEffectId: string | null;
	unresolvedEffectIds: string[];
	rootUnresolvedEffectId: string | null;
	resumeTargetEffectId: string | null;
	activeTaskId: string | null;
	activeRole: string;
	activePurpose: ForbinProductionPurpose;
	touchedTaskIds: string[];
	worker: {
		sessionId: string | null;
		messageId: string | null;
		parentSessionId: string | null;
		canonicalHandoffDigest: string | null;
		status:
			| "not-created"
			| "created"
			| "dispatch-planned"
			| "running"
			| "admitted"
			| "indeterminate"
			| "completed"
			| "aborted"
			| "error";
		lifecycle: {
			policy: ForbinProductionWorkerMonitorPolicy;
			samples: number;
			latestClassification: ForbinProductionWorkerLifecycleClassification;
			latestCause: ForbinProductionWorkerLifecycleEvidence["cause"];
			admissionObserved: boolean;
			assistantMessageId: string | null;
			stopReason:
				| "admission-deadline"
				| "execution-deadline"
				| "sample-budget"
				| "ambiguous"
				| null;
		} | null;
	};
	externalDigests: {
		materialGeneration: string;
		backlog: string | null;
		pendingStructure: string | null;
		worktree: string | null;
		history: string | null;
		hostCompatibility: string | null;
	};
	lastWorkerResult: ForbinProductionWorkerResult | null;
	splitSaga: ForbinProductionSplitSagaState | null;
	awaiting:
		| "worker-result"
		| "owner-decision"
		| "recovery-disposition"
		| "cleanup-acknowledgement"
		| "materialization-verification"
		| "termination"
		| null;
	expectedOwnerDecision: ForbinProductionExpectedOwnerDecision | null;
	expectedRecovery: ForbinProductionExpectedRecovery | null;
	retryCounters: Record<string, number>;
	progressDigests: Record<string, string>;
	noProgressCounts: Record<string, number>;
	review: {
		passes: number;
		requests: ForbinProductionReviewRequest[];
		reviewerIdentities: string[];
		invalidatedRequestDigests: string[];
		passedRequestDigests: string[];
	};
	remediation: {
		attempts: number;
		findingKeySets: string[][];
		authorization: {
			kind: "automatic" | "approved";
			evidenceDigest: string | null;
		} | null;
		outcomes: Array<{
			receiptDigest: string;
			classification: ForbinProductionRemediationEvidence["classification"];
			evidenceDigest: string;
			baselineReviewRequestDigest: string;
			baselineRepositoryDigest: string;
			implementationEvidenceDigest: string;
			postRemediationRepositoryDigest: string | null;
			invalidatedReviewRequestDigests: string[];
			cleanupAcknowledgementId: string | null;
		}>;
	};
	documentation: {
		evidence: ForbinProductionDocumentationEvidence | null;
		evidenceDigest: string | null;
		preDispatchVerificationDigest: string | null;
		proposalDigest: string | null;
		dispatchEffectId: string | null;
		resultEvidence: ForbinProductionDocumentationResultEvidence | null;
		postResultVerificationDigest: string | null;
		invalidatedReviewRequestDigests: string[];
		status:
			| "unclassified"
			| "carried"
			| "no-drift-verified"
			| "dispatch-ready"
			| "dispatched"
			| "reported"
			| "verified"
			| "review-required"
			| "blocked";
	};
	finalization: {
		evidence: ForbinProductionFinalizationEvidence | null;
		evidenceDigest: string | null;
		preDispatchVerificationDigest: string | null;
		dispatchEffectId: string | null;
		resultEvidence: ForbinProductionFinalizationResultEvidence | null;
		postResultVerificationDigest: string | null;
		status:
			| "unobserved"
			| "dispatch-ready"
			| "dispatched"
			| "reported"
			| "verified"
			| "blocked";
	};
	pendingCleanup: ForbinProductionPendingCleanup[];
	pause: {
		subject: string;
		evidenceDigest: string;
		kind:
			| "owner-pause"
			| "approval-required"
			| "deferred-approval"
			| "recovery";
		continuationStage: ForbinProductionRunStage | null;
		continuationCursor: ForbinProductionRunCursor | null;
	} | null;
	pendingTerminal: {
		outcome: ForbinProductionTerminalOutcome;
		reasonDigest: string;
	} | null;
	terminal: {
		outcome: ForbinProductionTerminalOutcome;
		reasonDigest: string;
		reconciled: boolean;
	} | null;
}

export interface ForbinProductionProtocolIssue {
	code: string;
	path: string;
	message: string;
	disposition: "terminal-stop";
}

export type ForbinProductionReplayResult =
	| {
			version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
			valid: true;
			state: ForbinProductionRunState;
			nextEffects: ForbinProductionEffect[];
			stateDigest: string;
			issues: [];
	  }
	| {
			version: typeof FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION;
			valid: false;
			state: null;
			nextEffects: [];
			stateDigest: null;
			issues: ForbinProductionProtocolIssue[];
	  };

export function canonicalForbinProductionRunJson(value: unknown): string {
	return canonicalBundleJson(value);
}

export function forbinProductionRunDigest(value: unknown): string {
	return canonicalBundleDigest(value);
}

/** Canonical content digest for exact repository file bytes. */
export function forbinProductionFileBytesDigest(
	value: string | Uint8Array,
): string {
	const bytes = typeof value === "string" ? Buffer.from(value, "utf8") : value;
	return forbinProductionRunDigest({
		version: 1,
		kind: "forbin-production.file-bytes",
		encoding: "base64",
		data: Buffer.from(bytes).toString("base64"),
	});
}

export function forbinProductionEventDigest(
	event: ForbinProductionRunEvent,
): string {
	return forbinProductionRunDigest(event);
}

export function forbinProductionPayloadDigest(
	payload: ForbinProductionEffectPayload,
): string {
	return forbinProductionRunDigest(payload);
}

/**
 * Specializes the reducer-derived dispatch intent with the exact canonical
 * handoff that will be sent to OpenCode. The specialized effect is the value
 * that must be durably recorded before transport I/O.
 */
export function bindForbinProductionCanonicalHandoff(
	effect: ForbinProductionEffect,
	canonicalHandoff: unknown,
): ForbinProductionEffect {
	if (
		effect.kind !== "worker.dispatch" ||
		effect.payload.canonicalHandoffDigest !== null
	) {
		throw new Error(
			"Canonical handoff binding requires one unbound worker.dispatch effect.",
		);
	}
	const payload: ForbinProductionEffectPayload = {
		...effect.payload,
		canonicalHandoffDigest: forbinProductionRunDigest(canonicalHandoff),
	};
	return {
		...effect,
		payload,
		payloadDigest: forbinProductionPayloadDigest(payload),
	};
}

/** Binds the one non-repeatable dispatch to absolute monitoring limits. */
export function bindForbinProductionWorkerMonitorPolicy(
	effect: ForbinProductionEffect,
	input: {
		startedAtMs: number;
		admissionDeadlineMs: number;
		executionDeadlineMs: number;
		pollIntervalMs: number;
		maxSamples: number;
	},
): ForbinProductionEffect {
	if (
		effect.kind !== "worker.dispatch" ||
		effect.payload.workerMonitorPolicy != null ||
		!validWorkerMonitorTimes(input)
	) {
		throw new Error(
			"Worker monitoring requires one unbound dispatch and bounded absolute deadlines.",
		);
	}
	const policy: ForbinProductionWorkerMonitorPolicy = {
		version: 1,
		dispatchEffectId: effect.effectId,
		...input,
		resubmissionAllowed: false,
	};
	const payload: ForbinProductionEffectPayload = {
		...effect.payload,
		workerMonitorPolicy: policy,
		workerMonitorSample: null,
		workerAdmissionObserved: null,
	};
	return {
		...effect,
		payload,
		payloadDigest: forbinProductionPayloadDigest(payload),
	};
}

/**
 * Specializes the reducer-derived split helper intent with the exact lifecycle
 * generation that must be journaled before evaluation. The controller may
 * assemble this value from fresh reads, but replay never reconstructs it.
 */
export function bindForbinProductionSplitLifecycle(
	effect: ForbinProductionEffect,
	lifecycleInput: unknown,
): ForbinProductionEffect {
	if (
		effect.kind !== "helper.evaluate-split" ||
		effect.payload.splitLifecycleInputDigest !== null
	) {
		throw new Error(
			"Split lifecycle binding requires one unbound helper.evaluate-split effect.",
		);
	}
	if (!isRecord(lifecycleInput)) {
		throw new Error("Split lifecycle input must be one exact object envelope.");
	}
	const payload: ForbinProductionEffectPayload = {
		...effect.payload,
		splitLifecycleInput: lifecycleInput,
		splitLifecycleInputDigest: forbinProductionRunDigest(lifecycleInput),
	};
	return {
		...effect,
		payload,
		payloadDigest: forbinProductionPayloadDigest(payload),
	};
}

/** Binds one exact evaluator generation and its runtime custody before bundle I/O. */
export function bindForbinProductionRemediationGeneration(
	effect: ForbinProductionEffect,
	remediationInput: Record<string, unknown>,
	remediationCustody: ForbinRemediationProductionCustody,
): ForbinProductionEffect {
	if (
		effect.kind !== "bundle.prepare-remediation" ||
		effect.payload.remediationInputDigest !== null ||
		effect.payload.remediationCustodyDigest !== null
	) {
		throw new Error(
			"Remediation generation binding requires one unbound bundle.prepare-remediation effect.",
		);
	}
	const payload: ForbinProductionEffectPayload = {
		...effect.payload,
		remediationInput: structuredClone(remediationInput),
		remediationInputDigest: forbinProductionRunDigest(remediationInput),
		remediationCustody: structuredClone(remediationCustody),
		remediationCustodyDigest: forbinProductionRunDigest(remediationCustody),
	};
	return {
		...effect,
		payload,
		payloadDigest: forbinProductionPayloadDigest(payload),
	};
}

/** Binds one fresh authoritative finalization generation before its reread. */
export function bindForbinProductionFinalizationEvidence(
	effect: ForbinProductionEffect,
	evidence: ForbinProductionFinalizationEvidence,
): ForbinProductionEffect {
	if (
		effect.kind !== "finalization.observe-authority" ||
		effect.payload.finalizationEvidenceDigest !== null
	) {
		throw new Error(
			"Finalization authority binding requires one unbound pre-dispatch observation effect.",
		);
	}
	const payload: ForbinProductionEffectPayload = {
		...effect.payload,
		finalizationEvidence: structuredClone(evidence),
		finalizationEvidenceDigest: forbinProductionRunDigest(evidence),
	};
	return {
		...effect,
		payload,
		payloadDigest: forbinProductionPayloadDigest(payload),
	};
}

/** Structural production-v2 worker-result decoder shared by host adapters. */
export function decodeForbinProductionWorkerResult(
	value: unknown,
): ForbinProductionWorkerResult | null {
	return parseWorkerResult(value) ? value : null;
}

export function replayForbinProductionRun(
	input: unknown,
): ForbinProductionReplayResult {
	if (!Array.isArray(input) || input.length === 0) {
		return invalid("journal.empty", "$", "Run journal must contain events.");
	}
	const events: ForbinProductionRunEvent[] = [];
	for (const [index, value] of input.entries()) {
		const event = parseEvent(value);
		if (!event) {
			return invalid(
				"event.invalid",
				`$[${index}]`,
				"Event must use one exact production-v2 shape and canonical payload identity.",
			);
		}
		events.push(event);
	}
	const started = events[0];
	if (started?.type !== "run.started") {
		return invalid(
			"journal.first-event-invalid",
			"$[0].type",
			"The first event must be run.started.",
		);
	}
	let state = initialState(started);
	const parentSessionIds = new Set([started.payload.parentSessionId]);
	let previousDigest = forbinProductionEventDigest(started);
	for (let index = 1; index < events.length; index += 1) {
		const event = events[index];
		if (!event) continue;
		if (event.sequence !== index + 1) {
			return invalid(
				"journal.sequence-gap",
				`$[${index}].sequence`,
				"Event sequence must be contiguous and one-based.",
			);
		}
		if (event.previousDigest !== previousDigest) {
			return invalid(
				"journal.digest-chain-mismatch",
				`$[${index}].previousDigest`,
				"Event previousDigest must bind the exact prior event.",
			);
		}
		if (state.eventIds.includes(event.eventId)) {
			return invalid(
				"journal.duplicate-event",
				`$[${index}].eventId`,
				"Event identities must be unique.",
			);
		}
		const applied = applyEvent(state, event, parentSessionIds);
		if ("issue" in applied) return invalid(...applied.issue);
		state = applied.state;
		if (event.type === "run.resumed") {
			parentSessionIds.add(event.payload.parentSessionId);
		}
		previousDigest = forbinProductionEventDigest(event);
	}
	state.lastEventDigest = previousDigest;
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		valid: true,
		state,
		nextEffects: deriveForbinProductionNextEffects(state),
		stateDigest: forbinProductionRunDigest(state),
		issues: [],
	};
}

export function deriveForbinProductionNextEffects(
	state: ForbinProductionRunState,
): ForbinProductionEffect[] {
	if (
		state.terminal !== null ||
		state.outstandingEffectId !== null ||
		state.gate !== "running" ||
		state.awaiting !== null
	) {
		return [];
	}
	const cleanup = state.pendingCleanup.find(
		(item) => item.ready && item.cleanupEffectId === null,
	);
	if (cleanup) {
		return [
			buildEffect(state, {
				kind: "bundle.cleanup",
				purpose: "cleanup-private-bundle",
				role: "controller",
				taskId: state.activeTaskId,
				targetEffectId: cleanup.sourceEffectId,
				receiptDigest: cleanup.receiptDigest,
			}),
		];
	}
	const descriptor = descriptorForCursor(state);
	return descriptor ? [buildEffect(state, descriptor)] : [];
}

function descriptorForCursor(state: ForbinProductionRunState): {
	kind: ForbinProductionEffectKind;
	purpose: ForbinProductionPurpose;
	role: string;
	taskId: string | null;
	targetEffectId?: string | null;
	receiptDigest?: string | null;
} | null {
	const taskId = state.activeTaskId;
	switch (state.cursor) {
		case "compile-current-backlog":
			return {
				kind: "backlog.compile-current",
				purpose: "compile-run",
				role: "controller",
				taskId: null,
			};
		case "refresh-pending-backlog":
			return {
				kind: "backlog.refresh-pending",
				purpose: "resume-run",
				role: "controller",
				taskId,
			};
		case "observe-worktree":
		case "observe-review-worktree":
			return {
				kind: "git.observe-worktree",
				purpose:
					state.cursor === "observe-review-worktree"
						? "review-task"
						: state.activePurpose,
				role: "controller",
				taskId,
			};
		case "check-history-overlap":
			return {
				kind: "history.check-overlap",
				purpose:
					state.resumeTargetEffectId === null
						? state.activePurpose
						: "resume-run",
				role: "controller",
				taskId,
				targetEffectId: state.resumeTargetEffectId,
			};
		case "check-host-compatibility":
			return {
				kind: "host.check-compatibility",
				purpose: state.activePurpose,
				role: state.activeRole,
				taskId,
			};
		case "create-worker-session":
			return {
				kind: "worker.create-session",
				purpose: state.activePurpose,
				role: state.activeRole,
				taskId,
			};
		case "dispatch-worker":
			return {
				kind: "worker.dispatch",
				purpose: state.activePurpose,
				role: state.activeRole,
				taskId,
			};
		case "reconcile-worker": {
			const targetEffectId =
				state.resumeTargetEffectId ?? latestEffectId(state, "worker.dispatch");
			const target = targetEffectId
				? effectEntry(state, targetEffectId)?.effect
				: null;
			return {
				kind: "worker.reconcile",
				purpose: target?.purpose ?? state.activePurpose,
				role: target?.role ?? state.activeRole,
				taskId: target?.taskId ?? taskId,
				targetEffectId: target?.effectId ?? null,
			};
		}
		case "abort-worker":
			return {
				kind: "worker.abort",
				purpose: "abort-worker",
				role: state.activeRole,
				taskId,
				targetEffectId: latestEffectId(state, "worker.dispatch"),
			};
		case "evaluate-recovery":
			return {
				kind: "helper.evaluate-recovery",
				purpose: "evaluate-recovery",
				role: "controller",
				taskId,
				targetEffectId: state.lastWorkerResult?.effectId ?? null,
			};
		case "evaluate-split":
			return {
				kind: "helper.evaluate-split",
				purpose: "split-task",
				role: "controller",
				taskId,
			};
		case "prepare-materialization":
			return {
				kind: "bundle.prepare-materialization",
				purpose: "materialize-split",
				role: "controller",
				taskId,
			};
		case "evaluate-materialization": {
			const pending = latestUnreadyCleanup(state);
			return pending
				? {
						kind: "bundle.evaluate-materialization",
						purpose: "materialize-split",
						role: "controller",
						taskId,
						targetEffectId: pending.sourceEffectId,
						receiptDigest: pending.receiptDigest,
					}
				: null;
		}
		case "review-task":
			if (!state.activeTaskId || !state.lastWorkerResult) return null;
			return {
				kind: "worker.review",
				purpose: "review-task",
				role: "gb-reviewer",
				taskId,
			};
		case "prepare-remediation":
			return {
				kind: "bundle.prepare-remediation",
				purpose: "remediate-task",
				role: "controller",
				taskId,
				targetEffectId: state.resumeTargetEffectId,
			};
		case "evaluate-remediation": {
			const pending = latestUnreadyCleanup(state);
			return pending
				? {
						kind: "bundle.evaluate-remediation",
						purpose: "remediate-task",
						role: "gb-builder",
						taskId,
						targetEffectId: pending.sourceEffectId,
						receiptDigest: pending.receiptDigest,
					}
				: null;
		}
		case "observe-documentation-generation":
		case "verify-documentation-result":
			return {
				kind: "documentation.observe-generation",
				purpose: "document-task",
				role: "controller",
				taskId,
			};
		case "route-documentation":
			if (!state.documentation.evidence?.proposal) return null;
			return {
				kind: "worker.document",
				purpose: "document-task",
				role: "scribe",
				taskId,
			};
		case "observe-finalization-authority":
		case "verify-finalization-result":
			return {
				kind: "finalization.observe-authority",
				purpose: "finalize-task",
				role: "controller",
				taskId,
			};
		default:
			return null;
	}
}

function buildEffect(
	state: ForbinProductionRunState,
	descriptor: {
		kind: ForbinProductionEffectKind;
		purpose: ForbinProductionPurpose;
		role: string;
		taskId: string | null;
		targetEffectId?: string | null;
		receiptDigest?: string | null;
	},
): ForbinProductionEffect {
	const sequence = state.sequence + 1;
	const parentSessionId =
		descriptor.kind === "worker.create-session"
			? state.parentSessionId
			: workerEffectKinds.includes(descriptor.kind)
				? state.worker.parentSessionId
				: null;
	const canonicalHandoffDigest = ["worker.reconcile", "worker.abort"].includes(
		descriptor.kind,
	)
		? state.worker.canonicalHandoffDigest
		: null;
	const dispatchTarget = descriptor.targetEffectId
		? effectEntry(state, descriptor.targetEffectId)?.effect
		: null;
	const workerDispatchBinding =
		["worker.reconcile", "worker.abort"].includes(descriptor.kind) &&
		dispatchTarget?.kind === "worker.dispatch"
			? {
					effectId: dispatchTarget.effectId,
					generation: dispatchTarget.generation,
					payloadDigest: dispatchTarget.payloadDigest,
				}
			: null;
	const payload: ForbinProductionEffectPayload = {
		materialGenerationDigest: state.externalDigests.materialGeneration,
		inputDigest: forbinProductionRunDigest({
			version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
			runId: state.runId,
			generation: state.generation,
			sequence,
			taskId: descriptor.taskId,
			role: descriptor.role,
			purpose: descriptor.purpose,
			kind: descriptor.kind,
			backlogDigest: state.externalDigests.backlog,
			pendingStructureDigest: state.externalDigests.pendingStructure,
			worktreeDigest: state.externalDigests.worktree,
			historyDigest: state.externalDigests.history,
		}),
		authorizationDigest: state.authorization.digest,
		targetEffectId: descriptor.targetEffectId ?? null,
		receiptDigest:
			descriptor.receiptDigest ??
			(["materialize-split", "remediate-task"].includes(state.activePurpose)
				? ([...state.pendingCleanup].reverse().find((item) => item.receipt)
						?.receiptDigest ?? null)
				: null),
		compatibilityAttestationDigest: workerEffectKinds.includes(descriptor.kind)
			? state.externalDigests.hostCompatibility
			: null,
		parentSessionId,
		canonicalHandoffDigest,
		workerDispatchBinding,
		...(descriptor.kind === "worker.reconcile" &&
		dispatchTarget?.payload.workerMonitorPolicy &&
		state.worker.lifecycle
			? {
					workerMonitorPolicy: dispatchTarget.payload.workerMonitorPolicy,
					workerMonitorSample: state.worker.lifecycle.samples + 1,
					workerAdmissionObserved: state.worker.lifecycle.admissionObserved,
				}
			: {}),
		splitLifecycleInput: null,
		splitLifecycleInputDigest: null,
		reviewRequest: null,
		reviewRequestDigest: null,
		remediationInput: null,
		remediationInputDigest: null,
		remediationCustody: null,
		remediationCustodyDigest: null,
		documentationEvidence:
			descriptor.kind === "documentation.observe-generation" ||
			descriptor.kind === "worker.document"
				? structuredClone(state.documentation.evidence)
				: null,
		documentationEvidenceDigest:
			descriptor.kind === "documentation.observe-generation" ||
			descriptor.kind === "worker.document"
				? state.documentation.evidenceDigest
				: null,
		documentationPhase:
			descriptor.kind === "documentation.observe-generation"
				? state.cursor === "verify-documentation-result"
					? "post-result"
					: "pre-dispatch"
				: null,
		finalizationEvidence:
			descriptor.kind === "finalization.observe-authority" ||
			(state.activePurpose === "finalize-task" &&
				workerEffectKinds.includes(descriptor.kind))
				? structuredClone(state.finalization.evidence)
				: null,
		finalizationEvidenceDigest:
			descriptor.kind === "finalization.observe-authority" ||
			(state.activePurpose === "finalize-task" &&
				workerEffectKinds.includes(descriptor.kind))
				? state.finalization.evidenceDigest
				: null,
		finalizationPhase:
			descriptor.kind === "finalization.observe-authority"
				? state.cursor === "verify-finalization-result"
					? "post-result"
					: "pre-dispatch"
				: null,
	};
	const implementation = state.lastWorkerResult;
	if (descriptor.kind === "worker.review" && implementation) {
		const request: ForbinProductionReviewRequest = {
			version: 1,
			runId: state.runId,
			generation: state.generation,
			taskId: descriptor.taskId as string,
			reviewPass: state.review.passes + 1,
			repositoryObservationDigest: state.externalDigests.worktree as string,
			implementationEvidenceDigest: implementation.controlDigest,
			implementationWorkerIdentity: `${implementation.role}:${implementation.resultId}`,
			reviewerIdentity: `gb-reviewer:${state.runId}:g${state.generation}:review:${state.review.passes + 1}`,
		};
		payload.reviewRequest = request;
		payload.reviewRequestDigest = forbinProductionRunDigest(request);
	}
	const sessionId = workerEffectKinds.includes(descriptor.kind)
		? state.worker.sessionId
		: null;
	const messageId =
		descriptor.kind === "worker.dispatch"
			? `msg_${forbinProductionRunDigest({
					runId: state.runId,
					generation: state.generation,
					sequence,
					kind: descriptor.kind,
				}).slice(0, 40)}`
			: workerEffectKinds.includes(descriptor.kind)
				? state.worker.messageId
				: null;
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		effectId: `${state.runId}:g${state.generation}:e${sequence}:${descriptor.kind}`,
		runId: state.runId,
		generation: state.generation,
		sequence,
		taskId: descriptor.taskId,
		role: descriptor.role,
		purpose: descriptor.purpose,
		kind: descriptor.kind,
		sessionId,
		messageId,
		payload,
		payloadDigest: forbinProductionPayloadDigest(payload),
		writeCapable: writeCapableEffectKinds.includes(descriptor.kind),
	};
}

function initialState(
	event: ForbinProductionRunStartedEvent,
): ForbinProductionRunState {
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		runId: event.runId,
		generation: 1,
		requestedTaskIds: [...event.payload.requestedTaskIds],
		modes: { ...event.payload.modes },
		repositoryIdentityDigest: event.payload.repositoryIdentityDigest,
		parentSessionId: event.payload.parentSessionId,
		stage: "entry",
		gate: "running",
		cursor: "compile-current-backlog",
		sequence: 1,
		lastEventDigest: forbinProductionEventDigest(event),
		eventIds: [event.eventId],
		observationIds: [],
		resultIds: [],
		decisionIds: [],
		recoveryIds: [],
		acknowledgementIds: [],
		authorization: {
			digest: event.payload.authorizationDigest,
			status: "available",
			writeBoundary: "not-reached",
		},
		terminalAuthorizationDigests: [],
		correctionResume: null,
		effects: [],
		outstandingEffectId: null,
		unresolvedEffectIds: [],
		rootUnresolvedEffectId: null,
		resumeTargetEffectId: null,
		activeTaskId: null,
		activeRole: "gb-task-runner",
		activePurpose: "execute-task",
		touchedTaskIds: [],
		worker: {
			sessionId: null,
			messageId: null,
			parentSessionId: null,
			canonicalHandoffDigest: null,
			status: "not-created",
			lifecycle: null,
		},
		externalDigests: {
			materialGeneration: event.payload.materialGenerationDigest,
			backlog: null,
			pendingStructure: null,
			worktree: null,
			history: null,
			hostCompatibility: null,
		},
		lastWorkerResult: null,
		splitSaga: null,
		awaiting: null,
		expectedOwnerDecision: null,
		expectedRecovery: null,
		retryCounters: {},
		progressDigests: {},
		noProgressCounts: {},
		review: {
			passes: 0,
			requests: [],
			reviewerIdentities: [],
			invalidatedRequestDigests: [],
			passedRequestDigests: [],
		},
		remediation: {
			attempts: 0,
			findingKeySets: [],
			authorization: null,
			outcomes: [],
		},
		documentation: {
			evidence: null,
			evidenceDigest: null,
			preDispatchVerificationDigest: null,
			proposalDigest: null,
			dispatchEffectId: null,
			resultEvidence: null,
			postResultVerificationDigest: null,
			invalidatedReviewRequestDigests: [],
			status: "unclassified",
		},
		finalization: emptyFinalizationState(),
		pendingCleanup: [],
		pause: null,
		pendingTerminal: null,
		terminal: null,
	};
}

function emptyFinalizationState(): ForbinProductionRunState["finalization"] {
	return {
		evidence: null,
		evidenceDigest: null,
		preDispatchVerificationDigest: null,
		dispatchEffectId: null,
		resultEvidence: null,
		postResultVerificationDigest: null,
		status: "unobserved",
	};
}

function startFinalizationWorker(state: ForbinProductionRunState): void {
	state.stage = "finalization";
	state.activeRole = "gb-task-runner";
	state.activePurpose = "finalize-task";
	state.worker = {
		sessionId: null,
		messageId: null,
		parentSessionId: null,
		canonicalHandoffDigest: null,
		status: "not-created",
		lifecycle: null,
	};
	state.finalization = emptyFinalizationState();
	state.cursor = "check-host-compatibility";
}

function applyEvent(
	state: ForbinProductionRunState,
	event: Exclude<ForbinProductionRunEvent, ForbinProductionRunStartedEvent>,
	parentSessionIds: ReadonlySet<string>,
): { state: ForbinProductionRunState } | { issue: [string, string, string] } {
	if (state.terminal !== null) {
		return issue(
			"transition.after-terminal",
			"event.type",
			"Terminal run state is absorbing.",
		);
	}
	if (event.runId !== state.runId) {
		return issue(
			"event.run-mismatch",
			"event.runId",
			"Event must bind the exact active run.",
		);
	}
	if (
		(event.type === "run.resumed" &&
			event.generation !== state.generation + 1) ||
		(event.type !== "run.resumed" && event.generation !== state.generation)
	) {
		return issue(
			"event.generation-mismatch",
			"event.generation",
			"Events must bind the current generation; resume must advance exactly once.",
		);
	}
	const next = structuredClone(state);
	let transitionIssue: [string, string, string] | null = null;
	switch (event.type) {
		case "run.resumed":
			transitionIssue = applyResume(next, event);
			break;
		case "effect.intent-recorded":
			transitionIssue = applyIntent(next, event);
			break;
		case "effect.observed":
			transitionIssue = applyObservation(next, event, parentSessionIds);
			break;
		case "worker.result-recorded":
			transitionIssue = applyWorkerResult(next, event);
			break;
		case "owner.decision-recorded":
			transitionIssue = applyOwnerDecision(next, event);
			break;
		case "recovery.disposition-recorded":
			transitionIssue = applyRecovery(next, event);
			break;
		case "cleanup.acknowledged":
			transitionIssue = applyCleanupAcknowledgement(next, event);
			break;
		case "run.terminated":
			transitionIssue = applyTermination(next, event);
			break;
	}
	if (transitionIssue) return { issue: transitionIssue };
	next.sequence = event.sequence;
	next.eventIds.push(event.eventId);
	next.lastEventDigest = forbinProductionEventDigest(event);
	return { state: next };
}

function applyResume(
	state: ForbinProductionRunState,
	event: ForbinProductionRunResumedEvent,
): [string, string, string] | null {
	const workerResultGap = recoverableWorkerResultGap(state);
	const cleanupAcknowledgementGap = recoverableCleanupAcknowledgementGap(state);
	const recoveryDispositionGap =
		state.awaiting === "recovery-disposition" &&
		state.expectedRecovery !== null;
	const terminationGap =
		state.awaiting === "termination" && state.pendingTerminal !== null;
	const cleanupRetryPending =
		state.gate === "recovery-paused" &&
		state.pause?.kind === "recovery" &&
		state.pause.subject === "cleanup.retry-required" &&
		state.pendingCleanup.some(
			(item) => item.ready && item.cleanupEffectId !== null,
		);
	const cleanupRetryTransition =
		cleanupRetryPending ||
		state.expectedRecovery?.transition === "cleanup.retry-required";
	const cleanupRetryResume =
		cleanupRetryPending && event.payload.resumeKind === "named";
	const materializationVerificationResume =
		state.gate === "recovery-paused" &&
		state.awaiting === "materialization-verification" &&
		state.pause?.subject ===
			"split.materialization-reported-awaiting-verification" &&
		state.splitSaga?.materializationVerification?.status === "reported" &&
		event.payload.resumeKind === "named";
	const cleanContinuation =
		state.gate === "running" &&
		state.outstandingEffectId === null &&
		state.unresolvedEffectIds.length === 0 &&
		state.awaiting === null;
	const deferredApprovalResume =
		state.awaiting === "owner-decision" &&
		state.pause?.kind === "deferred-approval" &&
		state.expectedOwnerDecision !== null;
	if (
		(state.gate === "running" &&
			state.outstandingEffectId === null &&
			state.unresolvedEffectIds.length === 0 &&
			!cleanContinuation &&
			!workerResultGap &&
			!cleanupAcknowledgementGap &&
			!recoveryDispositionGap &&
			!terminationGap) ||
		(state.awaiting === "owner-decision" && !deferredApprovalResume) ||
		(state.awaiting === "recovery-disposition" && !recoveryDispositionGap) ||
		(state.expectedRecovery !== null &&
			!recoveryDispositionGap &&
			!cleanContinuation) ||
		(state.awaiting === "worker-result" && !workerResultGap) ||
		(state.awaiting === "cleanup-acknowledgement" &&
			!cleanupAcknowledgementGap) ||
		(state.awaiting === "materialization-verification" &&
			!materializationVerificationResume) ||
		(state.awaiting === "termination" && !terminationGap) ||
		(cleanupRetryTransition && event.payload.resumeKind !== "named") ||
		canonicalForbinProductionRunJson(event.payload.requestedTaskIds) !==
			canonicalForbinProductionRunJson(state.requestedTaskIds) ||
		canonicalForbinProductionRunJson(event.payload.modes) !==
			canonicalForbinProductionRunJson(state.modes)
	) {
		return [
			"resume.invalid-state",
			"event",
			"Named resume requires a paused or unresolved run and unchanged roots and modes.",
		];
	}
	if (
		(event.payload.resumeKind === "correction-plus-resume") !==
		(event.payload.correctionTaskId !== null &&
			event.payload.resumeEnvelopeDigest !== null)
	) {
		return [
			"resume.correction-binding-invalid",
			"event.payload",
			"Correction-plus-resume must bind both the correction task and exact envelope.",
		];
	}
	if (
		event.taskId !== event.payload.correctionTaskId ||
		event.payloadDigest !== forbinProductionRunDigest(event.payload)
	) {
		return [
			"resume.payload-mismatch",
			"event",
			"Resume identity must bind the exact canonical resume payload.",
		];
	}
	if (
		state.terminalAuthorizationDigests.includes(
			event.payload.authorizationDigest,
		)
	) {
		return [
			"resume.authorization-reuse",
			"event.payload.authorizationDigest",
			"Resume cannot renew a consumed or uncertain authorization identity.",
		];
	}
	const ownerPauseContinuation =
		state.pause?.kind === "owner-pause" &&
		state.pause.continuationStage !== null &&
		state.pause.continuationCursor !== null
			? {
					stage: state.pause.continuationStage,
					cursor: state.pause.continuationCursor,
				}
			: null;
	const newlyUnresolvedEffectId = state.outstandingEffectId;
	const target =
		state.rootUnresolvedEffectId ??
		newlyUnresolvedEffectId ??
		state.unresolvedEffectIds[0] ??
		workerResultGap?.effect.payload.targetEffectId ??
		null;
	const targetEffect = target ? effectEntry(state, target)?.effect : null;
	const materializationVerificationRetry =
		event.payload.resumeKind === "named" &&
		targetEffect?.kind === "bundle.evaluate-materialization";
	const materializationCleanupRetry =
		event.payload.resumeKind === "named" &&
		targetEffect?.kind === "bundle.cleanup";
	const remediationPreparationRetry =
		event.payload.resumeKind === "named" &&
		targetEffect?.kind === "bundle.prepare-remediation";
	if (state.outstandingEffectId) {
		const entry = effectEntry(state, state.outstandingEffectId);
		if (!entry || entry.status !== "intent-recorded") {
			return [
				"resume.outstanding-effect-invalid",
				"event",
				"Outstanding effect evidence must remain intact before resume.",
			];
		}
		entry.status = "unresolved";
		state.unresolvedEffectIds.push(entry.effect.effectId);
		state.outstandingEffectId = null;
	}
	if (target && state.rootUnresolvedEffectId === null) {
		state.rootUnresolvedEffectId =
			effectEntry(state, target)?.effect.payload.targetEffectId ?? target;
	}
	state.generation = event.generation;
	state.parentSessionId = event.payload.parentSessionId;
	state.authorization = {
		digest: event.payload.authorizationDigest,
		status: "available",
		writeBoundary: "not-reached",
	};
	state.externalDigests.materialGeneration =
		event.payload.materialGenerationDigest;
	state.externalDigests.pendingStructure = event.payload.pendingStructureDigest;
	state.externalDigests.backlog = event.payload.pendingStructureDigest;
	state.resumeTargetEffectId = state.rootUnresolvedEffectId;
	if (materializationVerificationResume) {
		state.gate = "running";
		state.awaiting = null;
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.stage = "scheduling";
		state.activeRole = "controller";
		state.activePurpose = "materialize-split";
		state.cursor = "evaluate-materialization";
	} else if (cleanupRetryResume) {
		for (const pending of state.pendingCleanup) {
			if (pending.ready) pending.cleanupEffectId = null;
		}
		state.gate = "running";
		state.awaiting = null;
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.cursor = "wait";
	} else if (
		cleanupAcknowledgementGap ||
		recoveryDispositionGap ||
		terminationGap
	) {
		state.gate = "running";
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.cursor = "wait";
	} else if (materializationVerificationRetry) {
		state.gate = "running";
		state.awaiting = null;
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.activeRole = "controller";
		state.activePurpose = "materialize-split";
		state.cursor = "evaluate-materialization";
	} else if (materializationCleanupRetry) {
		const pending = pendingForReceipt(
			state,
			targetEffect?.payload.receiptDigest ?? null,
		);
		if (pending) pending.cleanupEffectId = null;
		state.gate = "running";
		state.awaiting = null;
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.cursor = "wait";
	} else if (remediationPreparationRetry) {
		state.gate = "running";
		state.awaiting = null;
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.activeRole = "controller";
		state.activePurpose = "remediate-task";
		state.cursor = "prepare-remediation";
	} else if (target) {
		state.gate = "running";
		state.awaiting = null;
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.worker.status = "indeterminate";
		state.cursor = workerTargetKinds.includes(
			effectEntry(state, target)?.effect.kind ?? "",
		)
			? "reconcile-worker"
			: "check-history-overlap";
	} else if (cleanContinuation) {
		state.gate = "running";
		state.pause = null;
		state.expectedOwnerDecision = null;
		if (
			event.payload.resumeKind === "named" &&
			state.finalization.status === "dispatch-ready"
		) {
			state.finalization.preDispatchVerificationDigest = null;
			state.finalization.evidence = null;
			state.finalization.evidenceDigest = null;
			state.finalization.status = "unobserved";
			state.stage = "finalization";
			state.worker = {
				sessionId: null,
				messageId: null,
				parentSessionId: null,
				canonicalHandoffDigest: null,
				status: "not-created",
				lifecycle: null,
			};
			state.cursor = "check-host-compatibility";
		} else if (
			event.payload.resumeKind === "named" &&
			state.finalization.status === "reported"
		) {
			state.finalization.postResultVerificationDigest = null;
			state.stage = "finalization";
			state.cursor = "verify-finalization-result";
		} else if (
			event.payload.resumeKind === "named" &&
			(state.documentation.status === "no-drift-verified" ||
				(state.documentation.status === "dispatch-ready" &&
					state.cursor === "route-documentation"))
		) {
			state.documentation.preDispatchVerificationDigest = null;
			state.documentation.status = "carried";
			state.stage = "documentation";
			state.cursor = "observe-documentation-generation";
		} else if (
			event.payload.resumeKind === "named" &&
			["reported", "verified", "review-required"].includes(
				state.documentation.status,
			)
		) {
			state.documentation.postResultVerificationDigest = null;
			state.documentation.status = "reported";
			state.stage = "documentation";
			state.cursor = "verify-documentation-result";
		} else if (state.cursor === "review-task") {
			state.cursor = "observe-review-worktree";
		}
	} else if (ownerPauseContinuation) {
		state.gate = "running";
		state.awaiting = null;
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.worker.status = "not-created";
		state.stage = ownerPauseContinuation.stage;
		state.cursor =
			ownerPauseContinuation.cursor === "review-task"
				? "observe-review-worktree"
				: ownerPauseContinuation.cursor;
	} else if (deferredApprovalResume) {
		state.gate = "owner-paused";
		state.cursor = "wait";
	} else {
		state.gate = "running";
		state.awaiting = null;
		state.pause = null;
		state.expectedOwnerDecision = null;
		state.worker.status = "not-created";
		state.stage = "scheduling";
		state.cursor = "refresh-pending-backlog";
	}
	state.correctionResume =
		event.payload.resumeKind === "correction-plus-resume"
			? {
					correctionTaskId: event.payload.correctionTaskId as string,
					envelopeDigest: event.payload.resumeEnvelopeDigest as string,
					status: "available",
				}
			: null;
	return null;
}

function recoverableWorkerResultGap(state: ForbinProductionRunState) {
	if (state.awaiting !== "worker-result") return null;
	const entry = state.effects.at(-1);
	return entry?.effect.kind === "worker.reconcile" &&
		entry.status === "observed" &&
		entry.observation?.outcome === "worker-completed" &&
		entry.effect.payload.targetEffectId !== null
		? entry
		: null;
}

function recoverableCleanupAcknowledgementGap(state: ForbinProductionRunState) {
	if (state.awaiting !== "cleanup-acknowledgement") return null;
	const entry = state.effects.at(-1);
	return entry?.effect.kind === "bundle.cleanup" &&
		entry.status === "observed" &&
		entry.observation?.outcome === "cleanup-removed" &&
		entry.observation.receiptDigest !== null
		? entry
		: null;
}

function applyIntent(
	state: ForbinProductionRunState,
	event: ForbinProductionEffectIntentEvent,
): [string, string, string] | null {
	const expected = deriveForbinProductionNextEffects(state)[0];
	if (
		!expected ||
		!effectMatchesDerivedIntent(expected, event.effect) ||
		!eventMatchesEffect(event, event.effect)
	) {
		return [
			"effect.not-derived",
			"event.effect",
			"Intent must exactly equal the reducer-derived next effect.",
		];
	}
	if (event.effect.kind === "helper.evaluate-split") {
		const splitIssue = validateSplitLifecycleIntent(state, event.effect);
		if (splitIssue) return splitIssue;
	}
	state.effects.push({
		effect: event.effect,
		status: "intent-recorded",
		observation: null,
		resolutionEffectId: null,
	});
	state.outstandingEffectId = event.effect.effectId;
	if (state.correctionResume?.status === "available") {
		state.correctionResume.status = "consumed";
	}
	if (event.effect.writeCapable && state.authorization.status === "available") {
		state.authorization.status = "reserved";
	}
	if (event.effect.kind === "worker.dispatch") {
		state.worker.messageId = event.effect.messageId;
		state.worker.canonicalHandoffDigest =
			event.effect.payload.canonicalHandoffDigest;
		state.worker.status = "dispatch-planned";
		const policy = event.effect.payload.workerMonitorPolicy;
		if (policy) {
			state.worker.lifecycle = {
				policy: structuredClone(policy),
				samples: 0,
				latestClassification: "admission-pending",
				latestCause: null,
				admissionObserved: false,
				assistantMessageId: null,
				stopReason: null,
			};
		}
	}
	if (event.effect.kind === "bundle.cleanup") {
		const pending = state.pendingCleanup.find(
			(item) => item.receiptDigest === event.effect.payload.receiptDigest,
		);
		if (pending) pending.cleanupEffectId = event.effect.effectId;
	}
	return null;
}

function applyObservation(
	state: ForbinProductionRunState,
	event: ForbinProductionEffectObservedEvent,
	parentSessionIds: ReadonlySet<string>,
): [string, string, string] | null {
	if (state.observationIds.includes(event.observation.observationId)) {
		return [
			"observation.duplicate-identity",
			"event.observation.observationId",
			"Observation identities must be unique.",
		];
	}
	if (state.outstandingEffectId !== event.observation.effectId) {
		return [
			"observation.effect-mismatch",
			"event.observation.effectId",
			"Observation must match the one outstanding effect.",
		];
	}
	const entry = effectEntry(state, event.observation.effectId);
	if (
		!entry ||
		entry.status !== "intent-recorded" ||
		!eventMatchesObservation(event, event.observation) ||
		!observationMatchesEffect(event.observation, entry.effect)
	) {
		return [
			"observation.identity-mismatch",
			"event.observation",
			"Observation must bind the exact event, effect, payload, task, role, and purpose.",
		];
	}
	const contractIssue = validateObservationContract(
		state,
		entry.effect,
		event.observation,
	);
	if (contractIssue) return contractIssue;
	entry.status = "observed";
	entry.observation = event.observation;
	state.observationIds.push(event.observation.observationId);
	state.outstandingEffectId = null;
	if (entry.effect.writeCapable) {
		state.authorization.writeBoundary = event.observation.writeBoundary;
		state.authorization.status =
			event.observation.writeBoundary === "crossed"
				? "consumed"
				: event.observation.writeBoundary === "unknown"
					? "uncertain"
					: "available";
		recordTerminalAuthorization(state);
	}
	if (
		entry.effect.kind === "bundle.evaluate-materialization" &&
		event.observation.outcome !== "indeterminate"
	) {
		resolveReceiptBoundEffects(state, entry.effect);
	}
	if (
		entry.effect.kind === "worker.dispatch" &&
		event.observation.outcome === "indeterminate" &&
		entry.effect.payload.workerMonitorPolicy
	) {
		state.authorization.writeBoundary = "unknown";
		state.authorization.status = "uncertain";
		recordTerminalAuthorization(state);
		state.worker.status = "indeterminate";
		updateWorkerLifecycle(state, event.observation);
		state.stage = "task-work";
		state.cursor = "reconcile-worker";
		return null;
	}
	if (
		entry.effect.kind === "worker.reconcile" &&
		event.observation.outcome === "worker-pending"
	) {
		updateWorkerLifecycle(state, event.observation);
		if (state.worker.lifecycle?.stopReason !== null) {
			entry.status = "unresolved";
			state.unresolvedEffectIds.push(entry.effect.effectId);
			state.rootUnresolvedEffectId ??=
				entry.effect.payload.targetEffectId ?? entry.effect.effectId;
			state.resumeTargetEffectId = state.rootUnresolvedEffectId;
			state.gate = "unresolved";
			state.cursor = "wait";
			state.worker.status = "indeterminate";
			return null;
		}
		state.worker.status = event.observation.workerLifecycle?.admissionObserved
			? event.observation.workerLifecycle.classification === "running"
				? "running"
				: "admitted"
			: "indeterminate";
		state.cursor = "reconcile-worker";
		return null;
	}
	if (
		entry.effect.kind === "worker.abort" &&
		failureOutcomes.includes(event.observation.outcome)
	) {
		if (event.observation.outcome === "indeterminate") {
			entry.status = "unresolved";
			state.unresolvedEffectIds.push(entry.effect.effectId);
			state.rootUnresolvedEffectId ??=
				entry.effect.payload.targetEffectId ?? entry.effect.effectId;
			state.worker.status = "indeterminate";
		} else {
			state.worker.status = "running";
		}
		state.cursor = "reconcile-worker";
		return null;
	}
	if (
		entry.effect.kind === "worker.reconcile" &&
		failureOutcomes.includes(event.observation.outcome)
	) {
		updateWorkerLifecycle(state, event.observation);
		entry.status = "unresolved";
		state.unresolvedEffectIds.push(entry.effect.effectId);
		state.rootUnresolvedEffectId ??=
			entry.effect.payload.targetEffectId ?? entry.effect.effectId;
		state.resumeTargetEffectId = state.rootUnresolvedEffectId;
		state.gate = "unresolved";
		state.cursor = "wait";
		state.worker.status = "indeterminate";
		return null;
	}
	if (
		["bundle.evaluate-materialization", "bundle.evaluate-remediation"].includes(
			entry.effect.kind,
		) &&
		failureOutcomes.includes(event.observation.outcome) &&
		event.observation.outcome !== "indeterminate"
	) {
		const pending = pendingForReceipt(
			state,
			entry.effect.payload.receiptDigest,
		);
		if (!pending) return missingReceiptIssue();
		pending.resultDigest = event.observation.resultDigest;
		pending.ready = true;
		pending.afterCursor = "evaluate-recovery";
		if (
			entry.effect.kind === "bundle.evaluate-materialization" &&
			state.splitSaga?.materializationVerification
		) {
			state.splitSaga.materializationVerification.verificationResultDigest =
				event.observation.resultDigest;
			state.splitSaga.materializationVerification.status = "rejected";
		}
		setExpectedRecovery(state, {
			transition: "receipt-evaluation.fail-closed",
			disposition: "terminal-stop",
			inputDigest: event.observation.resultDigest,
			budgetKey: `receipt-evaluation:${entry.effect.effectId}`,
			limit: null,
			downstream: "barrier",
			nextCursor: null,
			terminalOutcome:
				event.observation.outcome === "failed" ? "failed" : "blocked",
			reasonDigest: event.observation.resultDigest,
		});
		pending.suspendedRecovery = state.expectedRecovery
			? structuredClone(state.expectedRecovery)
			: null;
		return null;
	}
	if (
		entry.effect.kind === "bundle.cleanup" &&
		failureOutcomes.includes(event.observation.outcome) &&
		event.observation.outcome !== "indeterminate"
	) {
		const pending = pendingForReceipt(
			state,
			entry.effect.payload.receiptDigest,
		);
		if (!pending) return missingReceiptIssue();
		pending.suspendedRecovery ??= state.expectedRecovery
			? structuredClone(state.expectedRecovery)
			: null;
		setExpectedRecovery(state, {
			transition: "cleanup.retry-required",
			disposition: "pause-resume",
			inputDigest: event.observation.resultDigest,
			budgetKey: `cleanup:${entry.effect.payload.receiptDigest}`,
			limit: null,
			downstream: "barrier",
			nextCursor: null,
			terminalOutcome: null,
			reasonDigest: event.observation.resultDigest,
		});
		return null;
	}
	if (failureOutcomes.includes(event.observation.outcome)) {
		if (event.observation.outcome === "indeterminate") {
			entry.status = "unresolved";
			state.unresolvedEffectIds.push(entry.effect.effectId);
			state.rootUnresolvedEffectId ??=
				entry.effect.payload.targetEffectId ?? entry.effect.effectId;
			state.resumeTargetEffectId = state.rootUnresolvedEffectId;
			state.gate = "unresolved";
			state.cursor = "wait";
			state.worker.status = "indeterminate";
			return null;
		}
		if (
			entry.effect.kind === "worker.dispatch" &&
			event.observation.writeBoundary === "not-reached"
		) {
			state.worker.status = "created";
		}
		setExpectedRecovery(state, {
			transition: "effect.fail-closed",
			disposition: "terminal-stop",
			inputDigest: event.observation.resultDigest,
			budgetKey: `effect:${entry.effect.effectId}`,
			limit: null,
			downstream: "skips",
			nextCursor: null,
			terminalOutcome:
				event.observation.outcome === "failed" ? "failed" : "blocked",
			reasonDigest: event.observation.resultDigest,
		});
		return null;
	}
	return applySuccessfulObservation(
		state,
		entry.effect,
		event.observation,
		parentSessionIds,
	);
}

function applySuccessfulObservation(
	state: ForbinProductionRunState,
	effect: ForbinProductionEffect,
	observation: ForbinProductionObservation,
	parentSessionIds: ReadonlySet<string>,
): [string, string, string] | null {
	switch (effect.kind) {
		case "backlog.compile-current":
		case "backlog.refresh-pending":
			if (
				effect.kind === "backlog.refresh-pending" &&
				observation.nextTaskId !== null &&
				state.touchedTaskIds.includes(observation.nextTaskId)
			) {
				return [
					"backlog.refresh-touched-task",
					"event.observation.nextTaskId",
					"Pending refresh cannot replay a task already touched by this run.",
				];
			}
			state.externalDigests.backlog = observation.resultDigest;
			if (effect.kind === "backlog.refresh-pending") {
				state.externalDigests.pendingStructure = observation.evidenceDigest;
			}
			if (
				effect.kind === "backlog.refresh-pending" &&
				state.splitSaga?.authorization?.kind === "approved-create-and-stop" &&
				state.splitSaga.materializationVerification?.status === "cleaned"
			) {
				state.splitSaga.materializationVerification.status =
					"create-and-stop-paused";
				state.gate = "owner-paused";
				state.cursor = "wait";
				state.pause = {
					subject: "split.materialization-created-and-stopped",
					evidenceDigest: observation.resultDigest,
					kind: "owner-pause",
					continuationStage: "scheduling",
					continuationCursor: "refresh-pending-backlog",
				};
				break;
			}
			state.activeTaskId = observation.nextTaskId;
			if (!observation.nextTaskId) {
				setPendingTerminal(state, "done", observation.resultDigest);
				return null;
			}
			if (!state.touchedTaskIds.includes(observation.nextTaskId)) {
				state.touchedTaskIds.push(observation.nextTaskId);
			}
			state.stage = "scheduling";
			state.activeRole = "gb-task-runner";
			state.activePurpose = "execute-task";
			state.documentation = {
				evidence: null,
				evidenceDigest: null,
				preDispatchVerificationDigest: null,
				proposalDigest: null,
				dispatchEffectId: null,
				resultEvidence: null,
				postResultVerificationDigest: null,
				invalidatedReviewRequestDigests: [],
				status: "unclassified",
			};
			state.finalization = emptyFinalizationState();
			state.worker = {
				sessionId: null,
				messageId: null,
				parentSessionId: null,
				canonicalHandoffDigest: null,
				status: "not-created",
				lifecycle: null,
			};
			state.cursor = "observe-worktree";
			break;
		case "git.observe-worktree":
			state.externalDigests.worktree = observation.resultDigest;
			if (effect.purpose === "review-task") {
				const remediation = [...state.remediation.outcomes]
					.reverse()
					.find((outcome) => outcome.postRemediationRepositoryDigest === null);
				if (remediation) {
					if (remediation.cleanupAcknowledgementId === null) {
						return [
							"remediation.cleanup-not-acknowledged",
							"event.observation",
							"Post-remediation review observation requires acknowledged exact-receipt cleanup.",
						];
					}
					if (
						remediation.classification === "meaning-changing" &&
						remediation.baselineRepositoryDigest === observation.resultDigest
					) {
						return [
							"remediation.meaning-change-unproven",
							"event.observation.resultDigest",
							"Meaning-changing remediation requires fresh repository evidence distinct from its reviewed baseline.",
						];
					}
					remediation.postRemediationRepositoryDigest =
						observation.resultDigest;
				}
			}
			state.cursor =
				effect.purpose === "review-task"
					? "review-task"
					: "check-history-overlap";
			break;
		case "history.check-overlap":
			state.externalDigests.history = observation.resultDigest;
			if (
				observation.resultCode === "history-overlap" ||
				effect.payload.targetEffectId !== null
			) {
				setExpectedRecovery(state, {
					transition: "history.manual-reconciliation",
					disposition: "owner-deferral",
					inputDigest: observation.resultDigest,
					budgetKey: `history:${effect.payload.targetEffectId ?? observation.resultDigest}`,
					limit: null,
					downstream: "barrier",
					nextCursor: null,
					terminalOutcome: null,
					reasonDigest: observation.resultDigest,
				});
			} else {
				state.cursor = "check-host-compatibility";
			}
			break;
		case "host.check-compatibility":
			state.externalDigests.hostCompatibility = observation.resultDigest;
			state.cursor = "create-worker-session";
			break;
		case "worker.create-session":
			state.worker.sessionId = observation.sessionId;
			state.worker.messageId = null;
			state.worker.parentSessionId = effect.payload.parentSessionId;
			state.worker.canonicalHandoffDigest = null;
			state.worker.status = "created";
			state.cursor =
				effect.purpose === "finalize-task"
					? "observe-finalization-authority"
					: "dispatch-worker";
			break;
		case "worker.dispatch":
			state.worker.status = "running";
			updateWorkerLifecycle(state, observation);
			if (effect.purpose === "finalize-task") {
				state.finalization.dispatchEffectId = effect.effectId;
				state.finalization.status = "dispatched";
			}
			state.stage = "task-work";
			state.cursor = "reconcile-worker";
			break;
		case "worker.reconcile":
			updateWorkerLifecycle(state, observation);
			state.worker.status =
				observation.outcome === "worker-completed"
					? "completed"
					: observation.outcome === "worker-aborted"
						? "aborted"
						: "error";
			resolveTargetEffect(
				state,
				effect.payload.targetEffectId,
				effect.effectId,
			);
			if (observation.outcome === "worker-completed") {
				state.awaiting = "worker-result";
				state.cursor = "wait";
			} else {
				setExpectedRecovery(state, {
					transition:
						observation.outcome === "worker-aborted"
							? "worker.aborted"
							: "worker.error",
					disposition: "terminal-stop",
					inputDigest: observation.resultDigest,
					budgetKey: `${observation.outcome}:${effect.effectId}`,
					limit: null,
					downstream: "skips",
					nextCursor: null,
					terminalOutcome:
						observation.outcome === "worker-aborted" ? "aborted" : "failed",
					reasonDigest: observation.resultDigest,
				});
			}
			break;
		case "worker.abort":
			state.cursor = "reconcile-worker";
			state.worker.status = "running";
			break;
		case "helper.evaluate-recovery":
			state.awaiting = "recovery-disposition";
			state.cursor = "wait";
			break;
		case "helper.evaluate-split": {
			const evidence = observation.splitEvaluation;
			const saga = state.splitSaga;
			if (!evidence || !saga) {
				if (saga) saga.status = "legacy-evidence-blocked";
				setExpectedRecovery(state, {
					transition: "split.legacy-evaluation-unavailable",
					disposition: "terminal-stop",
					inputDigest: observation.resultDigest,
					budgetKey: `split-legacy-evaluation:${effect.effectId}`,
					limit: null,
					downstream: "barrier",
					nextCursor: null,
					terminalOutcome: "blocked",
					reasonDigest: observation.resultDigest,
				});
				break;
			}
			saga.manifestValidation = structuredClone(evidence.manifestValidation);
			saga.lifecycleInput = structuredClone(evidence.input);
			saga.lifecycleInputDigest = evidence.inputDigest;
			saga.lifecycleResult = structuredClone(evidence.result);
			saga.lifecycleResultDigest = evidence.resultDigest;
			saga.status = "evaluated";
			if (evidence.result.revisionAttempt !== null) {
				saga.revisionEvidence.push({
					inputDigest: evidence.inputDigest,
					resultDigest: evidence.resultDigest,
					revisionAttempt: evidence.result.revisionAttempt,
				});
			}
			if (
				observation.resultCode === "split-materialize" &&
				saga.revisionTransition?.replacementManifest
			) {
				const replacement = saga.revisionTransition.replacementManifest;
				const replacementValidation = validateForbinManifest(replacement);
				if (!replacementValidation.valid) {
					return [
						"split.replacement-invalid",
						"event.observation.splitEvaluation.input.revision.replacementManifest",
						"A reviser replacement must pass full manifest validation before becoming effective.",
					];
				}
				saga.effectiveManifest = structuredClone(replacement);
				saga.manifestDigest = forbinProductionRunDigest(replacement);
				saga.manifestValidation = replacementValidation;
				saga.lifecycleInput = null;
				saga.lifecycleInputDigest = null;
				saga.lifecycleResult = null;
				saga.lifecycleResultDigest = null;
				saga.revisionTransition = null;
				saga.status = "proposed";
				state.cursor = "evaluate-split";
				break;
			}
			if (
				observation.resultCode === "split-materialize" &&
				saga.authorization !== null
			) {
				saga.status = "authorized";
				state.cursor = "prepare-materialization";
			} else if (
				observation.resultCode === "split-materialize" &&
				state.modes.splitMode === "bounded" &&
				evidence.manifestValidation.automaticEligible
			) {
				saga.authorization = automaticSplitAuthorization(state, saga, evidence);
				saga.status = "authorized";
				state.cursor = "prepare-materialization";
			} else if (
				observation.resultCode === "split-owner-required" ||
				observation.resultCode === "split-materialize"
			) {
				setOwnerDecision(
					state,
					"split-approval",
					effect.effectId,
					splitAuthorizationBindingDigest(state, saga, evidence),
				);
			} else if (observation.resultCode === "split-revision-required") {
				if (saga.authorization) saga.authorization.status = "invalidated";
				saga.status = "revision-required";
				const revision = isRecord(evidence.input)
					? evidence.input.revision
					: null;
				if (!isRecord(revision) || !Array.isArray(revision.validatorIssues)) {
					return [
						"split.revision-evidence-missing",
						"event.observation.splitEvaluation.input.revision",
						"Revision routing requires the exact evaluator-accepted rejected generation.",
					];
				}
				saga.revisionTransition = {
					rejectedManifest: structuredClone(revision.rejectedManifest),
					validatorIssues: structuredClone(revision.validatorIssues),
					attempts:
						typeof revision.attempts === "number" ? revision.attempts : 0,
					priorSignatures: Array.isArray(revision.priorSignatures)
						? revision.priorSignatures.filter(
								(value): value is string => typeof value === "string",
							)
						: [],
					replacementManifest: null,
				};
				startSplitWorker(state, "gb-split-reviser", "revise-split");
			} else {
				if (saga.authorization) saga.authorization.status = "invalidated";
				setExpectedRecovery(state, {
					transition: "split.stop",
					disposition: "terminal-stop",
					inputDigest: observation.resultDigest,
					budgetKey: `split-stop:${state.activeTaskId}`,
					limit: null,
					downstream: "skips",
					nextCursor: null,
					terminalOutcome: "blocked",
					reasonDigest: observation.resultDigest,
				});
			}
			break;
		}
		case "bundle.prepare-materialization":
		case "bundle.prepare-remediation":
			if (
				!observation.receiptDigest ||
				(effect.kind === "bundle.prepare-materialization" &&
					(!observation.materializationReceipt ||
						forbinProductionRunDigest(observation.materializationReceipt) !==
							observation.receiptDigest)) ||
				(effect.kind === "bundle.prepare-remediation" &&
					(!observation.remediationReceipt ||
						forbinProductionRunDigest(observation.remediationReceipt) !==
							observation.receiptDigest))
			) {
				return [
					"observation.receipt-missing",
					"event.observation.receiptDigest",
					"Bundle preparation must return one canonical receipt identity.",
				];
			}
			state.pendingCleanup.push({
				receiptDigest: observation.receiptDigest,
				...(observation.materializationReceipt || observation.remediationReceipt
					? {
							receipt: structuredClone(
								observation.materializationReceipt ??
									(observation.remediationReceipt as ForbinRemediationReceipt),
							),
						}
					: {}),
				sourceEffectId: effect.effectId,
				resultDigest: null,
				ready: false,
				afterCursor:
					effect.kind === "bundle.prepare-materialization"
						? "refresh-pending-backlog"
						: "review-task",
				cleanupEffectId: null,
				suspendedRecovery: null,
			});
			if (effect.kind === "bundle.prepare-remediation") {
				resolveTargetEffect(
					state,
					effect.payload.targetEffectId,
					effect.effectId,
				);
			}
			if (effect.kind === "bundle.prepare-materialization") {
				startSplitWorker(state, "gb-task-runner", "materialize-split");
			} else {
				state.cursor = "evaluate-remediation";
			}
			break;
		case "bundle.evaluate-materialization": {
			const pending = pendingForReceipt(state, effect.payload.receiptDigest);
			const verification = observation.materializationVerification;
			const custody = state.splitSaga?.materializationVerification;
			if (!pending || !verification || !custody) return missingReceiptIssue();
			resolveReceiptBoundEffects(state, effect);
			pending.resultDigest = observation.resultDigest;
			pending.ready = true;
			custody.verificationResultDigest = verification.resultDigest;
			custody.backlogEvidenceDigest = verification.result.backlogEvidenceDigest;
			custody.status = verification.result.valid ? "verified" : "rejected";
			pending.afterCursor = verification.result.valid
				? "refresh-pending-backlog"
				: "evaluate-recovery";
			if (verification.result.valid) {
				state.stage = "scheduling";
				state.cursor = "wait";
			} else {
				setExpectedRecovery(state, {
					transition: "materialization.verification-failed",
					disposition: "terminal-stop",
					inputDigest: observation.resultDigest,
					budgetKey: `materialization:${state.activeTaskId}`,
					limit: null,
					downstream: "skips",
					nextCursor: null,
					terminalOutcome: "blocked",
					reasonDigest: observation.resultDigest,
				});
			}
			break;
		}
		case "documentation.observe-generation": {
			const verification = observation.documentationVerification;
			const phase = effect.payload.documentationPhase;
			if (
				!verification ||
				!phase ||
				verification.phase !== phase ||
				!state.documentation.evidence ||
				effect.payload.documentationEvidenceDigest !==
					state.documentation.evidenceDigest
			) {
				return [
					"documentation.verification-custody-missing",
					"event.observation.documentationVerification",
					"Documentation verification must bind the exact retained generation and phase.",
				];
			}
			if (!verification.valid) {
				invalidateCurrentReview(state);
				state.documentation.status = "blocked";
				setExpectedRecovery(state, {
					transition: `documentation.${phase}-stale`,
					disposition: "terminal-stop",
					inputDigest: observation.resultDigest,
					budgetKey: `documentation:${state.activeTaskId}:${state.documentation.evidenceDigest}`,
					limit: null,
					downstream: "skips",
					nextCursor: null,
					terminalOutcome: "blocked",
					reasonDigest: observation.resultDigest,
				});
				break;
			}
			if (phase === "pre-dispatch") {
				state.documentation.preDispatchVerificationDigest =
					observation.resultDigest;
				if (state.documentation.evidence.impact === "no-durable-drift") {
					state.documentation.status = "no-drift-verified";
					startFinalizationWorker(state);
				} else {
					state.documentation.status = "dispatch-ready";
					state.cursor = "route-documentation";
				}
				break;
			}
			state.documentation.postResultVerificationDigest =
				observation.resultDigest;
			const lastReviewRequestDigest =
				state.lastWorkerResult?.purpose === "review-task" &&
				state.lastWorkerResult.status === "passed"
					? effectEntry(state, state.lastWorkerResult.effectId)?.effect.payload
							.reviewRequestDigest
					: null;
			const postDocumentationReviewSatisfied =
				lastReviewRequestDigest !== null &&
				lastReviewRequestDigest !== undefined &&
				!state.documentation.invalidatedReviewRequestDigests.includes(
					lastReviewRequestDigest,
				);
			if (
				state.documentation.resultEvidence?.classification ===
					"review-invalidating" &&
				!postDocumentationReviewSatisfied
			) {
				invalidateCurrentReview(state);
				state.documentation.status = "review-required";
				state.stage = "review";
				state.cursor = "observe-review-worktree";
			} else {
				state.documentation.status = "verified";
				startFinalizationWorker(state);
			}
			break;
		}
		case "worker.review":
			state.awaiting = "worker-result";
			state.cursor = "wait";
			break;
		case "worker.document": {
			if (!observation.sessionId || !observation.messageId) {
				return [
					"documentation.worker-identity-missing",
					"event.observation",
					"Successful Scribe completion must record its exact fresh session and message identities.",
				];
			}
			const occupiedIdentities = new Set<string>([
				...parentSessionIds,
				...state.review.reviewerIdentities,
			]);
			for (const entry of state.effects.filter(
				(entry) => entry.effect.effectId !== effect.effectId,
			)) {
				for (const identity of [
					entry.effect.sessionId,
					entry.effect.messageId,
					entry.observation?.sessionId,
					entry.observation?.messageId,
				]) {
					if (identity) occupiedIdentities.add(identity);
				}
			}
			if (
				observation.sessionId === observation.messageId ||
				occupiedIdentities.has(observation.sessionId) ||
				occupiedIdentities.has(observation.messageId)
			) {
				return [
					"documentation.worker-identity-reused",
					"event.observation",
					"Scribe session and message identities must be fresh within the run.",
				];
			}
			if (
				observation.writeBoundary !== "crossed" ||
				!observation.writesObserved
			) {
				return [
					"documentation.write-evidence-invalid",
					"event.observation",
					"Successful documentation completion requires one exact crossed write boundary with observed writes.",
				];
			}
			state.documentation.dispatchEffectId = effect.effectId;
			state.documentation.status = "dispatched";
			state.awaiting = "worker-result";
			state.cursor = "wait";
			break;
		}
		case "finalization.observe-authority": {
			const verification = observation.finalizationVerification;
			const evidence = effect.payload.finalizationEvidence;
			const phase = effect.payload.finalizationPhase;
			if (
				!verification ||
				!evidence ||
				!phase ||
				verification.phase !== phase ||
				verification.finalizationIdentity !== evidence.finalizationIdentity
			) {
				return [
					"finalization.verification-custody-missing",
					"event.observation.finalizationVerification",
					"Finalization verification must bind the exact retained authority generation and phase.",
				];
			}
			if (!verification.valid) {
				state.finalization.status = "blocked";
				setExpectedRecovery(state, {
					transition: `finalization.${phase}-stale`,
					disposition: "terminal-stop",
					inputDigest: observation.resultDigest,
					budgetKey: `finalization:${state.activeTaskId}:${evidence.finalizationIdentity}`,
					limit: null,
					downstream: "skips",
					nextCursor: null,
					terminalOutcome: "blocked",
					reasonDigest: observation.resultDigest,
				});
				break;
			}
			if (phase === "pre-dispatch") {
				state.finalization.evidence = structuredClone(evidence);
				state.finalization.evidenceDigest =
					effect.payload.finalizationEvidenceDigest ?? null;
				state.finalization.preDispatchVerificationDigest =
					observation.resultDigest;
				state.finalization.status = "dispatch-ready";
				state.cursor = "dispatch-worker";
			} else {
				state.finalization.postResultVerificationDigest =
					observation.resultDigest;
				state.finalization.status = "verified";
				state.stage = "scheduling";
				state.cursor = "refresh-pending-backlog";
			}
			break;
		}
		case "bundle.evaluate-remediation": {
			const pending = pendingForReceipt(state, effect.payload.receiptDigest);
			if (!pending || !observation.remediationEvaluation) {
				return missingReceiptIssue();
			}
			resolveReceiptBoundEffects(state, effect);
			startRemediationWorker(state);
			break;
		}
		case "bundle.cleanup":
			resolveReceiptBoundEffects(state, effect);
			state.awaiting = "cleanup-acknowledgement";
			state.cursor = "wait";
			break;
	}
	return null;
}

function updateWorkerLifecycle(
	state: ForbinProductionRunState,
	observation: ForbinProductionObservation,
): void {
	const evidence = observation.workerLifecycle;
	if (!state.worker.lifecycle) return;
	if (!evidence) {
		if (
			["worker-completed", "worker-aborted", "worker-error"].includes(
				observation.outcome,
			)
		) {
			state.worker.lifecycle.samples = Math.max(
				state.worker.lifecycle.samples,
				observation.kind === "worker.reconcile"
					? (effectEntry(state, observation.effectId)?.effect.payload
							.workerMonitorSample ?? state.worker.lifecycle.samples)
					: state.worker.lifecycle.samples,
			);
			state.worker.lifecycle.latestClassification =
				observation.outcome === "worker-completed"
					? "terminal-completed"
					: observation.outcome === "worker-aborted"
						? "terminal-aborted"
						: "terminal-error";
		}
		return;
	}
	if (evidence.source === "reconcile") {
		state.worker.lifecycle.samples = Math.max(
			state.worker.lifecycle.samples,
			evidence.sample,
		);
	}
	state.worker.lifecycle.latestClassification = evidence.classification;
	state.worker.lifecycle.latestCause = evidence.cause;
	state.worker.lifecycle.admissionObserved ||= evidence.admissionObserved;
	state.worker.lifecycle.assistantMessageId = evidence.assistantMessageId;
	state.worker.lifecycle.stopReason =
		evidence.classification === "admission-deadline" ||
		evidence.classification === "execution-deadline" ||
		evidence.classification === "sample-budget"
			? evidence.classification
			: evidence.classification === "ambiguous"
				? "ambiguous"
				: null;
}

function applyWorkerResult(
	state: ForbinProductionRunState,
	event: ForbinProductionWorkerResultEvent,
): [string, string, string] | null {
	const result = event.result;
	const observer = event.effectId
		? effectEntry(state, event.effectId)
		: undefined;
	const dispatchBinding = observer?.effect.payload.workerDispatchBinding;
	const origin =
		observer?.effect.kind === "worker.reconcile" && dispatchBinding
			? effectEntry(state, dispatchBinding.effectId)
			: observer;
	if (
		state.awaiting !== "worker-result" ||
		state.resultIds.includes(result.resultId) ||
		!observer?.observation ||
		observer.observation.outcome !== "worker-completed" ||
		!origin ||
		!eventMatchesWorkerResult(event, result) ||
		result.effectId !== origin.effect.effectId ||
		result.runId !== origin.effect.runId ||
		result.generation !== origin.effect.generation ||
		result.taskId !== origin.effect.taskId ||
		result.role !== origin.effect.role ||
		result.purpose !== origin.effect.purpose ||
		result.payloadDigest !== origin.effect.payloadDigest ||
		(observer.effect.kind === "worker.reconcile" &&
			observer.observation.resultDigest !==
				forbinProductionRunDigest(result)) ||
		!workerResultAllowed(result.purpose, result.status) ||
		!workerResultEvidenceValid(state, origin.effect, result)
	) {
		return [
			"worker-result.invalid",
			"event.result",
			"Worker result must bind its immutable origin effect and exact authoritative reconciliation evidence.",
		];
	}
	state.resultIds.push(result.resultId);
	state.lastWorkerResult = result;
	state.awaiting = null;
	if (result.writeBoundary === "crossed") {
		state.authorization.status = "consumed";
		state.authorization.writeBoundary = "crossed";
		recordTerminalAuthorization(state);
	} else if (result.writeBoundary === "unknown") {
		state.authorization.status = "uncertain";
		state.authorization.writeBoundary = "unknown";
		recordTerminalAuthorization(state);
	}
	trackProgress(state, result);
	if (
		result.purpose !== "materialize-split" &&
		(state.noProgressCounts[result.taskId] ?? 0) >= 3
	) {
		setExpectedRecovery(state, {
			transition: "worker.no-progress-exhausted",
			disposition: "terminal-stop",
			inputDigest: result.progressDigest,
			budgetKey: `no-progress:${result.taskId}`,
			limit: 3,
			downstream: "skips",
			nextCursor: null,
			terminalOutcome: "blocked",
			reasonDigest: result.controlDigest,
		});
		markRemediationCleanupReady(state, result);
		markMaterializationCleanupReady(state, result);
		return null;
	}
	if (result.status === "handoff-assembly-no-write") {
		if (result.purpose === "materialize-split") {
			const saga = state.splitSaga;
			if (!saga || saga.materializationRecoveryAttempts >= 1) {
				setExpectedRecovery(state, {
					transition: "materialization.no-write-recovery-exhausted",
					disposition: "terminal-stop",
					inputDigest: result.controlDigest,
					budgetKey: `materialization-no-write:${result.taskId}`,
					limit: null,
					downstream: "barrier",
					nextCursor: null,
					terminalOutcome: "blocked",
					reasonDigest: result.controlDigest,
				});
				markMaterializationCleanupReady(state, result);
				return null;
			}
			saga.materializationRecoveryAttempts += 1;
			setExpectedRecovery(state, {
				transition: "materialization.same-receipt-no-write-retry",
				disposition: "automatic-recovery",
				inputDigest:
					result.recoveryEvidence?.inputDigest ?? result.controlDigest,
				budgetKey: `materialization-no-write:${result.taskId}`,
				limit: 1,
				downstream: "barrier",
				nextCursor: "observe-worktree",
				terminalOutcome: null,
				reasonDigest: result.controlDigest,
			});
			return null;
		}
		if (result.purpose === "remediate-task" && result.receiptDigest) {
			const budgetKey = `remediation-no-write:${result.receiptDigest}`;
			if ((state.retryCounters[budgetKey] ?? 0) < 1) {
				setExpectedRecovery(state, {
					transition: "remediation.same-receipt-no-write-retry",
					disposition: "automatic-recovery",
					inputDigest:
						result.recoveryEvidence?.inputDigest ?? result.controlDigest,
					budgetKey,
					limit: 1,
					downstream: "barrier",
					nextCursor: "evaluate-remediation",
					terminalOutcome: null,
					reasonDigest: result.controlDigest,
				});
				return null;
			}
			setExpectedRecovery(state, {
				transition: "remediation.no-write-recovery-exhausted",
				disposition: "terminal-stop",
				inputDigest:
					result.recoveryEvidence?.inputDigest ?? result.controlDigest,
				budgetKey: `remediation-no-write-exhausted:${result.receiptDigest}`,
				limit: null,
				downstream: "barrier",
				nextCursor: null,
				terminalOutcome: "blocked",
				reasonDigest: result.controlDigest,
			});
			markRemediationCleanupReady(state, result);
			return null;
		}
		setExpectedRecovery(state, {
			transition: "handoff.no-write-assembly-stop",
			disposition: "terminal-stop",
			inputDigest: result.recoveryEvidence?.inputDigest ?? result.controlDigest,
			budgetKey: `handoff-stop:${result.taskId}:${state.externalDigests.materialGeneration}:${result.purpose}`,
			limit: null,
			downstream: "barrier",
			nextCursor: null,
			terminalOutcome: "blocked",
			reasonDigest: result.controlDigest,
		});
		markRemediationCleanupReady(state, result);
		return null;
	}
	switch (result.purpose) {
		case "execute-task":
			applyTaskWorkerResult(state, result);
			break;
		case "review-task":
			applyReviewResult(state, result);
			break;
		case "revise-split":
			applySplitRevisionResult(state, result);
			break;
		case "materialize-split":
			applySplitMaterializationResult(state, result);
			break;
		case "remediate-task":
			applyRemediationResult(state, result);
			break;
		case "document-task":
			if (result.status === "documentation-completed") {
				state.documentation.resultEvidence = structuredClone(
					result.documentationResultEvidence as ForbinProductionDocumentationResultEvidence,
				);
				state.documentation.status = "reported";
				state.stage = "documentation";
				state.cursor = "verify-documentation-result";
			} else {
				setTerminalWorkerRecovery(state, result);
			}
			break;
		case "finalize-task":
			if (result.status === "done") {
				state.finalization.resultEvidence = structuredClone(
					result.finalizationResultEvidence as ForbinProductionFinalizationResultEvidence,
				);
				state.finalization.status = "reported";
				state.cursor = "verify-finalization-result";
			} else {
				setTerminalWorkerRecovery(state, result);
			}
			break;
	}
	return null;
}

function applyTaskWorkerResult(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	if (result.status === "review-ready") {
		carryDocumentationEvidence(state, result);
		state.stage = "review";
		if (state.modes.reviewMode === "off") {
			state.stage = "documentation";
			state.cursor = "observe-documentation-generation";
		} else if (state.modes.reviewMode === "ask") {
			setOwnerDecision(
				state,
				"review-approval",
				result.effectId,
				result.controlDigest,
			);
		} else {
			state.cursor = "observe-review-worktree";
		}
		return;
	}
	if (result.status === "split-proposed") {
		if (state.modes.splitMode === "off") {
			setTerminalWorkerRecovery(state, {
				...result,
				status: "needs-split",
			});
		} else if (!result.splitProposal) {
			state.splitSaga = null;
			setExpectedRecovery(state, {
				transition: "split.legacy-evidence-unavailable",
				disposition: "terminal-stop",
				inputDigest: result.controlDigest,
				budgetKey: `split-legacy:${result.effectId}`,
				limit: null,
				downstream: "barrier",
				nextCursor: null,
				terminalOutcome: "blocked",
				reasonDigest: result.controlDigest,
			});
		} else {
			state.splitSaga = {
				origin: {
					runId: result.runId,
					generation: result.generation,
					effectId: result.effectId,
					taskId: result.taskId,
					resultId: result.resultId,
				},
				proposal: structuredClone(result.splitProposal),
				effectiveManifest: structuredClone(result.splitProposal.manifest),
				manifestDigest: result.splitProposal.manifestDigest,
				manifestValidation: null,
				lifecycleInput: null,
				lifecycleInputDigest: null,
				lifecycleResult: null,
				lifecycleResultDigest: null,
				revisionEvidence: [],
				revisionTransition: null,
				materializationRecoveryAttempts: 0,
				materializationVerification: null,
				authorization: null,
				status: "proposed",
			};
			state.cursor = "evaluate-split";
		}
		return;
	}
	if (result.status === "done") {
		carryDocumentationEvidence(state, result);
		state.stage = "documentation";
		state.cursor = "observe-documentation-generation";
		return;
	}
	setTerminalWorkerRecovery(state, result);
}

function applySplitRevisionResult(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	const saga = state.splitSaga;
	const revision = result.splitRevision;
	if (
		!saga ||
		!revision ||
		result.status === "revision-stopped" ||
		revision.status === "revision-stopped"
	) {
		setTerminalWorkerRecovery(state, {
			...result,
			status: "blocked",
		});
		return;
	}
	saga.revisionTransition = saga.revisionTransition
		? {
				...saga.revisionTransition,
				replacementManifest: structuredClone(revision.replacementManifest),
			}
		: null;
	saga.status = "proposed";
	saga.authorization = null;
	state.activeRole = "controller";
	state.activePurpose = "split-task";
	state.cursor = "evaluate-split";
}

function applySplitMaterializationResult(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	const saga = state.splitSaga;
	const materialization = result.materialization;
	if (!saga?.authorization || !materialization) {
		setTerminalWorkerRecovery(state, { ...result, status: "blocked" });
		return;
	}
	if (
		result.writeBoundary === "unknown" ||
		materialization.writeOutcome === "unknown"
	) {
		saga.authorization.status = "uncertain";
		saga.authorization.writeBoundary = "unknown";
	} else if (result.writeBoundary === "crossed") {
		saga.authorization.status = "consumed";
		saga.authorization.writeBoundary = "crossed";
	}
	const pending = pendingForReceipt(state, materialization.receiptDigest);
	if (pending) pending.resultDigest = result.controlDigest;
	if (
		result.status === "materialized" &&
		materialization.writeOutcome === "complete" &&
		result.writeBoundary === "crossed"
	) {
		saga.materializationVerification = {
			receiptDigest: materialization.receiptDigest,
			materializationResultDigest: result.controlDigest,
			createdTaskIds: [...materialization.createdTaskIds],
			verificationResultDigest: null,
			backlogEvidenceDigest: null,
			status: "reported",
		};
		state.gate = "recovery-paused";
		state.awaiting = "materialization-verification";
		state.cursor = "wait";
		state.pause = {
			subject: "split.materialization-reported-awaiting-verification",
			evidenceDigest: result.controlDigest,
			kind: "recovery",
			continuationStage: null,
			continuationCursor: null,
		};
		return;
	}
	setExpectedRecovery(state, {
		transition: `materialization.${materialization.writeOutcome}`,
		disposition: "terminal-stop",
		inputDigest: result.controlDigest,
		budgetKey: `materialization:${result.taskId}:${materialization.receiptDigest}`,
		limit: null,
		downstream: "barrier",
		nextCursor: null,
		terminalOutcome: result.status === "failed" ? "failed" : "blocked",
		reasonDigest: result.controlDigest,
	});
	markMaterializationCleanupReady(state, result);
}

function applyReviewResult(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	if (result.status !== "passed" && result.status !== "must-fix") {
		setTerminalWorkerRecovery(state, result);
		return;
	}
	const evidence = result.reviewEvidence as ForbinProductionReviewEvidence;
	const request = state.effects.find(
		(entry) => entry.effect.effectId === result.effectId,
	)?.effect.payload.reviewRequest;
	if (!request) {
		setTerminalWorkerRecovery(state, { ...result, status: "blocked" });
		return;
	}
	state.review.passes += 1;
	state.review.requests.push(structuredClone(request));
	state.review.reviewerIdentities.push(evidence.reviewerIdentity);
	if (result.status === "passed") {
		state.review.passedRequestDigests.push(forbinProductionRunDigest(request));
		state.remediation.authorization = null;
		if (state.documentation.status === "review-required") {
			state.documentation.status = "verified";
			startFinalizationWorker(state);
		} else {
			state.stage = "documentation";
			state.cursor = "observe-documentation-generation";
		}
		return;
	}
	if (result.status === "must-fix") {
		state.remediation.findingKeySets.push(
			evidence.findings.map((finding) => String(finding.key)),
		);
		if (state.modes.repairMode === "bounded") {
			state.remediation.authorization = {
				kind: "automatic",
				evidenceDigest: null,
			};
			state.cursor = "prepare-remediation";
		} else if (state.modes.repairMode === "ask") {
			state.remediation.authorization = null;
			setOwnerDecision(
				state,
				"remediation-approval",
				result.effectId,
				result.controlDigest,
			);
		} else {
			setExpectedRecovery(state, {
				transition: "review.owner-required-findings",
				disposition: "owner-deferral",
				inputDigest: result.controlDigest,
				budgetKey: `review:${result.taskId}:${result.controlDigest}`,
				limit: null,
				downstream: "skips",
				nextCursor: null,
				terminalOutcome: null,
				reasonDigest: result.controlDigest,
			});
		}
		return;
	}
	setTerminalWorkerRecovery(state, result);
}

function invalidateCurrentReview(state: ForbinProductionRunState): void {
	const request = state.review.requests.at(-1);
	if (!request) return;
	const digest = forbinProductionRunDigest(request);
	state.review.invalidatedRequestDigests = [
		...new Set([...state.review.invalidatedRequestDigests, digest]),
	];
	state.documentation.invalidatedReviewRequestDigests = [
		...new Set([
			...state.documentation.invalidatedReviewRequestDigests,
			digest,
		]),
	];
}

function applyRemediationResult(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	state.remediation.attempts += 1;
	markRemediationCleanupReady(state, result);
	if (result.status === "review-ready") {
		carryDocumentationEvidence(state, result);
		const evidence =
			result.remediationEvidence as ForbinProductionRemediationEvidence;
		const priorReviewRequestDigests = state.review.requests.map((request) =>
			forbinProductionRunDigest(request),
		);
		const invalidatedReviewRequestDigests =
			evidence.classification === "meaning-changing"
				? priorReviewRequestDigests
				: [];
		state.review.invalidatedRequestDigests = [
			...new Set([
				...state.review.invalidatedRequestDigests,
				...invalidatedReviewRequestDigests,
			]),
		];
		state.remediation.outcomes.push({
			receiptDigest: evidence.receiptDigest,
			classification: evidence.classification,
			evidenceDigest: forbinProductionRunDigest(evidence),
			baselineReviewRequestDigest: evidence.baselineReviewRequestDigest,
			baselineRepositoryDigest: evidence.baselineRepositoryDigest,
			implementationEvidenceDigest: evidence.implementationEvidenceDigest,
			postRemediationRepositoryDigest: null,
			invalidatedReviewRequestDigests,
			cleanupAcknowledgementId: null,
		});
		state.remediation.authorization = null;
		state.stage = "review";
		state.cursor = "observe-review-worktree";
		return;
	}
	setTerminalWorkerRecovery(state, result);
}

function carryDocumentationEvidence(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	const evidence = result.documentationEvidence;
	if (!evidence) return;
	state.documentation = {
		evidence: structuredClone(evidence),
		evidenceDigest: forbinProductionRunDigest(evidence),
		preDispatchVerificationDigest: null,
		proposalDigest: evidence.proposal
			? forbinProductionRunDigest(evidence.proposal)
			: null,
		dispatchEffectId: null,
		resultEvidence: null,
		postResultVerificationDigest: null,
		invalidatedReviewRequestDigests: [],
		status: "carried",
	};
}

function applyOwnerDecision(
	state: ForbinProductionRunState,
	event: ForbinProductionOwnerDecisionEvent,
): [string, string, string] | null {
	const decision = event.decision;
	if (
		state.decisionIds.includes(decision.decisionId) ||
		event.payloadDigest !== forbinProductionRunDigest(decision) ||
		event.effectId !== decision.targetEffectId ||
		event.taskId !== state.activeTaskId ||
		event.purpose !== state.activePurpose ||
		decision.materialGenerationDigest !==
			state.externalDigests.materialGeneration
	) {
		return [
			"owner-decision.identity-mismatch",
			"event.decision",
			"Owner decision must bind the current task, purpose, effect, and material generation.",
		];
	}
	if (!ownerDecisionCombinationAllowed(decision)) {
		return [
			"owner-decision.combination-invalid",
			"event.decision",
			"Owner decision and target must match the exact subject-specific authority matrix.",
		];
	}
	if (decision.subject === "pause-run") {
		if (
			state.outstandingEffectId !== null ||
			state.awaiting !== null ||
			state.expectedRecovery !== null ||
			state.pendingCleanup.length > 0 ||
			["dispatch-planned", "running", "indeterminate"].includes(
				state.worker.status,
			)
		) {
			return [
				"owner-decision.pause-invalid",
				"event.decision",
				"Owner pause requires a clean event boundary.",
			];
		}
		state.gate = "owner-paused";
		state.pause = {
			subject: "pause-run",
			evidenceDigest: decision.authorizationDigest,
			kind: "owner-pause",
			continuationStage: state.stage,
			continuationCursor: state.cursor,
		};
		state.decisionIds.push(decision.decisionId);
		return null;
	}
	if (decision.subject === "abort-worker") {
		if (
			state.gate !== "running" ||
			state.worker.status !== "running" ||
			state.outstandingEffectId !== null ||
			decision.targetEffectId !== latestEffectId(state, "worker.dispatch") ||
			latestEffectId(state, "worker.abort") !== null
		) {
			return [
				"owner-decision.abort-invalid",
				"event.decision",
				"Abort must bind the exact active worker dispatch at a clean boundary.",
			];
		}
		state.cursor = "abort-worker";
		state.decisionIds.push(decision.decisionId);
		return null;
	}
	const expected = state.expectedOwnerDecision;
	if (
		state.awaiting !== "owner-decision" ||
		!expected ||
		decision.subject !== expected.subject ||
		decision.targetEffectId !== expected.targetEffectId ||
		decision.authorizationDigest !== expected.inputDigest
	) {
		return [
			"owner-decision.not-expected",
			"event.decision",
			"Decision must match the exact reducer-derived owner gate.",
		];
	}
	state.decisionIds.push(decision.decisionId);
	if (decision.decision === "approve") {
		if (decision.subject === "split-approval") {
			const saga = state.splitSaga;
			const evidence = saga?.lifecycleResult
				? {
						version: 1 as const,
						input: saga.lifecycleInput,
						inputDigest: saga.lifecycleInputDigest,
						manifestValidation: saga.manifestValidation,
						manifestValidationDigest: saga.manifestValidation
							? forbinProductionRunDigest(saga.manifestValidation)
							: null,
						result: saga.lifecycleResult,
						resultDigest: saga.lifecycleResultDigest,
					}
				: null;
			if (
				!saga ||
				!evidence ||
				!isRecord(evidence.input) ||
				!digest(evidence.inputDigest) ||
				!evidence.manifestValidation ||
				!digest(evidence.manifestValidationDigest) ||
				!digest(evidence.resultDigest) ||
				!decision.splitAuthorizationKind ||
				decision.authorizationDigest !==
					splitAuthorizationBindingDigest(
						state,
						saga,
						evidence as ForbinProductionSplitEvaluationEvidence,
					)
			) {
				return [
					"owner-decision.split-authorization-invalid",
					"event.decision",
					"Split approval must bind the exact validated manifest, lifecycle generation, relevant state, and authorization kind.",
				];
			}
			saga.authorization = {
				kind: decision.splitAuthorizationKind,
				attemptToken: splitAttemptToken(
					state,
					saga,
					evidence as ForbinProductionSplitEvaluationEvidence,
				),
				manifestDigest: saga.manifestDigest,
				validatorResultDigest: evidence.manifestValidationDigest,
				relevantStateDigest: evidence.result.relevantStateDigest
					.current as string,
				authorizationDigest: decision.authorizationDigest,
				status: "available",
				writeBoundary: "not-reached",
			};
			saga.status = "authorized";
		}
		state.expectedOwnerDecision = null;
		state.awaiting = null;
		state.gate = "running";
		state.pause = null;
		state.cursor =
			decision.subject === "split-approval"
				? "evaluate-split"
				: decision.subject === "review-approval"
					? "observe-review-worktree"
					: "prepare-remediation";
		if (decision.subject === "remediation-approval") {
			state.remediation.authorization = {
				kind: "approved",
				evidenceDigest: decision.authorizationDigest,
			};
		}
		return null;
	}
	if (decision.decision === "defer") {
		state.gate = "owner-paused";
		state.pause = {
			subject: decision.subject,
			evidenceDigest: decision.authorizationDigest,
			kind: "deferred-approval",
			continuationStage: null,
			continuationCursor: null,
		};
		return null;
	}
	state.expectedOwnerDecision = null;
	state.awaiting = null;
	state.gate = "running";
	state.pause = null;
	setExpectedRecovery(state, {
		transition: `${decision.subject}.declined`,
		disposition: "terminal-stop",
		inputDigest: decision.authorizationDigest,
		budgetKey: `owner-decline:${decision.decisionId}`,
		limit: null,
		downstream: "skips",
		nextCursor: null,
		terminalOutcome: "blocked",
		reasonDigest: decision.authorizationDigest,
	});
	return null;
}

function ownerDecisionCombinationAllowed(
	decision: ForbinProductionOwnerDecision,
): boolean {
	if (decision.subject === "pause-run") {
		return (
			decision.decision === "pause" &&
			decision.targetEffectId === null &&
			(decision.splitAuthorizationKind === undefined ||
				decision.splitAuthorizationKind === null)
		);
	}
	if (decision.subject === "abort-worker") {
		return (
			decision.decision === "approve" &&
			decision.targetEffectId !== null &&
			(decision.splitAuthorizationKind === undefined ||
				decision.splitAuthorizationKind === null)
		);
	}
	if (decision.subject === "split-approval") {
		return (
			["approve", "decline", "defer"].includes(decision.decision) &&
			decision.targetEffectId !== null &&
			(decision.decision === "approve"
				? ["approved-and-run", "approved-create-and-stop"].includes(
						String(decision.splitAuthorizationKind),
					)
				: decision.splitAuthorizationKind === undefined ||
					decision.splitAuthorizationKind === null)
		);
	}
	return (
		["approve", "decline", "defer"].includes(decision.decision) &&
		decision.targetEffectId !== null &&
		(decision.splitAuthorizationKind === undefined ||
			decision.splitAuthorizationKind === null)
	);
}

function applyRecovery(
	state: ForbinProductionRunState,
	event: ForbinProductionRecoveryDispositionEvent,
): [string, string, string] | null {
	const expected = state.expectedRecovery;
	const recovery = event.recovery;
	if (
		state.awaiting !== "recovery-disposition" ||
		!expected ||
		state.recoveryIds.includes(recovery.recoveryId) ||
		event.payloadDigest !== forbinProductionRunDigest(recovery) ||
		event.taskId !== state.activeTaskId ||
		event.effectId !== latestEffectId(state, "helper.evaluate-recovery") ||
		recovery.transition !== expected.transition ||
		recovery.disposition !== expected.disposition ||
		recovery.inputDigest !== expected.inputDigest ||
		recovery.budgetKey !== expected.budgetKey ||
		recovery.attempt !== expected.attempt ||
		recovery.limit !== expected.limit ||
		recovery.downstream !== expected.downstream
	) {
		return [
			"recovery.disposition-invalid",
			"event.recovery",
			"Recovery must exactly match the reducer-derived disposition and budget.",
		];
	}
	if (expected.limit !== null && expected.attempt > expected.limit) {
		return [
			"recovery.budget-exhausted",
			"event.recovery.attempt",
			"An exhausted recovery budget cannot authorize another attempt.",
		];
	}
	state.recoveryIds.push(recovery.recoveryId);
	state.retryCounters[expected.budgetKey] = expected.attempt;
	state.awaiting = null;
	state.expectedRecovery = null;
	if (expected.disposition === "automatic-recovery" && expected.nextCursor) {
		state.gate = "running";
		state.cursor = expected.nextCursor;
		return null;
	}
	if (expected.disposition === "pause-resume") {
		state.gate = "recovery-paused";
		state.cursor = "wait";
		state.pause = {
			subject: expected.transition,
			evidenceDigest: expected.reasonDigest,
			kind: "recovery",
			continuationStage: null,
			continuationCursor: null,
		};
		return null;
	}
	if (expected.disposition === "owner-deferral") {
		state.gate = "owner-paused";
		state.cursor = "wait";
		state.pause = {
			subject: expected.transition,
			evidenceDigest: expected.reasonDigest,
			kind: "recovery",
			continuationStage: null,
			continuationCursor: null,
		};
		return null;
	}
	setPendingTerminal(
		state,
		expected.terminalOutcome ?? "blocked",
		expected.reasonDigest,
	);
	return null;
}

function applyCleanupAcknowledgement(
	state: ForbinProductionRunState,
	event: ForbinProductionCleanupAcknowledgedEvent,
): [string, string, string] | null {
	const ack = event.acknowledgement;
	const pending = pendingForReceipt(state, ack.receiptDigest);
	const cleanupEntry = effectEntry(state, ack.cleanupEffectId);
	if (
		state.awaiting !== "cleanup-acknowledgement" ||
		state.acknowledgementIds.includes(ack.acknowledgementId) ||
		!pending ||
		!pending.ready ||
		pending.sourceEffectId !== ack.sourceEffectId ||
		pending.cleanupEffectId !== ack.cleanupEffectId ||
		pending.resultDigest !== ack.resultDigest ||
		!cleanupEntry?.observation ||
		cleanupEntry.observation.outcome !== "cleanup-removed" ||
		cleanupEntry.observation.receiptDigest !== ack.receiptDigest ||
		cleanupEntry.observation.evidenceDigest !== ack.rereadDigest ||
		event.payloadDigest !== forbinProductionRunDigest(ack) ||
		event.effectId !== ack.cleanupEffectId ||
		event.taskId !== state.activeTaskId
	) {
		return [
			"cleanup.acknowledgement-invalid",
			"event.acknowledgement",
			"Cleanup acknowledgement must bind the same receipt, result, reread, and cleanup effect.",
		];
	}
	state.acknowledgementIds.push(ack.acknowledgementId);
	const remediationOutcome = [...state.remediation.outcomes]
		.reverse()
		.find(
			(outcome) =>
				outcome.receiptDigest === ack.receiptDigest &&
				outcome.cleanupAcknowledgementId === null,
		);
	if (remediationOutcome) {
		remediationOutcome.cleanupAcknowledgementId = ack.acknowledgementId;
	}
	const suspendedRecovery = pending.suspendedRecovery;
	if (
		pending.receipt &&
		state.splitSaga?.materializationVerification?.receiptDigest ===
			ack.receiptDigest &&
		state.splitSaga.materializationVerification.status === "verified"
	) {
		state.splitSaga.materializationVerification.status = "cleaned";
	}
	state.pendingCleanup = state.pendingCleanup.filter(
		(item) => item.receiptDigest !== ack.receiptDigest,
	);
	state.awaiting = null;
	if (suspendedRecovery) {
		state.expectedRecovery = suspendedRecovery;
	}
	state.cursor = pending.afterCursor;
	return null;
}

function applyTermination(
	state: ForbinProductionRunState,
	event: ForbinProductionRunTerminatedEvent,
): [string, string, string] | null {
	if (
		state.outstandingEffectId !== null ||
		state.unresolvedEffectIds.length > 0 ||
		state.pendingCleanup.length > 0 ||
		["dispatch-planned", "running", "indeterminate"].includes(
			state.worker.status,
		)
	) {
		return [
			"termination.unreconciled-evidence",
			"event",
			"A run cannot terminate with unresolved effects, active worker custody, or cleanup.",
		];
	}
	if (
		state.awaiting !== "termination" ||
		!state.pendingTerminal ||
		event.outcome !== state.pendingTerminal.outcome ||
		event.reasonDigest !== state.pendingTerminal.reasonDigest ||
		event.payloadDigest !==
			forbinProductionRunDigest({
				outcome: event.outcome,
				reasonDigest: event.reasonDigest,
			}) ||
		event.taskId !== state.activeTaskId
	) {
		return [
			"termination.not-derived",
			"event",
			"Termination must exactly match the reducer-derived terminal outcome.",
		];
	}
	state.stage = "terminal";
	state.cursor = "terminate";
	state.awaiting = null;
	state.terminal = {
		outcome: event.outcome,
		reasonDigest: event.reasonDigest,
		reconciled:
			state.outstandingEffectId === null &&
			state.unresolvedEffectIds.length === 0 &&
			state.pendingCleanup.length === 0,
	};
	state.pendingTerminal = null;
	return null;
}

function setExpectedRecovery(
	state: ForbinProductionRunState,
	input: Omit<ForbinProductionExpectedRecovery, "attempt">,
): void {
	const attempt = (state.retryCounters[input.budgetKey] ?? 0) + 1;
	state.expectedRecovery = { ...input, attempt };
	state.awaiting = null;
	state.gate = "running";
	state.cursor = "evaluate-recovery";
}

function recordTerminalAuthorization(state: ForbinProductionRunState): void {
	if (
		["consumed", "uncertain"].includes(state.authorization.status) &&
		!state.terminalAuthorizationDigests.includes(state.authorization.digest)
	) {
		state.terminalAuthorizationDigests.push(state.authorization.digest);
	}
}

function setOwnerDecision(
	state: ForbinProductionRunState,
	subject: ForbinProductionExpectedOwnerDecision["subject"],
	targetEffectId: string,
	inputDigest: string,
): void {
	state.expectedOwnerDecision = { subject, targetEffectId, inputDigest };
	state.awaiting = "owner-decision";
	state.gate = "owner-paused";
	state.cursor = "wait";
	state.pause = {
		subject,
		evidenceDigest: inputDigest,
		kind: "approval-required",
		continuationStage: null,
		continuationCursor: null,
	};
}

function startSplitWorker(
	state: ForbinProductionRunState,
	role: "gb-split-reviser" | "gb-task-runner",
	purpose: "revise-split" | "materialize-split",
): void {
	state.stage = "task-work";
	state.activeRole = role;
	state.activePurpose = purpose;
	state.worker = {
		sessionId: null,
		messageId: null,
		parentSessionId: null,
		canonicalHandoffDigest: null,
		status: "not-created",
		lifecycle: null,
	};
	state.cursor = "check-host-compatibility";
}

function startRemediationWorker(state: ForbinProductionRunState): void {
	state.stage = "task-work";
	state.activeRole = "gb-builder";
	state.activePurpose = "remediate-task";
	state.worker = {
		sessionId: null,
		messageId: null,
		parentSessionId: null,
		canonicalHandoffDigest: null,
		status: "not-created",
		lifecycle: null,
	};
	state.cursor = "check-host-compatibility";
}

function setPendingTerminal(
	state: ForbinProductionRunState,
	outcome: ForbinProductionTerminalOutcome,
	reasonDigest: string,
): void {
	state.pendingTerminal = { outcome, reasonDigest };
	state.awaiting = "termination";
	state.cursor = "terminate";
}

function setTerminalWorkerRecovery(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	const outcome: ForbinProductionTerminalOutcome =
		result.status === "unsafe" || result.status === "application-safety-stop"
			? "unsafe"
			: result.status === "failed"
				? "failed"
				: "blocked";
	setExpectedRecovery(state, {
		transition: "worker.terminal-results",
		disposition: "terminal-stop",
		inputDigest: result.controlDigest,
		budgetKey: `worker-terminal:${result.resultId}`,
		limit: null,
		downstream: "skips",
		nextCursor: null,
		terminalOutcome: outcome,
		reasonDigest: result.controlDigest,
	});
}

function trackProgress(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	const previous = state.progressDigests[result.taskId];
	state.noProgressCounts[result.taskId] =
		previous === result.progressDigest
			? (state.noProgressCounts[result.taskId] ?? 0) + 1
			: 0;
	state.progressDigests[result.taskId] = result.progressDigest;
}

function markRemediationCleanupReady(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	if (result.purpose !== "remediate-task" || !result.receiptDigest) return;
	const pending = pendingForReceipt(state, result.receiptDigest);
	if (!pending) return;
	pending.ready = true;
	pending.resultDigest = result.controlDigest;
	pending.afterCursor =
		result.status === "review-ready"
			? "observe-review-worktree"
			: "evaluate-recovery";
}

function markMaterializationCleanupReady(
	state: ForbinProductionRunState,
	result: ForbinProductionWorkerResult,
): void {
	if (result.purpose !== "materialize-split" || !result.receiptDigest) return;
	const pending = pendingForReceipt(state, result.receiptDigest);
	if (!pending) return;
	pending.resultDigest = result.controlDigest;
	pending.ready = true;
	pending.afterCursor = "evaluate-recovery";
	pending.suspendedRecovery = state.expectedRecovery
		? structuredClone(state.expectedRecovery)
		: null;
}

function resolveTargetEffect(
	state: ForbinProductionRunState,
	targetEffectId: string | null,
	resolutionEffectId: string,
): void {
	if (!targetEffectId) return;
	const resolvedIds = new Set<string>();
	for (const entry of state.effects) {
		if (
			entry.status === "unresolved" &&
			(entry.effect.effectId === targetEffectId ||
				entry.effect.payload.targetEffectId === targetEffectId)
		) {
			entry.status = "resolved-by-evidence";
			entry.resolutionEffectId = resolutionEffectId;
			resolvedIds.add(entry.effect.effectId);
		}
	}
	if (resolvedIds.size === 0) return;
	state.unresolvedEffectIds = state.unresolvedEffectIds.filter(
		(id) => !resolvedIds.has(id),
	);
	state.rootUnresolvedEffectId = null;
	state.resumeTargetEffectId = null;
}

function resolveReceiptBoundEffects(
	state: ForbinProductionRunState,
	effect: ForbinProductionEffect,
): void {
	const resolvedIds = new Set<string>();
	for (const entry of state.effects) {
		if (
			entry.status === "unresolved" &&
			entry.effect.kind === effect.kind &&
			entry.effect.payload.receiptDigest === effect.payload.receiptDigest
		) {
			entry.status = "resolved-by-evidence";
			entry.resolutionEffectId = effect.effectId;
			resolvedIds.add(entry.effect.effectId);
		}
	}
	if (resolvedIds.size === 0) return;
	state.unresolvedEffectIds = state.unresolvedEffectIds.filter(
		(id) => !resolvedIds.has(id),
	);
	state.rootUnresolvedEffectId = null;
	state.resumeTargetEffectId = null;
}

function validateObservationContract(
	state: ForbinProductionRunState,
	effect: ForbinProductionEffect,
	observation: ForbinProductionObservation,
): [string, string, string] | null {
	const allowed = allowedObservationOutcomes[effect.kind];
	if (!allowed.includes(observation.outcome)) {
		return [
			"observation.outcome-invalid",
			"event.observation.outcome",
			"Observation outcome is not valid for the effect kind.",
		];
	}
	if (
		!observationResultCodeAllowed(
			effect.kind,
			observation.outcome,
			observation.resultCode,
		)
	) {
		return [
			"observation.result-code-invalid",
			"event.observation.resultCode",
			"Observation result code must exactly match the effect kind and outcome.",
		];
	}
	if (
		effect.kind === "helper.evaluate-split" &&
		observation.outcome === "helper-complete" &&
		observation.splitEvaluation !== undefined &&
		observation.splitEvaluation !== null
	) {
		const splitIssue = validateSplitEvaluationObservation(effect, observation);
		if (splitIssue) return splitIssue;
	}
	if (
		effect.kind === "bundle.evaluate-materialization" &&
		observation.outcome === "helper-complete"
	) {
		const verificationIssue = validateMaterializationVerificationObservation(
			state,
			effect,
			observation,
		);
		if (verificationIssue) return verificationIssue;
	}
	if (
		effect.kind === "bundle.evaluate-remediation" &&
		observation.outcome === "helper-complete"
	) {
		const remediationIssue = validateRemediationEvaluationObservation(
			state,
			effect,
			observation,
		);
		if (remediationIssue) return remediationIssue;
	}
	if (
		effect.kind === "documentation.observe-generation" &&
		observation.outcome === "read-complete"
	) {
		const verification = observation.documentationVerification;
		if (
			!verification ||
			verification.phase !== effect.payload.documentationPhase ||
			observation.resultDigest !== forbinProductionRunDigest(verification) ||
			observation.resultCode !==
				(verification.valid ? "documentation-verified" : "documentation-stale")
		) {
			return [
				"documentation.verification-evidence-invalid",
				"event.observation.documentationVerification",
				"Documentation observation must bind the exact phase and freshly derived verification.",
			];
		}
		const generation = effect.payload.documentationEvidence?.generation;
		const expectedOutputs = generation
			? [
					...new Map(
						[
							...generation.durableContextBaselines,
							...generation.outputBaselines,
						].map((output) => [`${output.identity}\0${output.path}`, output]),
					).values(),
				]
			: [];
		if (
			!generation ||
			verification.changedPathDigests.length !==
				generation.changedPathBaselines.length ||
			!generation.changedPathBaselines.every(
				(baseline, index) =>
					verification.changedPathDigests[index]?.path === baseline.path,
			) ||
			verification.outputDigests.length !== expectedOutputs.length ||
			!expectedOutputs.every((output, index) => {
				const observed = verification.outputDigests[index];
				return (
					observed?.identity === output.identity &&
					observed.path === output.path
				);
			}) ||
			(verification.valid &&
				(verification.taskFingerprint !== generation.taskFingerprint ||
					verification.dependencySnapshotDigest !==
						generation.dependencySnapshotDigest ||
					verification.headCommit !== generation.headCommit ||
					generation.changedPathBaselines.some((baseline, index) => {
						const resultChangedPaths =
							state.documentation.resultEvidence?.changedPaths ?? [];
						return (
							(verification.phase === "pre-dispatch" ||
								!resultChangedPaths.includes(baseline.path)) &&
							verification.changedPathDigests[index]?.digest !== baseline.digest
						);
					}) ||
					(verification.phase === "pre-dispatch" &&
						(verification.repositoryObservationDigest !==
							generation.repositoryObservationDigest ||
							canonicalForbinProductionRunJson(verification.changedPaths) !==
								canonicalForbinProductionRunJson(generation.changedPaths) ||
							expectedOutputs.some(
								(output, index) =>
									verification.outputDigests[index]?.digest !==
									output.baselineDigest,
							)))))
		) {
			return [
				"documentation.verification-generation-mismatch",
				"event.observation.documentationVerification",
				"Documentation verification must retain the exact task, dependency, Git, and output generation identities.",
			];
		}
	} else if (observation.documentationVerification != null) {
		return [
			"documentation.verification-effect-invalid",
			"event.observation.documentationVerification",
			"Documentation verification evidence is valid only for its read-only observation effect.",
		];
	}
	if (
		effect.kind === "finalization.observe-authority" &&
		observation.outcome === "read-complete"
	) {
		const verification = observation.finalizationVerification;
		const evidence = effect.payload.finalizationEvidence;
		if (
			!verification ||
			!evidence ||
			verification.phase !== effect.payload.finalizationPhase ||
			verification.finalizationIdentity !== evidence.finalizationIdentity ||
			observation.resultDigest !== forbinProductionRunDigest(verification) ||
			observation.resultCode !==
				(verification.valid ? "finalization-verified" : "finalization-stale")
		) {
			return [
				"finalization.verification-evidence-invalid",
				"event.observation.finalizationVerification",
				"Finalization observation must bind the exact phase and authoritative reread.",
			];
		}
	} else if (observation.finalizationVerification != null) {
		return [
			"finalization.verification-effect-invalid",
			"event.observation.finalizationVerification",
			"Finalization verification is valid only for its read-only authority effect.",
		];
	}
	if (
		[
			"bundle.evaluate-materialization",
			"bundle.evaluate-remediation",
			"bundle.cleanup",
		].includes(effect.kind) &&
		observation.receiptDigest !== effect.payload.receiptDigest
	) {
		return [
			"observation.receipt-mismatch",
			"event.observation.receiptDigest",
			"Receipt-bound effects and observations must use the same retained receipt.",
		];
	}
	if (
		(!effect.writeCapable &&
			(observation.writeBoundary !== "not-reached" ||
				observation.writesObserved)) ||
		(effect.writeCapable &&
			!failureOutcomes.includes(observation.outcome) &&
			observation.writeBoundary === "not-reached" &&
			!["bundle.cleanup", "bundle.evaluate-remediation"].includes(effect.kind))
	) {
		return [
			"observation.write-boundary-invalid",
			"event.observation.writeBoundary",
			"Observation write evidence must match the effect capability and outcome.",
		];
	}
	if (
		effect.kind === "worker.create-session" &&
		(observation.outcome === "session-created") !==
			(observation.sessionId !== null)
	) {
		return [
			"observation.session-invalid",
			"event.observation.sessionId",
			"Successful session creation must bind one session identity.",
		];
	}
	if (
		["worker.dispatch", "worker.reconcile", "worker.abort"].includes(
			effect.kind,
		) &&
		(observation.sessionId !== effect.sessionId ||
			observation.messageId !== effect.messageId)
	) {
		return [
			"observation.worker-identity-mismatch",
			"event.observation",
			"Worker lifecycle evidence must bind the exact session and message.",
		];
	}
	if (
		observation.workerLifecycle != null &&
		(!["worker.dispatch", "worker.reconcile"].includes(effect.kind) ||
			observation.workerLifecycle.dispatchEffectId !==
				(effect.kind === "worker.dispatch"
					? effect.effectId
					: effect.payload.targetEffectId) ||
			(effect.kind === "worker.dispatch" &&
				observation.workerLifecycle.source !== "dispatch") ||
			(effect.kind === "worker.reconcile" &&
				(observation.workerLifecycle.source !== "reconcile" ||
					observation.workerLifecycle.sample !==
						effect.payload.workerMonitorSample)))
	) {
		return [
			"observation.worker-lifecycle-mismatch",
			"event.observation.workerLifecycle",
			"Worker lifecycle evidence must bind the original dispatch and exact sample.",
		];
	}
	if (
		observation.outcome === "worker-pending" &&
		observation.workerLifecycle == null
	) {
		return [
			"observation.worker-lifecycle-missing",
			"event.observation.workerLifecycle",
			"A pending worker observation requires bounded lifecycle evidence.",
		];
	}
	return null;
}

function validateRemediationEvaluationObservation(
	state: ForbinProductionRunState,
	effect: ForbinProductionEffect,
	observation: ForbinProductionObservation,
): [string, string, string] | null {
	const pending = pendingForReceipt(state, effect.payload.receiptDigest);
	const evaluation = observation.remediationEvaluation;
	const preparation = pending
		? effectEntry(state, pending.sourceEffectId)?.effect
		: null;
	if (!pending?.receipt || !evaluation || !preparation) {
		const missing = !pending?.receipt
			? "receipt"
			: !evaluation
				? "evaluation"
				: "preparation";
		return [
			"remediation.evaluation-custody-missing",
			`event.observation.remediationEvaluation.${missing}`,
			"Remediation evaluation requires the retained preparation intent and private receipt.",
		];
	}
	const matches = {
		preparationKind: preparation.kind === "bundle.prepare-remediation",
		receiptDigest:
			forbinProductionRunDigest(evaluation.receipt) === pending.receiptDigest,
		receipt:
			canonicalForbinProductionRunJson(evaluation.receipt) ===
			canonicalForbinProductionRunJson(pending.receipt),
		inputDigest:
			evaluation.helperInputDigest ===
			preparation.payload.remediationInputDigest,
		input:
			canonicalForbinProductionRunJson(evaluation.remediationInput) ===
			canonicalForbinProductionRunJson(preparation.payload.remediationInput),
		custody:
			canonicalForbinProductionRunJson(evaluation.productionCustody) ===
			canonicalForbinProductionRunJson(preparation.payload.remediationCustody),
		result: observation.resultDigest === forbinProductionRunDigest(evaluation),
	};
	const mismatch = Object.entries(matches).find(([, valid]) => !valid)?.[0];
	if (mismatch) {
		return [
			"remediation.evaluation-custody-mismatch",
			`event.observation.remediationEvaluation.${mismatch}`,
			"Remediation evaluation must bind the exact intent-persisted generation, private receipt, and runtime custody.",
		];
	}
	return null;
}

function validateSplitEvaluationObservation(
	effect: ForbinProductionEffect,
	observation: ForbinProductionObservation,
): [string, string, string] | null {
	const evidence = observation.splitEvaluation;
	if (
		!evidence ||
		!isRecord(evidence.input) ||
		!isRecord(effect.payload.splitLifecycleInput) ||
		effect.payload.splitLifecycleInputDigest !== evidence.inputDigest ||
		canonicalForbinProductionRunJson(effect.payload.splitLifecycleInput) !==
			canonicalForbinProductionRunJson(evidence.input)
	) {
		return [
			"split.evaluation-input-mismatch",
			"event.observation.splitEvaluation.input",
			"Split evaluation must bind the exact intent-persisted lifecycle generation.",
		];
	}
	const manifestValidation = validateForbinManifest(evidence.input.manifest);
	const result = evaluateForbinSplitLifecycle(evidence.input);
	if (
		canonicalForbinProductionRunJson(manifestValidation) !==
			canonicalForbinProductionRunJson(evidence.manifestValidation) ||
		canonicalForbinProductionRunJson(result) !==
			canonicalForbinProductionRunJson(evidence.result) ||
		observation.evidenceDigest !== evidence.inputDigest ||
		observation.resultDigest !== evidence.resultDigest ||
		observation.resultCode !== splitResultCode(result)
	) {
		return [
			"split.evaluation-derived-evidence-mismatch",
			"event.observation.splitEvaluation",
			"Split evaluation evidence must exactly equal freshly derived validator and lifecycle results.",
		];
	}
	return null;
}

function validateMaterializationVerificationObservation(
	state: ForbinProductionRunState,
	effect: ForbinProductionEffect,
	observation: ForbinProductionObservation,
): [string, string, string] | null {
	const evidence = observation.materializationVerification;
	const saga = state.splitSaga;
	const pending = pendingForReceipt(state, effect.payload.receiptDigest);
	const custody = saga?.materializationVerification;
	if (
		!evidence ||
		!isForbinMaterializationVerificationEvidence(evidence) ||
		!saga ||
		!pending ||
		!custody ||
		custody.status !== "reported" ||
		evidence.input.parentTaskId !== state.activeTaskId ||
		evidence.input.receiptDigest !== pending.receiptDigest ||
		evidence.input.materializationResultDigest !== pending.resultDigest ||
		canonicalForbinProductionRunJson(evidence.input.manifest) !==
			canonicalForbinProductionRunJson(saga.effectiveManifest) ||
		canonicalForbinProductionRunJson(evidence.input.createdTaskIds) !==
			canonicalForbinProductionRunJson(custody.createdTaskIds) ||
		!isRecord(saga.lifecycleInput) ||
		canonicalForbinProductionRunJson(evidence.input.expectedState) !==
			canonicalForbinProductionRunJson(saga.lifecycleInput.expectedState)
	) {
		return [
			"materialization.verification-evidence-invalid",
			"event.observation.materializationVerification",
			"Materialization verification must bind the exact receipt, worker result, manifest, expected state, created task set, and authoritative reread.",
		];
	}
	const result = evaluateForbinMaterializationVerification(evidence.input);
	if (
		canonicalForbinProductionRunJson(result) !==
			canonicalForbinProductionRunJson(evidence.result) ||
		observation.evidenceDigest !== evidence.inputDigest ||
		observation.resultDigest !== evidence.resultDigest ||
		observation.resultCode !==
			(result.valid ? "materialized" : "materialization-stopped")
	) {
		return [
			"materialization.verification-derived-evidence-mismatch",
			"event.observation.materializationVerification",
			"Materialization verification evidence must exactly equal the freshly derived authoritative result.",
		];
	}
	return null;
}

function splitResultCode(
	result: ForbinSplitLifecycleResult,
): ForbinProductionObservationResultCode {
	switch (result.action) {
		case "proceed":
		case "inspect-known-materialization-and-continue":
			return "split-materialize";
		case "request-owner":
			return "split-owner-required";
		case "dispatch-split-reviser":
			return "split-revision-required";
		default:
			return "split-stop";
	}
}

function splitAuthorizationBindingDigest(
	state: ForbinProductionRunState,
	saga: ForbinProductionSplitSagaState,
	evidence: ForbinProductionSplitEvaluationEvidence,
): string {
	return forbinProductionRunDigest({
		version: 1,
		origin: saga.origin,
		manifestDigest: saga.manifestDigest,
		validatorResultDigest: evidence.manifestValidationDigest,
		relevantStateDigest: evidence.result.relevantStateDigest.current,
		lifecycleResultDigest: evidence.resultDigest,
	});
}

function splitAttemptToken(
	state: ForbinProductionRunState,
	saga: ForbinProductionSplitSagaState,
	evidence: ForbinProductionSplitEvaluationEvidence,
): string {
	return forbinProductionRunDigest({
		version: 1,
		origin: saga.origin,
		manifestDigest: saga.manifestDigest,
		validatorResultDigest: evidence.manifestValidationDigest,
		relevantStateDigest: evidence.result.relevantStateDigest.current,
		purpose: "materialize-split-once",
	});
}

function automaticSplitAuthorization(
	state: ForbinProductionRunState,
	saga: ForbinProductionSplitSagaState,
	evidence: ForbinProductionSplitEvaluationEvidence,
): ForbinProductionSplitAuthorization {
	return {
		kind: "automatic",
		attemptToken: splitAttemptToken(state, saga, evidence),
		manifestDigest: saga.manifestDigest,
		validatorResultDigest: evidence.manifestValidationDigest,
		relevantStateDigest: evidence.result.relevantStateDigest.current as string,
		authorizationDigest: splitAuthorizationBindingDigest(state, saga, evidence),
		status: "available",
		writeBoundary: "not-reached",
	};
}

function observationResultCodeAllowed(
	kind: ForbinProductionEffectKind,
	outcome: ForbinProductionObservationOutcome,
	resultCode: ForbinProductionObservationResultCode,
): boolean {
	if (failureOutcomes.includes(outcome)) return resultCode === "none";
	switch (kind) {
		case "history.check-overlap":
			return ["history-clear", "history-overlap"].includes(resultCode);
		case "helper.evaluate-recovery":
			return resultCode === "recovery-confirmed";
		case "helper.evaluate-split":
			return [
				"split-materialize",
				"split-owner-required",
				"split-revision-required",
				"split-stop",
			].includes(resultCode);
		case "bundle.evaluate-materialization":
			return ["materialized", "materialization-stopped"].includes(resultCode);
		case "documentation.observe-generation":
			return ["documentation-verified", "documentation-stale"].includes(
				resultCode,
			);
		case "finalization.observe-authority":
			return ["finalization-verified", "finalization-stale"].includes(
				resultCode,
			);
		case "bundle.cleanup":
			return resultCode === "cleanup-removed";
		default:
			return resultCode === "none";
	}
}

function observationMatchesEffect(
	observation: ForbinProductionObservation,
	effect: ForbinProductionEffect,
): boolean {
	return (
		observation.effectId === effect.effectId &&
		observation.runId === effect.runId &&
		observation.generation === effect.generation &&
		observation.taskId === effect.taskId &&
		observation.role === effect.role &&
		observation.purpose === effect.purpose &&
		observation.kind === effect.kind &&
		observation.payloadDigest === effect.payloadDigest
	);
}

function eventMatchesEffect(
	event: ForbinProductionEffectIntentEvent,
	effect: ForbinProductionEffect,
): boolean {
	return (
		eventMatchesBinding(event, effect) &&
		event.payloadDigest === effect.payloadDigest
	);
}

function effectMatchesDerivedIntent(
	expected: ForbinProductionEffect,
	actual: ForbinProductionEffect,
): boolean {
	if (expected.kind === "helper.evaluate-split") {
		if (
			expected.payload.splitLifecycleInputDigest !== null ||
			!digest(actual.payload.splitLifecycleInputDigest) ||
			!isRecord(actual.payload.splitLifecycleInput) ||
			actual.payload.splitLifecycleInputDigest !==
				forbinProductionRunDigest(actual.payload.splitLifecycleInput)
		) {
			return false;
		}
		const reboundPayload: ForbinProductionEffectPayload = {
			...expected.payload,
			splitLifecycleInput: actual.payload.splitLifecycleInput,
			splitLifecycleInputDigest: actual.payload.splitLifecycleInputDigest,
		};
		const rebound: ForbinProductionEffect = {
			...expected,
			payload: reboundPayload,
			payloadDigest: forbinProductionPayloadDigest(reboundPayload),
		};
		return (
			canonicalForbinProductionRunJson(rebound) ===
			canonicalForbinProductionRunJson(actual)
		);
	}
	if (expected.kind === "bundle.prepare-remediation") {
		if (
			expected.payload.remediationInputDigest !== null ||
			expected.payload.remediationCustodyDigest !== null ||
			!digest(actual.payload.remediationInputDigest) ||
			!isRecord(actual.payload.remediationInput) ||
			!digest(actual.payload.remediationCustodyDigest) ||
			!isRecord(actual.payload.remediationCustody)
		) {
			return false;
		}
		const reboundPayload: ForbinProductionEffectPayload = {
			...expected.payload,
			remediationInput: actual.payload.remediationInput,
			remediationInputDigest: actual.payload.remediationInputDigest,
			remediationCustody: actual.payload.remediationCustody,
			remediationCustodyDigest: actual.payload.remediationCustodyDigest,
		};
		const rebound: ForbinProductionEffect = {
			...expected,
			payload: reboundPayload,
			payloadDigest: forbinProductionPayloadDigest(reboundPayload),
		};
		return (
			canonicalForbinProductionRunJson(rebound) ===
			canonicalForbinProductionRunJson(actual)
		);
	}
	if (
		expected.kind === "finalization.observe-authority" &&
		expected.payload.finalizationPhase === "pre-dispatch"
	) {
		if (
			expected.payload.finalizationEvidenceDigest !== null ||
			!digest(actual.payload.finalizationEvidenceDigest) ||
			!parseFinalizationEvidence(actual.payload.finalizationEvidence)
		) {
			return false;
		}
		const reboundPayload: ForbinProductionEffectPayload = {
			...expected.payload,
			finalizationEvidence: actual.payload.finalizationEvidence,
			finalizationEvidenceDigest: actual.payload.finalizationEvidenceDigest,
		};
		const rebound = {
			...expected,
			payload: reboundPayload,
			payloadDigest: forbinProductionPayloadDigest(reboundPayload),
		};
		return (
			canonicalForbinProductionRunJson(rebound) ===
			canonicalForbinProductionRunJson(actual)
		);
	}
	if (expected.kind !== "worker.dispatch") {
		return (
			canonicalForbinProductionRunJson(expected) ===
			canonicalForbinProductionRunJson(actual)
		);
	}
	if (
		expected.payload.canonicalHandoffDigest !== null ||
		!digest(actual.payload.canonicalHandoffDigest) ||
		actual.payload.workerMonitorSample != null ||
		(actual.payload.workerMonitorPolicy !== undefined &&
			(!parseWorkerMonitorPolicy(actual.payload.workerMonitorPolicy) ||
				actual.payload.workerMonitorPolicy.dispatchEffectId !==
					actual.effectId))
	) {
		return false;
	}
	const reboundPayload: ForbinProductionEffectPayload = {
		...expected.payload,
		canonicalHandoffDigest: actual.payload.canonicalHandoffDigest,
		...(actual.payload.workerMonitorPolicy
			? { workerMonitorPolicy: actual.payload.workerMonitorPolicy }
			: {}),
		...(actual.payload.workerMonitorSample === null
			? { workerMonitorSample: null }
			: {}),
		...(actual.payload.workerAdmissionObserved === null
			? { workerAdmissionObserved: null }
			: {}),
	};
	const rebound: ForbinProductionEffect = {
		...expected,
		payload: reboundPayload,
		payloadDigest: forbinProductionPayloadDigest(reboundPayload),
	};
	return (
		canonicalForbinProductionRunJson(rebound) ===
		canonicalForbinProductionRunJson(actual)
	);
}

function validateSplitLifecycleIntent(
	state: ForbinProductionRunState,
	effect: ForbinProductionEffect,
): [string, string, string] | null {
	const saga = state.splitSaga;
	const input = effect.payload.splitLifecycleInput;
	if (
		!saga ||
		!isRecord(input) ||
		!digest(effect.payload.splitLifecycleInputDigest) ||
		effect.taskId !== state.activeTaskId ||
		canonicalForbinProductionRunJson(input.manifest) !==
			canonicalForbinProductionRunJson(saga.effectiveManifest) ||
		(input.approvalSatisfied === true) !==
			((saga.authorization?.kind === "approved-and-run" ||
				saga.authorization?.kind === "approved-create-and-stop") &&
				saga.authorization.status === "available") ||
		forbinProductionRunDigest(input) !==
			effect.payload.splitLifecycleInputDigest
	) {
		return [
			"split.lifecycle-intent-invalid",
			"event.effect.payload.splitLifecycleInput",
			"Split evaluation intent must bind the exact durable proposal generation and lifecycle input.",
		];
	}
	return null;
}

function eventMatchesObservation(
	event: ForbinProductionEffectObservedEvent,
	observation: ForbinProductionObservation,
): boolean {
	return eventMatchesBinding(event, observation);
}

function eventMatchesWorkerResult(
	event: ForbinProductionWorkerResultEvent,
	result: ForbinProductionWorkerResult,
): boolean {
	return (
		event.runId === result.runId &&
		event.taskId === result.taskId &&
		event.role === result.role &&
		event.purpose === result.purpose &&
		nonEmpty(event.effectId) &&
		event.payloadDigest === forbinProductionRunDigest(result)
	);
}

function eventMatchesBinding(
	event: ForbinProductionEventBase,
	binding: {
		runId: string;
		generation: number;
		taskId: string | null;
		role: string;
		purpose: ForbinProductionPurpose;
		effectId: string;
		payloadDigest: string;
	},
): boolean {
	return (
		event.runId === binding.runId &&
		event.generation === binding.generation &&
		event.taskId === binding.taskId &&
		event.role === binding.role &&
		event.purpose === binding.purpose &&
		event.effectId === binding.effectId &&
		event.payloadDigest === binding.payloadDigest
	);
}

function effectEntry(state: ForbinProductionRunState, effectId: string) {
	return state.effects.find((entry) => entry.effect.effectId === effectId);
}

function latestEffectId(
	state: ForbinProductionRunState,
	kind: ForbinProductionEffectKind,
): string | null {
	return (
		[...state.effects].reverse().find((entry) => entry.effect.kind === kind)
			?.effect.effectId ?? null
	);
}

function latestUnreadyCleanup(
	state: ForbinProductionRunState,
): ForbinProductionPendingCleanup | null {
	return (
		[...state.pendingCleanup].reverse().find((item) => !item.ready) ?? null
	);
}

function pendingForReceipt(
	state: ForbinProductionRunState,
	receiptDigest: string | null,
): ForbinProductionPendingCleanup | null {
	return (
		state.pendingCleanup.find((item) => item.receiptDigest === receiptDigest) ??
		null
	);
}

function missingReceiptIssue(): [string, string, string] {
	return [
		"observation.receipt-mismatch",
		"event.observation.receiptDigest",
		"Receipt-bound evaluation must use the retained canonical receipt.",
	];
}

function workerResultAllowed(
	purpose: ForbinProductionWorkerResult["purpose"],
	status: ForbinProductionWorkerResultStatus,
): boolean {
	return workerResultMatrix[purpose].includes(status);
}

function workerResultEvidenceValid(
	state: ForbinProductionRunState,
	effect: ForbinProductionEffect,
	result: ForbinProductionWorkerResult,
): boolean {
	const requiresDocumentationEvidence =
		(result.purpose === "execute-task" &&
			(result.status === "review-ready" || result.status === "done")) ||
		(result.purpose === "remediate-task" && result.status === "review-ready");
	if (requiresDocumentationEvidence) {
		if (
			!parseDocumentationEvidence(result.documentationEvidence) ||
			result.documentationEvidence.generation.taskId !== result.taskId ||
			result.documentationEvidence.generation.implementationEvidenceDigest !==
				result.controlDigest
		) {
			return false;
		}
	} else if (result.documentationEvidence != null) {
		return false;
	}
	if (result.purpose === "document-task") {
		if (result.status === "documentation-completed") {
			const proposal = effect.payload.documentationEvidence?.proposal;
			const evidence = result.documentationResultEvidence;
			const observation = effectEntry(state, effect.effectId)?.observation;
			if (
				!proposal ||
				!parseDocumentationResultEvidence(evidence) ||
				!observation ||
				observation.writeBoundary !== "crossed" ||
				!observation.writesObserved ||
				result.writeBoundary !== observation.writeBoundary ||
				result.writesObserved !== observation.writesObserved ||
				evidence.sessionId !== observation.sessionId ||
				evidence.messageId !== observation.messageId ||
				evidence.proposalDigest !== forbinProductionRunDigest(proposal) ||
				evidence.generationDigest !== proposal.generation.generationDigest ||
				!sameDocumentationResultOutputs(
					proposal.requestedOutputs,
					evidence.outputs,
				)
			) {
				return false;
			}
		} else if (result.documentationResultEvidence != null) {
			return false;
		}
	} else if (result.documentationResultEvidence != null) {
		return false;
	}
	if (result.purpose === "revise-split") {
		const transition = state.splitSaga?.revisionTransition;
		const expectedReplacement = transition
			? mechanicallyRevisedManifest(transition.rejectedManifest)
			: null;
		return (
			transition !== null &&
			transition !== undefined &&
			result.receiptDigest === null &&
			result.recoveryEvidence === null &&
			result.writeBoundary === "not-reached" &&
			!result.writesObserved &&
			parseSplitRevisionResult(result.splitRevision) &&
			result.splitRevision.attempt === transition.attempts + 1 &&
			result.splitRevision.limit === 2 &&
			((result.status === "split-revised" &&
				result.splitRevision.status === "replacement" &&
				expectedReplacement !== null &&
				canonicalForbinProductionRunJson(
					result.splitRevision.replacementManifest,
				) === canonicalForbinProductionRunJson(expectedReplacement)) ||
				(result.status === "revision-stopped" &&
					result.splitRevision.status === "revision-stopped")) &&
			(result.materialization === undefined ||
				result.materialization === null) &&
			(result.splitProposal === undefined || result.splitProposal === null)
		);
	}
	if (result.purpose === "materialize-split") {
		const pending = [...state.pendingCleanup]
			.reverse()
			.find((item) => item.receipt);
		if (
			!pending?.receipt ||
			result.receiptDigest !== pending.receiptDigest ||
			(result.splitRevision !== undefined && result.splitRevision !== null) ||
			(result.splitProposal !== undefined && result.splitProposal !== null)
		) {
			return false;
		}
		if (result.status === "handoff-assembly-no-write") {
			const evidence = result.recoveryEvidence;
			return (
				evidence !== null &&
				result.materialization == null &&
				result.writeBoundary === "not-reached" &&
				!result.writesObserved &&
				evidence.writeBoundary === "not-reached" &&
				!evidence.writesObserved &&
				!evidence.authorizationConsumed &&
				evidence.authorizationDigest === state.authorization.digest &&
				evidence.authorizationDigest === effect.payload.authorizationDigest &&
				evidence.inputDigest === effect.payload.inputDigest &&
				effect.payload.materialGenerationDigest ===
					state.externalDigests.materialGeneration &&
				evidence.baselineStateDigest === evidence.currentStateDigest
			);
		}
		if (!parseMaterializationResult(result.materialization)) return false;
		if (
			result.materialization.receiptDigest !== pending.receiptDigest ||
			result.materialization.helperInputDigest !==
				state.splitSaga?.lifecycleInputDigest ||
			result.materialization.helperResultDigest !==
				state.splitSaga?.lifecycleResultDigest ||
			canonicalForbinProductionRunJson(result.materialization.receipt) !==
				canonicalForbinProductionRunJson(pending.receipt)
		) {
			return false;
		}
		return result.materialization.writeOutcome === "unknown"
			? result.writeBoundary === "unknown"
			: result.materialization.writeOutcome === "none"
				? result.writeBoundary === "not-reached" && !result.writesObserved
				: result.writeBoundary === "crossed" && result.writesObserved;
	}
	if (result.status === "split-proposed") {
		if (result.splitProposal === undefined) {
			return result.receiptDigest === null && result.recoveryEvidence === null;
		}
		return (
			result.purpose === "execute-task" &&
			result.writeBoundary === "not-reached" &&
			!result.writesObserved &&
			result.recoveryEvidence === null &&
			parseSplitProposalEvidence(result.splitProposal) &&
			result.receiptDigest === null
		);
	}
	if (result.splitProposal !== undefined && result.splitProposal !== null) {
		return false;
	}
	if (
		(result.splitRevision !== undefined && result.splitRevision !== null) ||
		(result.materialization !== undefined && result.materialization !== null)
	) {
		return false;
	}
	if (result.purpose === "remediate-task") {
		if (
			!effect.payload.receiptDigest ||
			result.receiptDigest !== effect.payload.receiptDigest
		) {
			return false;
		}
		if (result.status === "review-ready") {
			const evidence = result.remediationEvidence;
			const baselineRequest = state.review.requests.at(-1);
			return (
				parseRemediationEvidence(evidence) &&
				baselineRequest !== undefined &&
				evidence.receiptDigest === result.receiptDigest &&
				evidence.baselineReviewRequestDigest ===
					forbinProductionRunDigest(baselineRequest) &&
				evidence.baselineRepositoryDigest ===
					baselineRequest.repositoryObservationDigest &&
				evidence.implementationEvidenceDigest === result.controlDigest &&
				result.writeBoundary === "crossed" &&
				result.writesObserved
			);
		}
		if (
			result.remediationEvidence !== undefined &&
			result.remediationEvidence !== null
		)
			return false;
	} else if (result.receiptDigest !== null) {
		return false;
	}
	if (result.status === "handoff-assembly-no-write") {
		const evidence = result.recoveryEvidence;
		return (
			evidence !== null &&
			result.writeBoundary === "not-reached" &&
			!result.writesObserved &&
			evidence.writeBoundary === "not-reached" &&
			!evidence.writesObserved &&
			!evidence.authorizationConsumed &&
			evidence.authorizationDigest === state.authorization.digest &&
			evidence.authorizationDigest === effect.payload.authorizationDigest &&
			evidence.inputDigest === effect.payload.inputDigest &&
			evidence.baselineStateDigest === evidence.currentStateDigest &&
			effect.payload.materialGenerationDigest ===
				state.externalDigests.materialGeneration
		);
	}
	if (result.recoveryEvidence !== null || result.writeBoundary === "unknown") {
		return false;
	}
	if (result.purpose === "review-task") {
		const request = effect.payload.reviewRequest;
		const evidence = result.reviewEvidence;
		if (result.status !== "passed" && result.status !== "must-fix") {
			return (
				evidence == null &&
				result.role === "gb-reviewer" &&
				result.writeBoundary === "not-reached" &&
				!result.writesObserved
			);
		}
		return (
			request !== null &&
			request !== undefined &&
			digest(effect.payload.reviewRequestDigest) &&
			effect.payload.reviewRequestDigest ===
				forbinProductionRunDigest(request) &&
			parseReviewEvidence(evidence) &&
			evidence.outcome === result.status &&
			(result.status === "passed"
				? evidence.findings.length === 0
				: evidence.findings.length > 0) &&
			evidence.requestDigest === effect.payload.reviewRequestDigest &&
			evidence.reviewerIdentity === request.reviewerIdentity &&
			evidence.reviewerIdentity !== request.implementationWorkerIdentity &&
			!state.review.reviewerIdentities.includes(evidence.reviewerIdentity) &&
			result.role === "gb-reviewer" &&
			result.writeBoundary === "not-reached" &&
			!result.writesObserved
		);
	}
	if (result.purpose === "finalize-task") {
		const envelope = effect.payload.finalizationEvidence;
		const evidence = result.finalizationResultEvidence;
		if (result.status !== "done") {
			return evidence == null;
		}
		const expectedCriteria = envelope?.task.criteria.map(
			(criterion) => criterion.index,
		);
		return (
			parseFinalizationEvidence(envelope) &&
			parseFinalizationResultEvidence(evidence) &&
			evidence.finalizationIdentity === envelope.finalizationIdentity &&
			evidence.envelopeDigest === envelope.envelopeDigest &&
			evidence.taskId === envelope.taskId &&
			canonicalForbinProductionRunJson(evidence.checkedCriteria) ===
				canonicalForbinProductionRunJson(expectedCriteria) &&
			evidence.cleanupAbsenceDigest ===
				forbinProductionRunDigest({
					version: 1,
					finalizationIdentity: envelope.finalizationIdentity,
					ownedResourceIds: [],
					status: "absent",
				}) &&
			result.writeBoundary === "crossed" &&
			result.writesObserved
		);
	}
	if (
		(result.reviewEvidence !== undefined && result.reviewEvidence !== null) ||
		(result.remediationEvidence !== undefined &&
			result.remediationEvidence !== null) ||
		(result.finalizationResultEvidence !== undefined &&
			result.finalizationResultEvidence !== null)
	)
		return false;
	return result.writeBoundary === "crossed";
}

function mechanicallyRevisedManifest(
	rejectedManifest: unknown,
): unknown | null {
	if (!isRecord(rejectedManifest)) return null;
	const validation = validateForbinManifest(rejectedManifest);
	if (!validation.revisionEligible) return null;
	const revised = structuredClone(rejectedManifest);
	if (!isRecord(revised)) return null;
	if (
		validation.errors.some(
			(error) => error.code === "criterion.duplicate-within-child",
		)
	) {
		if (!Array.isArray(revised.children)) return null;
		for (const child of revised.children) {
			if (!isRecord(child) || !Array.isArray(child.criteria)) return null;
			child.criteria = [...new Set(child.criteria)];
		}
	}
	if (validation.orderCorrection) {
		revised.executionOrder = [...validation.orderCorrection.executionOrder];
		revised.resultingQueue = [...validation.orderCorrection.resultingQueue];
	}
	return validateForbinManifest(revised).valid ? revised : null;
}

const workerResultMatrix: Record<
	ForbinProductionWorkerResult["purpose"],
	ForbinProductionWorkerResultStatus[]
> = {
	"revise-split": ["split-revised", "revision-stopped"],
	"materialize-split": [
		"materialized",
		"materialization-stopped",
		"handoff-assembly-no-write",
		"blocked",
		"failed",
	],
	"execute-task": [
		"done",
		"review-ready",
		"split-proposed",
		"needs-split",
		"partial",
		"blocked",
		"failed",
		"unsafe",
		"application-safety-stop",
		"handoff-assembly-no-write",
	],
	"review-task": ["passed", "must-fix", "blocked", "failed"],
	"remediate-task": [
		"review-ready",
		"blocked",
		"failed",
		"unsafe",
		"handoff-assembly-no-write",
	],
	"document-task": [
		"documentation-completed",
		"blocked",
		"failed",
		"handoff-assembly-no-write",
	],
	"finalize-task": ["done", "blocked", "failed"],
};

const workerEffectKinds: ForbinProductionEffectKind[] = [
	"worker.create-session",
	"worker.dispatch",
	"worker.reconcile",
	"worker.abort",
];

const workerTargetKinds: string[] = [
	"worker.dispatch",
	"worker.reconcile",
	"worker.abort",
];

const writeCapableEffectKinds: ForbinProductionEffectKind[] = [
	"worker.create-session",
	"worker.dispatch",
	"worker.abort",
	"bundle.prepare-materialization",
	"bundle.prepare-remediation",
	"bundle.evaluate-remediation",
	"worker.document",
	"bundle.cleanup",
];

const failureOutcomes: ForbinProductionObservationOutcome[] = [
	"blocked",
	"failed",
	"indeterminate",
	"partial",
	"conflict",
	"mismatch",
];

const allowedObservationOutcomes: Record<
	ForbinProductionEffectKind,
	ForbinProductionObservationOutcome[]
> = {
	"backlog.compile-current": ["read-complete", "blocked", "failed"],
	"backlog.refresh-pending": ["read-complete", "blocked", "failed"],
	"git.observe-worktree": ["read-complete", "blocked", "failed"],
	"history.check-overlap": ["read-complete", "blocked", "failed"],
	"host.check-compatibility": ["compatible", "blocked", "failed"],
	"worker.create-session": [
		"session-created",
		"blocked",
		"failed",
		"indeterminate",
		"mismatch",
	],
	"worker.dispatch": [
		"dispatch-accepted",
		"blocked",
		"failed",
		"indeterminate",
	],
	"worker.reconcile": [
		"worker-pending",
		"worker-completed",
		"worker-aborted",
		"worker-error",
		"blocked",
		"failed",
		"indeterminate",
	],
	"worker.abort": ["abort-accepted", "blocked", "failed", "indeterminate"],
	"helper.evaluate-recovery": ["helper-complete", "blocked", "failed"],
	"helper.evaluate-split": ["helper-complete", "blocked", "failed"],
	"bundle.prepare-materialization": ["bundle-prepared", "blocked", "failed"],
	"bundle.evaluate-materialization": [
		"helper-complete",
		"blocked",
		"failed",
		"partial",
		"conflict",
		"mismatch",
	],
	"worker.review": ["worker-completed", "blocked", "failed"],
	"bundle.prepare-remediation": ["bundle-prepared", "blocked", "failed"],
	"bundle.evaluate-remediation": [
		"helper-complete",
		"blocked",
		"failed",
		"partial",
		"conflict",
		"mismatch",
	],
	"documentation.observe-generation": ["read-complete", "blocked", "failed"],
	"finalization.observe-authority": ["read-complete", "blocked", "failed"],
	"worker.document": ["worker-completed", "blocked", "failed"],
	"bundle.cleanup": [
		"cleanup-removed",
		"blocked",
		"failed",
		"indeterminate",
		"mismatch",
	],
};

function parseEvent(value: unknown): ForbinProductionRunEvent | null {
	if (
		!isRecord(value) ||
		value.version !== FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION
	)
		return null;
	if (!parseEventBase(value)) return null;
	switch (value.type) {
		case "run.started":
			return parseStarted(value);
		case "run.resumed":
			return parseResumed(value);
		case "effect.intent-recorded":
			return parseIntent(value);
		case "effect.observed":
			return parseObserved(value);
		case "worker.result-recorded":
			return parseWorkerResultEvent(value);
		case "owner.decision-recorded":
			return parseOwnerDecisionEvent(value);
		case "recovery.disposition-recorded":
			return parseRecoveryEvent(value);
		case "cleanup.acknowledged":
			return parseCleanupEvent(value);
		case "run.terminated":
			return parseTerminated(value);
		default:
			return null;
	}
}

const baseEventKeys = [
	"version",
	"type",
	"sequence",
	"eventId",
	"previousDigest",
	"runId",
	"generation",
	"taskId",
	"role",
	"purpose",
	"effectId",
	"payloadDigest",
];

function parseEventBase(value: Record<string, unknown>): boolean {
	return (
		positiveInteger(value.sequence) &&
		nonEmpty(value.eventId) &&
		(value.previousDigest === null || digest(value.previousDigest)) &&
		nonEmpty(value.runId) &&
		positiveInteger(value.generation) &&
		(value.taskId === null || nonEmpty(value.taskId)) &&
		nonEmpty(value.role) &&
		PURPOSES.includes(value.purpose as ForbinProductionPurpose) &&
		(value.effectId === null || nonEmpty(value.effectId)) &&
		digest(value.payloadDigest)
	);
}

function parseStarted(
	value: Record<string, unknown>,
): ForbinProductionRunStartedEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "payload"]) ||
		value.sequence !== 1 ||
		value.previousDigest !== null ||
		value.generation !== 1 ||
		value.taskId !== null ||
		value.role !== "controller" ||
		value.purpose !== "compile-run" ||
		value.effectId !== null ||
		!parseStartPayload(value.payload, String(value.runId)) ||
		value.payloadDigest !== forbinProductionRunDigest(value.payload)
	)
		return null;
	return value as unknown as ForbinProductionRunStartedEvent;
}

function parseResumed(
	value: Record<string, unknown>,
): ForbinProductionRunResumedEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "payload"]) ||
		value.sequence === 1 ||
		value.role !== "owner" ||
		value.purpose !== "resume-run" ||
		value.effectId !== null ||
		!parseResumePayload(value.payload) ||
		value.payloadDigest !== forbinProductionRunDigest(value.payload)
	)
		return null;
	return value as unknown as ForbinProductionRunResumedEvent;
}

function parseIntent(
	value: Record<string, unknown>,
): ForbinProductionEffectIntentEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "effect"]) ||
		!parseEffect(value.effect)
	)
		return null;
	return value as unknown as ForbinProductionEffectIntentEvent;
}

function parseObserved(
	value: Record<string, unknown>,
): ForbinProductionEffectObservedEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "observation"]) ||
		!parseObservation(value.observation)
	)
		return null;
	return value as unknown as ForbinProductionEffectObservedEvent;
}

function parseWorkerResultEvent(
	value: Record<string, unknown>,
): ForbinProductionWorkerResultEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "result"]) ||
		!parseWorkerResult(value.result)
	)
		return null;
	return value as unknown as ForbinProductionWorkerResultEvent;
}

function parseOwnerDecisionEvent(
	value: Record<string, unknown>,
): ForbinProductionOwnerDecisionEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "decision"]) ||
		value.role !== "owner" ||
		!parseOwnerDecision(value.decision)
	)
		return null;
	return value as unknown as ForbinProductionOwnerDecisionEvent;
}

function parseRecoveryEvent(
	value: Record<string, unknown>,
): ForbinProductionRecoveryDispositionEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "recovery"]) ||
		value.role !== "controller" ||
		value.purpose !== "evaluate-recovery" ||
		!parseRecovery(value.recovery)
	)
		return null;
	return value as unknown as ForbinProductionRecoveryDispositionEvent;
}

function parseCleanupEvent(
	value: Record<string, unknown>,
): ForbinProductionCleanupAcknowledgedEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "acknowledgement"]) ||
		value.role !== "controller" ||
		value.purpose !== "cleanup-private-bundle" ||
		!parseCleanupAcknowledgement(value.acknowledgement)
	)
		return null;
	return value as unknown as ForbinProductionCleanupAcknowledgedEvent;
}

function parseTerminated(
	value: Record<string, unknown>,
): ForbinProductionRunTerminatedEvent | null {
	if (
		!hasExactKeys(value, [...baseEventKeys, "outcome", "reasonDigest"]) ||
		value.role !== "controller" ||
		value.purpose !== "terminate-run" ||
		value.effectId !== null ||
		!TERMINAL_OUTCOMES.includes(
			value.outcome as ForbinProductionTerminalOutcome,
		) ||
		!digest(value.reasonDigest)
	)
		return null;
	return value as unknown as ForbinProductionRunTerminatedEvent;
}

function parseStartPayload(value: unknown, sourceRunId: string): boolean {
	return (
		isRecord(value) &&
		hasRequiredAndAllowedKeys(
			value,
			[
				"requestedTaskIds",
				"modes",
				"repositoryIdentityDigest",
				"parentSessionId",
				"authorizationDigest",
				"materialGenerationDigest",
			],
			["runRelationships"],
		) &&
		uniqueNonEmptyStrings(value.requestedTaskIds) &&
		parseModes(value.modes) &&
		digest(value.repositoryIdentityDigest) &&
		nonEmpty(value.parentSessionId) &&
		digest(value.authorizationDigest) &&
		digest(value.materialGenerationDigest) &&
		(!("runRelationships" in value) ||
			parseRunRelationships(value.runRelationships, sourceRunId))
	);
}

function parseRunRelationships(value: unknown, sourceRunId: string): boolean {
	if (!Array.isArray(value)) return false;
	const identities = new Set<string>();
	for (const relationship of value) {
		if (
			!isRecord(relationship) ||
			!hasExactKeys(relationship, ["runId", "journalDigest", "relation"]) ||
			typeof relationship.runId !== "string" ||
			!PRODUCTION_RUN_ID.test(relationship.runId) ||
			relationship.runId === sourceRunId ||
			!digest(relationship.journalDigest) ||
			!["depends-on", "supersedes"].includes(String(relationship.relation))
		)
			return false;
		const identity = String(relationship.runId);
		if (identities.has(identity)) return false;
		identities.add(identity);
	}
	return true;
}

function parseResumePayload(value: unknown): boolean {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"resumeKind",
			"requestedTaskIds",
			"modes",
			"parentSessionId",
			"authorizationDigest",
			"materialGenerationDigest",
			"pendingStructureDigest",
			"correctionTaskId",
			"resumeEnvelopeDigest",
		]) &&
		["named", "correction-plus-resume"].includes(String(value.resumeKind)) &&
		uniqueNonEmptyStrings(value.requestedTaskIds) &&
		parseModes(value.modes) &&
		nonEmpty(value.parentSessionId) &&
		digest(value.authorizationDigest) &&
		digest(value.materialGenerationDigest) &&
		digest(value.pendingStructureDigest) &&
		(value.correctionTaskId === null || nonEmpty(value.correctionTaskId)) &&
		(value.resumeEnvelopeDigest === null || digest(value.resumeEnvelopeDigest))
	);
}

function parseEffect(value: unknown): value is ForbinProductionEffect {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"effectId",
			"runId",
			"generation",
			"sequence",
			"taskId",
			"role",
			"purpose",
			"kind",
			"sessionId",
			"messageId",
			"payload",
			"payloadDigest",
			"writeCapable",
		]) ||
		!parseEffectPayload(value.payload)
	)
		return false;
	return (
		value.version === FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION &&
		nonEmpty(value.effectId) &&
		nonEmpty(value.runId) &&
		positiveInteger(value.generation) &&
		positiveInteger(value.sequence) &&
		(value.taskId === null || nonEmpty(value.taskId)) &&
		nonEmpty(value.role) &&
		PURPOSES.includes(value.purpose as ForbinProductionPurpose) &&
		EFFECT_KINDS.includes(value.kind as ForbinProductionEffectKind) &&
		(value.sessionId === null || nonEmpty(value.sessionId)) &&
		(value.messageId === null || nonEmpty(value.messageId)) &&
		value.payloadDigest === forbinProductionPayloadDigest(value.payload) &&
		typeof value.writeCapable === "boolean" &&
		value.writeCapable ===
			writeCapableEffectKinds.includes(
				value.kind as ForbinProductionEffectKind,
			) &&
		effectPayloadBindingValid(
			value.kind as ForbinProductionEffectKind,
			value.payload,
		)
	);
}

function parseEffectPayload(
	value: unknown,
): value is ForbinProductionEffectPayload {
	return (
		isRecord(value) &&
		hasRequiredAndAllowedKeys(
			value,
			[
				"materialGenerationDigest",
				"inputDigest",
				"authorizationDigest",
				"targetEffectId",
				"receiptDigest",
				"compatibilityAttestationDigest",
				"parentSessionId",
				"canonicalHandoffDigest",
				"workerDispatchBinding",
			],
			[
				"splitLifecycleInput",
				"splitLifecycleInputDigest",
				"reviewRequest",
				"reviewRequestDigest",
				"remediationInput",
				"remediationInputDigest",
				"remediationCustody",
				"remediationCustodyDigest",
				"documentationEvidence",
				"documentationEvidenceDigest",
				"documentationPhase",
				"finalizationEvidence",
				"finalizationEvidenceDigest",
				"finalizationPhase",
				"workerMonitorPolicy",
				"workerMonitorSample",
				"workerAdmissionObserved",
			],
		) &&
		digest(value.materialGenerationDigest) &&
		digest(value.inputDigest) &&
		(value.authorizationDigest === null || digest(value.authorizationDigest)) &&
		(value.targetEffectId === null || nonEmpty(value.targetEffectId)) &&
		(value.receiptDigest === null || digest(value.receiptDigest)) &&
		(value.compatibilityAttestationDigest === null ||
			digest(value.compatibilityAttestationDigest)) &&
		(value.parentSessionId === null || nonEmpty(value.parentSessionId)) &&
		(value.canonicalHandoffDigest === null ||
			digest(value.canonicalHandoffDigest)) &&
		parseWorkerDispatchBinding(value.workerDispatchBinding) &&
		(!("workerMonitorPolicy" in value) ||
			value.workerMonitorPolicy === null ||
			parseWorkerMonitorPolicy(value.workerMonitorPolicy)) &&
		(!("workerMonitorSample" in value) ||
			value.workerMonitorSample === null ||
			positiveInteger(value.workerMonitorSample)) &&
		(!("workerAdmissionObserved" in value) ||
			value.workerAdmissionObserved === null ||
			typeof value.workerAdmissionObserved === "boolean") &&
		(!("splitLifecycleInputDigest" in value) ||
			value.splitLifecycleInputDigest === null ||
			digest(value.splitLifecycleInputDigest)) &&
		(!digest(value.splitLifecycleInputDigest) ||
			(isRecord(value.splitLifecycleInput) &&
				value.splitLifecycleInputDigest ===
					forbinProductionRunDigest(value.splitLifecycleInput))) &&
		(!("reviewRequestDigest" in value) ||
			value.reviewRequestDigest === null ||
			digest(value.reviewRequestDigest)) &&
		(!digest(value.reviewRequestDigest) ||
			(parseReviewRequest(value.reviewRequest) &&
				value.reviewRequestDigest ===
					forbinProductionRunDigest(value.reviewRequest))) &&
		(!("remediationInputDigest" in value) ||
			value.remediationInputDigest === null ||
			digest(value.remediationInputDigest)) &&
		(!digest(value.remediationInputDigest) ||
			(isRecord(value.remediationInput) &&
				value.remediationInputDigest ===
					forbinProductionRunDigest(value.remediationInput))) &&
		(!("remediationCustodyDigest" in value) ||
			value.remediationCustodyDigest === null ||
			digest(value.remediationCustodyDigest)) &&
		(!digest(value.remediationCustodyDigest) ||
			(isRecord(value.remediationCustody) &&
				value.remediationCustodyDigest ===
					forbinProductionRunDigest(value.remediationCustody))) &&
		(!("documentationEvidenceDigest" in value) ||
			value.documentationEvidenceDigest === null ||
			digest(value.documentationEvidenceDigest)) &&
		(!digest(value.documentationEvidenceDigest) ||
			(parseDocumentationEvidence(value.documentationEvidence) &&
				value.documentationEvidenceDigest ===
					forbinProductionRunDigest(value.documentationEvidence))) &&
		(!("documentationPhase" in value) ||
			value.documentationPhase === null ||
			["pre-dispatch", "post-result"].includes(
				String(value.documentationPhase),
			)) &&
		(!("finalizationEvidenceDigest" in value) ||
			value.finalizationEvidenceDigest === null ||
			digest(value.finalizationEvidenceDigest)) &&
		(!digest(value.finalizationEvidenceDigest) ||
			(parseFinalizationEvidence(value.finalizationEvidence) &&
				value.finalizationEvidenceDigest ===
					forbinProductionRunDigest(value.finalizationEvidence))) &&
		(!("finalizationPhase" in value) ||
			value.finalizationPhase === null ||
			["pre-dispatch", "post-result"].includes(String(value.finalizationPhase)))
	);
}

function parseWorkerDispatchBinding(value: unknown): boolean {
	if (value === null) return true;
	return (
		isRecord(value) &&
		hasExactKeys(value, ["effectId", "generation", "payloadDigest"]) &&
		nonEmpty(value.effectId) &&
		positiveInteger(value.generation) &&
		digest(value.payloadDigest)
	);
}

function parseWorkerMonitorPolicy(
	value: unknown,
): value is ForbinProductionWorkerMonitorPolicy {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"dispatchEffectId",
			"startedAtMs",
			"admissionDeadlineMs",
			"executionDeadlineMs",
			"pollIntervalMs",
			"maxSamples",
			"resubmissionAllowed",
		]) &&
		value.version === 1 &&
		nonEmpty(value.dispatchEffectId) &&
		validWorkerMonitorTimes(value) &&
		value.resubmissionAllowed === false
	);
}

function validWorkerMonitorTimes(value: {
	[key: string]: unknown;
}): boolean {
	return (
		nonNegativeInteger(value.startedAtMs) &&
		nonNegativeInteger(value.admissionDeadlineMs) &&
		nonNegativeInteger(value.executionDeadlineMs) &&
		positiveInteger(value.pollIntervalMs) &&
		value.pollIntervalMs <= 60_000 &&
		positiveInteger(value.maxSamples) &&
		value.maxSamples <= 10_000 &&
		value.startedAtMs < value.admissionDeadlineMs &&
		value.admissionDeadlineMs < value.executionDeadlineMs &&
		value.admissionDeadlineMs - value.startedAtMs <= 10 * 60_000 &&
		value.executionDeadlineMs - value.startedAtMs <= 24 * 60 * 60_000
	);
}

function effectPayloadBindingValid(
	kind: ForbinProductionEffectKind,
	payload: ForbinProductionEffectPayload,
): boolean {
	const splitInputDigest = payload.splitLifecycleInputDigest ?? null;
	if (kind === "helper.evaluate-split") {
		if (
			splitInputDigest !== null &&
			(!isRecord(payload.splitLifecycleInput) ||
				splitInputDigest !==
					forbinProductionRunDigest(payload.splitLifecycleInput))
		) {
			return false;
		}
	} else if (splitInputDigest !== null || payload.splitLifecycleInput != null) {
		return false;
	}
	const reviewRequestDigest = payload.reviewRequestDigest ?? null;
	if (kind === "worker.review") {
		if (
			!digest(reviewRequestDigest) ||
			!parseReviewRequest(payload.reviewRequest) ||
			reviewRequestDigest !== forbinProductionRunDigest(payload.reviewRequest)
		)
			return false;
	} else if (reviewRequestDigest !== null || payload.reviewRequest != null) {
		return false;
	}
	const remediationInputDigest = payload.remediationInputDigest ?? null;
	const remediationCustodyDigest = payload.remediationCustodyDigest ?? null;
	if (kind === "bundle.prepare-remediation") {
		if (
			!digest(remediationInputDigest) ||
			!isRecord(payload.remediationInput) ||
			remediationInputDigest !==
				forbinProductionRunDigest(payload.remediationInput) ||
			!digest(remediationCustodyDigest) ||
			!isRecord(payload.remediationCustody) ||
			remediationCustodyDigest !==
				forbinProductionRunDigest(payload.remediationCustody)
		) {
			return false;
		}
	} else if (
		remediationInputDigest !== null ||
		payload.remediationInput != null ||
		remediationCustodyDigest !== null ||
		payload.remediationCustody != null
	) {
		return false;
	}
	const documentationEvidenceDigest =
		payload.documentationEvidenceDigest ?? null;
	if (
		kind === "documentation.observe-generation" ||
		kind === "worker.document"
	) {
		if (
			!digest(documentationEvidenceDigest) ||
			!parseDocumentationEvidence(payload.documentationEvidence) ||
			documentationEvidenceDigest !==
				forbinProductionRunDigest(payload.documentationEvidence) ||
			(kind === "documentation.observe-generation" &&
				!["pre-dispatch", "post-result"].includes(
					String(payload.documentationPhase),
				)) ||
			(kind === "worker.document" && payload.documentationPhase !== null)
		) {
			return false;
		}
	} else if (
		documentationEvidenceDigest !== null ||
		payload.documentationEvidence != null ||
		payload.documentationPhase != null
	) {
		return false;
	}
	const finalizationEvidenceDigest = payload.finalizationEvidenceDigest ?? null;
	if (kind === "finalization.observe-authority") {
		if (
			!digest(finalizationEvidenceDigest) ||
			!parseFinalizationEvidence(payload.finalizationEvidence) ||
			finalizationEvidenceDigest !==
				forbinProductionRunDigest(payload.finalizationEvidence) ||
			!["pre-dispatch", "post-result"].includes(
				String(payload.finalizationPhase),
			)
		) {
			return false;
		}
	} else if (workerEffectKinds.includes(kind)) {
		if (
			finalizationEvidenceDigest !== null &&
			(!parseFinalizationEvidence(payload.finalizationEvidence) ||
				payload.finalizationPhase !== null)
		) {
			return false;
		}
	} else if (
		finalizationEvidenceDigest !== null ||
		payload.finalizationEvidence != null ||
		payload.finalizationPhase != null
	) {
		return false;
	}
	if (kind === "host.check-compatibility") {
		return (
			payload.compatibilityAttestationDigest === null &&
			payload.parentSessionId === null &&
			payload.canonicalHandoffDigest === null &&
			payload.workerDispatchBinding === null &&
			payload.workerMonitorPolicy == null &&
			payload.workerMonitorSample == null &&
			payload.workerAdmissionObserved == null
		);
	}
	if (kind === "worker.create-session") {
		return (
			digest(payload.compatibilityAttestationDigest) &&
			nonEmpty(payload.parentSessionId) &&
			payload.canonicalHandoffDigest === null &&
			payload.workerDispatchBinding === null &&
			payload.workerMonitorPolicy == null &&
			payload.workerMonitorSample == null &&
			payload.workerAdmissionObserved == null
		);
	}
	if (kind === "worker.dispatch") {
		return (
			digest(payload.compatibilityAttestationDigest) &&
			nonEmpty(payload.parentSessionId) &&
			digest(payload.canonicalHandoffDigest) &&
			payload.workerDispatchBinding === null &&
			(payload.workerMonitorPolicy === undefined ||
				parseWorkerMonitorPolicy(payload.workerMonitorPolicy)) &&
			payload.workerMonitorSample == null &&
			payload.workerAdmissionObserved == null
		);
	}
	if (["worker.reconcile", "worker.abort"].includes(kind)) {
		return (
			digest(payload.compatibilityAttestationDigest) &&
			nonEmpty(payload.parentSessionId) &&
			digest(payload.canonicalHandoffDigest) &&
			payload.workerDispatchBinding !== null &&
			payload.workerDispatchBinding.effectId === payload.targetEffectId &&
			(kind === "worker.abort"
				? payload.workerMonitorPolicy == null &&
					payload.workerMonitorSample == null &&
					payload.workerAdmissionObserved == null
				: payload.workerMonitorPolicy === undefined &&
						payload.workerMonitorSample === undefined &&
						payload.workerAdmissionObserved === undefined
					? true
					: parseWorkerMonitorPolicy(payload.workerMonitorPolicy) &&
						payload.workerMonitorPolicy.dispatchEffectId ===
							payload.targetEffectId &&
						positiveInteger(payload.workerMonitorSample) &&
						typeof payload.workerAdmissionObserved === "boolean")
		);
	}
	return (
		payload.compatibilityAttestationDigest === null &&
		payload.parentSessionId === null &&
		payload.canonicalHandoffDigest === null &&
		payload.workerDispatchBinding === null &&
		payload.workerMonitorPolicy == null &&
		payload.workerMonitorSample == null &&
		payload.workerAdmissionObserved == null
	);
}

function parseObservation(
	value: unknown,
): value is ForbinProductionObservation {
	if (
		!isRecord(value) ||
		!hasRequiredAndAllowedKeys(
			value,
			[
				"version",
				"observationId",
				"effectId",
				"runId",
				"generation",
				"taskId",
				"role",
				"purpose",
				"kind",
				"payloadDigest",
				"outcome",
				"resultCode",
				"evidenceDigest",
				"resultDigest",
				"sessionId",
				"messageId",
				"nextTaskId",
				"receiptDigest",
				"writeBoundary",
				"writesObserved",
			],
			[
				"splitEvaluation",
				"materializationReceipt",
				"materializationVerification",
				"remediationReceipt",
				"remediationEvaluation",
				"documentationVerification",
				"finalizationVerification",
				"workerLifecycle",
			],
		)
	)
		return false;
	return (
		value.version === FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION &&
		nonEmpty(value.observationId) &&
		nonEmpty(value.effectId) &&
		nonEmpty(value.runId) &&
		positiveInteger(value.generation) &&
		(value.taskId === null || nonEmpty(value.taskId)) &&
		nonEmpty(value.role) &&
		PURPOSES.includes(value.purpose as ForbinProductionPurpose) &&
		EFFECT_KINDS.includes(value.kind as ForbinProductionEffectKind) &&
		digest(value.payloadDigest) &&
		OBSERVATION_OUTCOMES.includes(
			value.outcome as ForbinProductionObservationOutcome,
		) &&
		OBSERVATION_RESULT_CODES.includes(
			value.resultCode as ForbinProductionObservationResultCode,
		) &&
		digest(value.evidenceDigest) &&
		digest(value.resultDigest) &&
		(value.sessionId === null || nonEmpty(value.sessionId)) &&
		(value.messageId === null || nonEmpty(value.messageId)) &&
		(value.nextTaskId === null || nonEmpty(value.nextTaskId)) &&
		(value.receiptDigest === null || digest(value.receiptDigest)) &&
		["not-reached", "crossed", "unknown"].includes(
			String(value.writeBoundary),
		) &&
		typeof value.writesObserved === "boolean" &&
		(!("splitEvaluation" in value) ||
			value.splitEvaluation === null ||
			parseSplitEvaluationEvidence(value.splitEvaluation)) &&
		(!("materializationReceipt" in value) ||
			value.materializationReceipt === null ||
			parseMaterializationReceipt(value.materializationReceipt)) &&
		(!("materializationVerification" in value) ||
			value.materializationVerification === null ||
			isForbinMaterializationVerificationEvidence(
				value.materializationVerification,
			)) &&
		(!("remediationReceipt" in value) ||
			value.remediationReceipt === null ||
			parseRemediationReceipt(value.remediationReceipt)) &&
		(!("remediationEvaluation" in value) ||
			value.remediationEvaluation === null ||
			parseRemediationEvaluation(value.remediationEvaluation)) &&
		(!("documentationVerification" in value) ||
			value.documentationVerification === null ||
			parseDocumentationVerification(value.documentationVerification)) &&
		(!("finalizationVerification" in value) ||
			value.finalizationVerification === null ||
			parseFinalizationVerification(value.finalizationVerification)) &&
		(!("workerLifecycle" in value) ||
			value.workerLifecycle === null ||
			parseWorkerLifecycleEvidence(value.workerLifecycle))
	);
}

function parseWorkerLifecycleEvidence(
	value: unknown,
): value is ForbinProductionWorkerLifecycleEvidence {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"dispatchEffectId",
			"source",
			"sample",
			"observedAtMs",
			"classification",
			"cause",
			"admissionObserved",
			"sessionStatus",
			"assistantMessageId",
			"terminal",
			"reads",
		]) ||
		!isRecord(value.reads)
	)
		return false;
	return (
		value.version === 1 &&
		nonEmpty(value.dispatchEffectId) &&
		["dispatch", "reconcile"].includes(String(value.source)) &&
		positiveInteger(value.sample) &&
		nonNegativeInteger(value.observedAtMs) &&
		WORKER_LIFECYCLE_CLASSIFICATIONS.includes(
			value.classification as ForbinProductionWorkerLifecycleClassification,
		) &&
		(value.cause === null ||
			WORKER_LIFECYCLE_CAUSES.includes(String(value.cause))) &&
		typeof value.admissionObserved === "boolean" &&
		["busy", "retry", "idle", "unknown"].includes(
			String(value.sessionStatus),
		) &&
		(value.assistantMessageId === null || nonEmpty(value.assistantMessageId)) &&
		(value.terminal === null ||
			["completed", "aborted", "error"].includes(String(value.terminal))) &&
		hasExactKeys(value.reads, [
			"session",
			"status",
			"messageList",
			"exactUser",
			"exactAssistant",
		]) &&
		Object.values(value.reads).every(
			(read) => read === null || parseWorkerReadEvidence(read),
		)
	);
}

function parseWorkerReadEvidence(
	value: unknown,
): value is ForbinProductionWorkerReadEvidence {
	return (
		isRecord(value) &&
		hasExactKeys(value, ["status", "httpStatus", "bytes", "bodyDigest"]) &&
		WORKER_READ_STATUSES.includes(String(value.status)) &&
		(value.httpStatus === null || boundedHttpStatus(value.httpStatus)) &&
		(value.bytes === null || nonNegativeInteger(value.bytes)) &&
		(value.bodyDigest === null || digest(value.bodyDigest))
	);
}

function parseDocumentationVerification(
	value: unknown,
): value is ForbinProductionDocumentationVerification {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"phase",
			"valid",
			"taskFingerprint",
			"dependencySnapshotDigest",
			"headCommit",
			"repositoryObservationDigest",
			"changedPaths",
			"changedPathDigests",
			"outputDigests",
			"issues",
		]) &&
		value.version === 1 &&
		["pre-dispatch", "post-result"].includes(String(value.phase)) &&
		typeof value.valid === "boolean" &&
		digest(value.taskFingerprint) &&
		digest(value.dependencySnapshotDigest) &&
		/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(String(value.headCommit)) &&
		digest(value.repositoryObservationDigest) &&
		Array.isArray(value.changedPaths) &&
		value.changedPaths.every(safeRepositoryPath) &&
		Array.isArray(value.changedPathDigests) &&
		value.changedPathDigests.every(
			(entry) =>
				isRecord(entry) &&
				hasExactKeys(entry, ["path", "digest"]) &&
				safeRepositoryPath(entry.path) &&
				digest(entry.digest),
		) &&
		Array.isArray(value.outputDigests) &&
		value.outputDigests.every(
			(output) =>
				isRecord(output) &&
				hasExactKeys(output, ["identity", "path", "digest"]) &&
				nonEmpty(output.identity) &&
				safeRepositoryPath(output.path) &&
				digest(output.digest),
		) &&
		Array.isArray(value.issues) &&
		value.issues.every(nonEmpty) &&
		(value.valid ? value.issues.length === 0 : value.issues.length > 0)
	);
}

function parseFinalizationVerification(
	value: unknown,
): value is ForbinProductionFinalizationVerification {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"phase",
			"valid",
			"task",
			"dependencySnapshotDigest",
			"relationshipSnapshotDigest",
			"repositoryObservationDigest",
			"changedPaths",
			"changedPathDigests",
			"finalizationIdentity",
			"issues",
		]) &&
		value.version === 1 &&
		["pre-dispatch", "post-result"].includes(String(value.phase)) &&
		typeof value.valid === "boolean" &&
		parseFinalizationTaskSnapshot(value.task) &&
		digest(value.dependencySnapshotDigest) &&
		digest(value.relationshipSnapshotDigest) &&
		digest(value.repositoryObservationDigest) &&
		Array.isArray(value.changedPaths) &&
		value.changedPaths.every(safeRepositoryPath) &&
		Array.isArray(value.changedPathDigests) &&
		value.changedPathDigests.every(
			(entry) =>
				isRecord(entry) &&
				hasExactKeys(entry, ["path", "digest"]) &&
				safeRepositoryPath(entry.path) &&
				digest(entry.digest),
		) &&
		nonEmpty(value.finalizationIdentity) &&
		Array.isArray(value.issues) &&
		value.issues.every(nonEmpty) &&
		(value.valid ? value.issues.length === 0 : value.issues.length > 0)
	);
}

function parseRemediationReceipt(
	value: unknown,
): value is ForbinRemediationReceipt {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"kind",
			"bundleId",
			"bundleDigest",
			"taskId",
			"attempt",
			"attemptToken",
		]) &&
		value.version === 1 &&
		value.kind === "forbin-remediation-receipt" &&
		/^[a-f0-9]{32}$/.test(String(value.bundleId)) &&
		digest(value.bundleDigest) &&
		nonEmpty(value.taskId) &&
		positiveInteger(value.attempt) &&
		nonEmpty(value.attemptToken)
	);
}

function parseRemediationEvaluation(
	value: unknown,
): value is ForbinRemediationBundleEvaluationResult {
	return (
		isRecord(value) &&
		value.version === 1 &&
		value.valid === true &&
		parseRemediationReceipt(value.receipt) &&
		["automatic", "approved"].includes(String(value.authorizationKind)) &&
		digest(value.helperInputDigest) &&
		digest(value.helperResultDigest) &&
		isRecord(value.remediationInput) &&
		isRecord(value.helperResult) &&
		isRecord(value.remediationPlan) &&
		isRecord(value.productionCustody) &&
		Array.isArray(value.issues) &&
		value.issues.length === 0
	);
}

function parseSplitEvaluationEvidence(
	value: unknown,
): value is ForbinProductionSplitEvaluationEvidence {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"input",
			"inputDigest",
			"manifestValidation",
			"manifestValidationDigest",
			"result",
			"resultDigest",
		]) &&
		value.version === 1 &&
		isRecord(value.input) &&
		digest(value.inputDigest) &&
		value.inputDigest === forbinProductionRunDigest(value.input) &&
		isRecord(value.manifestValidation) &&
		digest(value.manifestValidationDigest) &&
		value.manifestValidationDigest ===
			forbinProductionRunDigest(value.manifestValidation) &&
		isRecord(value.result) &&
		digest(value.resultDigest) &&
		value.resultDigest === forbinProductionRunDigest(value.result)
	);
}

function parseWorkerResult(
	value: unknown,
): value is ForbinProductionWorkerResult {
	return (
		isRecord(value) &&
		hasRequiredAndAllowedKeys(
			value,
			[
				"version",
				"resultId",
				"effectId",
				"runId",
				"generation",
				"taskId",
				"role",
				"purpose",
				"payloadDigest",
				"status",
				"controlDigest",
				"progressDigest",
				"receiptDigest",
				"writeBoundary",
				"writesObserved",
				"recoveryEvidence",
			],
			[
				"splitProposal",
				"splitRevision",
				"materialization",
				"reviewEvidence",
				"remediationEvidence",
				"documentationEvidence",
				"documentationResultEvidence",
				"finalizationResultEvidence",
			],
		) &&
		value.version === FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION &&
		nonEmpty(value.resultId) &&
		nonEmpty(value.effectId) &&
		nonEmpty(value.runId) &&
		positiveInteger(value.generation) &&
		nonEmpty(value.taskId) &&
		nonEmpty(value.role) &&
		WORKER_PURPOSES.includes(
			value.purpose as ForbinProductionWorkerResult["purpose"],
		) &&
		WORKER_RESULTS.includes(
			value.status as ForbinProductionWorkerResultStatus,
		) &&
		digest(value.payloadDigest) &&
		digest(value.controlDigest) &&
		digest(value.progressDigest) &&
		(value.receiptDigest === null || digest(value.receiptDigest)) &&
		["not-reached", "crossed", "unknown"].includes(
			String(value.writeBoundary),
		) &&
		typeof value.writesObserved === "boolean" &&
		parseWorkerRecoveryEvidence(value.recoveryEvidence) &&
		(!("splitProposal" in value) ||
			value.splitProposal === null ||
			parseSplitProposalEvidence(value.splitProposal)) &&
		(!("splitRevision" in value) ||
			value.splitRevision === null ||
			parseSplitRevisionResult(value.splitRevision)) &&
		(!("materialization" in value) ||
			value.materialization === null ||
			parseMaterializationResult(value.materialization)) &&
		(!("reviewEvidence" in value) ||
			value.reviewEvidence === null ||
			parseReviewEvidence(value.reviewEvidence)) &&
		(!("remediationEvidence" in value) ||
			value.remediationEvidence === null ||
			parseRemediationEvidence(value.remediationEvidence)) &&
		(!("documentationEvidence" in value) ||
			value.documentationEvidence === null ||
			parseDocumentationEvidence(value.documentationEvidence)) &&
		(!("documentationResultEvidence" in value) ||
			value.documentationResultEvidence === null ||
			parseDocumentationResultEvidence(value.documentationResultEvidence)) &&
		(!("finalizationResultEvidence" in value) ||
			value.finalizationResultEvidence === null ||
			parseFinalizationResultEvidence(value.finalizationResultEvidence))
	);
}

function parseDocumentationEvidence(
	value: unknown,
): value is ForbinProductionDocumentationEvidence {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, ["version", "impact", "generation", "proposal"]) ||
		value.version !== 1 ||
		!["no-durable-drift", "durable-drift"].includes(String(value.impact)) ||
		!parseDocumentationGeneration(value.generation)
	) {
		return false;
	}
	if (value.impact === "no-durable-drift") {
		return (
			value.proposal === null && value.generation.outputBaselines.length === 0
		);
	}
	return (
		parseDocumentationProposal(value.proposal) &&
		canonicalForbinProductionRunJson(value.proposal.generation) ===
			canonicalForbinProductionRunJson(value.generation)
	);
}

function parseFinalizationTaskSnapshot(
	value: unknown,
): value is ForbinProductionFinalizationTaskSnapshot {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"taskId",
			"status",
			"parentTaskId",
			"dependencyTaskIds",
			"subtaskIds",
			"modifiedPaths",
			"generatedChildProvenance",
			"criteria",
			"fingerprint",
		]) &&
		nonEmpty(value.taskId) &&
		nonEmpty(value.status) &&
		(value.parentTaskId === null || nonEmpty(value.parentTaskId)) &&
		Array.isArray(value.dependencyTaskIds) &&
		value.dependencyTaskIds.every(nonEmpty) &&
		Array.isArray(value.subtaskIds) &&
		value.subtaskIds.every(nonEmpty) &&
		Array.isArray(value.modifiedPaths) &&
		value.modifiedPaths.every(safeRepositoryPath) &&
		(value.generatedChildProvenance === null ||
			nonEmpty(value.generatedChildProvenance)) &&
		Array.isArray(value.criteria) &&
		value.criteria.length > 0 &&
		value.criteria.every(
			(criterion) =>
				isRecord(criterion) &&
				hasExactKeys(criterion, ["index", "text", "checked"]) &&
				positiveInteger(criterion.index) &&
				nonEmpty(criterion.text) &&
				typeof criterion.checked === "boolean",
		) &&
		digest(value.fingerprint)
	);
}

function parseFinalizationEvidence(
	value: unknown,
): value is ForbinProductionFinalizationEvidence {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"runId",
			"generation",
			"taskId",
			"finalizationIdentity",
			"repositoryIdentityDigest",
			"task",
			"dependencies",
			"dependencySnapshotDigest",
			"relationships",
			"relationshipSnapshotDigest",
			"review",
			"verification",
			"documentation",
			"repository",
			"envelopeDigest",
		]) ||
		value.version !== 1 ||
		!nonEmpty(value.runId) ||
		!positiveInteger(value.generation) ||
		!nonEmpty(value.taskId) ||
		!nonEmpty(value.finalizationIdentity) ||
		value.finalizationIdentity !==
			`${value.runId}:g${value.generation}:${value.taskId}:finalization` ||
		!digest(value.repositoryIdentityDigest) ||
		!parseFinalizationTaskSnapshot(value.task) ||
		value.task.taskId !== value.taskId ||
		!Array.isArray(value.dependencies) ||
		!value.dependencies.every(parseDocumentationDependency) ||
		!digest(value.dependencySnapshotDigest) ||
		value.dependencySnapshotDigest !==
			forbinProductionRunDigest(value.dependencies) ||
		canonicalForbinProductionRunJson(
			value.dependencies.map((dependency) => dependency.taskId),
		) !== canonicalForbinProductionRunJson(value.task.dependencyTaskIds) ||
		!Array.isArray(value.relationships) ||
		!value.relationships.every(parseDocumentationDependency) ||
		!digest(value.relationshipSnapshotDigest) ||
		value.relationshipSnapshotDigest !==
			forbinProductionRunDigest(value.relationships) ||
		canonicalForbinProductionRunJson(
			value.relationships.map((relationship) => relationship.taskId),
		) !==
			canonicalForbinProductionRunJson([
				...(value.task.parentTaskId ? [value.task.parentTaskId] : []),
				...value.task.subtaskIds,
			]) ||
		!isRecord(value.review) ||
		!isRecord(value.verification) ||
		!hasExactKeys(value.verification, [
			"implementationEvidenceDigest",
			"focusedVerificationDigest",
		]) ||
		!digest(value.verification.implementationEvidenceDigest) ||
		!digest(value.verification.focusedVerificationDigest) ||
		!isRecord(value.documentation) ||
		!hasExactKeys(value.documentation, [
			"status",
			"evidenceDigest",
			"acknowledgementDigest",
		]) ||
		!["no-drift-verified", "verified"].includes(
			String(value.documentation.status),
		) ||
		!digest(value.documentation.evidenceDigest) ||
		!digest(value.documentation.acknowledgementDigest) ||
		!isRecord(value.repository) ||
		!hasExactKeys(value.repository, [
			"headCommit",
			"observationDigest",
			"changedPaths",
			"changedPathBaselines",
		]) ||
		!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(
			String(value.repository.headCommit),
		) ||
		!digest(value.repository.observationDigest) ||
		!Array.isArray(value.repository.changedPaths) ||
		!value.repository.changedPaths.every(safeRepositoryPath) ||
		!Array.isArray(value.repository.changedPathBaselines) ||
		!value.repository.changedPathBaselines.every(
			(entry) =>
				isRecord(entry) &&
				hasExactKeys(entry, ["path", "digest"]) &&
				safeRepositoryPath(entry.path) &&
				digest(entry.digest),
		) ||
		canonicalForbinProductionRunJson(
			value.repository.changedPathBaselines.map((entry) => entry.path),
		) !== canonicalForbinProductionRunJson(value.repository.changedPaths) ||
		!digest(value.envelopeDigest)
	) {
		return false;
	}
	const reviewValid =
		(value.review.kind === "passed-review" &&
			hasExactKeys(value.review, ["kind", "requestDigest", "evidenceDigest"]) &&
			digest(value.review.requestDigest) &&
			digest(value.review.evidenceDigest)) ||
		(value.review.kind === "review-bypass" &&
			hasExactKeys(value.review, [
				"kind",
				"reviewMode",
				"basis",
				"evidenceDigest",
			]) &&
			value.review.reviewMode === "off" &&
			value.review.basis === "policy-off" &&
			digest(value.review.evidenceDigest));
	if (!reviewValid) return false;
	const { envelopeDigest, ...envelope } = value;
	return envelopeDigest === forbinProductionRunDigest(envelope);
}

function parseFinalizationResultEvidence(
	value: unknown,
): value is ForbinProductionFinalizationResultEvidence {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"finalizationIdentity",
			"envelopeDigest",
			"checkedCriteria",
			"finalSummaryDigest",
			"taskId",
			"status",
			"ownedResourceIds",
			"cleanupAbsenceDigest",
		]) &&
		value.version === 1 &&
		nonEmpty(value.finalizationIdentity) &&
		digest(value.envelopeDigest) &&
		Array.isArray(value.checkedCriteria) &&
		value.checkedCriteria.length > 0 &&
		value.checkedCriteria.every(positiveInteger) &&
		new Set(value.checkedCriteria).size === value.checkedCriteria.length &&
		digest(value.finalSummaryDigest) &&
		nonEmpty(value.taskId) &&
		value.status === "Done" &&
		Array.isArray(value.ownedResourceIds) &&
		value.ownedResourceIds.length === 0 &&
		digest(value.cleanupAbsenceDigest)
	);
}

function parseDocumentationGeneration(
	value: unknown,
): value is ForbinProductionDocumentationGeneration {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"taskId",
			"taskFingerprint",
			"dependencies",
			"dependencySnapshotDigest",
			"headCommit",
			"repositoryObservationDigest",
			"changedPaths",
			"changedPathBaselines",
			"implementationEvidenceDigest",
			"focusedVerificationDigest",
			"durableContextDigest",
			"durableContextBaselines",
			"outputBaselines",
			"generationDigest",
		]) ||
		value.version !== 1 ||
		!nonEmpty(value.taskId) ||
		!digest(value.taskFingerprint) ||
		!Array.isArray(value.dependencies) ||
		!value.dependencies.every(parseDocumentationDependency) ||
		!uniqueBy(value.dependencies, (entry) => entry.taskId) ||
		!digest(value.dependencySnapshotDigest) ||
		value.dependencySnapshotDigest !==
			forbinProductionRunDigest(value.dependencies) ||
		!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(String(value.headCommit)) ||
		!digest(value.repositoryObservationDigest) ||
		!Array.isArray(value.changedPaths) ||
		!value.changedPaths.every(safeRepositoryPath) ||
		new Set(value.changedPaths).size !== value.changedPaths.length ||
		!Array.isArray(value.changedPathBaselines) ||
		!value.changedPathBaselines.every(
			(entry) =>
				isRecord(entry) &&
				hasExactKeys(entry, ["path", "digest"]) &&
				safeRepositoryPath(entry.path) &&
				digest(entry.digest),
		) ||
		canonicalForbinProductionRunJson(
			value.changedPathBaselines.map((entry) => entry.path),
		) !== canonicalForbinProductionRunJson(value.changedPaths) ||
		!digest(value.implementationEvidenceDigest) ||
		!digest(value.focusedVerificationDigest) ||
		!digest(value.durableContextDigest) ||
		!Array.isArray(value.durableContextBaselines) ||
		value.durableContextBaselines.length === 0 ||
		!value.durableContextBaselines.every(parseDocumentationOutput) ||
		!uniqueBy(
			value.durableContextBaselines,
			(entry) => `${entry.identity}\0${entry.path}`,
		) ||
		value.durableContextDigest !==
			forbinProductionRunDigest(value.durableContextBaselines) ||
		!Array.isArray(value.outputBaselines) ||
		!value.outputBaselines.every(parseDocumentationOutput) ||
		!uniqueBy(
			value.outputBaselines,
			(entry) => `${entry.identity}\0${entry.path}`,
		) ||
		!digest(value.generationDigest)
	) {
		return false;
	}
	const { generationDigest, ...generation } = value;
	return generationDigest === forbinProductionRunDigest(generation);
}

function parseDocumentationDependency(
	value: unknown,
): value is ForbinProductionDocumentationDependency {
	return (
		isRecord(value) &&
		hasExactKeys(value, ["taskId", "status", "fingerprint"]) &&
		nonEmpty(value.taskId) &&
		nonEmpty(value.status) &&
		digest(value.fingerprint)
	);
}

function parseDocumentationOutput(
	value: unknown,
): value is ForbinProductionDocumentationOutput {
	return (
		isRecord(value) &&
		hasExactKeys(value, ["identity", "path", "baselineDigest"]) &&
		nonEmpty(value.identity) &&
		safeRepositoryPath(value.path) &&
		digest(value.baselineDigest)
	);
}

function parseDocumentationProposal(
	value: unknown,
): value is ForbinProductionDocumentationProposal {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"taskId",
			"generation",
			"classifications",
			"impact",
			"evidence",
			"requestedOutputs",
			"taskDependencySnapshot",
		]) &&
		value.version === 1 &&
		nonEmpty(value.taskId) &&
		parseDocumentationGeneration(value.generation) &&
		value.generation.taskId === value.taskId &&
		Array.isArray(value.classifications) &&
		value.classifications.length > 0 &&
		value.classifications.every((classification) =>
			[
				"durable-doc-drift",
				"durable-decision-drift",
				"managed-agents-drift",
			].includes(String(classification)),
		) &&
		new Set(value.classifications).size === value.classifications.length &&
		value.impact === "durable-drift" &&
		isRecord(value.evidence) &&
		hasExactKeys(value.evidence, [
			"durableContextDigest",
			"focusedVerificationDigest",
		]) &&
		value.evidence.durableContextDigest ===
			value.generation.durableContextDigest &&
		value.evidence.focusedVerificationDigest ===
			value.generation.focusedVerificationDigest &&
		Array.isArray(value.requestedOutputs) &&
		value.requestedOutputs.length > 0 &&
		value.requestedOutputs.every(parseDocumentationOutput) &&
		canonicalForbinProductionRunJson(value.requestedOutputs) ===
			canonicalForbinProductionRunJson(value.generation.outputBaselines) &&
		Array.isArray(value.taskDependencySnapshot) &&
		value.taskDependencySnapshot.every(parseDocumentationDependency) &&
		canonicalForbinProductionRunJson(value.taskDependencySnapshot) ===
			canonicalForbinProductionRunJson(value.generation.dependencies)
	);
}

function parseDocumentationResultEvidence(
	value: unknown,
): value is ForbinProductionDocumentationResultEvidence {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"proposalDigest",
			"generationDigest",
			"sessionId",
			"messageId",
			"classification",
			"outputs",
			"changedPaths",
			"verificationDigest",
		]) &&
		value.version === 1 &&
		digest(value.proposalDigest) &&
		digest(value.generationDigest) &&
		nonEmpty(value.sessionId) &&
		nonEmpty(value.messageId) &&
		["review-preserving", "review-invalidating"].includes(
			String(value.classification),
		) &&
		Array.isArray(value.outputs) &&
		value.outputs.length > 0 &&
		value.outputs.every(
			(output) =>
				isRecord(output) &&
				hasExactKeys(output, [
					"identity",
					"path",
					"baselineDigest",
					"resultDigest",
					"outcome",
				]) &&
				nonEmpty(output.identity) &&
				safeRepositoryPath(output.path) &&
				digest(output.baselineDigest) &&
				digest(output.resultDigest) &&
				["updated", "verified-current"].includes(String(output.outcome)),
		) &&
		uniqueBy(value.outputs, (entry) => `${entry.identity}\0${entry.path}`) &&
		Array.isArray(value.changedPaths) &&
		value.changedPaths.every(safeRepositoryPath) &&
		new Set(value.changedPaths).size === value.changedPaths.length &&
		digest(value.verificationDigest)
	);
}

function sameDocumentationResultOutputs(
	expected: ForbinProductionDocumentationOutput[],
	actual: ForbinProductionDocumentationResultEvidence["outputs"],
): boolean {
	return (
		expected.length === actual.length &&
		expected.every((output, index) => {
			const result = actual[index];
			return (
				result?.identity === output.identity &&
				result.path === output.path &&
				result.baselineDigest === output.baselineDigest
			);
		})
	);
}

function safeRepositoryPath(value: unknown): value is string {
	return (
		typeof value === "string" &&
		value.length > 0 &&
		!value.startsWith("/") &&
		!value.includes("\\") &&
		value
			.split("/")
			.every((segment) => segment !== "" && segment !== "." && segment !== "..")
	);
}

function uniqueBy<T>(values: T[], key: (value: T) => string): boolean {
	return new Set(values.map(key)).size === values.length;
}

function parseRemediationEvidence(
	value: unknown,
): value is ForbinProductionRemediationEvidence {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"receiptDigest",
			"classification",
			"baselineReviewRequestDigest",
			"baselineRepositoryDigest",
			"implementationEvidenceDigest",
			"changedPaths",
			"verificationDigest",
		]) ||
		value.version !== 1 ||
		!digest(value.receiptDigest) ||
		!["meaning-preserving", "meaning-changing"].includes(
			String(value.classification),
		) ||
		!digest(value.baselineReviewRequestDigest) ||
		!digest(value.baselineRepositoryDigest) ||
		!digest(value.implementationEvidenceDigest) ||
		!digest(value.verificationDigest) ||
		!Array.isArray(value.changedPaths) ||
		value.changedPaths.length === 0 ||
		value.changedPaths.some((path) => !nonEmpty(path))
	) {
		return false;
	}
	return new Set(value.changedPaths).size === value.changedPaths.length;
}

function parseReviewRequest(
	value: unknown,
): value is ForbinProductionReviewRequest {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"runId",
			"generation",
			"taskId",
			"reviewPass",
			"repositoryObservationDigest",
			"implementationEvidenceDigest",
			"implementationWorkerIdentity",
			"reviewerIdentity",
		]) &&
		value.version === 1 &&
		nonEmpty(value.runId) &&
		positiveInteger(value.generation) &&
		nonEmpty(value.taskId) &&
		positiveInteger(value.reviewPass) &&
		digest(value.repositoryObservationDigest) &&
		digest(value.implementationEvidenceDigest) &&
		nonEmpty(value.implementationWorkerIdentity) &&
		nonEmpty(value.reviewerIdentity)
	);
}

function parseReviewEvidence(
	value: unknown,
): value is ForbinProductionReviewEvidence {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"requestDigest",
			"reviewerIdentity",
			"outcome",
			"findings",
		]) &&
		value.version === 1 &&
		digest(value.requestDigest) &&
		nonEmpty(value.reviewerIdentity) &&
		["passed", "must-fix"].includes(String(value.outcome)) &&
		Array.isArray(value.findings) &&
		value.findings.every(
			(finding) =>
				isRecord(finding) &&
				nonEmpty(finding.key) &&
				Array.isArray(finding.paths),
		) &&
		new Set(
			value.findings.map((finding) => (finding as Record<string, unknown>).key),
		).size === value.findings.length
	);
}

function parseSplitRevisionResult(
	value: unknown,
): value is ForbinProductionSplitRevisionResult {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"status",
			"attempt",
			"limit",
			"replacementManifest",
			"replacementManifestDigest",
			"reasonCode",
			"evidence",
		]) &&
		value.version === 1 &&
		["replacement", "revision-stopped"].includes(String(value.status)) &&
		positiveInteger(value.attempt) &&
		positiveInteger(value.limit) &&
		(value.status === "replacement"
			? isRecord(value.replacementManifest) &&
				digest(value.replacementManifestDigest) &&
				value.replacementManifestDigest ===
					forbinProductionRunDigest(value.replacementManifest) &&
				value.reasonCode === null
			: value.replacementManifest === null &&
				value.replacementManifestDigest === null &&
				nonEmpty(value.reasonCode))
	);
}

function parseMaterializationResult(
	value: unknown,
): value is ForbinProductionMaterializationResult {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"receipt",
			"receiptDigest",
			"helperInputDigest",
			"helperResultDigest",
			"writeOutcome",
			"createdTaskIds",
		]) &&
		value.version === 1 &&
		parseMaterializationReceipt(value.receipt) &&
		digest(value.receiptDigest) &&
		value.receiptDigest === forbinProductionRunDigest(value.receipt) &&
		digest(value.helperInputDigest) &&
		digest(value.helperResultDigest) &&
		["none", "complete", "partial", "conflict", "mismatch", "unknown"].includes(
			String(value.writeOutcome),
		) &&
		Array.isArray(value.createdTaskIds) &&
		value.createdTaskIds.every(nonEmpty) &&
		new Set(value.createdTaskIds).size === value.createdTaskIds.length &&
		(value.writeOutcome !== "partial" || value.createdTaskIds.length > 0)
	);
}

function parseMaterializationReceipt(
	value: unknown,
): value is ForbinMaterializationReceipt {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"kind",
			"bundleId",
			"bundleDigest",
			"taskId",
			"attemptToken",
		]) &&
		value.version === 1 &&
		value.kind === "forbin-materialization-receipt" &&
		/^[a-f0-9]{32}$/.test(String(value.bundleId)) &&
		digest(value.bundleDigest) &&
		nonEmpty(value.taskId) &&
		nonEmpty(value.attemptToken)
	);
}

function parseSplitProposalEvidence(
	value: unknown,
): value is ForbinProductionSplitProposalEvidence {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"implementationEdits",
			"manifest",
			"manifestDigest",
		]) &&
		value.version === 1 &&
		value.implementationEdits === false &&
		isRecord(value.manifest) &&
		value.manifest.version === 1 &&
		digest(value.manifestDigest) &&
		value.manifestDigest === forbinProductionRunDigest(value.manifest)
	);
}

function parseWorkerRecoveryEvidence(value: unknown): boolean {
	if (value === null) return true;
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"inputDigest",
			"baselineStateDigest",
			"currentStateDigest",
			"authorizationDigest",
			"writeBoundary",
			"writesObserved",
			"authorizationConsumed",
		]) &&
		digest(value.inputDigest) &&
		digest(value.baselineStateDigest) &&
		digest(value.currentStateDigest) &&
		digest(value.authorizationDigest) &&
		value.writeBoundary === "not-reached" &&
		value.writesObserved === false &&
		value.authorizationConsumed === false
	);
}

function parseOwnerDecision(
	value: unknown,
): value is ForbinProductionOwnerDecision {
	return (
		isRecord(value) &&
		hasRequiredAndAllowedKeys(
			value,
			[
				"version",
				"decisionId",
				"subject",
				"decision",
				"authorizationDigest",
				"materialGenerationDigest",
				"targetEffectId",
			],
			["splitAuthorizationKind"],
		) &&
		value.version === FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION &&
		nonEmpty(value.decisionId) &&
		OWNER_SUBJECTS.includes(
			value.subject as ForbinProductionOwnerDecision["subject"],
		) &&
		["approve", "decline", "defer", "pause"].includes(String(value.decision)) &&
		digest(value.authorizationDigest) &&
		digest(value.materialGenerationDigest) &&
		(value.targetEffectId === null || nonEmpty(value.targetEffectId)) &&
		(!("splitAuthorizationKind" in value) ||
			value.splitAuthorizationKind === null ||
			["approved-and-run", "approved-create-and-stop"].includes(
				String(value.splitAuthorizationKind),
			))
	);
}

function parseRecovery(
	value: unknown,
): value is ForbinProductionRecoveryRecord {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"recoveryId",
			"transition",
			"disposition",
			"inputDigest",
			"budgetKey",
			"attempt",
			"limit",
			"downstream",
		]) &&
		value.version === FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION &&
		nonEmpty(value.recoveryId) &&
		nonEmpty(value.transition) &&
		RECOVERY_DISPOSITIONS.includes(
			value.disposition as ForbinProductionRecoveryDisposition,
		) &&
		digest(value.inputDigest) &&
		nonEmpty(value.budgetKey) &&
		positiveInteger(value.attempt) &&
		(value.limit === null || positiveInteger(value.limit)) &&
		["preserves", "skips", "barrier"].includes(String(value.downstream))
	);
}

function parseCleanupAcknowledgement(
	value: unknown,
): value is ForbinProductionCleanupAcknowledgement {
	return (
		isRecord(value) &&
		hasExactKeys(value, [
			"version",
			"acknowledgementId",
			"receiptDigest",
			"sourceEffectId",
			"cleanupEffectId",
			"resultDigest",
			"rereadDigest",
			"status",
		]) &&
		value.version === FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION &&
		nonEmpty(value.acknowledgementId) &&
		digest(value.receiptDigest) &&
		nonEmpty(value.sourceEffectId) &&
		nonEmpty(value.cleanupEffectId) &&
		digest(value.resultDigest) &&
		digest(value.rereadDigest) &&
		value.status === "acknowledged"
	);
}

function parseModes(value: unknown): value is ForbinProductionRunModes {
	return (
		isRecord(value) &&
		hasExactKeys(value, ["reviewMode", "splitMode", "repairMode"]) &&
		["auto", "ask", "off"].includes(String(value.reviewMode)) &&
		["bounded", "ask", "off"].includes(String(value.splitMode)) &&
		["bounded", "ask", "off"].includes(String(value.repairMode))
	);
}

const PURPOSES: ForbinProductionPurpose[] = [
	"compile-run",
	"resume-run",
	"execute-task",
	"reconcile-worker",
	"abort-worker",
	"evaluate-recovery",
	"split-task",
	"revise-split",
	"materialize-split",
	"review-task",
	"remediate-task",
	"document-task",
	"finalize-task",
	"cleanup-private-bundle",
	"terminate-run",
];

const EFFECT_KINDS: ForbinProductionEffectKind[] = [
	"backlog.compile-current",
	"backlog.refresh-pending",
	"git.observe-worktree",
	"history.check-overlap",
	"host.check-compatibility",
	"worker.create-session",
	"worker.dispatch",
	"worker.reconcile",
	"worker.abort",
	"helper.evaluate-recovery",
	"helper.evaluate-split",
	"bundle.prepare-materialization",
	"bundle.evaluate-materialization",
	"worker.review",
	"bundle.prepare-remediation",
	"bundle.evaluate-remediation",
	"documentation.observe-generation",
	"finalization.observe-authority",
	"worker.document",
	"bundle.cleanup",
];

const OBSERVATION_OUTCOMES: ForbinProductionObservationOutcome[] = [
	"read-complete",
	"compatible",
	"session-created",
	"dispatch-accepted",
	"worker-pending",
	"worker-completed",
	"worker-aborted",
	"worker-error",
	"abort-accepted",
	"helper-complete",
	"bundle-prepared",
	"cleanup-removed",
	"blocked",
	"failed",
	"indeterminate",
	"partial",
	"conflict",
	"mismatch",
];

const OBSERVATION_RESULT_CODES: ForbinProductionObservationResultCode[] = [
	"none",
	"history-clear",
	"history-overlap",
	"recovery-confirmed",
	"split-materialize",
	"split-owner-required",
	"split-revision-required",
	"split-stop",
	"materialized",
	"materialization-stopped",
	"documentation-verified",
	"documentation-stale",
	"finalization-verified",
	"finalization-stale",
	"cleanup-removed",
];

const WORKER_LIFECYCLE_CLASSIFICATIONS: ForbinProductionWorkerLifecycleClassification[] =
	[
		"dispatch-acknowledged",
		"acknowledgement-lost",
		"admission-pending",
		"admitted",
		"running",
		"read-transient",
		"terminal-completed",
		"terminal-aborted",
		"terminal-error",
		"ambiguous",
		"admission-deadline",
		"execution-deadline",
		"sample-budget",
	];

const WORKER_LIFECYCLE_CAUSES = [
	"timeout",
	"network-error",
	"response-too-large",
	"unexpected-status",
	"unexpected-body",
	"read-unavailable",
	"identity-mismatch",
	"duplicate-identity",
	"malformed-evidence",
];

const WORKER_READ_STATUSES = [
	"ok",
	"not-found",
	"timeout",
	"network-error",
	"response-too-large",
	"unexpected-status",
	"unexpected-content-type",
	"malformed",
];

const WORKER_RESULTS: ForbinProductionWorkerResultStatus[] = [
	"done",
	"review-ready",
	"split-proposed",
	"split-revised",
	"revision-stopped",
	"needs-split",
	"partial",
	"blocked",
	"failed",
	"unsafe",
	"application-safety-stop",
	"handoff-assembly-no-write",
	"passed",
	"must-fix",
	"materialized",
	"materialization-stopped",
	"documentation-completed",
];

const WORKER_PURPOSES: ForbinProductionWorkerResult["purpose"][] = [
	"execute-task",
	"revise-split",
	"materialize-split",
	"review-task",
	"remediate-task",
	"document-task",
	"finalize-task",
];

const OWNER_SUBJECTS: ForbinProductionOwnerDecision["subject"][] = [
	"pause-run",
	"abort-worker",
	"split-approval",
	"review-approval",
	"remediation-approval",
];

const RECOVERY_DISPOSITIONS: ForbinProductionRecoveryDisposition[] = [
	"automatic-recovery",
	"pause-resume",
	"owner-deferral",
	"terminal-stop",
];

const TERMINAL_OUTCOMES: ForbinProductionTerminalOutcome[] = [
	"done",
	"blocked",
	"failed",
	"unsafe",
	"aborted",
];

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
	const actual = Object.keys(value).sort();
	const expected = [...keys].sort();
	return (
		actual.length === expected.length &&
		actual.every((key, index) => key === expected[index])
	);
}

function hasRequiredAndAllowedKeys(
	value: Record<string, unknown>,
	required: string[],
	optional: string[],
): boolean {
	const actual = Object.keys(value);
	const allowed = new Set([...required, ...optional]);
	return (
		required.every((key) => key in value) &&
		actual.every((key) => allowed.has(key))
	);
}

function uniqueNonEmptyStrings(value: unknown): value is string[] {
	return (
		Array.isArray(value) &&
		value.length > 0 &&
		value.every(nonEmpty) &&
		new Set(value).size === value.length
	);
}

function positiveInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function nonNegativeInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function boundedHttpStatus(value: unknown): value is number {
	return (
		typeof value === "number" &&
		Number.isInteger(value) &&
		value >= 100 &&
		value <= 599
	);
}

function nonEmpty(value: unknown): value is string {
	return typeof value === "string" && value.length > 0;
}

function digest(value: unknown): value is string {
	return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(
	code: string,
	path: string,
	message: string,
): { issue: [string, string, string] } {
	return { issue: [code, path, message] };
}

function invalid(
	code: string,
	path: string,
	message: string,
): ForbinProductionReplayResult {
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		valid: false,
		state: null,
		nextEffects: [],
		stateDigest: null,
		issues: [{ code, path, message, disposition: "terminal-stop" }],
	};
}
