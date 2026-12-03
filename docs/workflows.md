# Using Ghostbox

Use Plan and Build for ordinary work. With the [optional global guidance](setup.md#optional-global-guidance), they can select a read-only specialist when a task benefits from fresh context or independent judgment. You can also ask directly:

```text
Use the research subagent to confirm the current upstream API.
Use Icculus to challenge the assumptions in this migration plan.
@diagnose investigate this intermittent failure before proposing a fix.
@blast-radius assess what this API change could break downstream.
@benchmark assess whether these measurements support the claimed speedup.
```

Skills load [on demand or by `@skill-id`](https://opencode.ai/docs/skills#loading). The `/` menu lists commands; Ghostbox defines `/commit`, `/commit-push`, and `/orchestrate`.

When asking Icculus for implementation review, supply the requirements, diff, and available verification evidence. For a saved Terraform plan, supply its path and initialized working directory. Icculus can render the supplied plan for inspection; if prerequisites are missing it asks for a rendered artifact. It does not run tests, builds, or benchmarks.

## Git publication

`/commit` creates a local commit. `/commit-push` commits when needed and pushes all pending commits on the **current branch**, including older local commits or a clean working tree with unpushed commits. Both default to **all current changes**, including staged and unstaged tracked changes, deletions, and nonignored untracked files from any session. Staging from the repository root records current working-tree contents.

A message alone does not narrow the scope. To commit only certain files, name them explicitly, for example `/commit only docs/ — clarify setup`. A scoped commit preserves unrelated staged work; mixed hunks that cannot be separated by path require clarification.

The commands route directly to their Git specialists in background child sessions; the parent retains its agent and model. Invoking either command supplies authorization. In the full-screen TUI, use the running-subagent indicator or press **Down** in the prompt footer to open the picker, then **Enter** to view activity.

`/commit-push` uses the configured upstream and disables automatic tag following. If no upstream exists, it uses the configured push remote, sole remote, or `origin`, and establishes tracking. An ambiguous destination requires clarification. A missing remote, detached HEAD, failed hook, or rejected push is reported as the actual blocker.

The agents allow narrowly scoped Git and file-inspection commands, deny arbitrary shell execution and nested delegation, and are instructed to preserve history and respect hooks. Command-string allowlists are not an argument-level sandbox. See the [publication checks](verification.md#focused-behavioral-checks) for the scenarios that exercise these boundaries.

## Optional coding orchestration

```text
/orchestrate implement the agreed timeout change and verify the regression
```

This selects Orchestrator and the model configured in its agent file in the current session. Orchestrator sends clear, bounded work to the fast builder and uncertain work to the standard builder. It reviews the diff, sends substantive corrections to the owning worker, and checks the evidence before accepting the result. Icculus is available for a second opinion on a concrete concern.

Workers share one checkout. Up to two can work concurrently when their file ownership and side effects are independent; coupled changes run sequentially. File ownership is prompt guidance. Orchestrator and both builders use the same base tool permissions as Build and honor shared policies. Rules scoped under `agents.build` apply only to native Build.

Keep small briefs in the worker prompt. For work that needs a shared brief, the coordinator can use `/tmp/opencode/ghostbox/<parent-session-id>/handoff.md` and pass its absolute path to each worker. The brief gives requirements, file ownership, and verification expectations. It is disposable; durable decisions belong in the project docs.

The [orchestration decision](decisions/0005-opt-in-coding-orchestrator.md) explains review, correction, and ownership rules. Treat orchestration as optional: compare correctness, total model use, and elapsed time with ordinary Build before drawing conclusions about its value.

## Ideas, issues, and releases

Use `@interrogate` to work through a rough idea one consequential question at a time. Use `@github-issues` when you want to draft or save something for later, or split a substantial proposal into independently verifiable outcomes. Start a fresh session with `@start-issue 123` to recover issue context and compare it with the current code. These workflows don't require every idea to follow the same sequence.

Remote issue and release operations require authenticated GitHub access. Check CLI access with `gh auth status`; put repository selection after the subcommand, for example `gh release view v1.2.3 --repo OWNER/REPO`. To create a release, use `--verify-tag` for an existing tag, or an explicit `--target` if the request calls for creating a new tag.

Orchestrator may inspect issues and releases and delegate explicitly authorized writes to a builder, one writer per issue or release. A coding request alone does not authorize updating or closing an issue, publishing a release, committing, or pushing.

## Copyable output

Use `@copyable` when you want a prompt, message, or snippet to paste elsewhere. The agent returns the deliverable as a single fenced code block with commentary kept outside it. The skill can also load automatically when a request asks for paste-ready text.

## Documentation and project verification

Use `@maintain-docs` when durable project knowledge changes. Keep entry points in `README.md` and `AGENTS.md`, with deeper rationale in `docs/`. Keep task state, run output, and review logs out of durable documentation.

Use `@create-verification-skill` to capture a project's real startup, readiness, test data, user journeys, and cleanup. It proposes a recipe in Plan; in Build it can prove a bounded journey using isolated resources. Use `@maintain-verification-skill` for a later audit or to check a named journey. The skills report blocked or untested paths and distinguish a stale recipe from a product defect.

The generated `.agents/skills/verify-<project>/SKILL.md` is a discoverable entry point linked to the project's canonical verification docs. [OpenCode](https://opencode.ai/docs/skills#discovery), [Codex](https://developers.openai.com/codex/skills/), and [Cursor](https://cursor.com/docs/context/skills) discover that path. Other harnesses may need a compatibility path pointing to the same skill. The [decision record](decisions/0006-portable-project-verification.md) explains the design and upstream attribution.
