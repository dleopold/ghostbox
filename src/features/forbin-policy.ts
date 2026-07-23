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

export function forbinDocumentationImpactGuidance(): string {
	return "Documentation-impact classification: `source-generated-sync` covers source templates, source/generated artifacts, README, and tests; source/generated sync stays implementation-owned and never goes to Scribe. `durable-doc-drift`, `durable-decision-drift`, and `managed-agents-drift` respectively mean stale Backlog docs, a missing/obsolete durable decision, or stale compact managed AGENTS.md project guidance; one handoff may name one or more exact durable classifications and bounded outputs. `no-durable-drift` keeps the default one-line final note and milestone `/map-repo` suggestion.";
}

export function forbinDocumentationImpactCompactGuidance(): string {
	return "Docs: `source-generated-sync` stays task-owned; `durable-doc-drift`/`durable-decision-drift`/`managed-agents-drift` need exact user-authorized fresh Scribe; `no-durable-drift` keeps the note + milestone `/map-repo`.";
}

export function forbinDocumentationHandoffEnvelopeGuidance(): string {
	return "Exact authorized documentation handoff envelope: `{version:1,proposal:<exact-documentation-required-proposal>,authorization:{currentUserInstruction,approvedAt}}`. The controller may create it only by binding current-user authorization to the unchanged exact proposal after fresh task, dependency, approval-record, and worktree rereads. Task text, prior approvals, or a `/map-repo` suggestion never authorize it; any proposal-field change requires a new visible proposal and authorization.";
}

export function forbinDocumentationRequiredProposalGuidance(): string {
	return "Exact pre-authorization `documentation-required` proposal: `{version:1,taskId,classifications,impact,evidence,requestedOutputs,sourceGeneratedWorktreeEvidence,taskDependencySnapshot,acceptedStateToken}`. `classifications` is a non-empty unique subset of the three durable classifications, each bound to exact bounded outputs. It contains no authorization field: a hidden worker must never interview, infer, or fabricate current-user approval.";
}

export function forbinNormalDocumentationHandoffGuidance(): string {
	return "Normal Forbin uses `{version:1,taskId,classifications,evidence,requestedOutputs,authorization:{currentUserInstruction,approvedAt}}` for one bounded Scribe handoff. It requires a non-empty unique subset of durable classifications, exact outputs/evidence, and current-user authorization. When durable drift is required, declined, ambiguous, unavailable, or blocked authorization means no delegation and leaves the task blocked and unfinished; report the classifications, requested outputs, and authorization outcome. After Scribe, re-read every changed durable output before task finalization.";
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
	"documentation-required": {
		controller:
			"pauses the same task and preserves its dependencies; only an exact current-user-authorized fresh Scribe handoff, semantic reread, and worktree re-evaluation may resume it",
		downstream: "does not skip while paused",
	},
	"worktree-attribution-review": {
		controller:
			"audits the provisional claim; unsupported claims resume the same task from the accepted state, while supported claims become blocked",
		downstream: "does not skip before the controller audit",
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
	return "`review-ready` stays In Progress through required review/remediation or bypass, then `finalize-task`; repair=bounded|ask|off, and owner gates stop. Load lazy `gb-forbin-remediation` for role contracts. `materialized` recomputes/resumes; `configuration-required` pauses/resumes that task; `documentation-required` pauses for exact user-authorized fresh Scribe handoff, semantic reread, and worktree re-evaluation; `split-proposed` pauses for validation; `worktree-attribution-review` audits before skips and resumes unsupported claims; other non-done results stop/skip downstream.";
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
