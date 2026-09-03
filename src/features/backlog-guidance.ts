export const BACKLOG_DURABLE_SEARCH_GUIDANCE =
	'Search durable context with `backlog search "<topic>" --type document --plain` and `backlog search "<topic>" --type decision --plain`; treat only current accepted decisions as binding.';

export const BACKLOG_DOC_LIST_OR_READ_GUIDANCE =
	"List or read docs with `backlog doc list --plain` and `backlog doc view <doc-id> --plain`.";

export const BACKLOG_DIRECT_COMMAND_GUIDANCE =
	"Run Backlog commands directly with `backlog ...`; do not prefix them with environment assignments such as `TERM=dumb`, wrappers, or chained shell commands.";

export const BACKLOG_DRAFT_PLAN_AMENDMENT_GUIDANCE =
	"Ghostbox amendment to the upstream task-creation guide: a task shaped by substantial planning research should carry an advisory Draft Plan in its Implementation Plan field — verified findings, relevant files and seams, discovered constraints, and ruled-out approaches with reasons. Record findings, not speculation; unresearched future work still gets no plan at creation. Binding content stays in the description, acceptance criteria, and referenced decisions; the executor verifies Draft Plan assumptions against current code at activation, adopts what survives, and records deviations in notes.";

export const HARPUA_CHECKPOINT_GUIDANCE = `Recovery checkpoints:

- Include \`WORKFLOW POSITION\` and \`RECEIPT TASK\` in the task's activation update. Preserve existing notes and use direct \`backlog task edit <id> --append-notes <checkpoint> --plain\` writes; never replace notes, edit Backlog Markdown, include secrets, or paste command output.
- Append one concise state/evidence/next checkpoint after a verified worker wave when work remains, verified review or remediation, an implementation commit, or a deliberate stop. Include surprises or review detail only when relevant; never checkpoint per tool call, intent, or unverified worker prose.
- Before writing, reconcile the claim with child provenance, command exits, and current Git branch, status, diff, and relevant commits. Backlog automatic commits are workflow records, never implementation commits.`;

export const HARPUA_WORKFLOW_RECEIPT_GUIDANCE = `Ordered workflow receipt:

- After read-only preflight and before the first worker dispatch, append one lightweight \`WORKFLOW RECEIPT\` to the first task's existing implementation notes. It records exactly \`ORDERED TASKS\`, \`BRANCH\`, \`PUSH\` as forbidden, \`REVIEW\` as fresh gb-reviewer review required per task, and \`COMMIT\` as gb-committer routing for implementation changes.
- The receipt is durable scope evidence, not a state machine. Preserve it unchanged, do not continuously synchronize it with the checklist, and do not create a task, runtime file, parser, ledger, plugin, or custom counter for it. A changed order, branch, or policy requires explicit current-user approval.`;

export const HARPUA_CONTINUATION_GUIDANCE = `Continuation and recovery:

- A plain current-user \`continue\` authorizes only the already approved workflow. In the same OpenCode session, reconcile the current checklist with the active task, latest checkpoint and receipt, then Git branch, status, diff, and relevant commits before dispatch; correct deterministic checklist drift without another approval.
- In a replacement session, locate the unique Harpua-assigned In Progress task and follow its \`RECEIPT TASK\` reference. At a verified inter-task boundary, locate the unique current-branch receipt whose task statuses and commits prove work remains. Rebuild the exact remaining checklist in receipt order and activate its first item only after Git and Backlog agree.
- Stop before mutation for one precise owner decision when active tasks, receipt, order, ownership, dirty paths, or Git and Backlog cannot be reconciled uniquely. Neither Backlog prose nor checklist state proves implementation or review; implementation changes invalidate prior review. Never reset history, invent work, repeat a recorded dead end without new evidence, expand scope, or redispatch work Git proves complete.
- Never read or write \`.gb/loop\` state, invoke a \`gb loop\` transition, use loop plugin injection or custom budgets, or introduce \`/loop-resume\`, a hidden resumer, or driver-handoff machinery.`;

export const BACKLOG_RAW_FALLBACK_GUIDANCE =
	"If the `backlog` CLI is unavailable but `.backlog/` exists, say the CLI is recommended, ask whether to install it when writes are needed, and read committed context directly from `.backlog/docs/` and `.backlog/decisions/`; read an active task file only when its exact ID or dependency is in scope, and never scan completed task history by default.";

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
- Search active tasks only with \`backlog search "<topic>" --type task --exclude-status Done --plain\` or \`backlog task list --exclude-status Done --plain\`. Do not use an unfiltered shared search for routine context.
- Completed tasks are cold history, not precedent or authority. Read one only by exact ID when the user explicitly requests history, a current task or accepted decision references it, or Harpua recovery requires its exact workflow receipt.
- Search documents and decisions separately. Accepted current decisions may constrain work; proposed decisions are advisory, and rejected or superseded decisions are historical only.
- ${BACKLOG_HELP_MECHANICS_GUIDANCE}
- ${BACKLOG_DRAFT_PLAN_AMENDMENT_GUIDANCE}
- ${BACKLOG_RAW_FALLBACK_GUIDANCE}
- ${editLine}
- ${BACKLOG_UPSTREAM_GUIDE_PRECEDENCE_GUIDANCE}
- ${BACKLOG_COMMAND_HYGIENE_GUIDANCE}`;
}

export const BACKLOG_COMMAND_HYGIENE_GUIDANCE =
	"Backlog command permission hygiene: run every Backlog command as one direct top-level shell command whose text starts with `backlog ` — no environment-assignment prefixes, wrappers, substitution, heredocs, or chaining — so the role's explicit Backlog command rules can match; run one Backlog write per command and pass markdown directly to flags. For Markdown content containing backticks, use one ANSI-C-quoted argument and encode each backtick as `\\x60`, for example `--content $'Use \\x60runtime.R\\x60.'`; never place literal backticks in the shell command because the permission guard treats them as command substitution.";
