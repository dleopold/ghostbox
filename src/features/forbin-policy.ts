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
	return "Documentation-impact classification: `source-generated-sync` covers source templates, source/generated artifacts, README, and tests; source/generated sync stays implementation-owned and never goes to Scribe. `durable-doc-drift`, `durable-decision-drift`, and `managed-agents-drift` respectively mean stale Backlog docs, a missing/obsolete durable decision, or stale compact managed AGENTS.md project guidance; one handoff may name one or more exact durable classifications and bounded outputs. `no-durable-drift` keeps the default one-line final note and milestone `/map-repo` suggestion.";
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
	return "Deferral: only aggregate, cross-task, or milestone-level durable drift may defer, and only to a named parent, root, or milestone owner through a structured obligation recording the exact outputs, durable classifications, evidence, origin task, and owner. A parent or root owner is validated by its presence in the queue or lineage, and a milestone owner through fresh milestone/task metadata rereads; an owner that fails validation leaves the obligation blocking. Sibling obligations naming the same output are deduplicated at the owner into one obligation that retains every origin's provenance. Documentation remains task-local and non-deferrable when acceptance criteria require it, a downstream task needs it, it records an established prerequisite decision, or it corrects managed AGENTS.md guidance needed for correct subsequent execution. Parent or root finalization consumes, discharges, or routes every inherited deferred obligation; orphaned, ambiguous, owner-decision-dependent, broadened, unsafe, or exhausted-Scribe obligations remain blocking.";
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
	return `Splits: ${FORBIN_SPLIT_POLICY.defaultMode} (${FORBIN_SPLIT_POLICY.maxChildrenPerProposal}/proposal, ${FORBIN_SPLIT_POLICY.maxGeneratedTasksPerInvocation}/invocation, depth ${FORBIN_SPLIT_POLICY.automaticDepth}); ask gates, off disables. Within-child criterion dedup gets ${FORBIN_SPLIT_POLICY.maxRevisionAttemptsPerParent} revisions; cross-child ownership, ordering, semantic, stale, unsafe, or no-progress stops. Limits are not transactional.`;
}

export function forbinWorkerResultCompactGuidance(): string {
	return "`review-ready` stays In Progress through review/remediation or bypass, final-phase `documentation-required` auto-routes bounded Scribe, then `finalize-task`; repair=bounded|ask|off and owner gates stop. Load lazy `gb-forbin-remediation`. `materialized` recomputes/resumes; `configuration-required` pauses/resumes that task; `split-proposed` pauses for validation; other non-done results stop/skip downstream.";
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
