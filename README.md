# Ghostbox

Ghostbox is my personal [OpenCode](https://opencode.ai/docs/) setup. I use the built-in **Plan** and **Build** agents for everyday work, with optional specialists when a task benefits from an independent review or a repeatable way to verify the result.

Ghostbox started as a TypeScript CLI that managed configuration, tasks, and agent execution. I [retired the CLI](docs/decisions/0001-native-opencode-kit.md) once native OpenCode could handle the ordinary workflow. Today the kit is Markdown and an example config. You can read every instruction and copy just the parts you want.

## What’s worth a look

| If you want to… | Start here |
| --- | --- |
| Challenge a risky change | [Icculus](.opencode/agents/icculus.md) reviews a plan or diff against its requirements, challenges assumptions, and flags missing evidence without editing. |
| Make verification repeatable | The [verification setup skill](.opencode/skills/create-verification-skill/SKILL.md) turns an existing project workflow into a portable skill and asks the agent to prove one real user journey. |
| Coordinate a larger change | [`/orchestrate`](.opencode/commands/orchestrate.md) opts into model-tiered delegation. Builders own bounded changes and run checks; the coordinator reviews the diff and owns acceptance. [Why this is optional](docs/decisions/0005-opt-in-coding-orchestrator.md). |

Git publication is a separate, explicit step. [`/commit` and `/commit-push`](docs/workflows.md#git-publication) use dedicated agents with restricted Git permissions.

## Try one skill

With **OpenCode V2** and a connected model, run this from the Ghostbox checkout to try the [Interrogate skill](.opencode/skills/interrogate/SKILL.md) in a disposable directory:

```sh
demo_dir=$(mktemp -d)
mkdir -p "$demo_dir/.opencode/skills"
cp -R .opencode/skills/interrogate "$demo_dir/.opencode/skills/"
opencode "$demo_dir"
```

Select **Plan**, then try:

```text
@interrogate Help me decide how a CSV import should handle duplicate rows.
```

In a trial, the agent recommended skipping exact repeats and flagging rows that share an ID but contain different values. That surfaced the first design decision: which column defines a record’s identity? The skill works with your existing model and needs no global Ghostbox settings or extra integrations.

## Go deeper

- [Setup and upgrades](docs/setup.md): selective installation, model preferences, and optional global guidance.
- [Workflows](docs/workflows.md): specialist prompts, Git command scope, orchestration, and verification.
- [Design decisions](docs/README.md#decisions): what changed, why, and which tradeoffs remain.
- [Verification guide](docs/verification.md): how to check discovery and exercise behavior in a disposable session.

## License

Ghostbox is [MIT-licensed](LICENSE). Adapted skills retain their upstream attribution and license notices alongside their definitions.
