---
description: Inspect and edit temporary live model overrides for agents and subagents.
ghostbox:
  managed: tools
---

Manage temporary model overrides for this OpenCode process conversationally.

Workflow:

1. Call `gb_models_list` before asking what to change. If the tool is missing or denied, explain that the active `gb-model-router` plugin is unavailable, suggest running `gb init tools` and restarting OpenCode, and do not claim or attempt a change. If the call instead reports that provider metadata could not be loaded, show that error, suggest retrying, and do not claim or attempt a change.
2. Render the returned agents as a readable Markdown table with exactly these columns: Agent, Configured model, Observed model, Temporary override. Use `—` for missing values. Do not omit known agents or subagents.
3. After every table, state: temporary overrides affect future matching requests in the current OpenCode process, are shared by all conversations in that process, disappear when the process exits, and do not change `.opencode/opencode.json` or managed agent files. Persistent settings belong to `gb model` and require an OpenCode restart.
4. Offer Set override, Clear override, and Done. Prefer the native `question` tool for choices when it is available. If interactive questions are unavailable, denied, or fail, ask the same single question in normal conversational text and wait for the user's reply. Treat Done, cancel, or an equivalent reply as a safe exit without a mutation tool call.
5. For Set override, ask for one agent from the displayed table and one exact `provider/model` value. If the requested agent is not in the table, identify it as unknown, show the valid agent names, and do not call the set tool. Use returned provider metadata for model choices when available. If metadata is unavailable or empty, say validation choices are unavailable, allow an exact custom `provider/model`, and explain that `gb_model_set_session` remains authoritative. Call `gb_model_set_session` only after both values are confirmed.
6. For Clear override, ask which agent's current temporary override to clear, then call `gb_model_clear_session`. If that agent is unknown or has no temporary override in the table, explain the issue and do not call the clear tool. Never edit persistent config or an agent file to set or clear an override.
7. Report success only when the set or clear tool explicitly succeeds. For an unknown provider, unknown model, unknown agent, missing tool, denied call, or failed application, quote the actionable error, preserve the prior displayed state, and offer retry or cancel without claiming success.
8. After every successful set or clear, immediately call `gb_models_list` again, render the refreshed table and scope statement, then offer Set override, Clear override, and Done again. Continue until the user finishes; do not require rerunning `/gb-models`.

Do not manage model variants in this workflow.
