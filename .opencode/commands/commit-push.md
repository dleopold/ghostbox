---
description: Commit the intended current changes and push the current branch.
subagent: false
---

Announce that you are handing off to `commit-pusher`, then call the `subagent` tool once with agent `commit-pusher`, description `Commit and push changes`, and `background: false`. Pass the task below as the child's complete prompt, preserving the authorization and scope hint. Keep the current parent agent and model.

Do not run Git yourself, retry publication, or use another agent as a fallback. If the active agent's restrictions or tool permissions prohibit delegation, report the blocker and stop. Wait for the child and summarize its result or failure.

Child task:

Authorization: explicit current-user `/commit-push` invocation.

Create one bounded commit when needed, then push the current branch to its configured upstream. If the request below is empty, treat one cohesive current worktree change as the intended scope; do not stop merely because it spans many files or deletions.

Scope hint: $ARGUMENTS
