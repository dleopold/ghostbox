# Create a note

Illustrative, unexecuted recipe. A user saves a titled note from the browser or CLI, cancels an unfinished draft, and confirms saved content from a second user-facing view.

## Sub-features

- `create-open`: open a blank editor from the browser toolbar or keyboard.
- `create-save`: persist a title and body.
- `create-cancel`: discard an unfinished draft.
- `create-cli`: create the same note shape from the terminal.

## How to get to it (user POV)

- Choose the `New note` toolbar button.
- Press `n` while focus is outside an editable field.
- Run `notes create --title <title> --body <body>`.

## Driving it with control-notes

Preconditions: Notes is healthy at `http://127.0.0.1:4173`; doctor confirms the owned instance and disposable data directory. Neither `Release checklist`, `CLI note`, nor `Discard me` exists. Record commands/actions and results under the run's evidence directory.

- **Toolbar entry.** Run `control-notes browser click --role button --name "New note"`. A `Note editor` form appears with focus in the `Title` textbox. Cancel, then focus the page outside inputs.
- **Keyboard entry.** Run `control-notes browser press --key "n"`. The same blank editor opens.
- **Enter content.** Run `control-notes browser fill --role textbox --name "Title" --value "Release checklist"` and `control-notes browser fill --role textbox --name "Body" --value "Tag and publish"`. `Save note` becomes enabled.
- **Save.** Run `control-notes browser click --role button --name "Save note"`. `Note saved` appears and the heading reads `Release checklist`.
- **Confirm persistence.** Run `control-notes browser click --role link --name "All notes"` and `control-notes browser click --role link --name "Release checklist"`. Both saved values appear.
- **Cancel draft.** Open a new note, fill its title with `Discard me`, and run `control-notes browser click --role button --name "Cancel"`. The list contains no `Discard me` link.
- **CLI entry.** Run `control-notes cli -- notes create --title "CLI note" --body "Created from terminal" --format json`. Capture stdout, stderr, and exit code; require exit `0` and the new note ID/title. Reopen `CLI note` from the browser list and check its body.
- **Proof.** From the list, save an ARIA snapshot and screenshot showing both saved notes, alongside the action transcript. Use paths under the run's evidence directory, separate from the disposable data directory.
- **Reset.** Tear down the owned instance and discard its disposable data directory using the canonical cleanup recipe. Confirm evidence remains.

## Gotchas

- `n` inside a textbox types a character rather than opening the editor.
- Titles are trimmed; check the saved title, not just the input.
- A save notification alone does not prove persistence.
- Never run the CLI creation against a shared backend as a substitute for an isolated fixture.
