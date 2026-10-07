---
description: Commit all current repository changes unless instructed otherwise, then push all pending current-branch commits.
agent: commit-pusher
subagent: true
---

The user invoked `/commit-push`. This authorizes creating one commit containing all current repository changes, including staged, unstaged, deleted, and nonignored untracked files, unless the instructions below explicitly narrow scope. Then push all pending commits on the current branch, including existing local commits; push even when no new commit is needed. Use the configured upstream or establish tracking to the configured/default remote when needed. Do not ask for authorization or session ownership confirmation. Execute Git directly; never delegate.

User instructions (optional scope restriction or commit message): $ARGUMENTS
