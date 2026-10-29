---
name: maintain-verification-skill
description: Audit and repair an existing project's verification skill, recipes, and owned harness helpers against source and live behavior. Use when explicitly asked to maintain a verification skill or audit its feature map; supports a full audit or an explicitly bounded feature scope.
license: MIT
metadata:
  opencode/autoinvoke: false
---

# Maintain a verification skill

Keep a project's verification instructions true to the product. Distinguish documentation drift, harness gaps, and product regressions; a passing stale recipe is not sufficient evidence. Adapted from pstack; see [UPSTREAM.md](UPSTREAM.md).

## Scope and outcomes

- Find the existing verification skill by its launch/drive instructions and linked feature map, starting in `.agents/skills/verify-*/` and then existing project conventions. Several plausible targets → ask which one. None → point to `create-verification-skill`; do not invent a target or migrate its location as part of upkeep.
- Default an explicit maintenance audit to the full mapped feature set. If the user requests selected features, keep that scope and label the result partial. Ordinary implementation verification uses affected journeys, not this full audit by default.
- Edit only the target skill, its canonical verification recipes/index, and helpers it owns. In a shared operations guide, edit only the relevant verification sections. Check references and incoming links; do not refactor shared test infrastructure or edit product code without a separate request.
- Preserve the working-tree baseline and unrelated changes. Do not commit, push, open a PR, publish issues, install tooling, or mutate external/shared resources without the corresponding user authorization.
- In a read-only mode, inspect source and propose corrections only. Report the live pass as unperformed; do not call a source-only audit clean.

Report **clean** (all requested coverage completed, no corrections), **changed** (corrections re-proven within requested coverage), or **blocked** (requested coverage or re-proof incomplete). Include any useful partial corrections and product findings even when blocked. Always say full or partial; clean never means untested routes passed.

## 1. Read the map and launch boundary

Read the skill, its canonical index, recipes, and helper invocations. Check missing, duplicate, or dead links against the actual recipe files without generating an inventory document. Identify the launch model, readiness signal, doctor check, evidence location, fixtures, cleanup, and external destinations. A local process may use a shared backend.

Use the project's existing safety rules. An explicit audit supplies a reason for the required bounded live checks, not permission for production access, real accounts, shared-data writes, printing, uploads, payments, or messages. Ask when an unsafe prerequisite is necessary; never disguise a substitute as proof of the real integration.

## 2. Check source correspondence

Read the implementation for each requested feature and return a concise account: user-facing behavior, source entry points, likely drift or none, and a live recipe. Use bounded read-only specialists when independent investigation materially helps; no mandatory per-feature fan-out. Children must not edit, drive the app, or launch further children.

Reconcile overlaps into as few app states as practical. Check cited drift and recent relevant changes for missing user-facing surfaces; require a concrete source path before adding one. A map entry describes expected behavior, not whatever makes the current implementation pass. Preserve intended behavior when evidence suggests a product regression; ask if intent is unclear.

## 3. Exercise the requested coverage

Source review alone cannot complete a live audit. Follow the target skill's launch model: one owned long-lived instance driven serially for a server/UI, or fresh isolated sessions for short-lived commands. One coordinator owns live driving; parallel source readers must not share its session.

- Run doctor before the first drive, for each fresh session when applicable, and after any failed or surprising drive. If a healthy process masks a wedged UI, reset to a known state or relaunch. If doctor itself has drifted, correct it within scope, retry once, and report a remaining failure as blocked.
- Exercise every requested feature at least once and account for its mapped entry points. If only one of several routes was exercised, name the rest as untested; do not call coverage complete. Report unreachable paths with the attempted action and concrete missing prerequisite, not as passes. A missing prerequisite in the recipe is drift.
- Capture actions, resulting state, and important side effects using the recipe's real surface. A different surface or mock boundary cannot prove the requested integration; label what it actually established.
- Clean residue from failed attempts, including files and fixtures, without destroying evidence or interfering with a shared instance. Nothing the run started should outlive its usefulness. Close only owned sessions/processes and never use process-name kills.
- Re-drive every corrected harness/recipe path before accepting it. After final teardown, check that evidence still exists at the named location. Keep sensitive data and credentials out of captures.

## 4. Triage without hiding defects

- **Documentation drift:** descriptions, preconditions, commands, selectors, or entry points are outdated or missing. Correct against evidence and re-exercise the affected recipe.
- **Harness gap:** working public behavior cannot be driven or observed reliably. Repair owned helpers within scope; make them executable and document their invocation. Re-prove the change live. Report gaps requiring broader infrastructure changes instead of silently expanding scope.
- **Product gap:** intended behavior is broken. Report the reproduction and evidence; do not weaken assertions, rewrite expected behavior to match the bug, or fix product code during maintenance.

Update canonical instructions, not duplicate copies. Keep unexercised recipes labeled as such. Do not turn per-run results into committed feature-status tables, audit logs, or task trackers.

## 5. Handoff locally

Re-read changed files, check affected links, helper executability and skill-relative paths, and run `git diff --check`. Report the outcome and full/partial scope, coverage by feature and entry point, corrections and their re-proof, product findings, blocked/untested paths, evidence location, and cleanup result. Keep run notes in ignored artifacts or approved scratch space. Leave any corrections in the working tree; publication is a separate explicit action.
