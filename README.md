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
Load maintain-docs and update the architecture documentation.
/commit optional commit message
/commit-push optional commit message
```

Skills are on-demand guidance, not mandatory workflow stages. Documentation does not need an automatic post-task update, and UI relevance alone does not require launching an application or browser.

## Project documentation

Projects should keep durable knowledge in ordinary Markdown, normally under `docs/`. A small project may need only a README and a decisions directory. Add architecture, domain, operations, verification, or UI guides only when they preserve useful knowledge that is difficult to recover from code.

Do not recreate a task tracker inside `docs/`. Session plans, test output, review logs, implementation chronology, and completed-work summaries are not durable project documentation.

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
