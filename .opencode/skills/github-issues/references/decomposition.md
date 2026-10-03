# Decompose a proposal into issues

Use the parent skill's repository targeting, access, publication, and update rules. Start from the supplied proposal, issue body and comments, or conversation. Inspect current code enough to distinguish real dependencies from assumptions.

## Shape the slices

- Prefer a narrow usable behavior that can be demonstrated or verified across the necessary layers. “Create and retrieve a saved item” is a useful slice; separate database, API, and UI tickets often deliver nothing verifiable on their own.
- Give each issue one coherent outcome, acceptance criteria, verification, relevant constraints, and unresolved questions. Include a parent reference when one exists. Make it understandable in a fresh session using the issue and its links.
- Size by a meaningful implementation and verification boundary, not arbitrary file counts or tiny coding steps. Reuse existing issues when they cover the same work; do not create duplicates or discard their discussion.
- Record only genuine blockers and explain what each supplies. List independently actionable issues without inventing sequential dependencies. Resolve dependency cycles by changing the split.
- Keep the complete breakdown faithful to the parent: account for its scope without adding speculative features. If a requirement cannot yet be specified, label the uncertainty rather than calling the issue ready.

## Exceptions

For a mechanical refactor or migration, choose stages that preserve compatibility and can be checked between steps. Where appropriate, introduce the replacement, migrate callers in bounded groups, then remove the old form after verifying no consumers remain. Do not introduce compatibility machinery for a change that can safely land as one coherent unit.

If a slice only works on a shared integration branch or requires another change to be deployed first, make that dependency explicit. Do not advertise it as independently shippable.

## Present and publish

Present titles, delivered behavior, acceptance criteria, and blockers before publication. A request to propose a breakdown ends with a draft. If the user explicitly asked to create the issues and the scope is clear, publish within that request without redundant approval; ask about consequential unresolved boundaries first.

Create blocking issues before their dependents so links can use real identifiers. Use the repository's existing relationship convention, or explicit parent and blocker links in the bodies. Verify native relationship support before using an unfamiliar API. Report the created or reused issue URLs and any incomplete operation; check for prior success before retrying. Leave parent content, state, labels, and assignments alone unless their changes are part of the request.
