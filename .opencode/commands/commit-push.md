---
description: Commit the intended current changes and push the current branch.
subagent: false
---

## Parent only

Announce the handoff, then call the `subagent` tool once with agent `commit-pusher` and `background: false`. Use only the Child task below as its prompt, preserving authorization and scope. Append a session-scope summary of intended paths/changes and known unrelated work; say when ownership is unknown. Never forward these parent instructions or the full command. Only the child runs Git; wait and report its result without retries or fallback agents. Stop if active-agent restrictions or tool permissions prohibit delegation.

## Child task

Authorization: explicit current-user `/commit-push` invocation.
Create one bounded commit when needed for the session scope, then push the current branch to its configured upstream. Proceed without asking when all changes match the declared session scope and no unrelated changes are identified. Offer session only / all changes / cancel before staging or pushing only for identified unrelated changes; clarify specific ownership mismatches, not generic uncertainty. Execute directly; never delegate.

Scope hint: $ARGUMENTS
