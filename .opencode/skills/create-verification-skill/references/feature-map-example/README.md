# Notes verification map (illustrative)

This example adapts pstack's Notes map. Notes and `control-notes` are fictional: these commands demonstrate the shape, not an installed harness to copy into another project. Replace them with observed project commands when generating a real recipe; leave no placeholders in the result.

Prefer an existing canonical verification guide and index. For a new map, this index can become `docs/verification.md`, with feature files under `docs/verification/` and links adjusted accordingly. The `.agents/skills/verify-<project>/SKILL.md` entry point links here rather than duplicating the recipes.

## Baseline preconditions

- Launch Notes at `http://127.0.0.1:4173` with a disposable data directory.
- Set `NOTES_DATA_DIR` to a unique run-owned scratch directory. Keep evidence in a separate ignored `.artifacts/verification/<run-id>/` directory.
- Seed notes titled `Quarterly plan` and `Grocery list`.
- Use the repo's maintained `control-notes` harness and `notes` CLI.
- Run `control-notes doctor` and require the expected URL, data directory, and build revision.
- Never drive an instance or browser profile belonging to the user. Confirm the configured backend is isolated too.

## Driving conventions

- Start each recipe from baseline unless its preconditions say otherwise.
- Prefer ARIA roles and accessible names over DOM position or coordinates.
- Use `control-notes browser` for browser actions and `control-notes cli -- <command>` for terminal actions.
- Restore only owned fixture data after mutation. Retain evidence during cleanup.

## Evidence and coverage

- Capture the user action and resulting state. Browser captures identify the app and relevant state; CLI captures include the command, stdout, stderr, and exit code.
- Confirm mutations through a second read, such as reopening the saved note.
- Record the feature and entry point with each artifact in the run's scratch notes.
- Report unreachable paths with the attempted action and unmet prerequisite. Do not count a different route as proof of the skipped one.
- Initial generation proves one feature; full maintenance covers the mapped features and accounts for their entry points. Normal changes use affected recipes only.

## Feature entry shape

Each file describes the user-visible behavior and uses four sections:

1. `Sub-features`: short behavior IDs and observable contracts.
2. `How to get to it (user POV)`: user-facing entry points.
3. `Driving it with <harness>`: preconditions, actions with exact commands and expected results, evidence, and owned-fixture reset.
4. `Gotchas`: conditions that could invalidate a run.

Keep only user paths, stable handles, required state, commands, and observable proof here, not an implementation inventory or per-run history. Mark real recipes unverified until exercised; these examples have not been run against an application.

## Features

- [Create a note](create-note.md): browser and CLI creation, cancellation, and persistence.
- [Search notes](search.md): toolbar, keyboard, and CLI search with matching, empty, and clear states.
