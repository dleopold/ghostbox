---
description: Run a dependency-aware Forbin loop over explicitly requested Backlog tasks with fresh per-task workers.
agent: forbin
subtask: false
ghostbox:
  managed: forbin
---

Enter Forbin loop mode for this request. Load the managed `gb-forbin-loop` skill before any queue work; never dispatch or impersonate a separate loop controller.

Request: $ARGUMENTS
