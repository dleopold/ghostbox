export const FORBIN_SPLIT_POLICY = {
	defaultMode: "bounded",
	modes: ["bounded", "ask", "off"],
	maxChildrenPerProposal: 5,
	maxGeneratedTasksPerInvocation: 12,
	automaticDepth: 1,
	maxRevisionAttemptsPerParent: 2,
	revisionEligibleErrorCodes: ["criterion.duplicate-within-child"],
} as const;

export const FORBIN_REMEDIATION_POLICY = {
	defaultMode: "bounded",
	modes: ["bounded", "ask", "off"],
	maxPassesPerTask: 12,
	passFiveWarning: 5,
	maxUnresolvedPassesPerFinding: 4,
	ownerDecisionDomains: [
		"project-direction",
		"public-contract",
		"security",
		"permission",
		"authentication",
		"secrets",
		"destructive-operation",
		"irreversible-operation",
		"migration",
		"production-data",
		"shared-data",
		"external-effect",
		"dependency-change",
		"scope-expansion",
		"acceptance-criteria-change",
		"verification-uncertainty",
	],
} as const;

export const FORBIN_RECOVERY_POLICY = {
	dispositions: [
		"automatic-recovery",
		"pause-resume",
		"owner-deferral",
		"terminal-stop",
	],
	maxHelperAttemptsPerIdenticalInput: 2,
	canonicalOrderTieBreak: "children-declaration-order",
	helpers: [
		"gb loop validate-manifest",
		"gb loop evaluate-split-lifecycle",
		"gb loop evaluate-materialization",
		"gb loop evaluate-remediation",
		"gb loop evaluate-remediation-bundle",
		"gb loop validate-resume",
		"gb ui-check validate-result",
	],
} as const;

export const FORBIN_SHADOW_RUN_COMMANDS = [
	"gb loop runs list",
	"gb loop runs show <run-id>",
	"gb loop runs validate",
	"gb loop runs preview-cleanup <run-id>",
	"gb loop runs cleanup --input <exact-preview-json>",
	"gb loop runs shadow <run-id>",
	"gb loop runs compare --input <exact-v1-json>",
] as const;

export const FORBIN_SPLIT_ISSUE_DISPOSITIONS = [
	"controller-fixable",
	"split-reviser-fixable",
	"owner-required",
	"terminal",
] as const;

export type ForbinSplitIssueDisposition =
	(typeof FORBIN_SPLIT_ISSUE_DISPOSITIONS)[number];

export type ForbinRecoveryDisposition =
	(typeof FORBIN_RECOVERY_POLICY.dispositions)[number];

export interface ForbinRecoveryTransition {
	disposition: ForbinRecoveryDisposition;
	maxAttempts: number | null;
	downstream: "preserves" | "skips" | "barrier";
	covers: string[];
	cause: string;
}

export interface ForbinHandoffAssemblyScenario {
	phase:
		| "review"
		| "remediation"
		| "documentation-proposal-correction"
		| "materialization";
	workerResult: "handoff-assembly-no-write" | "blocked";
	failureCode: "handoff.transport-omission" | "worker.blocked";
	omittedRecord:
		| "documentation-proposal"
		| "remediation-envelope"
		| "remediation-receipt"
		| "materialization-receipt";
	canonicalRecordId: string;
	canonicalRecordDigest: string;
	workerReportedMissingRecordId: string;
	workerReportedMissingRecordDigest: string;
	canonicalRecordAvailable: boolean;
	bundleAvailable?: boolean;
	retryRecordId?: string;
	writeBoundary: "not-reached" | "reached" | "unknown";
	writesObserved: boolean;
	authorizationConsumed: boolean;
	baselineDigests: {
		task: string;
		dependencies: string;
		repository: string;
		approval: string;
		generation: string;
	};
	currentDigests: {
		task: string;
		dependencies: string;
		repository: string;
		approval: string;
		generation: string;
	};
	semanticCertain: boolean;
	ownershipCertain: boolean;
	safeScope: boolean;
	priorRetries: number;
	freshWorker: boolean;
	retryResult:
		| "review-ready"
		| "documentation-completed"
		| "materialized"
		| "blocked";
	outputReread: boolean;
}

export interface ForbinHandoffAssemblyEvaluation {
	transition: "handoff.no-write-assembly-retry" | "worker.terminal-results";
	disposition: "automatic-recovery" | "terminal-stop";
	redispatch: boolean;
	retryAttempt: "1/1" | null;
	nextStep:
		| "finalize-task"
		| "resume-remediation"
		| "resume-materialization"
		| "stop";
}

export const FORBIN_RECOVERY_TRANSITIONS: Record<
	string,
	ForbinRecoveryTransition
> = {
	"split.same-child-criterion-dedup": {
		disposition: "automatic-recovery",
		maxAttempts: FORBIN_SPLIT_POLICY.maxRevisionAttemptsPerParent,
		downstream: "preserves",
		covers: [],
		cause:
			"Duplicate criterion identifiers within one child share the per-parent revision budget.",
	},
	"split.canonical-order-correction": {
		disposition: "automatic-recovery",
		maxAttempts: FORBIN_SPLIT_POLICY.maxRevisionAttemptsPerParent,
		downstream: "preserves",
		covers: [],
		cause:
			"The validator either removed the exact immediate parent from an otherwise complete dependency-safe execution order or computed exactly one scope-preserving acyclic child order from the dependency graph and the canonical children-declaration-order tie-break; it shares the per-parent revision budget.",
	},
	"split.queue-recomputation": {
		disposition: "automatic-recovery",
		maxAttempts: null,
		downstream: "preserves",
		covers: ["materialized"],
		cause:
			"An exactly re-read materialized result deterministically recomputes the queue once per new materialized generation.",
	},
	"split.prewrite-controller-repair": {
		disposition: "automatic-recovery",
		maxAttempts: 1,
		downstream: "barrier",
		covers: [],
		cause:
			"One deterministic controller transport or snapshot defect may be repaired before the write boundary when the canonical relevant-state digest is unchanged and no writes occurred.",
	},
	"split.known-materialization-continuation": {
		disposition: "automatic-recovery",
		maxAttempts: 1,
		downstream: "barrier",
		covers: [],
		cause:
			"Exact generated-child provenance permits inspection and continuation from a fully known materialized state without creating duplicate tasks.",
	},
	"helper.transient-invocation-retry": {
		disposition: "automatic-recovery",
		maxAttempts: FORBIN_RECOVERY_POLICY.maxHelperAttemptsPerIdenticalInput,
		downstream: "preserves",
		covers: [],
		cause:
			"A pure read-only deterministic helper failed transiently or returned malformed output; one byte-identical retry with no intervening state change is permitted.",
	},
	"handoff.no-write-assembly-retry": {
		disposition: "automatic-recovery",
		maxAttempts: 1,
		downstream: "barrier",
		covers: ["handoff-assembly-no-write", "blocked"],
		cause:
			"One visible fresh-worker redispatch may repair only a typed handoff.transport-omission from handoff-assembly-no-write or generic blocked when omitted and canonical record IDs/digests match, exact records remain available, baseline/current task, dependency, repository, approval, and generation digests match, the write boundary is not reached, no writes are observed, and authorization is unconsumed. For split materialization and remediation, only the same retained opaque receipt may be resent and the canonical bundle is never reissued or reconstructed; prose-only blocked, unknown or partial writes, changed state, semantic or ownership uncertainty, unsafe scope, stale approval, missing canonical records, invalid bundle identity or bytes, and repeated assembly failure stay terminal under worker.terminal-results.",
	},
	"documentation.stale-classification-reclassification": {
		disposition: "automatic-recovery",
		maxAttempts: 1,
		downstream: "barrier",
		covers: [],
		cause:
			"Stale or contradictory classification evidence for an unchanged generation receives at most one fresh read-only reclassification.",
	},
	"remediation.disjoint-subset-repair": {
		disposition: "automatic-recovery",
		maxAttempts: FORBIN_REMEDIATION_POLICY.maxPassesPerTask,
		downstream: "barrier",
		covers: [],
		cause:
			"A mixed review-finding batch repairs only an independently owned eligible subset whose scope, paths, criteria, and verification are disjoint from every blocked finding.",
	},
	"remediation.prewrite-controller-correction": {
		disposition: "automatic-recovery",
		maxAttempts: 1,
		downstream: "barrier",
		covers: [],
		cause:
			"One mechanically derived remediation-envelope or transition-history correction may be reevaluated after exact canonical-record and unchanged-state digest checks prove the write boundary was not reached and authorization was not consumed; semantic, owner, safety, stale, missing-record, write, repeated, and exhausted cases remain terminal.",
	},
	"split.proposal-validation-and-approval": {
		disposition: "pause-resume",
		maxAttempts: null,
		downstream: "barrier",
		covers: ["split-proposed"],
		cause:
			"A pre-edit split proposal pauses its parent for validation and, when required, visible approval; no task advances.",
	},
	"review.pipeline-barrier": {
		disposition: "pause-resume",
		maxAttempts: null,
		downstream: "barrier",
		covers: ["review-ready"],
		cause:
			"A review-ready task remains In Progress as the serial barrier through review, eligible remediation, or a legitimate bypass.",
	},
	"review.approval-gates": {
		disposition: "pause-resume",
		maxAttempts: null,
		downstream: "barrier",
		covers: [],
		cause:
			"review=ask trigger evidence and repair=ask remediation envelopes pause for visible approval of the exact envelope.",
	},
	"ui.configuration-required": {
		disposition: "pause-resume",
		maxAttempts: null,
		downstream: "barrier",
		covers: ["configuration-required"],
		cause:
			"A requested direct UI check with missing or incomplete approved configuration pauses and resumes only the same task after approval.",
	},
	"approval.stale-renewal": {
		disposition: "pause-resume",
		maxAttempts: null,
		downstream: "barrier",
		covers: [],
		cause:
			"Stale approval evidence pauses for a renewed exact approval while state remains safe and the proposal can be regenerated; downstream skips are not immediately propagated.",
	},
	"documentation.required-gate": {
		disposition: "pause-resume",
		maxAttempts: null,
		downstream: "barrier",
		covers: [],
		cause:
			"The final-phase documentation-required gate pauses only the same task while one bounded Scribe handoff runs.",
	},
	"review.owner-required-findings": {
		disposition: "owner-deferral",
		maxAttempts: null,
		downstream: "skips",
		covers: [],
		cause:
			"Owner-required or ineligible findings that survive any disjoint subset repair defer to the named owner and prevent finalization until resolved.",
	},
	"documentation.deferred-obligation": {
		disposition: "owner-deferral",
		maxAttempts: null,
		downstream: "preserves",
		covers: [],
		cause:
			"Aggregate, cross-task, or milestone-level durable drift defers to a validated named parent, root, or milestone owner as a structured obligation.",
	},
	"worker.terminal-results": {
		disposition: "terminal-stop",
		maxAttempts: null,
		downstream: "skips",
		covers: [
			"partial",
			"blocked",
			"failed",
			"needs-split",
			"unsafe",
			"application-safety-stop",
			"materialization-stopped",
		],
		cause:
			"Non-done worker terminal results and retained hard stops stop the loop path and propagate existing downstream skips.",
	},
	"split.relevant-state-or-write-stop": {
		disposition: "terminal-stop",
		maxAttempts: null,
		downstream: "skips",
		covers: [],
		cause:
			"Relevant parent, lineage, prerequisite, generated-child, or downstream-barrier drift; malformed, unavailable, non-private, or digest-mismatched materialization bundles; and partial, mismatched, or conflicting writes stop without automatic retry. Unrelated active tasks are excluded from freshness.",
	},
	"prequeue.entry-boundaries": {
		disposition: "terminal-stop",
		maxAttempts: null,
		downstream: "skips",
		covers: [],
		cause:
			"Trigger recognition, ordered-chain grammar and validation, entry authorization, and root-order normalization are pre-queue boundaries that are never retried or reinterpreted.",
	},
};

export function evaluateForbinHandoffAssemblyScenario(
	scenario: ForbinHandoffAssemblyScenario,
): ForbinHandoffAssemblyEvaluation {
	const bundleEvidenceComplete =
		!["materialization", "remediation"].includes(scenario.phase) ||
		(scenario.omittedRecord ===
			(scenario.phase === "materialization"
				? "materialization-receipt"
				: "remediation-receipt") &&
			scenario.bundleAvailable === true &&
			scenario.retryRecordId === scenario.canonicalRecordId);
	const qualifiedNoWriteResult =
		scenario.workerResult === "handoff-assembly-no-write" ||
		(scenario.workerResult === "blocked" &&
			scenario.failureCode === "handoff.transport-omission");
	const stateDigestsMatch = (
		["task", "dependencies", "repository", "approval", "generation"] as const
	).every(
		(key) =>
			isSha256Digest(scenario.baselineDigests[key]) &&
			scenario.baselineDigests[key] === scenario.currentDigests[key],
	);
	const eligibleForRedispatch =
		qualifiedNoWriteResult &&
		scenario.failureCode === "handoff.transport-omission" &&
		scenario.canonicalRecordAvailable &&
		scenario.canonicalRecordId !== "" &&
		isSha256Digest(scenario.canonicalRecordDigest) &&
		scenario.workerReportedMissingRecordId === scenario.canonicalRecordId &&
		scenario.workerReportedMissingRecordDigest ===
			scenario.canonicalRecordDigest &&
		scenario.writeBoundary === "not-reached" &&
		!scenario.writesObserved &&
		!scenario.authorizationConsumed &&
		stateDigestsMatch &&
		scenario.semanticCertain &&
		scenario.ownershipCertain &&
		scenario.safeScope &&
		scenario.priorRetries === 0 &&
		scenario.freshWorker &&
		bundleEvidenceComplete;

	if (!eligibleForRedispatch) {
		return {
			transition: "worker.terminal-results",
			disposition: "terminal-stop",
			redispatch: false,
			retryAttempt: null,
			nextStep: "stop",
		};
	}

	const retryCompleted =
		scenario.phase === "materialization"
			? scenario.retryResult === "materialized"
			: scenario.phase === "remediation"
				? scenario.retryResult === "review-ready"
				: scenario.retryResult === "documentation-completed";
	if (!retryCompleted || !scenario.outputReread) {
		return {
			transition: "worker.terminal-results",
			disposition: "terminal-stop",
			redispatch: true,
			retryAttempt: "1/1",
			nextStep: "stop",
		};
	}

	return {
		transition: "handoff.no-write-assembly-retry",
		disposition: "automatic-recovery",
		redispatch: true,
		retryAttempt: "1/1",
		nextStep:
			scenario.phase === "materialization"
				? "resume-materialization"
				: scenario.phase === "remediation"
					? "resume-remediation"
					: "finalize-task",
	};
}

function isSha256Digest(value: string): boolean {
	return /^[a-f0-9]{64}$/.test(value);
}

export const FORBIN_DOCUMENTATION_IMPACT = {
	classifications: [
		"source-generated-sync",
		"durable-doc-drift",
		"durable-decision-drift",
		"managed-agents-drift",
		"no-durable-drift",
	],
} as const;

export const FORBIN_DOCUMENTATION_GENERATION = {
	inputs: ["implementation", "task", "dependencies", "documentation-baseline"],
	maxFreshClassificationsPerGeneration: 1,
	deferralOwners: ["parent", "root", "milestone"],
} as const;

export function forbinDocumentationImpactGuidance(): string {
	return "Documentation-impact classification: `source-generated-sync` covers source templates, source/generated artifacts, README, and tests; source/generated sync stays implementation-owned and never goes to Scribe. `durable-doc-drift`, `durable-decision-drift`, and `managed-agents-drift` respectively mean stale Backlog docs, a missing/obsolete durable decision, or stale compact AGENTS.md guidance requiring an exact bounded factual update named in `requestedOutputs`; one handoff may name one or more exact durable classifications and bounded outputs. `no-durable-drift` keeps the default one-line final note and milestone `/map-repo` suggestion.";
}

export function forbinDocumentationImpactCompactGuidance(): string {
	return "Docs: `source-generated-sync` stays task-owned; classification binds the latest effective generation, never controller identity/entry form; stale evidence gets one fresh read-only reclassification; exact durable drift auto-routes one bounded final-phase Scribe, no extra prompt; aggregate drift defers to named parent/root/milestone owner; `no-durable-drift` keeps the note + milestone `/map-repo`.";
}

export function forbinDocumentationGenerationGuidance(): string {
	return "Generation binding: every documentation classification and `documentation-required` proposal binds to the latest effective task generation — the current implementation state (exact changed paths and focused verification evidence), a fresh task reread, the dependency snapshot, and the documentation baseline of every named durable output. Classification never binds to a controller identity, agent name, command spelling, or entry form; entry metadata may be retained for provenance but cannot alter classification, recognize triggers, reinterpret root order, or grant authorization. Remediation or another material change to any generation input supersedes the earlier classification and proposal; report the supersession as new evidence and never mutate the superseded audit record.";
}

export function forbinDocumentationReclassificationGuidance(): string {
	return "Stale-evidence handling: at the final-phase gate, fresh rereads compare the carried classification against the current generation. A matching generation proceeds without reclassification. A stale or contradictory classification triggers at most one fresh read-only classification for the current generation instead of an immediate block; a cleanly established fresh classification proceeds, while ambiguous, owner-decision-dependent, unsafe, or still-contradictory evidence remains `blocked`. A generation already freshly classified with unchanged inputs is never classified again, so unchanged inputs cannot cause repeated classification or oscillation.";
}

export function forbinDocumentationDeferralGuidance(): string {
	return "Deferral: only aggregate, cross-task, or milestone-level durable drift may defer, and only to a named parent, root, or milestone owner through a structured obligation recording the exact outputs, durable classifications, evidence, origin task, and owner. A parent or root owner is validated by its presence in the queue or lineage, and a milestone owner through fresh milestone/task metadata rereads; an owner that fails validation leaves the obligation blocking. Sibling obligations naming the same output are deduplicated at the owner into one obligation that retains every origin's provenance. Documentation remains task-local and non-deferrable when acceptance criteria require it, a downstream task needs it, it records an established prerequisite decision, or it corrects an exact bounded `AGENTS.md` update named in `requestedOutputs` needed for correct subsequent execution. Parent or root finalization consumes, discharges, or routes every inherited deferred obligation; orphaned, ambiguous, owner-decision-dependent, broadened, unsafe, or exhausted-Scribe obligations remain blocking.";
}

export function forbinDocumentationReviewPreservationGuidance(): string {
	return "Review preservation: documentation reclassification and bounded documentation-only Scribe updates preserve a passed implementation review and never require re-review. Any product, source, generated artifact, test, acceptance-meaning, or verification change invalidates the relevant review evidence and requires fresh review before finalization.";
}

export function forbinDocumentationHandoffEnvelopeGuidance(): string {
	return "Exact final-phase documentation handoff: dispatch the unchanged `documentation-required` proposal itself after fresh task, dependency, and approval-record rereads confirm it still binds the current generation. It needs no additional user authorization or wrapper. Any proposal-field change requires a fresh worker proposal; the handoff grants documentation scope only, never decision-making or implementation authority.";
}

export function forbinDocumentationRequiredProposalGuidance(): string {
	return "Exact final-phase `documentation-required` proposal: `{version:1,taskId,generation,classifications,impact,evidence,requestedOutputs,taskDependencySnapshot}`. `generation` names the effective-generation evidence the classification binds to: implementation state, task reread, dependency snapshot, and documentation baseline. `classifications` is a non-empty unique subset of the three durable classifications, each bound to exact bounded outputs. It contains no authorization field: a hidden worker reports established documentation impact and never interviews the user, makes a project decision, or broadens scope.";
}

export function forbinNormalDocumentationHandoffGuidance(): string {
	return "Normal Forbin uses `{version:1,taskId,generation,classifications,evidence,requestedOutputs,taskDependencySnapshot}` for one bounded final-phase Scribe handoff after implementation and verification. It requires a non-empty unique subset of durable classifications and exact outputs/evidence, but no additional permission prompt. Classification binds the latest effective generation — implementation state, task reread, dependency snapshot, and documentation baseline — never a controller identity, command spelling, or entry form; superseded classifications are recorded as new evidence without mutating the prior record. Unavailable Scribe, ambiguous or broadened scope, an unresolved owner decision, or unsafe evidence leaves the task blocked and unfinished. After Scribe, re-read every changed durable output before task finalization.";
}

export function forbinManifestV1EnvelopeExample(): string {
	return `{
  "version": 1,
  "splitMode": "bounded",
  "lineage": {
    "rootTaskId": "TASK-42",
    "immediateParentTaskId": "TASK-42"
  },
  "splitDepth": 1,
  "invocationGeneratedTaskUsage": 0,
  "rationale": "Independent, criterion-complete implementation slices.",
  "parentCriteria": ["1", "2"],
  "children": [
    {
      "id": "schema",
      "outcome": "Implement the manifest schema.",
      "criteria": ["1"],
      "scopeExclusions": ["No unrelated workflow changes."],
      "verification": ["Run focused schema tests."],
      "dependsOn": [],
      "inheritedPrerequisites": ["TASK-40"]
    },
    {
      "id": "docs",
      "outcome": "Document the validated workflow.",
      "criteria": ["2"],
      "scopeExclusions": ["Do not change the schema."],
      "verification": ["Run generated-template tests."],
      "dependsOn": ["schema"],
      "inheritedPrerequisites": ["TASK-40"]
    }
  ],
  "executionOrder": ["schema", "docs"],
  "resultingQueue": ["schema", "docs", "TASK-42"]
}`;
}

export const FORBIN_LOOP_WORKER_RESULTS = {
	done: {
		controller: "continues to the next runnable task or parent reconciliation",
		downstream: "does not skip",
	},
	"review-ready": {
		controller:
			"keeps the task In Progress as the serial barrier and routes it through review, remediation when eligible, and fresh finalization",
		downstream: "does not skip while review or remediation is pending",
	},
	partial: {
		controller: "stops",
		downstream: "skips existing downstream tasks",
	},
	"application-safety-stop": {
		controller: "stops",
		downstream: "skips existing downstream tasks",
	},
	"split-proposed": {
		controller:
			"pauses the parent for validation/materialization; no task advances",
		downstream: "does not skip unless it becomes needs-split",
	},
	materialized: {
		controller:
			"recomputes the queue and resumes the generated serial graph, or intentionally stops after approved-create-and-stop",
		downstream: "does not skip",
	},
	"materialization-stopped": {
		controller: "stops; children never execute",
		downstream: "skips existing downstream tasks",
	},
	"configuration-required": {
		controller:
			"pauses and resumes only the same task after an approved envelope; never advances",
		downstream: "does not skip while paused",
	},
	"handoff-assembly-no-write": {
		controller:
			"validates unchanged canonical state and may redispatch one fresh worker through handoff.no-write-assembly-retry",
		downstream: "does not skip while the one-attempt recovery is evaluated",
	},
	blocked: {
		controller: "stops",
		downstream: "skips existing downstream tasks",
	},
	failed: {
		controller: "stops",
		downstream: "skips existing downstream tasks",
	},
	"needs-split": {
		controller: "stops when split is off or a proposal is rejected",
		downstream: "skips existing downstream tasks",
	},
	unsafe: {
		controller: "stops",
		downstream: "skips existing downstream tasks",
	},
} as const;

export function forbinSplitPolicyModes(): string {
	return FORBIN_SPLIT_POLICY.modes
		.map((mode) => `\`split=${mode}\``)
		.join(", ");
}

export function forbinSplitPolicyThresholds(): string {
	return `at most ${FORBIN_SPLIT_POLICY.maxChildrenPerProposal} children per proposal, at most ${FORBIN_SPLIT_POLICY.maxGeneratedTasksPerInvocation} dynamically generated tasks per invocation, and automatic split depth ${FORBIN_SPLIT_POLICY.automaticDepth}`;
}

export function forbinSplitPolicyCompactGuidance(): string {
	return `Splits: ${FORBIN_SPLIT_POLICY.defaultMode} (${FORBIN_SPLIT_POLICY.maxChildrenPerProposal}/proposal, ${FORBIN_SPLIT_POLICY.maxGeneratedTasksPerInvocation}/invocation, depth ${FORBIN_SPLIT_POLICY.automaticDepth}); ask gates, off disables. Dedup and canonical ordering share ${FORBIN_SPLIT_POLICY.maxRevisionAttemptsPerParent} revisions; ownership, ambiguous order, semantic, stale, unsafe, or no-progress stops. Limits are not transactional.`;
}

export function forbinWorkerResultCompactGuidance(): string {
	return "`review-ready` stays In Progress through review/remediation or bypass, final-phase `documentation-required` auto-routes bounded Scribe, then `finalize-task`; repair=bounded|ask|off and owner gates stop. Load lazy `gb-forbin-remediation`. `materialized` recomputes/resumes; `configuration-required` pauses/resumes that task; `split-proposed` pauses for validation. A cause-qualified `handoff-assembly-no-write`, or generic `blocked` carrying the same typed transport-omission code plus complete digest-bound no-write evidence, may enter the one-attempt assembly recovery; other non-done results stop/skip downstream.";
}

export function forbinWorkerResultTaxonomy(): string {
	return [
		"Worker result taxonomy:",
		"",
		"| result | worker | controller/loop | downstream |",
		"| --- | --- | --- | --- |",
		...Object.entries(FORBIN_LOOP_WORKER_RESULTS).map(
			([result, policy]) =>
				`| \`${result}\` | ends | ${policy.controller} | ${policy.downstream} |`,
		),
	].join("\n");
}

export function forbinRecoveryDispositionGuidance(): string {
	return [
		"Bounded recovery dispositions:",
		"",
		`- Every non-done controller or worker transition has exactly one documented disposition: ${FORBIN_RECOVERY_POLICY.dispositions.map((disposition) => `\`${disposition}\``).join(", ")}. Progress and final reports expose the disposition, cause, attempts, and downstream implications, and dispositions apply identically to every normalized entry (\`/loop\`, explicit loop-mode instruction, ordered chain, and correction-plus-resume).`,
		"- `automatic-recovery` is limited to side-effect-free or exactly bounded mechanically deterministic operations keyed to the material input generation; it never repeats on unchanged inputs and never conceals oscillation or no-progress defects. Its only instances are same-child criterion dedup and validator-computed canonical order correction inside the shared per-parent revision budget, queue recomputation after an exact `materialized` re-read, one pre-write controller repair after the relevant-state digest remains unchanged, one known-materialization continuation after exact child-provenance inspection, one byte-identical retry of a transient helper invocation, one visible fresh-worker `handoff.no-write-assembly-retry` after an incomplete controller transport envelope and unchanged-state rereads (the same retained opaque receipt only for materialization or remediation), one fresh read-only documentation reclassification per unchanged generation, bounded repair of a disjoint eligible subset of a mixed review-finding batch, and one mechanically derived remediation-envelope correction after unchanged-state and no-write authorization checks.",
		`- Pure read-only deterministic helpers (${FORBIN_RECOVERY_POLICY.helpers.map((helper) => `\`${helper}\``).join(", ")}) permit at most one retry of a transient invocation or malformed-output failure with byte-identical input and no intervening state change. A semantic result changes only through an explicit machine-readable \`controller-fixable\` correction with exact canonical evidence, one retry, unchanged state, no write boundary, and unconsumed authorization; other semantically invalid, repeated, stale, unsafe, owner-dependent, missing-record, or write-crossed results fail visibly.`,
		"- A split execution-order defect is mechanically corrected only when the validator can remove one exact immediate-parent entry from an otherwise complete dependency-safe child order, or computes exactly one scope-preserving acyclic child order from the dependency graph plus the canonical children-declaration-order tie-break. Every child remains listed exactly once, the valid parent fan-in in `resultingQueue` is preserved, and unknown, missing, duplicate, ambiguous, cyclic, stale, unsafe, or scope-expanding shapes remain terminal.",
		"- A mixed review-finding batch may automatically repair an independently owned eligible subset only when scope, exact changed paths, criterion or policy mappings, and focused verification are disjoint from every owner-required or ineligible finding; unresolved findings remain paused and prevent finalization, and uncertain coupling retains whole-batch blocking.",
		"- `pause-resume` covers split-proposal validation and approval, the review/remediation pipeline barrier and its approval gates, `configuration-required`, the final-phase `documentation-required` gate, and stale approval evidence while state remains safe and the proposal can be regenerated. A stale-approval pause seeks a renewed exact approval and does not immediately propagate downstream skips; declined approval, changed scope, unsafe evidence, or missing owner authority remains blocking.",
		"- `owner-deferral` covers owner-required or ineligible review findings that survive any disjoint subset repair, which defer to the named owner and prevent finalization until resolved, and structured deferred documentation obligations owned by a validated named parent, root, or milestone.",
		"- `terminal-stop` retains every hard stop unchanged: relevant parent, lineage, prerequisite, generated-child, or downstream-barrier drift; malformed, missing, symlinked, non-private, identity-mismatched, digest-mismatched, or derived-evidence-mismatched materialization bundles; concrete worktree overlap; destructive or unsafe operations; failed required verification; unsatisfied dependencies; unresolved owner decisions; ambiguous scope; required incompatible UI tooling; partial, conflicting, or mismatched Backlog writes; exhausted bounded budgets; and unavailable required ownership. Unrelated active tasks are not relevant-state freshness inputs.",
		"- Trigger recognition, ordered-chain grammar and validation, entry authorization, and root-order normalization are pre-queue boundaries, never recoverable transitions: loop mode never retries natural-language interpretation, repairs a malformed chain, reorders explicit roots, or converts ambiguity into execution authority.",
	].join("\n");
}

export function forbinRecoveryCompactGuidance(): string {
	return "Recovery: non-done transitions report automatic, pause, owner deferral, or stop; helpers retry once unchanged.";
}
