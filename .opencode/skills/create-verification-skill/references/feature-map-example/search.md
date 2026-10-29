# Search notes

Illustrative, unexecuted recipe. A user finds notes by title or body, opens a result, and distinguishes no matches from unavailable search.

## Sub-features

- `search-open`: open search from toolbar or keyboard.
- `search-match`: find title and body matches without changing note data.
- `search-open-result`: open a result in the editor.
- `search-empty`: show a completed no-match state.
- `search-clear`: restore recent notes.
- `search-cli`: return matching notes from the terminal.

## How to get to it (user POV)

- Choose the `Search` toolbar button.
- Press `/` while focus is outside an editable field.
- Run `notes search <query>`.

## Driving it with control-notes

Preconditions: doctor confirms the owned, healthy instance and disposable data directory. `Quarterly plan` has body `Draft budget`; `Grocery list` contains neither search term. Record commands/actions and results under the run's evidence directory.

- **Toolbar entry.** Run `control-notes browser click --role button --name "Search"`. The `Search notes` dialog opens with focus in its searchbox. Close it and focus the page outside inputs.
- **Keyboard entry.** Run `control-notes browser press --key "/"`. The same dialog opens.
- **Title match.** Run `control-notes browser fill --role searchbox --name "Search notes" --value "quarterly"`. Wait for completed results; `Quarterly plan` appears and `Grocery list` does not.
- **Body match.** Replace the value with `budget`. The same result appears with a body-match excerpt. Capture this state before navigating away.
- **Open result.** Run `control-notes browser click --role link --name "Quarterly plan"`. The dialog closes and the editor shows the selected note.
- **Empty state.** Reopen search and enter `volcano`. Wait for completed search; a `No matching notes` status appears.
- **Clear.** Run `control-notes browser click --role button --name "Clear search"`. The input empties and `Recent notes` replaces results.
- **CLI.** Run `control-notes cli -- notes search "quarterly" --format json` and `control-notes cli -- notes search "volcano" --format json`. Require exit `0` for both; the first returns only `Quarterly plan`, the second `[]`. Capture commands, stdout, stderr, and exit codes.
- **Proof and reset.** Retain the action transcript and browser snapshots of populated and empty results. Apply the canonical cleanup recipe and check that evidence remains outside the removed runtime state.

## Gotchas

- `/` inside an input types a slash instead of opening search.
- Search debounces: wait for completed results, not a fixed sleep.
- Archived notes are excluded unless `Include archived` is enabled.
- CLI output defaults to human-readable; use `--format json` for assertions.
- A read-only interaction is not necessarily offline; doctor must confirm the intended backend.
