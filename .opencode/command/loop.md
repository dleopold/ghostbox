---
description: Run a dependency-aware Forbin loop over explicitly requested Backlog tasks with fresh per-task workers.
agent: forbin
subtask: false
ghostbox:
  managed: forbin
---

Route this explicit request through production-v2. Load the managed `gb-forbin-loop` skill, call the managed `gb_loop_runtime` tool, prepare the exact version-1 envelope from its trusted runtime identity, and invoke one foreground `gb loop execute` process. Prompt Forbin must not ask the user to transcribe the server URL or session ID, dispatch loop workers, apply transitions, infer runtime identity, or fall back to the retired prompt controller. Pause if the tool or `GB_OPENCODE_SERVER_URL` is unavailable or invalid.

Request: $ARGUMENTS
