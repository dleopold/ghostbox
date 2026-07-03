---
description: Explicitly run a dependency-aware Forbin loop over multiple Backlog tasks with fresh per-task workers.
agent: gb-forbin-loop
subtask: true
---
<!-- ghostbox:managed forbin -->

Run an explicit dependency-aware Forbin loop over this Backlog task queue.

Use fresh per-task workers, execute serially by default, propagate skips to downstream dependent tasks, and stop or pause on dirty worktree uncertainty, failed verification, ambiguity, dependency conflicts, or split-required tasks.

Request: $ARGUMENTS
