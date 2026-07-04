export const BACKLOG_SEARCH_GUIDANCE =
	'Use `backlog search "<topic>" --plain`, `backlog search "<topic>" --type document --plain`, and `backlog search "<topic>" --type decision --plain`.';

export const BACKLOG_DURABLE_SEARCH_GUIDANCE =
	'Search durable context with `backlog search "<topic>" --plain`, `backlog search "<topic>" --type document --plain`, and `backlog search "<topic>" --type decision --plain`.';

export const BACKLOG_DOC_READ_GUIDANCE =
	"Use `backlog doc list --plain` and `backlog doc view <doc-id> --plain` for durable repo docs.";

export const BACKLOG_DOC_LIST_OR_READ_GUIDANCE =
	"List or read docs with `backlog doc list --plain` and `backlog doc view <doc-id> --plain`.";

export const BACKLOG_DIRECT_COMMAND_GUIDANCE =
	"Run Backlog commands directly with `backlog ...`; do not prefix them with environment assignments such as `TERM=dumb`, wrappers, or chained shell commands.";

export const BACKLOG_RAW_FALLBACK_GUIDANCE =
	"If the `backlog` CLI is unavailable but `.backlog/` exists, say the CLI is recommended, ask whether to install it when writes are needed, and read committed context directly from `.backlog/docs/` and `.backlog/decisions/`; read `.backlog/tasks/` only when task history is relevant.";

export function backlogContextGuidance({
	when,
	taskLine,
	editLine,
}: {
	when: string;
	taskLine: string;
	editLine: string;
}): string {
	return `Backlog context lookup:

- ${when}
- ${BACKLOG_SEARCH_GUIDANCE}
- ${BACKLOG_DOC_READ_GUIDANCE}
- ${taskLine}
- ${BACKLOG_DIRECT_COMMAND_GUIDANCE}
- ${BACKLOG_RAW_FALLBACK_GUIDANCE}
- ${editLine}`;
}

export function backlogCommandGuidance(markdownExample: string): string {
	return `Backlog command permission hygiene:

- Run every Backlog command as one direct top-level shell command whose text starts with \`backlog \` so the \`backlog *\` allow rule can match.
- Do not prefix Backlog reads or writes with environment assignments such as \`TERM=dumb\`, \`NO_COLOR=1\`, or \`CI=1\`; wrappers such as \`env\`, \`bash -c\`, \`sh -c\`, \`cat\`, \`printf\`, \`node\`, or \`python\`; command substitution; heredocs; or chained shell commands.
- Use the listed \`--plain\` forms for read commands; run \`backlog <command> --help\` before unfamiliar Backlog operations.
- Pass markdown directly to Backlog flags, for example \`${markdownExample}\`.
- Run one Backlog write per shell command.
- If content cannot be safely quoted as a direct argument, stop and ask before using a fallback.`;
}
