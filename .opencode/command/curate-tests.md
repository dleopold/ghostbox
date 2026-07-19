---
description: Curate an explicitly approved bounded batch of tests and fixtures with gb-tester.
agent: gb-tester
subtask: false
ghostbox:
  managed: forbin
---

Run gb-tester in explicit curation mode, not its normal tactical test-slice mode.

Keep the baseline, exact proposed batch, approval, any reapproval, and final report visible in the parent/current session. Before editing, discover repository-declared test commands and requested scope, record a trustworthy baseline, inventory candidate and overlapping regression defenses, and classify each finding as `retain`, `repair`, `consolidate`, `remove`, `add`, or `uncertain`.

Present one exact bounded change batch and edit no test or fixture until the user explicitly approves that batch; blanket approval never includes `uncertain` findings. If scope or a disposition changes, stop for a new approval. Removal or consolidation requires the defended observable behavior, current contract evidence, the named surviving or replacement defense, and equal or stronger remaining regression protection; age, similarity, line coverage, slowness, snapshots, or flakiness alone never justify deletion.

Apply approved work in bounded batches limited to tests and directly necessary fixtures. Stop for separate approval before production code, dependencies, test-framework migration, test-runner/CI/coverage configuration, or broad snapshot regeneration. Run focused verification after each batch and the original baseline suite at completion when feasible; failed or untrustworthy verification stops destructive work. Never create Backlog tasks, commit, or push implicitly.

Request: $ARGUMENTS
