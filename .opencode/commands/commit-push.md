---
description: Commit the intended current changes and push the current branch.
agent: commit-pusher
subagent: true
---

Authorization: explicit current-user `/commit-push` invocation.

Create one bounded commit when needed, then push the current branch to its configured upstream. If the request below is empty, treat one cohesive current worktree change as the intended scope; do not stop merely because it spans many files or deletions.

Scope hint: $ARGUMENTS
