import {
	canonicalForbinProductionRunJson,
	forbinProductionRunDigest,
} from "./forbin-production-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "./opencode-production-compatibility.js";

export const FORBIN_CUTOVER_EVIDENCE_VERSION = 1;
export const FORBIN_CUTOVER_MATRIX_VERSION = 1;

export const FORBIN_CUTOVER_EFFECT_KINDS = [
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
] as const;

export type ForbinCutoverEffectKind =
	(typeof FORBIN_CUTOVER_EFFECT_KINDS)[number];

export const FORBIN_CUTOVER_BOUNDARIES = [
	"fresh.request",
	"fresh.journal-created",
	"resume.request",
	"resume.replay-acknowledged",
	"queue.intent",
	"queue.observed",
	"host.intent",
	"host.acknowledged",
	"worker.intent",
	"worker.acknowledged",
	"worker.reconciliation",
	"cancellation.intent",
	"cancellation.acknowledged",
	"split.intent",
	"split.acknowledged",
	"materialization.prepare-intent",
	"materialization.receipt-acknowledged",
	"materialization.evaluate-intent",
	"materialization.result-acknowledged",
	"review.intent",
	"review.acknowledged",
	"remediation.prepare-intent",
	"remediation.receipt-acknowledged",
	"remediation.evaluate-intent",
	"remediation.result-acknowledged",
	"documentation.intent",
	"documentation.acknowledged",
	"finalization.intent",
	"finalization.acknowledged",
	"inspection.request",
	"inspection.result",
	"cleanup.preview-request",
	"cleanup.preview-result",
	"cleanup.intent",
	"cleanup.acknowledged",
	"recovery.intent",
	"recovery.disposition-acknowledged",
	"terminal.acknowledged",
] as const;

export type ForbinCutoverBoundary = (typeof FORBIN_CUTOVER_BOUNDARIES)[number];

export const FORBIN_CUTOVER_SCENARIOS = [
	"deterministic-replay",
	"fresh-run",
	"named-resume",
	"queue-compilation",
	"repository-ownership-rejection",
	"process-crash-release",
	"process-restart",
	"application-restart",
	"machine-reboot-assumption",
	"host-interruption",
	"cancellation",
	"complete-child-creation",
	"partial-child-creation",
	"unknown-writes",
	"unrelated-dirty-changes",
	"concrete-overlap",
	"corrupt-history",
	"no-progress",
	"review-remediation",
	"documentation-finalization",
	"inspection",
	"retention-cleanup",
	"orphaned-materialization-bundle-cleanup",
	"orphaned-remediation-bundle-cleanup",
	"shadow-exact-parity",
	"shadow-approved-difference",
	"shadow-legacy-ambiguity",
	"shadow-executable-refusal",
	"shadow-unsafe-divergence",
	"unsupported-host-platform-live-behavior",
] as const;

export type ForbinCutoverScenario = (typeof FORBIN_CUTOVER_SCENARIOS)[number];

export type ForbinCutoverProofClass =
	| "pure-model"
	| "mocked-integration"
	| "filesystem-process"
	| "subprocess-host"
	| "operator-assumption"
	| "unsupported";

export interface ForbinCutoverMatrixCase {
	id: string;
	scenario: ForbinCutoverScenario;
	fixtureId: string;
	proofClass: ForbinCutoverProofClass;
	support: "proven" | "assumption" | "unsupported";
	injectedInterruption: string;
	expectedRecovery: string;
	expectedResultIdentity: string;
	boundaries: ForbinCutoverBoundary[];
	effectKinds: ForbinCutoverEffectKind[];
	task88Criteria: number[];
}

function matrixCase(
	id: string,
	scenario: ForbinCutoverScenario,
	fixtureId: string,
	proofClass: ForbinCutoverProofClass,
	support: ForbinCutoverMatrixCase["support"],
	injectedInterruption: string,
	expectedRecovery: string,
	expectedResultIdentity: string,
	boundaries: ForbinCutoverBoundary[],
	effectKinds: ForbinCutoverEffectKind[],
	task88Criteria: number[],
): ForbinCutoverMatrixCase {
	return {
		id,
		scenario,
		fixtureId,
		proofClass,
		support,
		injectedInterruption,
		expectedRecovery,
		expectedResultIdentity,
		boundaries,
		effectKinds,
		task88Criteria,
	};
}

/**
 * Closed evidence registry. Test titles are stable fixture identities; line
 * numbers are deliberately excluded because they are not durable evidence.
 */
export const FORBIN_CUTOVER_MATRIX: readonly ForbinCutoverMatrixCase[] = [
	matrixCase(
		"MX-REPLAY",
		"deterministic-replay",
		"test/forbin-run-protocol.test.ts::replays accepted events to byte-identical state and next effects",
		"pure-model",
		"proven",
		"Replay the same accepted event sequence",
		"Derive byte-identical state and next effects",
		"replay.byte-identical",
		["resume.request", "resume.replay-acknowledged"],
		["helper.evaluate-recovery"],
		[2, 3, 4, 5, 9, 14],
	),
	matrixCase(
		"MX-FRESH",
		"fresh-run",
		"test/forbin-production-controller.test.ts::creates and terminates a fresh empty run under live repository ownership",
		"filesystem-process",
		"proven",
		"No interruption",
		"Create one fresh journal and terminate without work",
		"fresh.terminal-reconciled",
		["fresh.request", "fresh.journal-created", "terminal.acknowledged"],
		["backlog.compile-current", "git.observe-worktree"],
		[2, 3, 5, 8, 14],
	),
	matrixCase(
		"MX-QUEUE",
		"queue-compilation",
		"test/forbin-execution-graph.test.ts::preserves root order, expands dependencies, inserts generated children, and enforces fan-in",
		"mocked-integration",
		"proven",
		"Dependency and generated-child fan-in",
		"Compile deterministic ordered queue with barriers",
		"queue.order-dependencies-fan-in",
		["queue.intent", "queue.observed"],
		["backlog.compile-current", "backlog.refresh-pending"],
		[5, 8, 14],
	),
	matrixCase(
		"MX-OWNERSHIP-REJECT",
		"repository-ownership-rejection",
		"test/forbin-production-controller.test.ts::fails closed before creating a journal when repository ownership is held",
		"filesystem-process",
		"proven",
		"A live process already owns the repository",
		"Reject before journal creation or host work",
		"ownership.already-held",
		["fresh.request"],
		[],
		[3, 8, 11, 14],
	),
	matrixCase(
		"MX-CRASH-RELEASE",
		"process-crash-release",
		"test/forbin-production-run-controls.test.ts::releases ownership after SIGTERM and process crash",
		"filesystem-process",
		"proven",
		"Terminate owner with SIGTERM and SIGKILL",
		"Operating-system process exit releases live ownership only",
		"ownership.process-exit-released",
		["recovery.intent", "recovery.disposition-acknowledged"],
		[],
		[3, 11, 14],
	),
	matrixCase(
		"MX-PROCESS-RESTART",
		"process-restart",
		"test/forbin-production-run-ledger.test.ts::survives process exit after fsync and leaves pre-write exit absent",
		"filesystem-process",
		"proven",
		"Exit before write and after durable fsync",
		"Retain only the fsynced canonical journal prefix",
		"ledger.fsync-prefix-survives",
		["recovery.intent", "resume.replay-acknowledged"],
		[],
		[2, 3, 11, 14],
	),
	matrixCase(
		"MX-APP-RESTART",
		"application-restart",
		"test/forbin-production-controller.test.ts::resumes one exact interrupted dispatch without redispatching it",
		"mocked-integration",
		"proven",
		"Controller process stops after durable dispatch intent",
		"Named resume derives reconciliation and never redispatches",
		"resume.reconcile-no-redispatch",
		["worker.intent", "resume.request", "worker.reconciliation"],
		["worker.dispatch", "worker.reconcile"],
		[3, 4, 5, 9, 11],
	),
	matrixCase(
		"MX-NAMED-RESUME",
		"named-resume",
		"test/forbin-production-controller.test.ts::continues from a clean observed read boundary without replaying it",
		"mocked-integration",
		"proven",
		"Restart after one acknowledged read boundary",
		"Refresh only untouched pending structure without replaying the acknowledged effect",
		"resume.clean-boundary-no-replay",
		[
			"resume.request",
			"resume.replay-acknowledged",
			"queue.intent",
			"queue.observed",
		],
		["backlog.refresh-pending"],
		[2, 3, 5, 8, 9, 11],
	),
	matrixCase(
		"MX-REBOOT-ASSUMPTION",
		"machine-reboot-assumption",
		"test/forbin-production-run-ledger.test.ts::exposes fail-closed reboot and routine-cleanup assumptions without temp state",
		"operator-assumption",
		"assumption",
		"No physical reboot is performed",
		"Expose fsync and filesystem guarantees as assumptions, not proof",
		"reboot.explicit-assumption",
		["inspection.request", "inspection.result"],
		[],
		[3, 11, 13, 14],
	),
	matrixCase(
		"MX-HOST-INTERRUPTION",
		"host-interruption",
		"test/opencode-production-worker-host.test.ts::preserves lost dispatch and abort acknowledgements as indeterminate without repeats",
		"subprocess-host",
		"proven",
		"Lose dispatch and abort transport acknowledgements",
		"Preserve indeterminate evidence without repeating non-idempotent calls",
		"host.indeterminate-no-repeat",
		[
			"host.intent",
			"host.acknowledged",
			"worker.intent",
			"worker.reconciliation",
		],
		["host.check-compatibility", "worker.create-session", "worker.dispatch"],
		[1, 3, 4, 8, 9, 11],
	),
	matrixCase(
		"MX-CANCELLATION",
		"cancellation",
		"test/forbin-production-controller.test.ts::cancels an active worker through one abort and authoritative reconciliation",
		"mocked-integration",
		"proven",
		"Cancel while one worker is active",
		"Record one abort intent and reconcile authoritative terminal evidence",
		"cancel.abort-once-reconciled",
		[
			"cancellation.intent",
			"cancellation.acknowledged",
			"worker.reconciliation",
		],
		["worker.abort", "worker.reconcile"],
		[1, 3, 4, 11],
	),
	matrixCase(
		"MX-MATERIALIZATION-COMPLETE",
		"complete-child-creation",
		"test/forbin-production-controller.test.ts::verifies exact children, cleans the receipt, and recompiles the fresh child queue",
		"mocked-integration",
		"proven",
		"Crash after exact bundle cleanup removal",
		"Verify complete child provenance, acknowledge cleanup, and refresh queue",
		"materialization.complete-verified-cleaned",
		[
			"split.intent",
			"split.acknowledged",
			"materialization.prepare-intent",
			"materialization.receipt-acknowledged",
			"materialization.evaluate-intent",
			"materialization.result-acknowledged",
			"cleanup.intent",
			"cleanup.acknowledged",
		],
		[
			"helper.evaluate-split",
			"bundle.prepare-materialization",
			"bundle.evaluate-materialization",
			"bundle.cleanup",
		],
		[4, 5, 6, 8, 9, 11],
	),
	matrixCase(
		"MX-MATERIALIZATION-PARTIAL",
		"partial-child-creation",
		"test/forbin-production-controller.test.ts::pauses after materialization then rejects a missing authoritative child set",
		"mocked-integration",
		"proven",
		"Materializer reports completion but authoritative child set is incomplete",
		"Stop without queue continuation or silent repair",
		"materialization.partial-terminal-stop",
		["materialization.evaluate-intent", "materialization.result-acknowledged"],
		["bundle.evaluate-materialization", "bundle.cleanup"],
		[4, 6, 8, 9, 11],
	),
	matrixCase(
		"MX-UNKNOWN-WRITES",
		"unknown-writes",
		"test/forbin-production-run-protocol.test.ts::retains no-write reports as fail-closed evidence without renewing uncertain or consumed authority",
		"pure-model",
		"proven",
		"Worker write boundary is uncertain or contradicts authority",
		"Retain uncertainty without renewing or consuming new authority",
		"writes.unknown-fail-closed",
		["worker.acknowledged", "recovery.disposition-acknowledged"],
		["helper.evaluate-recovery"],
		[3, 4, 8, 9, 11],
	),
	matrixCase(
		"MX-UNRELATED-DIRTY",
		"unrelated-dirty-changes",
		"test/forbin-production-controller.test.ts::permits proven unrelated dirty work while retaining serial worker execution",
		"mocked-integration",
		"proven",
		"Worktree contains proven unrelated changes",
		"Continue one serial worker while preserving unrelated changes",
		"worktree.unrelated-permitted",
		["queue.observed", "worker.intent"],
		["git.observe-worktree", "history.check-overlap"],
		[5, 8, 11, 14],
	),
	matrixCase(
		"MX-CONCRETE-OVERLAP",
		"concrete-overlap",
		"test/forbin-execution-graph.test.ts::blocks concrete task, path, and dirty-worktree overlap",
		"mocked-integration",
		"proven",
		"Current task or changed path overlaps unresolved history",
		"Block before a write-capable effect",
		"worktree.concrete-overlap-blocked",
		["queue.intent", "queue.observed"],
		["git.observe-worktree", "history.check-overlap"],
		[3, 5, 8, 11],
	),
	matrixCase(
		"MX-CORRUPT-HISTORY",
		"corrupt-history",
		"test/forbin-production-run-ledger.test.ts::detects torn tails, corrupt chains, reordered records, and unsupported versions",
		"filesystem-process",
		"proven",
		"Torn, reordered, digest-invalid, or unsupported journal records",
		"Refuse replay and isolate corrupt named history",
		"history.corrupt-refused",
		["inspection.request", "inspection.result"],
		[],
		[2, 3, 4, 8, 11],
	),
	matrixCase(
		"MX-NO-PROGRESS",
		"no-progress",
		"test/forbin-production-run-protocol.test.ts::stops repeated worker cycles when the no-progress budget is exhausted",
		"pure-model",
		"proven",
		"Equivalent worker cycles exhaust the generation-keyed budget",
		"Record explicit terminal recovery instead of continuing",
		"recovery.no-progress-terminal-stop",
		[
			"recovery.intent",
			"recovery.disposition-acknowledged",
			"terminal.acknowledged",
		],
		["helper.evaluate-recovery"],
		[2, 7, 9, 11, 14],
	),
	matrixCase(
		"MX-REVIEW-REMEDIATION",
		"review-remediation",
		"test/forbin-production-controller.test.ts::recovers one intent-bound remediation bundle after preparation acknowledgement loss",
		"mocked-integration",
		"proven",
		"Lose remediation preparation acknowledgement",
		"Recover exact retained receipt without reconstructing or redispatching writes",
		"remediation.same-receipt-recovered",
		[
			"review.intent",
			"review.acknowledged",
			"remediation.prepare-intent",
			"remediation.receipt-acknowledged",
			"remediation.evaluate-intent",
			"remediation.result-acknowledged",
		],
		[
			"worker.review",
			"bundle.prepare-remediation",
			"bundle.evaluate-remediation",
		],
		[4, 7, 8, 9, 11],
	),
	matrixCase(
		"MX-DOCS-FINALIZE",
		"documentation-finalization",
		"test/forbin-production-run-protocol.test.ts::runs the serial execution, review, documentation, finalization, and terminal path",
		"pure-model",
		"proven",
		"No interruption on the complete modeled path",
		"Require fresh documentation and finalization authority acknowledgements",
		"lifecycle.documentation-finalization-terminal",
		[
			"documentation.intent",
			"documentation.acknowledged",
			"finalization.intent",
			"finalization.acknowledged",
			"terminal.acknowledged",
		],
		[
			"documentation.observe-generation",
			"worker.document",
			"finalization.observe-authority",
		],
		[4, 7, 8, 11, 12],
	),
	matrixCase(
		"MX-INSPECTION",
		"inspection",
		"test/forbin-production-run-controls.test.ts::lists, shows, and validates journals read-only during ownership",
		"filesystem-process",
		"proven",
		"Inspect missing, corrupt, active, or ineligible runs",
		"Return one typed read-only result without mutation",
		"inspection.typed-read-only",
		["inspection.request", "inspection.result"],
		[],
		[3, 8, 10, 11],
	),
	matrixCase(
		"MX-RETENTION",
		"retention-cleanup",
		"test/forbin-production-run-controls.test.ts::previews exact eligibility and deletes only a reconciled terminal journal",
		"filesystem-process",
		"proven",
		"Stale preview, reference, ownership, or post-delete mismatch",
		"Delete only exact terminal reconciled unreferenced history and prove absence",
		"retention.preview-bound-cleanup",
		[
			"cleanup.preview-request",
			"cleanup.preview-result",
			"cleanup.intent",
			"cleanup.acknowledged",
		],
		["bundle.cleanup"],
		[3, 8, 10, 11, 13, 14],
	),
	matrixCase(
		"MX-ORPHAN-MATERIALIZATION",
		"orphaned-materialization-bundle-cleanup",
		"test/forbin-materialization-bundle.test.ts::accepts an exact same-receipt cleanup retry only after authoritative absence",
		"filesystem-process",
		"proven",
		"Cleanup acknowledgement is lost after exact bundle removal",
		"Allow only same-receipt absence verification",
		"materialization.cleanup-absence-verified",
		["cleanup.intent", "cleanup.acknowledged"],
		["bundle.cleanup"],
		[6, 9, 11],
	),
	matrixCase(
		"MX-ORPHAN-REMEDIATION",
		"orphaned-remediation-bundle-cleanup",
		"test/forbin-remediation-bundle.test.ts::removes one exact verified bundle after acknowledgement",
		"filesystem-process",
		"proven",
		"Retained private remediation receipt awaits acknowledged cleanup",
		"Remove only the exact digest-verified owned inode",
		"remediation.cleanup-exact-owned-bundle",
		["cleanup.intent", "cleanup.acknowledged"],
		["bundle.cleanup"],
		[7, 9, 11],
	),
	matrixCase(
		"MX-SHADOW-PARITY",
		"shadow-exact-parity",
		"test/forbin-shadow-comparison.test.ts::classifies exact parity across the complete lifecycle vocabulary",
		"pure-model",
		"proven",
		"Legacy and executable proposals are identical",
		"Classify exact parity without selecting a transition",
		"comparison.exact-parity",
		["inspection.request", "inspection.result"],
		[],
		[10, 11],
	),
	matrixCase(
		"MX-SHADOW-APPROVED",
		"shadow-approved-difference",
		"test/forbin-shadow-comparison.test.ts::accepts only an exact post-observation owner-approved difference",
		"pure-model",
		"proven",
		"One exact proposal difference has separately supplied approval evidence",
		"Classify the exact bound difference without authenticating approval",
		"comparison.approved-difference",
		["inspection.request", "inspection.result"],
		[],
		[10, 13, 14],
	),
	matrixCase(
		"MX-SHADOW-AMBIGUOUS",
		"shadow-legacy-ambiguity",
		"test/forbin-shadow-comparison.test.ts::classifies legacy ambiguity before comparing decisions",
		"pure-model",
		"proven",
		"Legacy proposal is ambiguous",
		"Preserve visible ambiguity and withhold parity",
		"comparison.legacy-ambiguous",
		["inspection.request", "inspection.result"],
		[],
		[10, 11, 15],
	),
	matrixCase(
		"MX-SHADOW-REFUSAL",
		"shadow-executable-refusal",
		"test/forbin-shadow-comparison.test.ts::classifies executable %s fail-closed",
		"pure-model",
		"proven",
		"Executable proposal refuses or reports unsupported evidence",
		"Preserve typed executable refusal",
		"comparison.executable-refused",
		["inspection.request", "inspection.result"],
		[],
		[10, 11, 15],
	),
	matrixCase(
		"MX-SHADOW-DIVERGENCE",
		"shadow-unsafe-divergence",
		"test/forbin-shadow-comparison.test.ts::classifies unapproved proposal differences as unsafe divergence",
		"pure-model",
		"proven",
		"Proposals differ without exact separately verified approval evidence",
		"Classify unsafe divergence and withhold parity",
		"comparison.unsafe-divergence",
		["inspection.request", "inspection.result"],
		[],
		[10, 11, 13, 15],
	),
	matrixCase(
		"MX-UNSUPPORTED-LIVE",
		"unsupported-host-platform-live-behavior",
		"decision-1::non-activated production branches",
		"unsupported",
		"unsupported",
		"No reboot, cross-machine, physical power-loss, unsupported-platform, live-model, or production-server exercise is authorized",
		"Report each guarantee as unsupported and independently owner-gated",
		"guarantee.live-environment-unsupported",
		["inspection.request", "inspection.result"],
		[],
		[1, 3, 10, 11, 13, 14, 15],
	),
];

export const FORBIN_CUTOVER_UNSUPPORTED_GUARANTEES = [
	"physical machine reboot and power-loss durability",
	"cross-machine, copied-tree, remote-backup, or restored-filesystem resume",
	"unsupported host platform or Node runtime behavior",
	"live OpenCode model behavior and production server ownership",
	"arbitrary application state recovery outside the foreground controller",
	"test-run authentication and long-term source freshness from a package digest",
	"owner instruction authenticity or current-chat approval",
] as const;

export const FORBIN_CUTOVER_RESIDUAL_RISKS = [
	"The package structurally evaluates caller-supplied observations; it does not authenticate that a named test ran against the current worktree.",
	"A canonical digest proves deterministic package bytes only and does not merge or replace Chat, Backlog, Git/worktree, or journal authority.",
	"Mocked integration and disposable subprocess-host evidence does not prove live model, production server, reboot, cross-machine, or unsupported-platform behavior.",
	"An approved-difference classification does not authenticate owner approval; the visible owner workflow must verify it independently.",
	"Owner review, cutover-task creation, authority handoff, compatibility, rollback, and production routing remain unapproved.",
	"OpenCode production support is limited to exact 1.18.18 without a backward, forward, SemVer, or server-API compatibility guarantee; version identity is necessary but insufficient and live semantics remain unproven without separately authorized evidence.",
] as const;

export interface ForbinCutoverObservation {
	caseId: string;
	fixtureId: string;
	proofClass: ForbinCutoverProofClass;
	outcome: "passed" | "failed" | "skipped" | "unsupported";
	observedResultIdentity: string;
	evidenceDigest: string;
}

export interface ForbinCutoverEvidenceInput {
	version: typeof FORBIN_CUTOVER_EVIDENCE_VERSION;
	matrixVersion: typeof FORBIN_CUTOVER_MATRIX_VERSION;
	protocolVersion: 2;
	shadowComparisonVersion: 1;
	identity: {
		repositoryIdentityDigest: string;
		worktreeDigest: string;
		catalogDigest: string;
		observedAt: string;
		attestation: "caller-supplied-unverified";
	};
	observations: ForbinCutoverObservation[];
}

export interface ForbinCutoverEvidenceIssue {
	code: string;
	path: string;
	message: string;
}

export interface ForbinCutoverEvidenceRow {
	caseId: string;
	scenario: ForbinCutoverScenario;
	fixtureId: string;
	proofClass: ForbinCutoverProofClass;
	support: ForbinCutoverMatrixCase["support"];
	injectedInterruption: string;
	expectedRecovery: string;
	expectedResultIdentity: string;
	observedResultIdentity: string | null;
	observationOutcome: ForbinCutoverObservation["outcome"] | "missing";
	evidenceDigest: string | null;
	boundaries: ForbinCutoverBoundary[];
	effectKinds: ForbinCutoverEffectKind[];
	task88Criteria: number[];
	observationMatched: boolean;
}

export interface ForbinCutoverEvidenceAuthority {
	authoritative: false;
	transitionSelected: false;
	ownershipAcquired: false;
	authorizationConsumed: false;
	workersDispatched: false;
	journalWrites: false;
	backlogWrites: false;
	gitWrites: false;
	cleanupPerformed: false;
	cutoverAuthorized: false;
	compatibilityApproved: false;
	rollbackApproved: false;
}

export interface ForbinCutoverEvidenceResult {
	version: typeof FORBIN_CUTOVER_EVIDENCE_VERSION;
	valid: boolean;
	status: "invalid" | "blocked" | "evidence-complete";
	recommendation: "none" | "owner-review-may-be-requested";
	identity: ForbinCutoverEvidenceInput["identity"] | null;
	catalogDigest: string;
	opencodeProductionPolicy: typeof OPENCODE_PRODUCTION_COMPATIBILITY_POLICY;
	opencodeProductionPolicyDigest: string;
	rows: ForbinCutoverEvidenceRow[];
	coverage: {
		task88Criteria: number[];
		scenarios: ForbinCutoverScenario[];
		boundaries: ForbinCutoverBoundary[];
		effectKinds: ForbinCutoverEffectKind[];
	};
	unsupportedGuarantees: readonly string[];
	residualRisks: readonly string[];
	authority: ForbinCutoverEvidenceAuthority;
	issues: ForbinCutoverEvidenceIssue[];
	limitations: string[];
	packageDigest: string;
}

const AUTHORITY: ForbinCutoverEvidenceAuthority = {
	authoritative: false,
	transitionSelected: false,
	ownershipAcquired: false,
	authorizationConsumed: false,
	workersDispatched: false,
	journalWrites: false,
	backlogWrites: false,
	gitWrites: false,
	cleanupPerformed: false,
	cutoverAuthorized: false,
	compatibilityApproved: false,
	rollbackApproved: false,
};

const LIMITATIONS = [
	"Observations are caller-supplied and unauthenticated; command output from the named suites remains separate execution evidence.",
	"The repository and worktree digests are sealed identities only; this pure evaluator has no ambient reader and cannot establish present-time freshness.",
	"Unsupported guarantees remain visible coverage, not satisfied production prerequisites.",
	"The only positive recommendation means that owner prerequisite review may be requested; it is not cutover readiness, approval, eligibility, or authority.",
];

const DIGEST = /^[a-f0-9]{64}$/;

export function forbinCutoverCatalogDigest(): string {
	return forbinProductionRunDigest({
		version: FORBIN_CUTOVER_MATRIX_VERSION,
		opencodeProductionPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
		opencodeProductionPolicyDigest:
			OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
		boundaries: FORBIN_CUTOVER_BOUNDARIES,
		effectKinds: FORBIN_CUTOVER_EFFECT_KINDS,
		scenarios: FORBIN_CUTOVER_SCENARIOS,
		matrix: FORBIN_CUTOVER_MATRIX,
		unsupportedGuarantees: FORBIN_CUTOVER_UNSUPPORTED_GUARANTEES,
		residualRisks: FORBIN_CUTOVER_RESIDUAL_RISKS,
	});
}

export function canonicalForbinCutoverEvidenceJson(value: unknown): string {
	return canonicalForbinProductionRunJson(value);
}

export function evaluateForbinCutoverEvidence(
	value: unknown,
): ForbinCutoverEvidenceResult {
	const catalogDigest = forbinCutoverCatalogDigest();
	const parseIssues = validateInput(value, catalogDigest);
	if (parseIssues.length > 0 || !isRecord(value)) {
		return result({
			valid: false,
			status: "invalid",
			recommendation: "none",
			identity: null,
			catalogDigest,
			rows: [],
			issues: parseIssues,
		});
	}

	const input = value as unknown as ForbinCutoverEvidenceInput;
	const issues: ForbinCutoverEvidenceIssue[] = [];
	const observations = new Map<string, ForbinCutoverObservation>();
	for (const [index, observation] of input.observations.entries()) {
		if (observations.has(observation.caseId)) {
			issues.push(
				issue(
					"evidence.duplicate-case",
					`observations[${index}].caseId`,
					"Each matrix case must have exactly one observation.",
				),
			);
			continue;
		}
		observations.set(observation.caseId, observation);
	}

	const rows = FORBIN_CUTOVER_MATRIX.map((entry) => {
		const observation = observations.get(entry.id);
		const expectedOutcome =
			entry.support === "proven" ? "passed" : "unsupported";
		const observationMatched =
			observation !== undefined &&
			observation.fixtureId === entry.fixtureId &&
			observation.proofClass === entry.proofClass &&
			observation.outcome === expectedOutcome &&
			observation.observedResultIdentity === entry.expectedResultIdentity;
		if (!observation) {
			issues.push(
				issue(
					"evidence.missing-case",
					`observations.${entry.id}`,
					"Required matrix observation is missing.",
				),
			);
		} else {
			if (observation.fixtureId !== entry.fixtureId)
				issues.push(
					issue(
						"evidence.fixture-mismatch",
						`observations.${entry.id}.fixtureId`,
						"Fixture identity does not match the closed registry.",
					),
				);
			if (observation.proofClass !== entry.proofClass)
				issues.push(
					issue(
						"evidence.proof-class-mismatch",
						`observations.${entry.id}.proofClass`,
						"Proof class cannot be upgraded or substituted.",
					),
				);
			if (observation.outcome !== expectedOutcome)
				issues.push(
					issue(
						"evidence.outcome-mismatch",
						`observations.${entry.id}.outcome`,
						`Expected ${expectedOutcome} for this evidence class.`,
					),
				);
			if (observation.observedResultIdentity !== entry.expectedResultIdentity)
				issues.push(
					issue(
						"evidence.result-mismatch",
						`observations.${entry.id}.observedResultIdentity`,
						"Observed refusal, recovery, or comparison identity differs from the expected result.",
					),
				);
		}
		return {
			caseId: entry.id,
			scenario: entry.scenario,
			fixtureId: entry.fixtureId,
			proofClass: entry.proofClass,
			support: entry.support,
			injectedInterruption: entry.injectedInterruption,
			expectedRecovery: entry.expectedRecovery,
			expectedResultIdentity: entry.expectedResultIdentity,
			observedResultIdentity: observation?.observedResultIdentity ?? null,
			observationOutcome: observation?.outcome ?? "missing",
			evidenceDigest: observation?.evidenceDigest ?? null,
			boundaries: [...entry.boundaries].sort(),
			effectKinds: [...entry.effectKinds].sort(),
			task88Criteria: [...entry.task88Criteria].sort(
				(left, right) => left - right,
			),
			observationMatched,
		} satisfies ForbinCutoverEvidenceRow;
	}).sort((left, right) => left.caseId.localeCompare(right.caseId));

	for (const observation of input.observations) {
		if (!FORBIN_CUTOVER_MATRIX.some((entry) => entry.id === observation.caseId))
			issues.push(
				issue(
					"evidence.unknown-case",
					`observations.${observation.caseId}`,
					"Observation is not part of the closed matrix registry.",
				),
			);
	}

	const staticIssues = validateCatalogCoverage();
	issues.push(...staticIssues);
	issues.sort(compareIssues);
	const complete =
		issues.length === 0 && rows.every((row) => row.observationMatched);
	return result({
		valid: true,
		status: complete ? "evidence-complete" : "blocked",
		recommendation: complete ? "owner-review-may-be-requested" : "none",
		identity: input.identity,
		catalogDigest,
		rows,
		issues,
	});
}

function validateInput(
	value: unknown,
	catalogDigest: string,
): ForbinCutoverEvidenceIssue[] {
	const issues: ForbinCutoverEvidenceIssue[] = [];
	if (!isRecord(value))
		return [
			issue("evidence.invalid-envelope", "$", "Input must be an object."),
		];
	exactKeys(
		value,
		[
			"version",
			"matrixVersion",
			"protocolVersion",
			"shadowComparisonVersion",
			"identity",
			"observations",
		],
		"$",
		issues,
	);
	if (value.version !== FORBIN_CUTOVER_EVIDENCE_VERSION)
		issues.push(
			issue(
				"evidence.version-unsupported",
				"version",
				"Only evidence version 1 is supported.",
			),
		);
	if (value.matrixVersion !== FORBIN_CUTOVER_MATRIX_VERSION)
		issues.push(
			issue(
				"evidence.matrix-version-stale",
				"matrixVersion",
				"Matrix version does not match the current closed registry.",
			),
		);
	if (value.protocolVersion !== 2)
		issues.push(
			issue(
				"evidence.protocol-version-stale",
				"protocolVersion",
				"Production protocol version 2 is required.",
			),
		);
	if (value.shadowComparisonVersion !== 1)
		issues.push(
			issue(
				"evidence.shadow-version-stale",
				"shadowComparisonVersion",
				"Shadow comparison version 1 is required.",
			),
		);
	if (!isRecord(value.identity)) {
		issues.push(
			issue(
				"evidence.identity-invalid",
				"identity",
				"Identity must be an object.",
			),
		);
	} else {
		exactKeys(
			value.identity,
			[
				"repositoryIdentityDigest",
				"worktreeDigest",
				"catalogDigest",
				"observedAt",
				"attestation",
			],
			"identity",
			issues,
		);
		for (const key of [
			"repositoryIdentityDigest",
			"worktreeDigest",
			"catalogDigest",
		] as const) {
			if (
				typeof value.identity[key] !== "string" ||
				!DIGEST.test(value.identity[key] as string)
			)
				issues.push(
					issue(
						"evidence.digest-invalid",
						`identity.${key}`,
						"Expected a lowercase SHA-256 digest.",
					),
				);
		}
		if (value.identity.catalogDigest !== catalogDigest)
			issues.push(
				issue(
					"evidence.catalog-mismatch",
					"identity.catalogDigest",
					"Catalog digest is stale or mismatched.",
				),
			);
		if (
			typeof value.identity.observedAt !== "string" ||
			Number.isNaN(Date.parse(value.identity.observedAt))
		)
			issues.push(
				issue(
					"evidence.observed-at-invalid",
					"identity.observedAt",
					"Expected an RFC3339-compatible timestamp.",
				),
			);
		if (value.identity.attestation !== "caller-supplied-unverified")
			issues.push(
				issue(
					"evidence.attestation-invalid",
					"identity.attestation",
					"The pure evaluator accepts only explicitly unauthenticated caller-supplied observations.",
				),
			);
	}
	if (!Array.isArray(value.observations)) {
		issues.push(
			issue(
				"evidence.observations-invalid",
				"observations",
				"Observations must be an array.",
			),
		);
	} else {
		for (const [index, observation] of value.observations.entries()) {
			const path = `observations[${index}]`;
			if (!isRecord(observation)) {
				issues.push(
					issue(
						"evidence.observation-invalid",
						path,
						"Observation must be an object.",
					),
				);
				continue;
			}
			exactKeys(
				observation,
				[
					"caseId",
					"fixtureId",
					"proofClass",
					"outcome",
					"observedResultIdentity",
					"evidenceDigest",
				],
				path,
				issues,
			);
			if (
				typeof observation.caseId !== "string" ||
				!/^MX-[A-Z0-9-]+$/.test(observation.caseId)
			)
				issues.push(
					issue(
						"evidence.case-id-invalid",
						`${path}.caseId`,
						"Case ID is malformed.",
					),
				);
			if (
				typeof observation.fixtureId !== "string" ||
				observation.fixtureId.length === 0
			)
				issues.push(
					issue(
						"evidence.fixture-invalid",
						`${path}.fixtureId`,
						"Fixture identity is required.",
					),
				);
			if (
				![
					"pure-model",
					"mocked-integration",
					"filesystem-process",
					"subprocess-host",
					"operator-assumption",
					"unsupported",
				].includes(String(observation.proofClass))
			)
				issues.push(
					issue(
						"evidence.proof-class-invalid",
						`${path}.proofClass`,
						"Proof class is unsupported.",
					),
				);
			if (
				!["passed", "failed", "skipped", "unsupported"].includes(
					String(observation.outcome),
				)
			)
				issues.push(
					issue(
						"evidence.outcome-invalid",
						`${path}.outcome`,
						"Outcome is unsupported.",
					),
				);
			if (
				typeof observation.observedResultIdentity !== "string" ||
				observation.observedResultIdentity.length === 0
			)
				issues.push(
					issue(
						"evidence.result-invalid",
						`${path}.observedResultIdentity`,
						"Observed result identity is required.",
					),
				);
			if (
				typeof observation.evidenceDigest !== "string" ||
				!DIGEST.test(observation.evidenceDigest)
			)
				issues.push(
					issue(
						"evidence.digest-invalid",
						`${path}.evidenceDigest`,
						"Expected a lowercase SHA-256 digest.",
					),
				);
		}
	}
	return issues.sort(compareIssues);
}

function validateCatalogCoverage(): ForbinCutoverEvidenceIssue[] {
	const issues: ForbinCutoverEvidenceIssue[] = [];
	const criteria = new Set(
		FORBIN_CUTOVER_MATRIX.flatMap((entry) => entry.task88Criteria),
	);
	for (let criterion = 1; criterion <= 15; criterion += 1) {
		if (!criteria.has(criterion))
			issues.push(
				issue(
					"catalog.criterion-missing",
					`TASK-88.AC-${criterion}`,
					"Acceptance criterion is not mapped.",
				),
			);
	}
	for (const scenario of FORBIN_CUTOVER_SCENARIOS) {
		if (!FORBIN_CUTOVER_MATRIX.some((entry) => entry.scenario === scenario))
			issues.push(
				issue(
					"catalog.scenario-missing",
					scenario,
					"Required scenario is not mapped.",
				),
			);
	}
	for (const boundary of FORBIN_CUTOVER_BOUNDARIES) {
		if (
			!FORBIN_CUTOVER_MATRIX.some((entry) =>
				entry.boundaries.includes(boundary),
			)
		)
			issues.push(
				issue(
					"catalog.boundary-missing",
					boundary,
					"Required lifecycle boundary is not mapped.",
				),
			);
	}
	for (const effectKind of FORBIN_CUTOVER_EFFECT_KINDS) {
		if (
			!FORBIN_CUTOVER_MATRIX.some((entry) =>
				entry.effectKinds.includes(effectKind),
			)
		)
			issues.push(
				issue(
					"catalog.effect-missing",
					effectKind,
					"Protocol effect intent/acknowledgement boundary is not mapped.",
				),
			);
	}
	return issues.sort(compareIssues);
}

function result(
	value: Omit<
		ForbinCutoverEvidenceResult,
		| "version"
		| "opencodeProductionPolicy"
		| "opencodeProductionPolicyDigest"
		| "coverage"
		| "unsupportedGuarantees"
		| "residualRisks"
		| "authority"
		| "limitations"
		| "packageDigest"
	>,
): ForbinCutoverEvidenceResult {
	const coverage = {
		task88Criteria: uniqueSorted(
			value.rows.flatMap((row) => row.task88Criteria),
			(left, right) => left - right,
		),
		scenarios: uniqueSorted(value.rows.map((row) => row.scenario)),
		boundaries: uniqueSorted(value.rows.flatMap((row) => row.boundaries)),
		effectKinds: uniqueSorted(value.rows.flatMap((row) => row.effectKinds)),
	};
	const base = {
		version: 1 as const,
		opencodeProductionPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
		opencodeProductionPolicyDigest:
			OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
		...value,
		coverage,
		unsupportedGuarantees: FORBIN_CUTOVER_UNSUPPORTED_GUARANTEES,
		residualRisks: FORBIN_CUTOVER_RESIDUAL_RISKS,
		authority: AUTHORITY,
		limitations: LIMITATIONS,
	};
	return { ...base, packageDigest: forbinProductionRunDigest(base) };
}

function uniqueSorted<T>(
	values: T[],
	compare?: (left: T, right: T) => number,
): T[] {
	return [...new Set(values)].sort(
		compare ?? ((left, right) => String(left).localeCompare(String(right))),
	);
}

function issue(
	code: string,
	path: string,
	message: string,
): ForbinCutoverEvidenceIssue {
	return { code, path, message };
}

function compareIssues(
	left: ForbinCutoverEvidenceIssue,
	right: ForbinCutoverEvidenceIssue,
): number {
	return (
		left.path.localeCompare(right.path) || left.code.localeCompare(right.code)
	);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function exactKeys(
	value: Record<string, unknown>,
	expected: string[],
	path: string,
	issues: ForbinCutoverEvidenceIssue[],
): void {
	const actual = Object.keys(value).sort();
	const wanted = [...expected].sort();
	if (
		actual.length !== wanted.length ||
		actual.some((key, index) => key !== wanted[index])
	)
		issues.push(
			issue(
				"evidence.keys-invalid",
				path,
				`Expected exactly: ${wanted.join(", ")}.`,
			),
		);
}
