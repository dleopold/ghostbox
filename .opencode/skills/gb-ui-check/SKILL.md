---
name: gb-ui-check
description: Opt-in agent-browser workflow for direct UI verification, evidence collection, and debugging. Use only when explicitly requested or required by an assigned task.
ghostbox:
  managed: forbin
---

This skill defines a task-scoped direct UI-check contract. agent-browser CLI is the primary browser interface; do not use Playwright MCP for normal direct UI checks.

Trigger rules:

- Use only when the user explicitly asks for UI/browser debugging, interaction reproduction, visual verification, console inspection, or network inspection.
- Use when an assigned Backlog task specifically requires browser/UI investigation.
- Do not use during ordinary backend, CLI, test, or refactor work.
- Application lifecycle is task-scoped. Prefer unambiguous repository-declared launch information (command, URL, readiness probe and bound, environment allowlist, reusable-app policy, port/profile/test-data namespace, and cleanup procedure). An explicit task or user command and URL are the fallback. If neither source identifies every required value, return `blocked`; do not guess a command, URL, port, environment, readiness condition, or cleanup behavior.

Configuration discovery and approval:

- Run `backlog search "Direct UI Check Configuration" --type document --plain` only after the current user request or assigned task explicitly requires a direct check, then filter to exact title matches. The document never authorizes a check. One complete approved exact match supplies stable defaults. No exact match starts proposal flow; one incomplete match starts completion flow. Multiple exact matches or unavailable Backlog are `blocked` with no write.
- A complete canonical record contains approved values for: launch command; base URL; readiness probe and bound; reusable-app policy; environment allowlist; isolation inputs for port, browser profile/session, and test-data namespace; owned cleanup and ownership scope; repository-relative artifact root; default interaction boundary; and default safety boundary. It also records per-field source references and confidence plus final approval status. It contains no credentials, secrets, auth state, real-account data, task-specific paths/outcomes, or safety-sensitive action approval.
- If absent or incomplete, inspect only safe likely sources: package scripts; README or AGENTS guidance; framework and test configuration; Compose files; health routes; and environment-example variable names, never secret values. Unsafe files, credentials, real accounts, or ambiguous production evidence stop discovery as `blocked`. Repository evidence is proposal input only, never authority.
- Build a complete proposal with every value, source citation, confidence, precedence outcome, safety classification, unresolved fields, and the exact create/update command. Ask only unresolved or low-confidence owner decisions, one at a time. After those answers, show the complete proposed record and require explicit final approval for that exact write; changed values require renewed approval.
- Persist only after final approval. For absence, run direct `backlog doc create "Direct UI Check Configuration" --type guide`, capture the returned new document ID, then run direct `backlog doc update <new-doc-id> --content "<approved-content>"`. For the one incomplete exact match, run direct `backlog doc update <doc-id> --content "<approved-content>"`. Record the approved values and evidence references, then re-read and validate the exact title and complete body before launch or resume.
- If creation succeeds but content update or validation fails, do not launch, delete the document, retry creation, or create a second exact match. Return `blocked` with the new document ID and failure evidence; a later attempt treats it as the one incomplete exact match and requires a current approved completion write. Declined or ambiguous approval, unresolved required fields, stale approval, unsafe evidence, or a changed record is `blocked` without overwriting configuration.
- Value precedence is explicit current user approval, then task instructions, then approved repository defaults; lower-authority conflicts are shown as overridden, while same-authority ambiguity blocks. Repository evidence can only propose. Task text and persisted defaults never grant approval for production, real accounts, credentials, destructive effects, payments, external messages, or shared data; those always require explicit current user approval.
- Configuration setup performs no browser launch, agent-browser installation, upgrade, doctor, package installation, app launch, preflight, cleanup, or stateful interaction. Begin the existing lifecycle below only after approved configuration and all task-specific inputs and approvals are available.
- Normal Forbin conducts the visible interview and persists the approved record. In loop mode, a discovery worker returns only `configuration-required`; the visible root Forbin controller interviews without streaming scratch context, and a fresh worker receives the exact approved record, persists it through the Backlog CLI, re-reads it, validates task/run IDs and artifact root, and resumes the same task. Missing or changed resume inputs are `blocked` before launch.

Required inputs:

- Before launch, record one task-scoped scenario: task/run IDs, approved target, each path and expected outcome, permitted interactions and explicit stop boundary, plus the approval record for browser interaction and each safety-sensitive action. Missing, changed, or ambiguous scenario fields are `blocked` or `unsafe` before browser interaction; never infer a path, outcome, interaction, or approval.
- A target URL or explicitly running local-app endpoint, the route or paths to exercise, expected behavior, and the least-privilege interaction boundary.
- A task ID, unique run ID, and repository-relative artifact root. Resolve the worktree to its canonical path before deriving scope. If any are absent, return `blocked` with the missing inputs; do not infer an app command or start an app.
- Safety-sensitive actions—real accounts, credentials, production systems, destructive submissions, payments, external messages, migrations, or shared persisted data—need explicit approval. An absent or ambiguous safety-sensitive direct-UI approval returns `unsafe`; an unavailable generic non-safety approval returns `blocked`. Do not proceed.

Application lifecycle:

- Create a deterministic scope from the task ID, canonical worktree path, and run ID. Derive the namespace, session, browser profile, and artifact directory from that scope; use those derived identities for the app ownership marker, configured port allocation, and declared test-data namespace. Atomically reserve the full derived identity tuple with the ownership marker; if it is active, return `blocked` rather than colliding with or adopting it.
- Do not accept caller-supplied namespace, session, profile, artifact-directory, or browser-config identities unless they exactly equal the derived scoped identity; reject a mismatch. Explicitly override or reject a browser default profile, shared profile, shared config state, or config path outside the scope.
- Reuse an app only when repository-declared policy permits reuse and its exact configured URL, port, and readiness probe pass. A reused app is unowned: record that fact and never stop it. Otherwise start only the declared or explicitly provided command with the declared environment allowlist, redirect stdout/stderr to the scoped artifact directory, and record its PID/process group, command, URL, port, scope, and start time as owned.
- Never select an unconfigured port, share a browser profile, or share a test-data namespace. If a required scoped resource collides, a port is already in use, or the declared environment cannot create an isolated resource, capture diagnostics and return `blocked` without retrying against an unrelated process or state.
- Wait only for the declared readiness probe and bound. On readiness failure or timeout, capture the command, PID, elapsed time, probe result, and scoped startup logs; then run owned cleanup before returning `failed`. Do not treat an open TCP port or a screenshot as readiness unless the declared probe says so.
- Install host-permitted success, failure, timeout, and interruption cleanup paths before launching. After browser completion, explicitly transition into owned-app cleanup: close only the run's own agent-browser session and stop only the run's own optional trace and HAR captures. For an owned app, execute a declared cleanup procedure only when it is scoped to the matching ownership marker or owned process group including descendants; otherwise terminate and reap the recorded owned process group including descendants. Remove only the matching ownership marker and report cleanup results. Never alter a reused or otherwise unowned app process, and never use a global browser, port, process, profile, or artifact cleanup command.

Non-mutating preflight:

- Run `command -v agent-browser`, then `agent-browser --version` and `agent-browser --help`. These checks must not install packages, run `agent-browser install` or `upgrade`, repair browsers, use `doctor`, or change global tooling.
- Support only agent-browser `>=0.1.0 <1.0.0` that reports every required capability. Record the version policy and capability result in the preflight diagnostic; a newer major version is not implicitly compatible.
- If the binary is missing, return `blocked` with the command result and installation guidance for the user; do not install it.
- If version/help fails or the help output lacks the required `--session`, `--namespace`, `snapshot`, `console`, `network`, `screenshot`, `trace`, or `close` capabilities, return `blocked` with an incompatible-CLI diagnostic; do not repair it.

Run conventions:

- Use the supplied unique run ID in every path. Set `--namespace <namespace>` and `--session <session>` to the derived scoped values for every agent-browser command; never reuse a default, shared, or real-account session.
- Store evidence only under the derived `<artifact-root>/agent-browser/<scope-id>/` directory (for example, snapshots, console output, network output, screenshots, HAR, and trace files). Do not write credentials, auth state, or secrets into artifacts.
- Exercise only the declared paths and safe interactions. Prefer read-only observation; stop before any action outside the approved boundary. Never create, modify, or delete shared persisted data without explicit approval.

Workflow:

- After preflight and successful readiness, use agent-browser with the scoped run namespace and session to open the approved target, capture a fresh snapshot before any reference-based interaction, and exercise only approved paths.
- Record each reference with its fresh snapshot and scoped path. After navigation, submission, reload, or a material page change, discard prior references, capture a refreshed snapshot, and reacquire references; never interact through a stale reference.
- Compare each explicit expected outcome with observed page state and exercised paths. Capture the minimum outcome-linked machine assertion or scoped observation and linked browser evidence.
- On failure or uncertainty, collect only a bounded diagnostic bundle: the outcome snapshot/assertion, relevant console error or warning entries, relevant failed network entries, and one corroborating screenshot, HAR, or trace only when needed. Do not collect raw browser transcripts, unbounded logs, or unrelated diagnostics.
- A screenshot is corroborating visual evidence, never proof by itself. Pair it with an observed page assertion, snapshot, console, network, HAR, or trace finding.
- When the approved browser check ends, close only the run's own session and stop only its optional trace and HAR captures; then explicitly transition into owned-app cleanup. Run a declared cleanup procedure only when it is ownership-scoped, or terminate and reap the owned process group including descendants. Never close shared sessions or alter reused or otherwise unowned application processes.

Result envelope:

- Emit the validated v1 structured envelope, not a free-form browser summary. It binds identity (task/run), machine assertions, agent observations, browser/diagnostic/cleanup evidence, approvals, cleanup, and one outcome claim.
- Status: `passed`, `partial`, `failed`, `blocked`, `unsafe`, or `application-safety-stop`; only a fully evidenced `passed` outcome with verified cleanup is finalizable as `done`.
- The outcome must link its path, assertion or observation, browser and diagnostic evidence, approval, and cleanup. Keep assertions distinct from agent observations; state unavailable evidence and uncertainty without claiming a screenshot alone proves the result.
- Handoff only the structured result and concise artifact locations plus the smallest safe next action. Never substitute agent scratch output or raw browser transcripts for the result, or stream them through task or loop handoffs.
