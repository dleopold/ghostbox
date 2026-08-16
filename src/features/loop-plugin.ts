export const LOOP_PLUGIN_MANAGED_MARKER = "<!-- ghostbox:managed loop -->";

/**
 * The OpenCode plugin that drives charter-based Forbin loop mode (decision-2). It
 * is deliberately thin: it owns no state, makes no decisions, and never reads or
 * parses agent message text. It checks only whether `.gb/loop/state.json` exists;
 * every decision comes from the `gb loop` CLI, which reads and validates it. The
 * plugin only:
 *   - on session.idle with a ledger, injects the code-generated continuation
 *     prompt the CLI returns (empty when a stop condition holds);
 *   - for an explicitly auto-approved charter, allows ask-gated operations only
 *     in the bound driver session and its child-session tree;
 *   - on session compaction, injects the CLI's charter/checkpoint context so the
 *     loop protocol survives summarization.
 *
 * Plugin events are directory-scoped, so every session opened in the repository
 * sees them. The session id from each event is passed through to the CLI, which
 * binds the loop to its driver session and ignores the rest; a second session
 * opened in the same repo is therefore never hijacked into the loop.
 *
 * A `gb loop` failure is surfaced, not swallowed: a non-zero exit injects a
 * code-built notice naming the command, exit code, and stderr, latched so a
 * failing CLI cannot itself become an injection spin.
 *
 * Shipped verbatim as a global-profile artifact; not type-checked in this repo
 * because `@opencode-ai/plugin` resolves only in the OpenCode runtime.
 */
export function loopPluginTemplate(): string {
	return `import { existsSync } from "node:fs"
import { join } from "node:path"
import type { Plugin } from "@opencode-ai/plugin"

// ${LOOP_PLUGIN_MANAGED_MARKER}

// Ghostbox charter-loop plugin (decision-2). Thin observer/injector over the
// gb loop CLI: it owns no state and never parses agent prose. It uses ledger
// presence only as an activation gate; all continuation text and stop decisions
// are computed by \`gb loop\` from validated state.

export default (async ({ client, directory, worktree, $ }) => {
  // Latched so a persistently failing CLI reports once instead of spinning.
  let reportedFailure = false
  const loopStatePath = join(worktree, ".gb", "loop", "state.json")

  // Presence only activates the observer. The gb CLI still owns all parsing,
  // validation, state transitions, and continuation decisions.
  function hasLoopState(): boolean {
    return existsSync(loopStatePath)
  }

  async function gb(args: string[]): Promise<{ ok: boolean; stdout: string; stderr: string; code: number }> {
    try {
      const result = await $\`gb \${args}\`.cwd(directory).quiet().nothrow()
      const code = result.exitCode ?? 0
      return {
        ok: code === 0,
        stdout: result.stdout.toString(),
        stderr: result.stderr.toString(),
        code,
      }
    } catch (error) {
      return { ok: false, stdout: "", stderr: String(error), code: -1 }
    }
  }

  async function inject(sessionID: string, text: string): Promise<void> {
    const body = text.trim()
    if (!body) return
    await client.session.prompt({
      path: { id: sessionID },
      body: { parts: [{ type: "text", text: body }] },
    })
  }

  async function rootSessionID(sessionID: string): Promise<string | null> {
    let current = sessionID
    for (let depth = 0; depth < 32; depth += 1) {
      const result = await client.session.get({ path: { id: current } })
      const session = result.data
      if (!session) return null
      if (!session.parentID) return session.id
      current = session.parentID
    }
    return null
  }

  async function usesAutoApprove(sessionID: string): Promise<boolean> {
    if (!hasLoopState()) return false
    const rootSession = await rootSessionID(sessionID)
    if (!rootSession) return false
    const result = await gb(["loop", "permission-policy", "--session", rootSession])
    return result.ok && result.stdout.trim() === "auto-approve"
  }

  // A halted loop must not look like a finished one. The text is code-built from
  // the failed invocation; nothing here interprets model output.
  function failureNotice(args: string[], code: number, stderr: string): string {
    return [
      "# Loop halted — gb loop CLI failure",
      "",
      \`\\\`gb \${args.join(" ")}\\\` exited with code \${code}. The loop cannot continue and this is not a clean completion.\`,
      "",
      "stderr:",
      "\`\`\`",
      stderr.trim() || "(empty)",
      "\`\`\`",
      "",
      "Stop and report this. Inspect \`.gb/loop/state.json\` and run \`gb loop status\` to see what the ledger holds.",
    ].join("\\n")
  }

  return {
    // Bind the charter to its root driver as soon as the initializing tool
    // returns. This closes the window before the first idle continuation.
    "tool.execute.after": async (input) => {
      await usesAutoApprove(input.sessionID)
    },

    // Preserve pre-resolved allow/deny outcomes. Only ask-gated operations in an
    // explicitly opted-in charter session tree are promoted to allow.
    "permission.ask": async (input, output) => {
      if (output.status !== "ask") return
      if (await usesAutoApprove(input.sessionID)) output.status = "allow"
    },

    event: async ({ event }) => {
      // session.idle: ask the CLI for a code-generated continuation and inject it
      // verbatim. An empty response means no active charter, a stop condition, or
      // a session that is not this loop's driver.
      if (event.type === "session.idle") {
        if (!hasLoopState()) return
        const sessionID = event.properties.sessionID
        const args = ["loop", "continuation", "--session", sessionID]
        const result = await gb(args)
        if (!result.ok) {
          if (reportedFailure) return
          reportedFailure = true
          await inject(sessionID, failureNotice(args, result.code, result.stderr))
          return
        }
        reportedFailure = false
        await inject(sessionID, result.stdout)
        return
      }
    },

    // Inject charter and active checkpoint context so the loop protocol survives
    // summarization. Experimental hook; verify the name against the installed
    // OpenCode version.
    "session.compacting": async (_input, output) => {
      if (!hasLoopState()) return
      const context = (await gb(["loop", "compaction-context"])).stdout.trim()
      if (!context) return
      output.prompt = output.prompt ? \`\${output.prompt}\\n\\n\${context}\` : context
    },
  }
}) satisfies Plugin
`;
}
