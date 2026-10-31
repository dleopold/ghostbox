# Offer an opt-in model-tiered coding orchestrator

- **Status:** accepted
- **Date:** 2026-10-02
- **Amends:** [the native-kit decision](0001-native-opencode-kit.md), specifically its exclusion of custom primary agents and coding workers.

## Context

Selective read-only delegation leaves implementation in Plan and Build's native workflow. An optional coordinating agent can instead reserve a stronger model for task decomposition, review, and acceptance while using faster, lower-cost model tiers for bounded coding work. Whether this improves total cost, latency, or correctness depends on routing quality and handoff overhead and must be evaluated in use.

## Decision

Keep Plan and Build as the normal workflow. Add an explicitly selected primary `orchestrator`, a default `builder`, and a `builder-fast` for clear, low-uncertainty tasks. Each role has its own configured model; `/orchestrate` selects the coordinating agent and model in the current session. Use native child sessions, background execution, and follow-up by session ID.

The Orchestrator delegates file changes and verification commands, inspects actual diffs, reconciles evidence, and returns corrections to the owning worker. It can use existing read-only specialists when independent investigation or judgment helps. Builders are instructed not to spawn children and must return scope changes or unclear requirements to the parent. Git publication remains a separate explicit user action.

Use a shared workspace for the initial experiment. Start with one coding worker and permit at most two concurrent coding workers with independent file ownership, interfaces, and verification side effects. Dependent work is sequential. Review requires the relevant writer to have finished; final acceptance and integrated checks require all coding workers to have finished. Ownership is a prompt-level coordination rule, not filesystem isolation. Acceptance applies to changes already in the working tree, not a gated merge.

Install the optional agents and command through the existing manual copy/symlink workflow, and extend the single global Ghostbox guidance block to authorize this role's coding delegation. No custom scheduler, worktree manager, task files, or execution runtime is introduced.

Orchestrator and both builders use OpenCode's vanilla Build permission baseline and shared permission settings, with no agent-specific permission rules or blanket allow override. Build-specific overrides are not inherited by custom agents. Keep coordinator/worker responsibilities, file ownership, delegation limits, and explicit publication requirements in prompts rather than command allowlists. Read-only and Git publication specialists retain their existing permission boundaries.

## Consequences

The kit gains an optional primary agent and two editable worker profiles with distinct model routing. Users must preserve existing work, coordinate shared outputs, and inspect the combined result. Role separation is instruction-based, not permission-enforced isolation; these profiles are not process sandboxes. Use shared permission rules or policies when restrictions need enforcement. Configured permission and policy denials must never be bypassed through other tools or worker escalation.

Routine Git inspection and read-only shell commands are not tied to exact command spellings. Orchestrator leaves workspace writes and verification to builders by instruction. Builders may capture inspection output within assigned paths or approved scratch space. If configured permissions block an operation, report the exact action and impact; independent permitted checks may continue, but blocked required work prevents acceptance.

GitHub release work follows the same coordinator/worker division: Orchestrator can check authentication and inspect releases, while builders can download assets and execute explicitly requested release mutations through `gh release`. A delegated user release request is sufficient authorization. Scope includes the repository, tag/target, assets, and desired state; only one worker owns a release at a time. Release scope does not authorize Git commits or pushes, which remain the publication specialists' responsibility. Read-only specialists retain their existing restrictions.

GitHub issue writes follow the same division: delegate explicit user requests to a builder with repository, issue scope, and operation. Builders accept delegated authorization and follow `github-issues`, with one writer per issue; implementation alone does not authorize issue updates or closure.

The initial model policy uses Astra for orchestration, Sol for general implementation, and Luna for easy work. Model preferences remain explicit and configurable. Command-based entry selects the coordinating model because switching primary agents alone does not change an existing session's model.

Evaluate representative tasks against Build, including aggregate model use, elapsed time, correction loops, and correctness. Routing work through more agents is not itself evidence of improvement.

## Rejected alternatives

- Make orchestration the default: premature before observing its coordination cost and benefits.
- Give every worker the coordinating model: removes the main model-tiering rationale.
- Maintain coordinator and builder command allowlists: routine inspection becomes brittle without providing process isolation. Keep role guidance in prompts and enforced restrictions in shared permissions or policies.
- Add isolated worktrees immediately: deferred in favor of the accepted shared-workspace experiment.
- Reintroduce a custom orchestration runtime or task tracker: native sessions already provide the required execution primitives.
