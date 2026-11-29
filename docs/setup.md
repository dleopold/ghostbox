# Setup and upgrades

Ghostbox uses [OpenCode V2](https://opencode.ai/docs/). Start with the [single-skill quickstart](../README.md#try-one-skill), or install the pieces you want below.

## Install selectively

For use across projects, copy or symlink the definitions you want from this checkout:

| Source | Global destination |
| --- | --- |
| [`.opencode/agents/`](../.opencode/agents/) | `~/.config/opencode/agents/` |
| [`.opencode/commands/`](../.opencode/commands/) | `~/.config/opencode/commands/` |
| [`.opencode/skills/`](../.opencode/skills/) | `~/.config/opencode/skills/` |

Use `$XDG_CONFIG_HOME/opencode/` if you've set `XDG_CONFIG_HOME`. Review same-name definitions before replacing them. Keep each skill's full directory, including references and licenses. For use in just one project, put selected definitions in that project's `.opencode/` instead.

- **Coding orchestration:** Install [`orchestrator.md`](../.opencode/agents/orchestrator.md), [`builder.md`](../.opencode/agents/builder.md), [`builder-fast.md`](../.opencode/agents/builder-fast.md), and [`commands/orchestrate.md`](../.opencode/commands/orchestrate.md). Install any read-only specialists you want it to use. Adopt the orchestration section of the global guidance below.
- **Git commands:** Install each command with its matching agent: `commit.md` with `committer.md`, and `commit-push.md` with `commit-pusher.md`. See the [publication workflow](workflows.md#git-publication) for their default scope.
- **Project verification:** Install both verification setup skills as complete directories. The setup skills run in OpenCode; their generated, project-local output lives in `.agents/skills/` for reuse by compatible tools.

Merge only the desired fields from [`opencode.example.jsonc`](../opencode.example.jsonc) into your existing `opencode.json` or `opencode.jsonc`. The example includes model settings, Explore restrictions, GitHub release permissions for Build, and Context7. The agent files contain the specialist model preferences; adjust the `model` fields to match the providers and variants you can use. `/orchestrate` takes its model from the Orchestrator agent.

If you want Context7 without merging the example configuration:

```sh
opencode mcp add context7 --global --url https://mcp.context7.com/mcp
opencode mcp list
```

If it needs authentication, run `/mcps` in OpenCode, select `context7`, and sign in.

OpenCode V2 reloads definitions after saves; use `/reload` if needed. [Confirm global discovery](verification.md#definition-and-discovery-checks) from outside this checkout so its project-local files can't mask a missing global installation.

## Optional global guidance

To adopt Ghostbox's delegation and engineering rules, merge the block below into your global `AGENTS.md`, or copy only the sections you want. Install the `maintain-docs` skill if you use the Documentation section. Ghostbox's own root `AGENTS.md` applies to this repository.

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

The markers identify the block for manual updates. Reconcile local customizations and preserve guidance outside the markers. For older installs, consolidate the `GHOSTBOX_DELEGATION_START` / `END` block and any matching standalone Ghostbox documentation rule into this block. If an installed `reviewer.md` still contains the former Ghostbox definition, retire that copy; its role is now part of Icculus. Preserve separately maintained reviewers.

The guidance does not override tool permissions. Research denies shell execution. Icculus allows restricted Git inspection and `terraform show` on supplied plans. The example configuration explicitly denies edits, shell, and further delegation for Explore. Review extension tool permissions separately: an edit denial does not cover mutation through an MCP server or plugin.

## Migrating from the former Ghostbox CLI

Install [`migrate-backlog`](../.opencode/skills/migrate-backlog/SKILL.md) alongside `maintain-docs` and `github-issues`. Start in Plan with `@migrate-backlog audit this project and propose the migration`. After agreeing on scope, switch to Build and use `@migrate-backlog apply the agreed documentation migration and draft issues`.

The skill moves current durable knowledge into ordinary docs, drafts useful unfinished outcomes as issues, and reconciles existing destinations on a resumed migration. Issue publication and repository-local retirement follow your requested scope. A project audit does not publish or retire anything.

Retire the machine-level profile separately. Check which other repositories still depend on it, then use the matching stable CLI while it's available:

```sh
gb global-profile remove
```

Resolve ownership conflicts through the old CLI before installing the native definitions. After successful profile removal, retire the old `gb` binary or symlink and its shell overrides. If you also retire `~/.local/share/ghostbox/`, stop legacy processes first and archive any databases or recovery history you need. Independently installed OpenCode skills, packages, and service settings are separate.
