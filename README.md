# Ghostbox

Ghostbox is a small, personal [OpenCode](https://opencode.ai/) configuration kit. It keeps OpenCode's built-in **Plan** and **Build** agents as the normal workflow and adds only a few optional specialists and reusable skills.

There is no Ghostbox CLI, task system, installer, runtime, or orchestration layer.

## Contents

| Path | Purpose |
| --- | --- |
| `.opencode/agents/research.md` | Current, source-backed external research |
| `.opencode/agents/oracle.md` | Read-only challenge for difficult or high-risk decisions |
| `.opencode/agents/reviewer.md` | Independent review of a diff or bounded file set |
| `.opencode/agents/committer.md` | Bounded commit creation without pushing |
| `.opencode/agents/commit-pusher.md` | Bounded commit creation and current-branch push |
| `.opencode/commands/commit*.md` | Familiar `/commit` and `/commit-push` entry points |
| `.opencode/skills/interrogate/SKILL.md` | Collaborative, opinionated idea and spec development |
| `.opencode/skills/github-issues/SKILL.md` | Capture and maintain ideas and specs in GitHub issues |
| `.opencode/skills/start-issue/SKILL.md` | Recover issue context for planning or implementation |
| `.opencode/skills/maintain-docs/SKILL.md` | Curate durable repository documentation |
| `.opencode/skills/gb-ui/SKILL.md` | Framework-neutral UI design and browser-use guidance |
| `opencode.example.jsonc` | Optional global configuration for Explore and Context7 |

The default model policy uses GPT-6.1 Sol for Plan, Build, research, architectural challenge, and review. Explore and the Git agents use GPT-6 Luna for inexpensive focused work. GPT-6 Astra is intentionally not a default; select it explicitly for exceptional work where maximum quality justifies its substantially higher cost. Adjust model IDs and variants to match your providers and preferences.

| Role | Default |
| --- | --- |
| Root fallback | `openai/gpt-6.1-sol` |
| Plan | `openai/gpt-6.1-sol#high` |
| Build | `openai/gpt-6.1-sol#medium` |
| Research | `openai/gpt-6.1-sol#high` |
| Oracle | `openai/gpt-6.1-sol#xhigh` |
| Reviewer | `openai/gpt-6.1-sol#high` |
| Explore | `openai/gpt-6-luna#medium` |
| Committer and commit-pusher | `openai/gpt-6-luna#low` |

## Install

OpenCode discovers agents, commands, and skills from `~/.config/opencode/agents/`, `~/.config/opencode/commands/`, and `~/.config/opencode/skills/`. Copy or symlink the files you want from this repository into those directories. Review any same-name files before replacing them; Ghostbox intentionally has no installer or ownership manifest.

Merge the desired fields from `opencode.example.jsonc` into `~/.config/opencode/opencode.jsonc`. Do not replace unrelated configuration.

Context7 can instead be added with OpenCode's CLI:

```sh
opencode mcp add context7 --global --url https://mcp.context7.com/mcp
opencode mcp list
```

If Context7 needs authentication, open OpenCode, run `/mcps`, select `context7`, and sign in. Restart OpenCode after changing agents, skills, or persistent configuration.

## Use

Use Plan and Build directly for ordinary work. Invoke a specialist only when its separate context, model, or independent judgment is useful:

```text
Use Explore to locate the relevant implementation and tests.
Use the research subagent to confirm the current upstream API.
Use the oracle subagent to challenge this migration plan.
Use the reviewer subagent to review the current diff.
/interrogate explore an idea for a new feature
/github-issues save this idea for later
/start-issue 123 — prepare an implementation approach
/maintain-docs reconcile architecture documentation and its entry-point links
/commit optional commit message
/commit-push optional commit message
```

Skills are on-demand guidance. Check documentation relevance before declaring work complete; edit only when durable information changed. UI relevance alone does not require launching an application or browser.

## Ideas and future work

Use `/interrogate` for a collaborative, opinionated design conversation: investigate first, work through one consequential question at a time, and keep decisions and uncertainties clear. Redirect, defer questions, or stop whenever useful. Nothing is saved automatically.

GitHub issues are the default destination when you ask to save an idea or spec. `/github-issues` supports finding, creating, updating, and discussing issues, following the repository's conventions. A rough idea can be a few sentences; developed specs preserve intent, scope, acceptance criteria, verification, agreed constraints, rationale, and open questions. Detailed implementation plans are optional and grounded in investigation. The issue body holds the current proposal; comments retain discussion.

Use `/start-issue` with an issue number or URL in a fresh session to read its context and check it against current code. Plan develops the approach; Build implements when requested and sufficiently clear. Unfinished ideas can return to `/interrogate`, without requiring every issue to pass through an interview.

Issue operations need an authenticated GitHub integration or GitHub CLI (`gh`); without access, the agent can provide a conversational draft. Reading issues does not authorize remote writes, and implementing one does not automatically close it. These skills add no task runtime or mandatory lifecycle.

## Project documentation

Projects should keep durable knowledge in ordinary Markdown, normally under `docs/`. A small project may need only a README and a decisions directory. Add architecture, domain, operations, verification, or UI guides only when they preserve useful knowledge that is difficult to recover from code.

Use `README.md` as the human entry point and `AGENTS.md` for essential agent instructions and task-specific reading pointers. Keep deeper explanations canonical and linked, with a `docs/README.md` index when useful. Adding, moving, or removing a document should include updating its incoming links and relevant index.

Invoke `/maintain-docs` to reconcile documentation for a specified topic or the current task. The skill covers README content, agent guidance, and discoverability together. Ordinary implementation work should update only affected documentation.

To adopt the completion rule in another repository, add this to its `AGENTS.md`:

> Before declaring work complete, check whether it changes documented behavior, setup, commands, architectural constraints, or agent guidance. Update affected documentation as part of the same change. Load `maintain-docs` when documentation needs creating or restructuring. If no durable information changed, no documentation edit is needed.

Install the `maintain-docs` skill there or globally to make it available. Ghostbox's own `AGENTS.md` applies only to this repository.

Do not recreate a task tracker inside `docs/`. Session plans, test output, review logs, implementation chronology, and completed-work summaries are not durable project documentation.

See [Ghostbox's documentation index](docs/README.md) for this kit's project frame and accepted decisions.

## Migrating from the former Ghostbox CLI

The former CLI managed a global profile and repository Backlog state. Before removing an installed legacy profile, use the matching stable CLI while it is still available:

```sh
gb global-profile remove
```

Resolve any ownership conflict it reports rather than deleting its manifest by hand. Then install the native files from this repository and restart OpenCode.

For repositories with useful `.backlog` documents or accepted decisions, move only still-current durable knowledge into normal Markdown before retiring Backlog. Completed tasks and superseded workflow decisions are history, not migration requirements.

## Maintaining this kit

There is no build or dependency installation. Validate changes with:

```sh
git diff --check
```

Then restart OpenCode and confirm that the retained agents and skills are discoverable. Keep this repository small enough to inspect in one sitting.
