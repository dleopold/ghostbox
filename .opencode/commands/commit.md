---
description: Commit the intended current changes without pushing.
agent: committer
subagent: true
---

Authorization: explicit current-user `/commit` invocation.

Create one bounded commit for the intended current changes. If the request below is empty, treat one cohesive current worktree change as the intended scope; do not stop merely because it spans many files or deletions. Do not push.

Scope hint: $ARGUMENTS
