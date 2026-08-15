export const BACKLOG_DURABLE_SEARCH_GUIDANCE =
	'Search durable context with `backlog search "<topic>" --plain`, `backlog search "<topic>" --type document --plain`, and `backlog search "<topic>" --type decision --plain`.';

export const BACKLOG_DOC_LIST_OR_READ_GUIDANCE =
	"List or read docs with `backlog doc list --plain` and `backlog doc view <doc-id> --plain`.";

export const BACKLOG_DIRECT_COMMAND_GUIDANCE =
	"Run Backlog commands directly with `backlog ...`; do not prefix them with environment assignments such as `TERM=dumb`, wrappers, or chained shell commands.";

export const BACKLOG_DRAFT_PLAN_AMENDMENT_GUIDANCE =
	"Ghostbox amendment to the upstream task-creation guide: a task shaped by substantial planning research should carry an advisory Draft Plan in its Implementation Plan field — verified findings, relevant files and seams, discovered constraints, and ruled-out approaches with reasons. Record findings, not speculation; unresearched future work still gets no plan at creation. Binding content stays in the description, acceptance criteria, and referenced decisions; the executor verifies Draft Plan assumptions against current code at activation, adopts what survives, and records deviations in notes.";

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
