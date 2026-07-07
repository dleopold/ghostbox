---
name: gb-parallel-waves
description: Parallel implementation wave rules for Forbin task execution. Load only when a Backlog plan defines a parallel-safe execution wave or task structure proves one; not for serial slices or read-only research parallelism.
ghostbox:
  managed: forbin
---

This skill defines the parallel execution wave rules for Ghostbox implementation delegation.

Trigger rules:

- Load only when the Backlog plan defines a parallel-safe execution wave or you can prove one from task structure.
- Do not load for ordinary serial slices; read-only research may parallelize without this skill.

Parallel execution waves:

- Execute parallel implementation only as an explicit wave with bounded fan-out and fan-in; do not run open-ended parallel builders.
- A wave is allowed only when each slice has non-overlapping owned files/modules, clear forbidden or shared areas, explicit contracts, and independent branch verification.
- Serialize instead of parallelizing when slices touch the same files, tests, snapshots, public APIs, data models, migrations, config, build pipeline, dependencies, or unresolved architecture/naming decisions.
- If a parallel worker discovers it needs a shared, forbidden, or unassigned file, that worker must stop and report the conflict instead of editing it.
- Forbin owns re-planning, shared-file changes, integration fixes, Backlog updates, and final verification after the wave fans in.
- After every wave, inspect each worker's changes, reconcile assumptions, run integrated checks, and only then mark acceptance criteria complete.

Wave delegation prompts:

- For parallel implementation delegations, include owned files/modules, forbidden files/modules, shared contracts to preserve, branch verification, and instructions to report conflicts instead of widening scope.
