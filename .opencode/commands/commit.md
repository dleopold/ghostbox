---
description: Commit the intended current changes without pushing.
subagent: false
---

Announce that you are handing off to `committer`, then call the `subagent` tool once with agent `committer`, description `Commit intended changes`, and `background: false`. Pass the task below as the child's complete prompt, preserving the authorization and scope hint. Keep the current parent agent and model.

Do not run Git yourself, retry publication, or use another agent as a fallback. If the active agent's restrictions or tool permissions prohibit delegation, report the blocker and stop. Wait for the child and summarize its result or failure.

Child task:

Authorization: explicit current-user `/commit` invocation.

Create one bounded commit for the intended current changes. If the request below is empty, treat one cohesive current worktree change as the intended scope; do not stop merely because it spans many files or deletions. Do not push.

Scope hint: $ARGUMENTS
