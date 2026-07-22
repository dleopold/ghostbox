export const FORBIN_SPLIT_POLICY = {
	defaultMode: "bounded",
	modes: ["bounded", "ask", "off"],
	maxChildrenPerProposal: 5,
	maxGeneratedTasksPerInvocation: 12,
	automaticDepth: 1,
} as const;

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
	return `Splits default to split=${FORBIN_SPLIT_POLICY.defaultMode} (${FORBIN_SPLIT_POLICY.maxChildrenPerProposal} children/proposal, ${FORBIN_SPLIT_POLICY.maxGeneratedTasksPerInvocation} generated/invocation, depth ${FORBIN_SPLIT_POLICY.automaticDepth}); ask gates proposals; off disables splitting (needs-split, no writes). Limits are behavioral automation/approval thresholds, not transactional guarantees.`;
}

export function forbinWorkerResultCompactGuidance(): string {
	return "`materialized` recomputes/resumes; `configuration-required` pauses/resumes that task; `split-proposed` pauses for validation; `worktree-attribution-review` audits before skips and resumes unsupported claims; other non-done results stop/skip downstream.";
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
