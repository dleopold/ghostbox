---
description: Run a dependency-aware Forbin loop over explicitly requested Backlog tasks with fresh per-task workers.
agent: forbin
subtask: false
ghostbox:
  managed: forbin
---

Route this explicit request through production-v2. Load the managed `gb-forbin-loop` skill, prepare its exact version-1 envelope, and invoke one foreground `gb loop execute` process. Prompt Forbin must not dispatch loop workers, apply transitions, or fall back to the retired prompt controller. Require explicit credential-free server and current parent-session identities; pause if either is unavailable.

Request: $ARGUMENTS
