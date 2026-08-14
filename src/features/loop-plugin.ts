export const LOOP_PLUGIN_MANAGED_MARKER = "<!-- ghostbox:managed loop -->";

/**
 * The OpenCode plugin that drives charter-based Forbin loop mode (decision-2). It
 * is deliberately thin: it owns no state, makes no decisions, and never reads or
 * parses agent message text. Every decision comes from the `gb loop` CLI, which
 * reads and validates `.gb/loop/state.json`. The plugin only:
 *   - on session.idle, injects the code-generated continuation prompt the CLI
 *     returns (empty when there is no active charter or a stop condition holds);
 *   - on a permission ask-gate firing, records a park/stop signal via the CLI,
 *     never auto-approving;
 *   - on session compaction, injects the CLI's charter/checkpoint context so the
 *     loop protocol survives summarization.
 *
 * Shipped verbatim as a global-profile artifact; not type-checked in this repo
 * because `@opencode-ai/plugin` resolves only in the OpenCode runtime.
 */
export function loopPluginTemplate(): string {
	return `import type { Plugin } from "@opencode-ai/plugin"

// ${LOOP_PLUGIN_MANAGED_MARKER}

// Ghostbox charter-loop plugin (decision-2). Thin observer/injector over the
// gb loop CLI: it owns no state and never parses agent prose. All continuation
// text and stop decisions are computed by \`gb loop\` from validated
// .gb/loop/state.json; this plugin only shells out and injects the result.

export default (async ({ client, directory, $ }) => {
  async function gb(args: string[]): Promise<string> {
    try {
      const result = await $\`gb \${args}\`.cwd(directory).quiet().nothrow()
      return result.exitCode === 0 ? result.stdout.toString() : ""
    } catch {
      return ""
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

  return {
    event: async ({ event }) => {
      // session.idle: ask the CLI for a code-generated continuation and inject it
      // verbatim. An empty response means no active charter or a stop condition.
      if (event.type === "session.idle") {
        await inject(event.properties.sessionID, await gb(["loop", "continuation"]))
        return
      }
      // A permission ask-gate firing during a charter is a park/stop signal and is
      // never auto-approved. gb loop park no-ops (non-zero exit) when no task is
      // active, so this is safe outside a loop.
      if (event.type === "permission.updated" || event.type === "permission.asked") {
        await gb(["loop", "park", "--reason", "permission ask-gate fired during loop"])
      }
    },

    // Inject charter and active checkpoint context so the loop protocol survives
    // summarization. Experimental hook; verify the name against the installed
    // OpenCode version.
    "session.compacting": async (_input, output) => {
      const context = (await gb(["loop", "compaction-context"])).trim()
      if (!context) return
      output.prompt = output.prompt ? \`\${output.prompt}\\n\\n\${context}\` : context
    },
  }
}) satisfies Plugin
`;
}
