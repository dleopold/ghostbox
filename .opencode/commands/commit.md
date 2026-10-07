---
description: Commit all current repository changes unless instructed otherwise. Never push.
agent: committer
subagent: true
---

The user invoked `/commit`. This authorizes creating one commit containing all current repository changes, including staged, unstaged, deleted, and nonignored untracked files, unless the instructions below explicitly narrow scope. Do not ask for authorization or session ownership confirmation. Execute Git directly; never delegate or push.

User instructions (optional scope restriction or commit message): $ARGUMENTS
