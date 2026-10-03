---
description: Use Astra to coordinate Sol and Luna coding workers in the shared workspace.
agent: orchestrator
model: openai/gpt-6-astra#high
subagent: false
---

Coordinate the requested coding work through the installed builders, review their actual changes, and send corrections back to their sessions as needed. Use the shared workspace and the orchestrator's ownership and verification rules. Do not commit or push.

If the request is empty, use the agreed coding task from this conversation; ask for the intended outcome if no task is established.

Requested work: $ARGUMENTS
