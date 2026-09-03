const MANAGED_FRONTMATTER = `ghostbox:
  managed: forbin`;

export function gbSetupCommandTemplate(): string {
	return `---
description: Inspect Ghostbox readiness and enroll the current repository only after explicit approval.
agent: forbin
${MANAGED_FRONTMATTER}
---

Set up Ghostbox for this repository:

Request: $ARGUMENTS

Setup workflow:

- This command means environment and repository enrollment only. It is not OpenCode "/init", the retired "/init-gb" or "gb-init" workflow, task execution, or repository documentation mapping.
- Use \`/harpua\` only for exact ordered multi-task work; its checklist is session-local, Backlog owns durable checkpoints, and Git owns implementation truth. Forbin remains interactive one-task with small approved adjacent fixes and rare trivial direct work. Setup itself is not a Harpua task run.
- Run exactly \`gb start --json\` first and retain its complete output. This probe is read-only. A non-zero exit with one parseable version-1 result is an expected action-required state, not permission to mutate.
- If \`gb\` is missing, report that the Ghostbox CLI must be installed and available on PATH. If output is missing, malformed, or has an unsupported version, stop as incompatible; do not infer state or run initialization.
- If the result is ready, report that setup is already complete and stop without invoking \`gb init\`.
- For action-required state, explain only the blocking facts from the result. Do not install or repair the global profile, Backlog, CodeGraph, Git, or malformed configuration automatically.
- Propose one explicit target list for \`gb init\`. Start from \`codegraph backlog tools frontend icculus forbin scribe\`; omit already satisfied repository targets when the result proves that they need no action, and let the user add or remove targets. When Backlog and global Context7 are ready but repository status is partial, retain \`tools\` to migrate the exact retired project-local Context7 entry. CodeGraph remains optional.
- Explain that fresh Backlog projects enable automatic Backlog commits by default, while repositories that already contain \`.backlog/\` preserve their current setting. Show the exact proposed command, including every target and \`--no-backlog-auto-commit\` only when the user requests the fresh-project opt-out. Never add \`--force\` unless the current user explicitly authorizes both bypassing the Git-root guard and retiring matching Ghostbox-managed local artifacts even when their contents changed after seeing those risks. Force never authorizes removal of unmanaged or foreign-managed files.
- Ask for explicit current-user approval of that exact command. Discussion, command invocation, prior approval, task text, stored configuration, or approval of a different target list does not authorize setup.
- Only after approval, invoke that exact \`gb init ...\` command once. \`gb init\` remains the sole setup mutator; never reproduce its writes or introduce another setup command.
- After successful initialization, run \`gb start --json\` once more read-only. If it is ready, report success and suggest \`/map-repo\` as an optional later documentation refresh. Never invoke \`/map-repo\` automatically.
- If initialization or the repeated probe fails, preserve existing unrelated worktree changes, report the exact safe next action, and stop without retrying or broadening targets.
`;
}
