---
description: Commit the intended current changes and push the current branch.
subagent: false
---

Announce the handoff, then call the `subagent` tool once with agent `commit-pusher` and `background: false` for this explicitly authorized current-user `/commit-push` request. Pass the authorization and scope hint unchanged. Only the child runs Git; wait and report its result without retries or fallback agents. If the active agent's restrictions or tool permissions prohibit delegation, report the blocker and stop.

Scope hint: $ARGUMENTS
