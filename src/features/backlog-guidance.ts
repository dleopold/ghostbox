export const BACKLOG_DURABLE_SEARCH_GUIDANCE =
	'Search durable context with `backlog search "<topic>" --plain`, `backlog search "<topic>" --type document --plain`, and `backlog search "<topic>" --type decision --plain`.';

export const BACKLOG_DOC_LIST_OR_READ_GUIDANCE =
	"List or read docs with `backlog doc list --plain` and `backlog doc view <doc-id> --plain`.";

export const BACKLOG_DIRECT_COMMAND_GUIDANCE =
	"Run Backlog commands directly with `backlog ...`; do not prefix them with environment assignments such as `TERM=dumb`, wrappers, or chained shell commands.";

export const BACKLOG_DRAFT_PLAN_AMENDMENT_GUIDANCE =
	"Ghostbox amendment to the upstream task-creation guide: a task shaped by substantial planning research should carry an advisory Draft Plan in its Implementation Plan field — verified findings, relevant files and seams, discovered constraints, and ruled-out approaches with reasons. Record findings, not speculation; unresearched future work still gets no plan at creation. Binding content stays in the description, acceptance criteria, and referenced decisions; the executor verifies Draft Plan assumptions against current code at activation, adopts what survives, and records deviations in notes.";

export const HARPUA_CHECKPOINT_GUIDANCE = `Backlog checkpoint contract:

- At task activation, assign Harpua and mark the task In Progress when needed, verify every existing plan against current code, replace any stale plan, promote a surviving Draft Plan to an executable Implementation Plan, and record \`WORKFLOW POSITION\` as its index and total plus \`RECEIPT TASK\` as the first ordered task before worker dispatch.
- Preserve all existing implementation notes. Use one direct \`backlog task edit <id> --append-notes <checkpoint> --plain\` write for each bounded checkpoint; never replace notes, write Backlog Markdown directly, include secrets, or paste oversized command output.
- Append exactly one concise checkpoint after every meaningful boundary: a worker slice and its named checks are independently verified, a review verdict is verified, remediation is verified, an implementation commit or finalization boundary is verified, or Harpua deliberately stops. Never checkpoint per tool call, speculative intent, or unverified worker prose.
- Every checkpoint has exactly these headings in this order: \`STATE\`, \`EVIDENCE\`, \`SURPRISES OR DEAD ENDS\`, \`REVIEW\`, and \`NEXT\`. Before the write, cross-check every claim against child provenance, command exit status, and the current Git branch, status, and diff; inspect relevant commits when a claim depends on committed state.
- Accept a Backlog automatic commit created by the direct write as a durable workflow checkpoint. Identify it as a Backlog automatic commit in later evidence and never confuse it with the per-task implementation commit produced by gb-committer.`;

export const HARPUA_WORKFLOW_RECEIPT_GUIDANCE = `Ordered workflow receipt:

- Before the first worker dispatch for multi-task work, append one lightweight \`WORKFLOW RECEIPT\` to the first task's existing implementation notes. It records exactly \`ORDERED TASKS\`, \`BRANCH\`, \`PUSH\` as forbidden, \`REVIEW\` as fresh gb-reviewer review required per task, and \`COMMIT\` as gb-committer routing per finalized task.
- The receipt is durable scope evidence, not a state machine. Preserve it unchanged, do not continuously synchronize it with the checklist, and do not create a task, runtime file, parser, ledger, plugin, or custom counter for it. A changed order, branch, or policy requires explicit current-user approval.`;

export const HARPUA_CONTINUATION_GUIDANCE = `Continuation and recovery:

- Treat a plain current-user \`continue\` as authorization to resume the already approved workflow. In the same OpenCode session, reconcile the persisted checklist with the active Backlog task, latest checkpoint and receipt, then the current Git branch, status, diff, and relevant commits before any new dispatch. No extra approval, slash command, terminal resume command, or driver handoff is required.
- In a replacement session with no checklist, first find the one Harpua-assigned In Progress task without mutation. Read its executable plan, complete implementation notes, latest checkpoint, and \`RECEIPT TASK\` reference. If no task is In Progress at a verified inter-task boundary, search durable Backlog context for exactly one receipt on the current branch whose ordered task statuses and commits prove work remains. Read the workflow receipt from its first task, inspect its branch and Git status, diff, and relevant commits; then rebuild one checklist item per exact receipt task in receipt order, activate the first remaining task, and set exactly that checklist item in progress before dispatch.
- Backlog status or prose and checklist state are never implementation or review proof. Do not reset history, invent completed work, repeat a recorded dead end without new evidence, expand scope, or redispatch work that Git and a verified checkpoint prove complete.
- Stop before mutation and ask one precise owner question when multiple Harpua tasks are active, the receipt or order is missing or contradictory, ownership conflicts, dirty paths overlap unrelated work, or Backlog and Git cannot be reconciled unambiguously. When Git and Backlog make the answer deterministic, correct checklist divergence before dispatch; treat review as stale and require fresh review whenever implementation changed after the recorded review.
- Never read or write \`.gb/loop\` state, invoke a \`gb loop\` transition, use loop plugin injection or custom budgets, or introduce \`/loop-resume\`, a hidden resumer, or driver-handoff machinery.`;

export const BACKLOG_RAW_FALLBACK_GUIDANCE =
	"If the `backlog` CLI is unavailable but `.backlog/` exists, say the CLI is recommended, ask whether to install it when writes are needed, and read committed context directly from `.backlog/docs/` and `.backlog/decisions/`; read `.backlog/tasks/` only when task history is relevant.";

export const BACKLOG_HELP_MECHANICS_GUIDANCE =
	"Use `backlog <command> --help` for version-accurate command mechanics before any unfamiliar Backlog operation, and discover statuses and flags from that output rather than hardcoding them.";

export const BACKLOG_UPSTREAM_GUIDE_PRECEDENCE_GUIDANCE =
	"The upstream `backlog instructions` guides are optional reference only; this role-scoped Ghostbox guidance supersedes them wherever they differ.";

export function backlogContextGuidance({
	when,
	editLine,
}: {
	when: string;
	editLine: string;
}): string {
	return `Backlog context lookup:

- ${when}
- ${BACKLOG_HELP_MECHANICS_GUIDANCE}
- ${BACKLOG_DRAFT_PLAN_AMENDMENT_GUIDANCE}
- ${BACKLOG_RAW_FALLBACK_GUIDANCE}
- ${editLine}
- ${BACKLOG_UPSTREAM_GUIDE_PRECEDENCE_GUIDANCE}
- ${BACKLOG_COMMAND_HYGIENE_GUIDANCE}`;
}

export const BACKLOG_COMMAND_HYGIENE_GUIDANCE =
	"Backlog command permission hygiene: run every Backlog command as one direct top-level shell command whose text starts with `backlog ` — no environment-assignment prefixes, wrappers, substitution, heredocs, or chaining — so the role's explicit Backlog command rules can match; run one Backlog write per command and pass markdown directly to flags. For Markdown content containing backticks, use one ANSI-C-quoted argument and encode each backtick as `\\x60`, for example `--content $'Use \\x60runtime.R\\x60.'`; never place literal backticks in the shell command because the permission guard treats them as command substitution.";
