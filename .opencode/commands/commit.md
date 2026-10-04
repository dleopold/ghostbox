---
description: Commit the intended current changes without pushing.
subagent: false
---

## Parent only

Announce the handoff, then call the `subagent` tool once with agent `committer` and `background: false`. Use only the Child task below as its prompt, preserving authorization and scope; you may append relevant repository context, but never these parent instructions or the full command. Only the child runs Git; wait and report its result without retries or fallback agents. Stop if active-agent restrictions or tool permissions prohibit delegation.

## Child task

Authorization: explicit current-user `/commit` invocation.
Create one bounded commit for the intended current changes. Execute directly; never delegate. Do not push.

Scope hint: $ARGUMENTS
