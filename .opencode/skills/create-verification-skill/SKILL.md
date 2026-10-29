---
name: create-verification-skill
description: Create and prove a portable, project-local verification skill for an app, CLI, service, or library, using the repository's real launch commands, harnesses, and user journeys. Use when explicitly asked to create or set up a verification skill.
license: MIT
metadata:
  opencode/autoinvoke: false
---

# Create a verification skill

Leave a reproducible way for the next agent to drive the real product, observe the result, and clean up safely. Write for an agent reading the instructions cold, mid-task. This skill is adapted from pstack; see [UPSTREAM.md](UPSTREAM.md).

## Scope and authorization

- Read project instructions, the working-tree baseline, and existing verification or operations guidance. Preserve unrelated work and reuse established harnesses before adding helpers or dependencies.
- In Plan or another read-only mode, investigate and propose the recipe in the conversation only. Creating files or running stateful verification requires an agent permitted to do that work; this skill never overrides permissions.
- A request to create and prove the skill authorizes bounded verification on safe, isolated local resources, not production access, shared backend writes, deployment, publication, or unrelated product repairs. A local app can still call a shared or production service: identify its actual destinations before driving it.
- Ask before installing or repairing tooling, supplying credentials, using real accounts or shared data, or triggering external side effects such as printing, uploads, payments, or messages. Never copy secrets into instructions or evidence.
- If the baseline cannot build or start, report the precise blocker. Fix verification scaffolding within scope, not product code without authorization. Do not silently substitute mocks or weaken a journey to obtain a pass.

## 1. Interview the repo, not the user

Answer from code and documentation; ask only for consequential facts you cannot observe:

- **Surface:** what does the user touch: web UI, CLI/TUI, desktop app, API, or library public API? Identify the primary surface and important alternative entry points.
- **Run:** find the documented launch/build command, versions, environment variables, ports, authentication, migrations, and seed data. Distinguish local startup from dependencies in other repositories or external environments.
- **Drive:** inspect existing browser tests, CLI/PTY helpers, HTTP clients, and public-API tests first. Use installed tooling and its current instructions; do not assume a browser, MCP server, or project-specific control command exists.
- **Observe:** identify meaningful evidence: actions and resulting UI state, terminal transcripts, response bodies, exit codes, logs, or independently read stored values.
- **Isolate:** determine whether ports, profiles, data directories, and backend records can be isolated. Name any shared resources and operations that must not run concurrently. Never attach to a personal browser profile or double-drive the user's session.

## 2. Generate the portable entry point

Write `.agents/skills/verify-<project>/SKILL.md`, not a harness-specific skills directory. Check for an existing verification skill before creating a competing one; ask when the intended target is ambiguous. Use standard Agent Skills frontmatter: a lowercase kebab-case `name` matching the directory and a `description` naming the project, surfaces, and relevant change types. Keep it discoverable for ordinary relevant work.

The generated skill must be harness-neutral: refer to capabilities rather than OpenCode tool names, agent roles, or invocation syntax. Do not require other Ghostbox skills to be installed. If a collaborator's harness does not discover `.agents/skills`, document its supported compatibility path or manual loading option rather than duplicating the instructions.

Reuse canonical verification recipes in existing docs. If none exist, use `docs/verification.md` as the launch/safety guide and feature index, with journey files under `docs/verification/`. A project that already keeps recipes beside its skill may retain that convention. Keep one authoritative recipe, linked from the skill; do not copy it into several locations. Update relevant documentation links and add a concise agent-guidance pointer when useful.

The skill and its linked recipes must cover:

- **Selection:** use relevant existing checks and affected journeys for normal changes. Loading the skill is not an instruction to run the whole map or launch a browser. Choose live checks for an explicit requirement, reproduction, or a concrete runtime uncertainty; name the path, expected result, and evidence gap first.
- **Launch:** exact commands, prerequisites, environment selection, and teardown. Readiness means usable, including required initialization, not merely a listening socket. For short-lived CLIs, build once and drive each command in a fresh isolated session. For libraries, use the real public API with controlled fixtures rather than inventing a server.
- **Doctor:** a read-only check of identity and usability: expected build, endpoint, owned process/state, and valid authentication as applicable. Run before the first drive and after surprising behavior; reset or relaunch if the check cannot detect a wedged interaction state.
- **Drive:** real commands and stable handles from this repo, such as roles, accessible names, prompt strings, and public routes. Wait for observable conditions, not arbitrary sleeps.
- **Evidence:** capture the action and result, plus important side effects through an independent read. Do not substitute internal setters or test-only endpoints for the user path being claimed. Use mocks only at an established external boundary and state what they leave unverified. Observe what a dry-run actually skips rather than trusting its name.
- **Cleanup:** stop only processes/sessions the run started, reset only owned fixtures, and clean failed attempts too. Never kill by process name. Name an ignored artifact or approved scratch location separate from disposable runtime state; evidence must survive teardown. Keep credentials and sensitive data out of captures.
- **Helpers:** reuse maintained scripts; add one only for a recurring need. Make supplied helpers executable and document their invocation, dependencies, ownership, and failure behavior. Distinguish paths relative to the repository root from paths relative to the skill directory.

## 3. Seed the feature map

Start with three to five important user-facing features, or fewer for a small project. Link one recipe per feature from the canonical index. Use [the feature-map examples](references/feature-map-example/README.md) for the shape, not their fictional commands.

Each recipe states what the user can do, all known entry points within its scope, required state, exact actions, observable success/failure conditions, evidence, cleanup, and gotchas. Keep implementation inventories out of the map. A missing fixture or prerequisite is a failed or blocked journey, not a reason to remove its assertion.

Mark newly inferred recipes as unverified until exercised. Keep this distinction clear without accumulating per-run history in durable docs. One successful route does not verify alternative routes; report coverage by feature and entry point actually exercised.

## 4. Prove the generated skill

Follow the instructions end to end: launch, doctor, drive one mapped feature, capture evidence, clean up, then confirm that the evidence still exists. One feature is enough for initial proof, not a claim that the whole map works. Clean up after every failed iteration before retrying. Re-drive corrected harness steps.

If safety, tooling, credentials, or permissions prevent the trial, hand off an explicitly unproven draft with the exact blocker; do not call it ready. If a stand-in was used, list the setup and behavior it supplied that remain unverified on the real target. Do not treat passing unit tests or discovery alone as live proof.

Check changed links, skill-relative references, helper executability, and `git diff --check`. Confirm discovery and loading in the available harness where possible; do not claim other harnesses were tested merely because the format is portable.

## Handoff

Report the skill and canonical recipe paths, the journey/entry points actually exercised, evidence location, cleanup result, remaining unverified recipes, and blockers. Explain how to load the skill in the current harness. Point to `maintain-verification-skill` by name for future upkeep; do not invoke it automatically, commit, or publish a PR.
