# Ghostbox

Ghostbox is a small, personal [OpenCode](https://opencode.ai/) configuration kit. It keeps OpenCode's built-in **Plan** and **Build** agents as the normal workflow and adds only a few optional specialists and reusable skills.

There is no Ghostbox CLI, task system, installer, or custom execution runtime. Optional orchestration uses OpenCode's native agents and child sessions.

## Contents

| Path | Purpose |
| --- | --- |
| `.opencode/agents/research.md` | Current, source-backed external research |
| `.opencode/agents/icculus.md` | Read-only challenge for difficult plans, implementations, and critical assumptions |
| `.opencode/agents/orchestrator.md` | Optional Astra coordinator for model-tiered coding work |
| `.opencode/agents/builder*.md` | Sol and Luna coding workers with bounded shared-workspace ownership |
| `.opencode/commands/orchestrate.md` | Explicit `/orchestrate` entry point selecting the coordinator and model |
| `.opencode/agents/committer.md` | Commit all current changes by default, without pushing |
| `.opencode/agents/commit-pusher.md` | Commit all current changes by default and push pending current-branch commits |
| `.opencode/commands/commit*.md` | Familiar `/commit` and `/commit-push` entry points |
| `.opencode/skills/interrogate/SKILL.md` | Collaborative, opinionated idea and spec development |
| `.opencode/skills/github-issues/SKILL.md` | Capture and maintain ideas and specs in GitHub issues |
| `.opencode/skills/start-issue/SKILL.md` | Recover issue context for planning or implementation |
| `.opencode/skills/diagnose/SKILL.md` | Evidence-led investigation of unclear bugs and regressions |
| `.opencode/skills/blast-radius/SKILL.md` | Cross-boundary change-impact assessment and safety assumptions |
| `.opencode/skills/benchmark/SKILL.md` | Reliable performance measurement and assessment of benchmark evidence |
| `.opencode/skills/maintain-docs/SKILL.md` | Curate durable repository documentation |
| `.opencode/skills/create-verification-skill/SKILL.md` | Create and prove a portable project-specific verification skill |
| `.opencode/skills/maintain-verification-skill/SKILL.md` | Audit verification recipes against source and live behavior |
| `.opencode/skills/migrate-backlog/SKILL.md` | Explicit, resumable migration of a legacy Backlog project |
| `.opencode/skills/gb-ui/SKILL.md` | Framework-neutral UI design and browser-use guidance |
| `opencode.example.jsonc` | Optional global configuration for Explore and Context7 |

The default model policy uses GPT-6.1 Sol for Plan, Build, research, architectural challenge, review, and the standard builder. Explore, the fast builder, and the Git agents use GPT-6 Luna for inexpensive focused work. The optional Orchestrator uses GPT-6 Astra for coordination and acceptance while delegating implementation to the builders. Plan and Build remain the ordinary workflow; evaluate orchestration's total cost and correctness before preferring it. Adjust model IDs and variants to match your providers and preferences.

| Role | Default |
| --- | --- |
| Root fallback | `openai/gpt-6.1-sol` |
| Plan | `openai/gpt-6.1-sol#high` |
| Build | `openai/gpt-6.1-sol#medium` |
| Orchestrator (opt-in) | `openai/gpt-6-astra#high` |
| Builder | `openai/gpt-6.1-sol#medium` |
| Builder-fast | `openai/gpt-6-luna#medium` |
| Research | `openai/gpt-6.1-sol#high` |
| Icculus | `openai/gpt-6.1-sol#xhigh` |
| Explore | `openai/gpt-6-luna#medium` |
| Committer and commit-pusher | `openai/gpt-6-luna#low` |

## Install

OpenCode discovers agents, commands, and skills from `~/.config/opencode/agents/`, `~/.config/opencode/commands/`, and `~/.config/opencode/skills/`. Copy or symlink the files you want from this repository into those directories. Review any same-name files before replacing them; Ghostbox intentionally has no installer or ownership manifest.

For verification setup, copy or symlink the complete `create-verification-skill/` and `maintain-verification-skill/` directories from `.opencode/skills/` into `~/.config/opencode/skills/`. Keep their supporting references and MIT attribution. These setup skills stay in the OpenCode install; the project-specific skills they generate use the target repository's portable `.agents/skills/` location.

For the optional coding workflow, install `orchestrator.md`, `builder.md`, and `builder-fast.md` from `.opencode/agents/`, plus `.opencode/commands/orchestrate.md`. Install the read-only specialists you want the Orchestrator to use as well.

Merge the desired fields from `opencode.example.jsonc` into `~/.config/opencode/opencode.jsonc`. Do not replace unrelated configuration.

During installation, merge this Ghostbox guidance block into `~/.config/opencode/AGENTS.md`, preserving unrelated guidance. It enables selective autonomous read-only delegation, authorizes the optional Orchestrator's coding delegation, and adds testing guidance and the documentation-completion rule; install the `maintain-docs` skill to support that rule.

```markdown
<!-- GHOSTBOX_START -->
## Delegation

Plan and Build may autonomously delegate bounded read-only work to
`research`, `explore`, and `icculus` when available.

- Delegate when independent investigation, fresh judgment, or parallel
  progress materially helps the task; delegation is not mandatory.
- Use research for substantial external questions, explore for broad
  codebase investigations, and icculus for difficult planning or review,
  critical assumptions, or repeated failed approaches.
- Handle quick lookups and focused code questions directly.
- Supply the question, relevant context, scope, constraints, and expected
  evidence. Children start with fresh context.
- Write subagent prompts with normal word spacing and readable sentences or
  bullets. Reduce length by removing redundancy, never by concatenating words.
  Keep scope, authorization, and prohibitions explicit.
- Use background execution only when independent parent work can continue.
  Wait for completion before relying on the result; do not poll.
- The parent reconciles findings and owns the final answer and verification.
- This Plan/Build authorization covers read-only delegation only, not delegated editing,
  commits, pushes, or other mutations. Publication requires explicit user intent;
  `/commit`, `/commit-push`, and delegated user publication requests provide it.
- Read-only children must not change files, remote state, or session settings,
  or launch further subagents.

## Orchestration

When explicitly selected, `orchestrator` may delegate coding and verification
to the installed `builder` and `builder-fast` agents and use the available
read-only specialists above. Follow its shared-workspace ownership, model
routing, review, and follow-up rules. It owns temporary handoff briefs and
may make obvious, localized review corrections after the relevant writers
and selected reviews finish; substantive implementation and behavioral
checks stay delegated. Builders must not launch subagents or
perform Git commits or pushes. They may execute explicitly requested GitHub
issue or release operations delegated by the caller. This exception does not authorize autonomous coding
delegation by Plan, Build, or read-only specialists.

## Testing

Use judgment about when tests add value; do not add them automatically
for every change or bug fix. For small, direct fixes, prefer existing
checks and focused verification of actual behavior.

Add regression tests when they protect a meaningful behavioral contract
or nontrivial failure mode. Do not add tests that merely assert a specific
code fragment, configuration string, or implementation detail unless
that detail is itself a required contract.

Prefer the simplest suitable test at the lowest practical level. Avoid
elaborate fixtures, excessive mocking, or new test infrastructure for
narrow changes. Tests should survive refactoring that preserves behavior.

Run relevant existing checks and report what was actually verified,
including any important gaps. Do not weaken valid tests to make a change
pass.

## Documentation

Before declaring work complete, check whether it changes documented
behavior, setup, commands, architectural constraints, or agent guidance.
Update affected documentation as part of the same change. Load
`maintain-docs` when documentation needs creating or restructuring.
If no durable information changed, no documentation edit is needed.
<!-- GHOSTBOX_END -->
```

The markers identify the single Ghostbox-managed guidance block. During manual installation or updates, review and update the existing block rather than appending another copy; reconcile local customizations and preserve all guidance outside the markers. For older installations, consolidate the `GHOSTBOX_DELEGATION_START` / `END` block and any matching standalone Ghostbox documentation rule into this block, without removing unrelated documentation guidance. Ghostbox does not update it automatically.

This authorizes specialist selection without asking each time; it does not bypass tool permissions. The read-only specialists deny edits and further delegation. Research denies shell execution; Icculus permits restricted Git inspection and `terraform show` to render supplied plans without output redirection, but no tests, builds, or benchmarks. Supply the plan path and Terraform working directory; if rendering prerequisites are unavailable, Icculus requests a caller-rendered artifact. Explore uses OpenCode's built-in read-only policy plus explicit edit, shell, and subagent denials in the example configuration. When adding MCP or plugin tools to these roles, check their permissions and deny mutation tools explicitly; an edit denial alone does not cover extension tools.

When updating an older installation, review and remove the installed `reviewer.md` if it is still the Ghostbox definition; its independent challenge role is now part of Icculus. Update Icculus and the existing global guidance block as well. Preserve unrelated local customizations rather than deleting a separately maintained reviewer.

Context7 can instead be added with OpenCode's CLI:

```sh
opencode mcp add context7 --global --url https://mcp.context7.com/mcp
opencode mcp list
```

If Context7 needs authentication, open OpenCode, run `/mcps`, select `context7`, and sign in. OpenCode V2 reloads definitions and configuration after saves; use `/reload` if a refresh is needed, then confirm discovery.

## Use

Use Plan and Build directly for ordinary work. With the delegation policy installed, they may select a read-only specialist when its separate context, model, or independent judgment is useful. Quick lookups stay in the parent; there is no mandatory review or delegation stage. You can also request a specialist explicitly:

```text
Use Explore to locate the relevant implementation and tests.
Use the research subagent to confirm the current upstream API.
Use the icculus subagent to challenge this migration plan.
Use the icculus subagent to review the current diff against the supplied issue requirements.
@interrogate explore an idea for a new feature
@github-issues save this idea for later
@github-issues propose a breakdown of issue 123 into independently verifiable issues
@start-issue 123 — prepare an implementation approach
@diagnose investigate this intermittent failure before proposing a fix
@blast-radius assess what this API change could break downstream
@benchmark assess whether these before/after measurements support the claimed speedup
@maintain-docs reconcile architecture documentation and its entry-point links
@create-verification-skill set up a verification skill for this project
@maintain-verification-skill audit this project's verification skill
/commit optional commit message
/commit-push optional commit message
```

Skills are on-demand guidance. Invoke them explicitly with `@skill-id`, as documented in [OpenCode V2's skill loading guide](https://opencode.ai/v2/docs/skills#loading), or let the agent load relevant skills. Skills do not appear in the `/` command menu; `slash: true` in skill frontmatter does not create a command in current V2. Ghostbox's slash commands are `/commit`, `/commit-push`, and `/orchestrate`, defined separately under `.opencode/commands/`.

Check documentation relevance before declaring work complete; edit only when durable information changed. UI relevance alone does not require launching an application or browser.

`/commit` and `/commit-push` route directly to their Git specialists using OpenCode's native command `agent` and `subagent: true` fields. The parent keeps its agent and model, and receives the child's result when it finishes. Invocation is authorization; neither the parent nor the child needs to re-establish user intent. A delegated user publication request is also sufficient authorization. Specialists run Git themselves and cannot launch further children. If command execution is blocked by an OpenCode policy or another native restriction, report that exact blocker rather than claiming user authorization is missing.

In the full-screen TUI, the prompt footer shows the number of running subagents. Click it or press **Down** to open the subagent picker, then **Enter** to view a child's activity. Native command launches do not create the inline subagent tool card in the parent transcript. A parent-tool handoff can create that card, but Plan's read-only instructions can forbid launching a mutating child; native routing keeps explicit Git commands usable from Plan without weakening it.

Both commands default to **all current repository changes**, including staged and unstaged tracked files, deletions, and nonignored untracked files, regardless of session or authorship. They stage with `git add -A` from the repository root, recording current working-tree contents rather than older staged versions. There is no session-only scope menu. Arguments may supply a message or explicitly narrow scope, for example `/commit only docs/ — clarify setup`. Explicitly scoped commits preserve excluded staged work with a path-specific commit; inseparable mixed hunks require clarification rather than automatic index manipulation.

`/commit` never pushes. `/commit-push` pushes all pending commits on the **current branch**, including older local commits and when the working tree is already clean; it does not push every branch or tag. It targets the configured upstream explicitly and disables automatic tag following so `push.default=matching` and `push.followTags` cannot broaden publication. Without an upstream, it uses the configured push remote, the sole remote, or `origin`, and establishes tracking. Only an ambiguous destination needs clarification; a missing remote, detached HEAD, rejected push, or failed hook is reported as a concrete blocker.

Permissions cover ordinary Git inspection and staging, file reads with `read` or `cat`, the required commit/push forms, and tracking setup; arbitrary shell execution and nested subagents are denied. Agents run each command separately, without shell wrappers or formatting commands, and must not rewrite history or bypass hooks. Command-string allowlists are not a complete sandbox against every possible argument combination; these roles also rely on their prompts and normal repository hooks.

## Optional coding orchestration

```text
/orchestrate implement the agreed timeout change and its regression coverage
```

The command selects Orchestrator and Astra in the current session. Selecting a primary agent directly does not automatically change an existing session's model; use the command or select the model explicitly. If you customize the coordinating model, update both its agent file and the command's model override.

Orchestrator assigns implementation to `builder` and clear, low-uncertainty work to `builder-fast`. It reviews actual changes, returns substantive corrections to the same worker session, and can escalate uncertainty or substantive implementation failures to a fresh standard builder with the current evidence. Permission or policy denials are reported, not evaded by swapping workers. Workers use their configured models.

Coding handoffs use concise briefs with observable acceptance criteria, settled decisions and remaining latitude, owned paths and pattern references, checked facts, existing work to preserve, and focused verification expectations. The coordinator confirms scope itself, using `explore` for substantial codebase mapping when useful; it does not launch a builder solely to verify scope or prepare its own brief. A needed baseline test or behavioral check can be delegated before implementation. Builders inspect the affected code and direct contracts without repeating broad investigation, and return contradictions or missing consequential decisions to the coordinator. Reports include exact check commands, results, and gaps; claims of pre-existing failures need baseline evidence.

Small, clear briefs go directly in worker prompts. Substantial tasks can use a shared brief at `/tmp/opencode/ghostbox/<parent-session-id>/handoff.md`; pass its absolute path and the immediate assignment to builders or Icculus. One brief is the default, with separate files only for independent assignments. Orchestrator alone maintains the brief; children report proposed deviations. Material contract changes require explicit notification and settled ownership before affected work resumes. Keep correction batches and worker session IDs in conversation, not progress logs in the document. Scratch files contain no credentials and are disposable; preserve durable decisions in repository documentation instead. These are execution-time Orchestrator artifacts, not Plan-mode documents or a task tracker.

The coordinator handles review by default, including consequential changes. Icculus is a selective second opinion for difficult planning or review, unresolved consequential concerns, repeated failures, or fresh scrutiny of critical assumptions even without a known defect. Independent implementation review waits for the writer to finish and can run alongside complementary coordinator inspection. There is no separate reviewer agent or mandatory additional review stage.

Findings are validated and combined into one correction batch; follow-ups carry only changes to the existing brief and constraints. Must-fix items block acceptance, in-scope inexpensive should-fix items can join the batch, and nits alone never trigger another round. Remaining nits and deferred should-fix items are reported at completion. Re-review targets fixes and affected contracts; broad checks normally run on the final corrected state, reusing valid earlier evidence. A defect surviving two correction attempts triggers reassessment rather than another unchanged request.

After the relevant writer and selected reviews finish, Orchestrator may directly make obvious, localized, in-scope review corrections requiring no new design or debugging. This is not permission to take over implementation: substantive or uncertain fixes stay with builders, and a small diff can still have high consequences. It inspects and reports its edits, notifies a returning worker, and delegates any affected behavioral checks; earlier evidence is reused only when still valid.

The initial workflow uses one shared workspace and at most two concurrent coding workers with non-overlapping ownership and independent checks. Coupled changes run sequentially. The coordinator delegates implementation except for the bounded review corrections above, and delegates execution of tests, builds, and behavioral checks. Workers leave changes in the working tree. Review and acceptance happen after editing, not before changes enter the workspace. The coordinator owns combined verification and reports gaps; commits and pushes remain separate explicit actions.

Orchestrator and both builders use the same base tool permissions as vanilla Build, plus shared permission settings. Their agent files add no permission rules or blanket allow override. Overrides under `agents.build` apply only to native Build; put shared rules at the top level. Read-only and Git publication specialists retain their separate permission boundaries.

Role separation and file ownership are prompt guidance, not permission-enforced isolation. Orchestrator uses read-only tools and shell commands for investigation and review, with the narrow writing exceptions above. Builders inspect Git as needed and may capture output within assigned paths or approved scratch space; they return questions to the caller, do not launch children, and leave Git publication to its specialists. Neither role bypasses configured denials through other tools. They report the exact blocked operation and its impact, preserve completed work, and withhold acceptance when required work remains blocked. See [the accepted decision](docs/decisions/0005-opt-in-coding-orchestrator.md) and [verification scenarios](docs/verification.md) before evaluating the workflow on representative tasks.

### GitHub releases

Build and both builders can perform GitHub release work under their effective permissions, including release inspection, creation, editing/publishing, asset upload/download, and deletion. Orchestrator inspects releases directly and delegates downloads and requested mutations to a builder, with one worker owning a release at a time. Put repository selection after the subcommand, for example `gh release view v1.2.3 --repo OWNER/REPO`.

A user release request supplies authorization, including when forwarded to a builder; coding completion alone does not. Builders accept that delegated scope while leaving Git commits and pushes to the publication specialists. Release creation can create a remote tag: use `--verify-tag` for an existing tag or an explicit `--target` when new-tag creation is requested. Read-only specialists and Git commit/push specialists retain their existing roles.

Update the installed agent files and global guidance block without replacing unrelated configuration. GitHub CLI authentication and repository access are also required; check `gh auth status`. Agent permissions do not override enforced OpenCode policies or GitHub access restrictions.

## Ideas and future work

Use `@interrogate` for a collaborative, opinionated design conversation: investigate first, work through one consequential question at a time, and keep decisions and uncertainties clear. Clarify overloaded terms and test domain rules with concrete scenarios and counterexamples. Redirect, defer questions, or stop whenever useful. Nothing is saved automatically.

GitHub issues are the default destination when you ask to save an idea or spec. `@github-issues` supports finding, creating, updating, and discussing issues, following the repository's conventions. A rough idea can be a few sentences; developed specs preserve intent, scope, acceptance criteria, verification, agreed constraints, rationale, and open questions. Detailed implementation plans are optional and grounded in investigation. The issue body holds the current proposal; comments retain discussion.

When requested, `@github-issues` can split substantial proposals into coherent, independently verifiable outcomes with parent references and real blockers. Migration stages may need a different shape. A request to propose a breakdown produces a draft; publishing follows the user's requested scope. Developed specs should make sense from the issue and its links without the original conversation.

Use `@start-issue` with an issue number or URL in a fresh session to read its context and check it against current code. Plan develops the approach; Build implements when requested and sufficiently clear. Unfinished ideas can return to `@interrogate`, without requiring every issue to pass through an interview.

Issue operations need an authenticated GitHub integration or GitHub CLI (`gh`); without access, the agent can provide a conversational draft. Reading issues does not authorize remote writes, and implementing one does not automatically close it. These skills add no task runtime or mandatory lifecycle.

Orchestrator delegates explicitly requested issue writes to a builder with repository, issue scope, operation, and user authorization. Builders accept delegated authorization and follow `github-issues`; one worker owns an issue's writes at a time. Implementation alone does not authorize issue updates or closure. Enforced permissions and GitHub access restrictions still apply.

## Diagnosis and technical judgment

Use `@diagnose` when a failure's cause is unclear, intermittent, performance-related, or resistant to previous fixes. It builds a check for the reported symptom, tests evidence-backed explanations, and verifies the original scenario when a fix is requested. Limited reproduction is reported honestly and can still support bounded investigation. Diagnosis-only requests and Plan mode remain within their scope.

When historical motivation affects a diagnosis, follow relevant changes and their linked rationale before removing a guard or workaround. Distinguish current behavior, recorded intent, and inference; check whether the original constraint still applies. This is a bounded investigation aid, not a history audit for every bug.

For consequential architecture choices, Icculus can compare alternative interfaces starting from concrete caller usage. It also provides independent implementation review when fresh scrutiny is useful. Supply the agreed issue/spec or shared handoff brief and verification evidence with the diff: Icculus checks requirement coverage as well as implementation quality and verifies findings against evidence.

Use `@blast-radius` to assess a proposed or implemented change's downstream effects beyond direct callers: persisted data, wire formats, external consumers, asynchronous lifecycle behavior, and deployment ordering. Icculus can load it for planning or review when material uncertainty warrants deeper analysis; Build and builders can use the same method and run focused checks where permitted. It identifies critical safety assumptions and separates confirmed risks, cleared concerns, and missing evidence without making every review a full impact assessment. Install the complete skill directory globally alongside the updated Icculus definition.

Use `@benchmark` when measuring or evaluating a performance claim. Diagnosis and Icculus guidance points to it when relevant; Build and builders can also load it directly. It checks completed correct work, comparable conditions, repeatability, plausible limits, and user-visible relevance. Requested ballparks can use one clearly labeled run; comparisons require evidence proportionate to the decision. A measured gain and its causal explanation are separate claims. Icculus assesses evidence without running benchmarks. Install the complete skill directory and updated diagnosis/agent guidance; no benchmark framework or optimization loop is added.

## Project documentation

Projects should keep durable knowledge in ordinary Markdown, normally under `docs/`. A small project may need only a README and a decisions directory. Add architecture, domain, operations, verification, or UI guides only when they preserve useful knowledge that is difficult to recover from code.

Use `README.md` as the human entry point and `AGENTS.md` for essential agent instructions and task-specific reading pointers. Keep deeper explanations canonical and linked, with a `docs/README.md` index when useful. Adding, moving, or removing a document should include updating its incoming links and relevant index.

Invoke `@maintain-docs` to reconcile documentation for a specified topic or the current task. The skill covers README content, agent guidance, and discoverability together. Ordinary implementation work should update only affected documentation.

Recurring verification difficulties can justify a recipe in an existing verification or operations guide: prerequisites, how to run and exercise the relevant behavior, what result proves it, and how to clean up. Mark unverified instructions clearly and preserve reusable knowledge rather than per-run output.

### Project-specific verification skills

Use `@create-verification-skill` to investigate a project's real launch commands, harnesses, safety boundaries, and user journeys. In Plan it proposes a recipe only; in Build it can create the skill and prove a bounded journey on safe isolated resources. Startup blockers do not authorize unrelated product repairs, and a locally running app is not necessarily using an isolated backend.

The generated entry point lives at `.agents/skills/verify-<project>/SKILL.md` and uses standard Agent Skills frontmatter and harness-neutral instructions. It reuses canonical project verification/operations docs; without an existing convention, recipes go in `docs/verification.md` and `docs/verification/`. There is one source for each recipe, not duplicate skill and documentation copies.

`.agents/skills/` is discovered by [OpenCode V2](https://opencode.ai/v2/docs/skills#discovery), [Codex](https://developers.openai.com/codex/skills/), and [Cursor](https://cursor.com/docs/context/skills). The [Agent Skills specification](https://agentskills.io/specification) standardizes the contents, not universal directory discovery. A harness using another location may need its supported compatibility path, such as an individual skill-directory symlink under `.claude/skills/` for [Claude Code](https://code.claude.com/docs/en/skills). Keep one canonical skill rather than separate copies.

Normal work loads the generated skill when relevant and selects affected checks/journeys; it does not automatically launch a browser or run every feature. Initial creation proves one feature, not the entire map. The proof records actions, resulting state, important side effects, and evidence that survives cleanup of owned resources.

Use `@maintain-verification-skill` for an explicit full audit, or name a smaller feature scope. It compares source with recipes, exercises the requested coverage, and repairs documentation or owned harness gaps without disguising product defects as changed expectations. It reports untested entry points and blockers, leaves corrections locally, and never opens a PR automatically. Run evidence stays in ignored artifacts or scratch space, not durable documentation.

The setup skills are explicit-only in OpenCode. Their bodies and generated instructions do not depend on OpenCode tool names; invocation and automatic-loading controls remain harness-specific. See the [accepted decision](docs/decisions/0006-portable-project-verification.md) for scope and upstream attribution.

The completion rule is included in the global Ghostbox guidance block under [Install](#install). For repository-only use, copy its Documentation section into that repository's `AGENTS.md` and install the `maintain-docs` skill there or globally. Ghostbox's own `AGENTS.md` applies only to this repository.

Do not recreate a task tracker inside `docs/`. Session plans, test output, review logs, implementation chronology, and completed-work summaries are not durable project documentation.

See [Ghostbox's documentation index](docs/README.md) for this kit's project frame and accepted decisions.

## Migrating from the former Ghostbox CLI

Use the explicitly invoked `migrate-backlog` skill for one repository at a time. Install it globally alongside `maintain-docs` and `github-issues` for reuse across projects; `interrogate` is useful when a proposal needs reconsideration. Start in Plan:

```text
@migrate-backlog audit this project and propose the migration
```

After agreeing the scope, switch to Build:

```text
@migrate-backlog apply the agreed documentation migration and draft issues
```

The skill checks legacy content against current code, moves current durable knowledge into ordinary docs, and drafts useful unfinished outcomes as GitHub issues. It reconciles existing destinations when resumed rather than requiring a migration tracker. Issue publication and repository-local retirement follow the requested scope; neither happens during an audit. Completed tasks and superseded workflow decisions are history, not migration requirements. See the [verification scenarios](docs/verification.md) for checks and evidence boundaries.

### Separate machine-level retirement

The former CLI managed a global profile and repository Backlog state. Migrating one repository does not authorize removing shared tooling or state: other projects may still need it. Check remaining dependencies before separately retiring the machine-level setup. Shared legacy guidance can also conflict with the new workflow; resolve the transition explicitly rather than assuming both profiles can coexist unchanged.

Before removing an installed legacy profile, use the matching stable CLI while it is still available:

```sh
gb global-profile remove
```

Resolve any ownership conflict it reports rather than deleting its manifest by hand. Then install the native files from this repository and restart OpenCode.

After the managed profile is removed, retire the legacy `gb` executable or symlink and any Ghostbox-specific shell overrides. The default runtime directory, `~/.local/share/ghostbox/`, can contain large disposable sandboxes alongside databases and recovery history; stop legacy processes and archive useful state before removing it. Empty legacy configuration directories can also be removed. OpenCode's own packages, service settings, and independently installed skills are separate from Ghostbox.

## Maintaining this kit

There is no build or dependency installation. Validate changes with:

```sh
git diff --check
```

Then confirm that the retained agents and skills are discoverable, using `/reload` if needed. For behavioral changes, use the focused manual scenarios in [the verification guide](docs/verification.md). Keep this repository small enough to inspect in one sitting.
