---
description: Explicitly run a dependency-aware Forbin loop over multiple Backlog tasks with fresh per-task workers.
agent: gb-forbin-loop
subtask: false
ghostbox:
  managed: forbin
---

Run an explicit dependency-aware Forbin loop over this Backlog task queue.

This command is the only intended user entry point for the hidden `gb-forbin-loop` controller. Preserve `agent: gb-forbin-loop` and `subtask: false`: the controller should stay out of direct agent selection while `/forbin-loop` keeps queue-level progress visible in the parent/current session.

Run the loop controller visibly in the parent session. Use fresh per-task workers, execute serially, propagate skips to downstream dependent tasks, and stop or pause on dirty worktree uncertainty, failed verification, ambiguity, dependency conflicts, or non-compliant split state.

Split policy: omission defaults to `split=bounded`; explicit values are `split=bounded`, `split=ask`, `split=off`. Reject unknown or conflicting values before queue execution; there is no `split=unbounded` mode. At startup report bounded as the default and the automation thresholds: at most 5 children per proposal, at most 12 dynamically generated tasks per invocation, and automatic split depth 1, with no separate split-event limit.

Bounded compliant splits may be created and run automatically. Ask mode requires proposal-specific approval every time; off mode is disabled/ineligible, leaves `needs-split` terminal, and performs no split writes. Over-bound or deeper proposals pause with the exact manifest, criterion mapping, dependencies/order, resulting queue, overage, and current usage so the owner can authorize `approved-and-run`, authorize `approved-create-and-stop`, reject, or request revision. Limits are behavioral automation/approval thresholds, not transactional guarantees.

Report concise progress milestones while the loop runs: queue loaded, dependency graph evaluated, task start, worker return status, skip propagation, validation/finalization summary, and final report. Do not stream worker scratch context into the parent session.

Invoke per-task work through the managed `gb-task-runner` task/subagent mechanism. Do not shell out to `opencode run --agent gb-task-runner`; if the intended worker mechanism is unavailable, pause or explicitly report a degraded fresh one-task fallback before continuing.

Review policy: default to `review=auto`; accept `review=ask`, `review=off`, or `review=always` when the request includes one. In `review=auto`, invoke `gb-reviewer` only for objective hard triggers or two or more soft triggers; do not auto-review low-risk typos, small docs-only updates, narrow test-only additions, or simple fully verified internal changes.

Request: $ARGUMENTS
