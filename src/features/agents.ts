import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { InitTarget } from "../commands/init.js";
import {
	removeManagedBlock,
	upsertManagedBlock,
} from "../lib/managed-block.js";
import {
	BACKLOG_DIRECT_COMMAND_GUIDANCE,
	BACKLOG_DOC_LIST_OR_READ_GUIDANCE,
	BACKLOG_DURABLE_SEARCH_GUIDANCE,
	BACKLOG_RAW_FALLBACK_GUIDANCE,
} from "./backlog-guidance.js";
import {
	forbinDocumentationImpactCompactGuidance,
	forbinSplitPolicyCompactGuidance,
	forbinWorkerResultCompactGuidance,
} from "./forbin-policy.js";

const BACKLOG_GUIDANCE = `When project or task context is relevant, use Backlog as read-only context before editing:

- Run \`backlog instructions overview\` when the request mentions tasks, plans, repo docs, decisions, architecture, workflows, or prior project context.
- ${BACKLOG_DURABLE_SEARCH_GUIDANCE}
- ${BACKLOG_DOC_LIST_OR_READ_GUIDANCE}
- Read explicit tasks with \`backlog task view <task-id> --plain\`.
- ${BACKLOG_DIRECT_COMMAND_GUIDANCE}
- ${BACKLOG_RAW_FALLBACK_GUIDANCE}
- Never modify \`.backlog/**/*.md\` directly; Backlog writes must go through the CLI.
- Ghostbox leaves Backlog.md \`autoCommit\` unchanged by default; visible \`.backlog\` diffs are expected in normal agent workflows until the normal commit step.
- Do not create or edit Backlog tasks, docs, or decisions in normal plan/build flow unless the user explicitly asks or an exact bounded Forbin final-phase Scribe handoff applies; use icculus for task planning and Scribe for repo docs/decisions.
- Treat Scribe dry-run output, including \`/map-repo dry run\`, as advisory only; do not convert it into Backlog tasks, docs, or implementation unless the user explicitly approves that next step.
- If Backlog docs conflict with code, treat code as current, mention the stale doc risk, and suggest Scribe if durable docs should be updated.`;
const FORBIN_GUIDANCE = `Use icculus to plan; forbin runs one existing task unless /forbin-loop. Same-conversation correction-plus-resume needs a Done correction, exact roots/options, a baseline token, and one fresh controller; no generic entry, retry, or replay claim. /forbin-loop uses fresh-worker dependency-aware serial queues with downstream skips; review=auto|ask|off|always. Worktree preserves initial/unrelated drift, rereads Backlog, and fails closed on control-plane/prior-task drift. ${forbinSplitPolicyCompactGuidance()} It validates manifests; a worker creates/re-reads children; a fresh parent reconciles criteria. Direct UI checks are opt-in only when the user/task requires browser/UI validation; normal Forbin interviews, the loop controller interviews and a fresh worker persists approval; passed checks need evidence and cleanup. ${forbinDocumentationImpactCompactGuidance()} ${forbinWorkerResultCompactGuidance()} /curate-tests opens the existing gb-tester in approval-gated mode. Commit commands relay result only; then stop.`;
const SCRIBE_GUIDANCE =
	"Use Scribe directly or through /map-repo for high-density, non-derivable repo knowledge, project charter reviews, the compact managed AGENTS.md project block, and the lazily created canonical Project UI Style Guide. /map-repo is the single context-refresh command. Prefer pruning or consolidation over accumulation; omit facts easily recovered from code. Keep AGENTS.md operational; put durable repo knowledge in Backlog docs and decisions through the Backlog CLI.";

export async function ensureAgentGuidance(
	cwd: string,
	targets: InitTarget[],
): Promise<void> {
	const path = join(cwd, "AGENTS.md");
	let content = "";
	try {
		content = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			throw error;
		}
	}

	let next = content;
	if (targets.includes("backlog")) {
		next = removeDefaultBacklogGuidelines(next);
	}
	if (targets.includes("codegraph")) {
		next = removeManagedBlock(next, "codegraph");
	}
	if (
		targets.includes("backlog") &&
		(hasManagedBlock(next, "backlog") || !hasBacklogGuidance(next))
	) {
		next = upsertManagedBlock(next, "backlog", BACKLOG_GUIDANCE);
	}
	if (
		targets.includes("forbin") &&
		(hasManagedBlock(next, "forbin") || !hasForbinGuidance(next))
	) {
		next = upsertManagedBlock(next, "forbin", FORBIN_GUIDANCE);
	}
	if (
		targets.includes("scribe") &&
		(hasManagedBlock(next, "scribe") ||
			hasManagedBlock(next, "steward") ||
			!hasScribeGuidance(next))
	) {
		next = removeManagedBlock(next, "steward");
		next = upsertManagedBlock(next, "scribe", SCRIBE_GUIDANCE);
	}

	if (next !== content) {
		await writeFile(path, next, "utf8");
	}
}

export function hasBacklogGuidance(content: string): boolean {
	return (
		/ghostbox:start backlog/.test(content) ||
		(/backlog search "<topic>" --plain/.test(content) &&
			/backlog doc list --plain/.test(content))
	);
}

export function hasForbinGuidance(content: string): boolean {
	return (
		/\bforbin\b/i.test(content) &&
		/gb-ui-(?:check|debug)|UI debugging/i.test(content) &&
		/split=bounded/.test(content)
	);
}

export function hasScribeGuidance(content: string): boolean {
	return (
		/\bScribe\b/i.test(content) && /Backlog docs and decisions/i.test(content)
	);
}

function hasManagedBlock(content: string, name: string): boolean {
	return new RegExp(`<!-- ghostbox:start ${name} -->`).test(content);
}

export function removeDefaultBacklogGuidelines(content: string): string {
	return content.replace(
		/\n?<!-- BACKLOG\.MD GUIDELINES START -->[\s\S]*?<!-- BACKLOG\.MD GUIDELINES END -->\n?/,
		content.startsWith("<!-- BACKLOG.MD GUIDELINES START -->") ? "" : "\n",
	);
}
