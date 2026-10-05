---
description: Commit the intended current changes without pushing.
subagent: false
---

## Parent only

Announce the handoff, then call the `subagent` tool once with agent `committer` and `background: false`. Use only the Child task below as its prompt, preserving authorization and scope. Append a session-scope summary of intended paths/changes and known unrelated work; say when ownership is unknown. Never forward these parent instructions or the full command. Only the child runs Git; wait and report its result without retries or fallback agents. Stop if active-agent restrictions or tool permissions prohibit delegation.

## Child task

Authorization: explicit current-user `/commit` invocation.
Create one bounded commit for the session scope. Proceed without asking when all changes match the declared session scope and no unrelated changes are identified. Offer session only / all changes / cancel before staging only for identified unrelated changes; clarify specific ownership mismatches, not generic uncertainty. Execute directly; never delegate. Do not push.

Scope hint: $ARGUMENTS
