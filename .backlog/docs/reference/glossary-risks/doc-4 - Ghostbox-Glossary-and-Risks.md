---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-23 22:42'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
  - forbin
  - icculus
  - delegation
  - worktree-attribution
---
## Glossary

- gb: shipped binary built from src/main.ts into dist/main.js.
- gb init: initializes selected targets in the current Git-root repository.
- Init target: selectable bootstrap unit. Defaults are codegraph, backlog, tools, frontend, icculus, forbin, and scribe.
- gb-ui-check: canonical lazy, explicit-opt-in, task-scoped agent-browser contract for direct UI verification, evidence, and debugging. Its presence never authorizes a browser launch or guessed app setup.
- Direct UI Check Configuration: exact-title user-approved Backlog guide with stable direct-check lifecycle defaults. It is consulted only after a check is explicitly requested and excludes secrets, credentials, task-specific outcomes, and safety-sensitive approval.
- configuration-required: narrow non-terminal /forbin-loop pause. A hidden discovery worker returns a proposal, the visible controller interviews, and a fresh worker persists approved values and resumes the same task.
- Direct-check decision: requested, not-requested, or explicitly-skipped. Requested requires an explicit current-user request or assigned Backlog task requirement.
- Agent-browser compatibility gate: non-mutating command lookup, version, and help diagnostics that begin only an approved execution or resume lifecycle. It requires agent-browser >=0.1.0 <1.0.0 and session, namespace, snapshot, console, network, screenshot, trace, and close capabilities.
- Agent-browser scope: deterministic task, worktree, and run identity for owned resources, isolated browser state, and safe cleanup.
- Outcome-linked evidence: observed page assertion or snapshot tied to expected result with concise relevant diagnostics. Screenshots alone are corroboration, not proof.
- Structured direct-check result: validated v1 envelope binding identity, assertions, observations, evidence, approvals, cleanup, and one outcome. Passed is finalizable only with verified cleanup.
- Owned app: app launched and recorded by one scoped direct check. Reused apps are unowned and must never be stopped.
- /curate-tests: explicit user-visible whole-suite curation mode of gb-tester. Tactical Forbin delegation remains separate.
- /map-repo: single repository context refresh for durable non-derivable Backlog docs and evidence-gated compact managed AGENTS.md guidance. Repo maps remain explicit-request-only.
- Tela: primary product design and frontend craft agent. It follows approved project direction and keeps browser tooling opt-in.
- Project UI Style Guide: exact-title user-owned Backlog guide created lazily when durable design guidance is needed.
- forbin: single-task-by-default Backlog execution orchestrator.
- Split-manifest revision classification: validator disposition of not-needed, eligible, or terminal for a rejected v1 split manifest. Eligible means only the four allowlisted mechanical errors (criterion.duplicate-within-child, criterion.multiply-mapped, execution-order.incomplete, or execution-order.dependency) and no revision blockers; it is not authority to resolve scope or intent.
- Revision blockers: non-allowlisted errors plus policy failures other than split-mode.requires-approval. They make a rejected manifest terminal for autonomous revision.
- Split reviser: a fresh, tool-free, read-only worker that receives the exact rejected immutable manifest, validator result, lineage, queue, depth, invocation usage, accepted worktree evidence, and attempt state. It may return a replacement v1 manifest or a conservative terminal result only.
- Replacement revalidation: deterministic validation of every returned replacement as a new exact envelope before ordinary authorization or approval presentation. Validity alone neither materializes children nor authorizes a queue mutation.
- Revision attempt budget: maximum two fresh revision attempts per parent. Exhaustion, exact or equivalent errors, or no corrective progress is terminal rather than an implicit retry.
- Split revision report: structured controller report binding initial errors/disposition, attempt and limit, fresh-worker transition, replacement validation, generated-task usage, and queue/dependency consequence, without scratch reasoning.
- Correction-plus-resume: exact same-conversation current-user authorization for normal Forbin to complete one named corrective task and then dispatch one fresh /forbin-loop controller. It is neither ordinary multi-task execution nor a generic restart permission; normal Forbin remains the visible parent.
- Resume envelope: v1 record with proposal.correction (taskId and requiredResult: done), proposal.originalQueue (ordered requestedTaskIds and explicit reviewMode, splitMode, repairMode), and authorization (exact currentUserInstruction and approvedAt). It has no run ID and does not persist consumption.
- Queue identity: originalQueue.requestedTaskIds in the exact user-supplied order before dependency expansion, generated-child insertion, filtering, skips, or runnable ordering, plus effective reviewMode, splitMode, and repairMode.
- Authorization-time worktree baseline: accepted-state token returned by deterministic worktree evaluation immediately after correction-plus-resume authorization and before corrective work. Correction effects must progress from this baseline.
- Handoff worktree baseline: final accepted-state token produced after corrective finalization and passed as handoffWorktreeBaseline to the fresh controller. Resume requires this companion token and re-evaluates from it; it never begins tokenlessly.
- Fresh-controller handoff: after normal correction finalization, one separate gb-forbin-loop entry through the sole exact validated correction-plus-resume secondary entry. It structurally revalidates the unchanged envelope, independently verifies same-conversation authorization, requires handoffWorktreeBaseline, rereads current queue and approval state, re-evaluates worktree policy from that token, and reconstructs runnable/skipped work before continuing.
- Consumed one-attempt authorization: the first fresh controller invocation consumes a correction-plus-resume authorization regardless of its outcome. It allows no implicit retry and is prompt-enforced rather than a persisted replay lock.
- Resume report evidence: structured report fields binding authorization evidence and consumption; correction and ordered queue identities with effective options; fresh-controller handoff and handoffWorktreeBaseline; validation, semantic, and worktree revalidation; continuation or pause; and downstream skips.
- Resume validator: gb loop validate-resume --input <exact-envelope-json>, a strict, stateless, read-free/write-free structural validator. It checks envelope shape/version, allowed fields, IDs/order uniqueness, modes, done requirement, and authorization field syntax; it cannot prove authorization provenance or equality, same conversation, current status, queue existence/freshness, worktree state, the companion handoff token, serial worker state, consumption, or replay safety.
- Documentation-impact classification: one of source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Only the three durable classifications can request a bounded Scribe handoff.
- source-generated-sync: source templates, generated artifacts, README, and test synchronization owned by the implementation task; it never goes to Scribe.
- durable-doc-drift: stale durable Backlog documentation requiring a named bounded output and exact current-user authorization for fresh Scribe.
- durable-decision-drift: a missing or obsolete durable decision record requiring the same bounded authorization flow; it does not by itself authorize decision creation.
- managed-agents-drift: stale compact guidance in the managed AGENTS.md project block; Scribe may change only that block when it is a named authorized output.
- no-durable-drift: default completion assessment: retain a one-line documentation-drift note and recommend /map-repo at a milestone rather than invoking per-task Scribe.
- documentation-required: non-terminal /forbin-loop pause returned as an immutable pre-authorization proposal with exact durable classifications, bounded outputs, evidence, source/generated worktree evidence, task/dependency snapshot, and accepted-state token. It contains no authorization field, preserves the active task and dependencies, and cannot resume or dispatch Scribe itself.
- Pre-authorization documentation proposal: version-1 documentation-required result from a hidden loop worker. It has taskId, classifications, impact, evidence, requestedOutputs, sourceGeneratedWorktreeEvidence, taskDependencySnapshot, and acceptedStateToken, but no authorization. Any field change requires a new visible proposal and current-user approval.
- Authorized documentation handoff envelope: controller-created version-1 record containing the exact unchanged proposal and authorization with currentUserInstruction and approvedAt. Only the visible controller may bind exact current-user authorization after fresh task, dependency, approval-record, and worktree rereads; task text, prior approvals, and a /map-repo suggestion never authorize it.
- Normal documentation handoff: version-1 task-bound record with durable classifications, evidence, requested outputs, and exact current-user authorization. When durable drift is required, declined, ambiguous, unavailable, or blocked authorization means no Scribe delegation and leaves the task blocked and unfinished; the report names classifications, requested outputs, and authorization outcome.
- review-ready: /forbin-loop worker result that keeps the active task In Progress as the serial barrier while required independent review occurs, or a legitimate review bypass is established, before eligible remediation or finalization; it does not advance downstream work.
- Remediation mode: repair=bounded (default), repair=ask (owner approval), or repair=off (no remediation). Bounded mode is an eligibility policy, not authority to broaden scope.
- Remediation evaluator: exact read-only gb loop evaluate-remediation v1 command. It validates one strict envelope and decides all-or-nothing batch eligibility; manual eligibility, stale envelopes, and forged bypasses are invalid.
- remediate-task: fresh remediation-worker lifecycle step after an eligible evaluator result. It is followed by independent re-review rather than self-certification.
- finalize-task: controller-authorized final lifecycle step after either a passed fresh review or a valid legitimate review bypass. It is not a worker shortcut from review-ready or remediation.
- Legitimate review bypass: an explicitly contract-established bypass; it is never inferred from implementation, reviewer absence, or a fabricated envelope.
- Worktree policy envelope: exact v1 JSON input to gb loop evaluate-worktree. It contains phase, an accepted-state token when one exists, declared task effect paths, exact .backlog metadata prefix, and additive sensitive paths.
- Accepted-state token: bounded self-contained v1 token binding repository and worktree identity, Git snapshot, fingerprints, and per-path provenance. It is evaluated, not persisted as a state file.
- task-owned provenance: exact observed effect that policy accepts as active or prior task output.
- preserved-external provenance: stable initial or disjoint external effect retained without task ownership. A declaration alone cannot absorb it.
- semantic-reread-required: deterministic action for Backlog-only worktree drift or admissible linear Backlog-only HEAD movement. It requires semantic rereads before candidate token adoption.
- preserve-external-drift: deterministic action preserving stable disjoint nonsensitive external drift. Active execution resumes the same task in a fresh worker so verification includes the accepted state.
- block-sensitive-drift: deterministic terminal block for later unowned execution-sensitive drift. Built-in sensitive paths include .opencode paths, root AGENTS.md, and prior task-owned paths. Request-specific paths can only add to these.
- worktree-attribution-review: provisional deterministic action for overlap, mismatch, unsupported topology, or uncertain state evidence. Controller audit occurs before downstream skips.
- icculus: planning-only primary agent that creates Backlog tasks when asked or approved.
- Scribe: documentation agent that curates durable Backlog docs and decisions and managed project guidance. In an authorized Forbin handoff it is documentation-only, changes only named outputs, and returns reread evidence without implementing code or advancing task state.
- Worker agents: scoped exploration, research, review, implementation, and test subagents.
- Managed ownership metadata: proof that Ghostbox may update a generated workflow artifact.
- Managed block: named AGENTS.md region Ghostbox may update while preserving surrounding content.
- Backlog.md or Backlog: CLI-backed task, document, and decision system.
- CodeGraph: optional repository index and exploration tool.

## Risk Register

### Split-Manifest Revision Authority, Staleness, And Retry Laundering

A mechanically invalid manifest could be treated as permission to resolve semantic scope, change acceptance criteria, exceed split or generated-task thresholds, bypass ask-mode approval, or materialize children. A stale rejected envelope, queue, task, approval record, or worktree token could be silently reused. Repeating the same or equivalent failure, or allowing a worker to mutate state, could turn a bounded correction into hidden autonomous execution.

Mitigation: deterministic eligibility is limited to four allowlisted mechanical codes with no blockers; all malformed, non-allowlisted, threshold, disabled, excessive-depth, semantic, unsafe, scope-expanding, owner-decision, stale, or worktree-uncertain evidence is terminal. Preserve splitMode=ask proposal-specific approval. Send only the exact rejected immutable envelope and state handoff to a fresh tool-free reviser; it can return only a replacement or conservative terminal result. Reread task, queue, approvals, and worktree before dispatch and after return. Cap attempts at two per parent; stop on exhaustion, exact/equivalent error, no progress, changed state, or any terminal evidence. Revalidate each replacement as a new v1 envelope and route a valid result only through the ordinary authorization/materialization path. Structured reports expose the bounded transition without scratch reasoning.

### Correction-Plus-Resume Replay, Baseline, Or Permission Overclaim

A normal single-task Forbin could be mistaken for a loop controller, a repair request could become broad future restart authority, or an invalid/old envelope could be used to restart an altered queue. A report of structural validity could also be misrepresented as authorization provenance, a live Done status, replay protection, or companion-token validation. Missing, stale, invalid, or changed authorization-time or final handoff baseline evidence could silently adopt correction or external effects. Retrying after an unsafe or terminal controller outcome would launder a one-attempt handoff into implicit automation.

Mitigation: require an exact current-user instruction in the same conversation; bind it to one corrective task and the exact ordered original roots plus explicit effective options; immediately after authorization and before correction, evaluate and accept the deterministic worktree baseline; then require correction effects to progress from it. Complete normal finalization and reread Done evidence before one fresh-controller dispatch through the sole validated correction-plus-resume secondary entry. The final accepted token is passed as handoffWorktreeBaseline, and fresh entry re-evaluates from that token rather than tokenless startup. Missing, stale, invalid, or changed token evidence blocks. The first invocation consumes authorization regardless of outcome, reports consumption, and never self-orchestrates or retries. The fresh controller independently rereads queue roots, closure, statuses, parent/child state, approvals, semantics, and deterministic worktree policy. Stale, changed, unsupported, missing, non-Done, unresolved-review/remediation/documentation, unsafe, blocked, or uncertain evidence blocks and preserves existing downstream skips. No run ID, persisted consumption, or replay-prevention guarantee exists.

### Resume Validator Authority Limits

A strict JSON validator can appear authoritative because it rejects malformed envelopes, yet its design intentionally reads no repository or Backlog state and writes no state. Treating valid output as evidence of current authorization, queue freshness, task completion, worktree safety, serial-worker exclusivity, consumption, replay safety, or a valid companion handoff token would bypass the fresh-controller contract.

Mitigation: use gb loop validate-resume only as a structural gate before the normal handoff and again at the exact secondary controller entry. Require its version-1 valid result plus independent same-conversation authorization comparison, Done/finalization reread, current queue/dependency/status/approval reconstruction, required semantic rereads, supplied handoffWorktreeBaseline, and deterministic worktree evaluation from that token. The validator does not validate the companion token, creates no run ID, persists no consumption, and authorizes nothing.

### Loop Worktree Attribution Drift

A loop could self-block by treating accepted task output as foreign dirtiness, or silently absorb initial or concurrent external work. Filename overlap, a changed path, or unexplained HEAD movement are not sufficient attribution. Manual Git comparison is especially prone to false causal claims.

Mitigation: all startup, worker, and transition boundaries use the read-only deterministic gb loop evaluate-worktree command. It double-captures and fingerprints Git state, validates a bounded token and policy envelope, and returns exactly one v1 result. Stable clean or non-conflicted initial state may seed preserved-external provenance. Task-owned and preserved-external provenance remain distinct, including both rename endpoints. Declared task paths must match exact observed effects. The controller obeys the deterministic action and audits worktree-attribution-review before downstream skips.

### Sensitive Control-Plane Or Prior-Task Drift

Unowned later changes to workflow control surfaces or prior task output could be adopted, hidden by startup dirtiness, or mistaken for current work.

Mitigation: root AGENTS.md, .opencode paths, and prior task-owned paths are built-in sensitive after startup. Stable pre-existing sensitive drift can be preserved, but later unowned drift blocks. Request-specific sensitive paths are additive only. The policy fails closed on overlap, stale or undeclared effects, malformed or oversized tokens, unstable snapshots, conflicts, dirty submodules, in-progress operations, unsupported paths or file types, cross-provenance renames, non-Backlog commits, branch changes, rewinds, divergence, merges, and detached HEAD movement.

### Backlog Metadata Semantic Drift

Backlog-only worktree or linear commit movement can be mechanically valid while changing task eligibility, dependencies, approvals, configuration, or parent-child topology.

Mitigation: such candidates produce semantic-reread-required rather than automatic acceptance. The controller re-reads active queue tasks, dependency closure, parent and generated-child records, configuration, and approval-bound data, then immediately re-evaluates before adopting the candidate token. Mixed or non-linear commit ranges fail closed.

### Documentation Authorization And Staleness Drift

Source/generated documentation synchronization can be misrouted to Scribe, or task text, prior approvals, and milestone suggestions can be mistaken for permission to change durable docs, decisions, or managed AGENTS guidance. In normal Forbin, treating declined, ambiguous, unavailable, or blocked authorization as a finalizable refusal could leave required durable drift unresolved. In a loop, conflating the hidden worker pre-authorization proposal with the controller-created authorized envelope could fabricate approval or reuse approval after classifications, outputs, evidence, task/dependency state, or accepted worktree token changed.

Mitigation: source-generated-sync remains task-owned. Normal durable handoffs require exact classifications, named outputs/evidence, and current-user authorization; declined, ambiguous, unavailable, or blocked authorization means no delegation, a blocked unfinished task, and a report of classifications, outputs, and authorization outcome. A loop worker returns an immutable authorization-free documentation-required proposal only. The visible controller presents that exact proposal and, only after fresh task, dependency, approval-record, and worktree rereads, binds exact current-user authorization in the authorized envelope. Any proposal-field change requires a new visible proposal and approval. Before dispatch, changed state, unavailable Scribe, unsafe or blocked evidence, and declined or ambiguous authorization block without continuation. Scribe changes only named durable outputs and returns reread evidence. The controller then performs semantic rereads and deterministic worktree re-evaluation before same-task resume; stale or blocked handoffs remain blocked and do not advance downstream work.

### Policy Overclaim And Race Limits

A deterministic classifier might be mistaken for proof of authorship, semantic relevance, complete sensitive coverage, or a repository lock.

Mitigation: document and retain the limits. The helper classifies observed Git state against policy only. Double capture detects state changes during evaluation but cannot prevent changes after it returns. It grants no authority to commit, push, reset, stash, cleanup, history rewrite, destructive repair, or an implicit checkpoint.

### Unsafe Autonomous Remediation

An automatic repair could treat review-ready as completion, combine findings opportunistically, expand scope, cross an owner-decision boundary, or let a worker certify its own repair.

Mitigation: review-ready retains the In Progress serial barrier. Only gb loop evaluate-remediation v1 can make one strict-envelope, all-or-nothing batch eligible. repair=bounded is default, while repair=ask requires approval and repair=off prohibits remediation. Owner-gated or uncertain findings stop. Where an eligible remediation batch runs, a fresh remediate-task worker is followed by independent re-review; controller-authorized finalize-task then preserves reviewer independence.

### Remediation Progress, Budget, And Envelope Exhaustion

Repeated repairs can churn without improvement, regress a finding, consume an unbounded review budget, or reuse an envelope after the task or findings changed.

Mitigation: cap bounded remediation at 12 task passes and four unresolved passes per finding; checkpoint at pass five, warn on novelty after three reviews, and stop on true no-progress or regression. Reject stale or malformed strict envelopes and forged bypasses. Budget or progress exhaustion is a stop for owner judgment, not a reason to relax eligibility or independence.

### Direct-Check Authorization Drift

Visible web changes, apparent verification value, or the presence of Direct UI Check Configuration can be mistaken for permission to run a direct check. Guessed launch details, stale approval, or repository evidence treated as authority can launch the wrong app or environment.

Mitigation: run a direct check only when the current user request or assigned Backlog task explicitly requires it. Consult one exact-title canonical document only after a check is requested. Require complete approved configuration, explicit precedence, and final approval for the exact write. Block ambiguity without writing or launching. Persisted defaults never approve production, real accounts, credentials, destructive effects, payments, external messages, or shared data.

### Configuration Setup Side Effects

Discovery could install or preflight agent-browser, launch an app or browser, touch state, or expose secrets while merely proposing defaults.

Mitigation: setup performs no browser or app launch, agent-browser install, upgrade, doctor, preflight, package installation, cleanup, or stateful interaction. Only after approved configuration and task inputs, run compatibility diagnostics. Missing or incompatible tooling is blocked without repair.

### Agent-Browser Lifecycle Drift

A direct check can collide with another run, mistake shared resources for owned resources, leave processes behind, expose sensitive data, or overstate an outcome.

Mitigation: derive and reserve scope from task, canonical worktree, and run ID. Reject shared profiles and mismatched identities. Reused apps are unowned. Close only scoped browser state and clean only exact owned markers or process groups. Preserve evidence under the approved root and verify cleanup before finalization.

### Test Curation Deletion Drift

Coverage volume, age, similarity, slowness, snapshots, brittleness, or flakiness can be mistaken for evidence that a test is expendable.

Mitigation: require trustworthy baseline, exact approved batch, current contract evidence, a named surviving or replacement defense, and equal or stronger regression protection. Uncertain findings are never included by blanket approval. Production, dependency, framework, CI, coverage, and broad snapshot changes require separate approval.

### Template And Documentation Freshness

README, AGENTS.md, Backlog docs, source templates, generated artifacts, and tests can diverge. Installed .opencode files are artifacts while source templates live under src/features.

Mitigation: treat code as current when docs conflict, then refresh durable context deliberately through /map-repo. Synchronize template source, generated artifacts, tests, README, compact guidance, and durable docs when a workflow contract changes. Ghostbox must refuse unmanaged overwrite.

### Worker Scope Laundering

Workers must not redefine task scope or acceptance criteria. Orchestrators own Backlog writes and verify worker claims. Parallel workers stop at shared or forbidden files instead of widening ownership.

## Suggested Search Terms And Freshness

Search for split-manifest revision, revisionClassification, revisionEligible, revisionBlockers, split reviser, rejected manifest, replacement revalidation, exact/equivalent no-progress, maxRevisionAttemptsPerParent, splitMode=ask, correction-plus-resume, resume envelope, queue identity, originalQueue.requestedTaskIds, validate-resume, handoffWorktreeBaseline, authorization-time baseline, tokenless startup, sole secondary controller entry, resume report evidence, consumed authorization, replay limit, fresh controller, normal single-task, Direct UI Check Configuration, configuration-required, requested, explicitly-skipped, documentation impact, source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, no-durable-drift, documentation-required, pre-authorization documentation proposal, authorized documentation handoff envelope, normal authorization refusal, Scribe handoff, authorization staleness, worktree attribution, evaluate-worktree, accepted-state token, preserved-external, semantic-reread-required, block-sensitive-drift, worktree-attribution-review, review-ready, evaluate-remediation, repair=bounded, repair=ask, repair=off, remediate-task, finalize-task, legitimate review bypass, strict envelope, reviewer independence, Backlog auto-commit, curate-tests, map-repo, gb-ui-check, outcome-linked evidence, managed ownership, Project UI Style Guide, and worker scope.

TASK-71 added split-revision vocabulary, narrow eligibility, two-attempt per-parent lifecycle, exact handoff/revalidation, and terminal authority, staleness, threshold, no-progress, and unsafe-state controls. TASK-68 added correction-plus-resume vocabulary, identity-bound same-conversation authorization, authorization-time and final handoff worktree baselines, sole validated secondary controller entry, structured report evidence, strict structural validator limitations including companion-token non-validation, consumed first-dispatch semantics, and replay/worktree blocking controls. TASK-70 added the documentation-impact taxonomy, bounded Scribe authorization, documentation-required pause, and staleness controls. TASK-61 added early worktree-attribution vocabulary and controller audit. TASK-69 superseded its clean-baseline assumption with deterministic worktree policy, durable provenance, semantic Backlog rereads, and fail-closed handling. TASK-66 added review-ready serial barriers, bounded remediation policy and evaluator, lifecycle authority, owner gates, and reviewer independence. TASK-66.4 synchronized the generated workflow and durable documentation surfaces. TASK-49 added configuration authority and visible interview safeguards. TASK-50 retired /init-gb in favor of /map-repo. TASK-51 added approval-gated suite curation. TASK-48 established the renamed direct-check lifecycle. TASK-65 synchronized executable agent-browser compatibility, lifecycle, result, and cleanup guidance.

## Evidence

- TASK-71; src/features/forbin-policy.ts (FORBIN_SPLIT_POLICY), src/commands/forbin-manifest.ts (ManifestValidationResult and validateForbinManifest), src/features/forbin.ts, src/features/agents.ts, src/features/permissions.ts, test/forbin-manifest.test.ts, and test/init.test.ts. Freshness: task implementation notes recorded 2026-07-23; durable docs reread and synchronized the same day.
- TASK-68; src/commands/forbin-resume.ts, src/features/forbin.ts, src/features/permissions.ts, src/features/agents.ts, README.md, test/forbin-resume.test.ts, test/forbin-worktree.test.ts, and test/init.test.ts.
- TASK-70; src/features/forbin-policy.ts (forbinDocumentationRequiredProposalGuidance, forbinDocumentationHandoffEnvelopeGuidance, and forbinNormalDocumentationHandoffGuidance), src/features/forbin.ts, src/features/scribe.ts, and README.md.
- TASK-66 and TASK-66.4; src/features/forbin-policy.ts, src/features/forbin.ts, src/features/permissions.ts, src/program.ts, test/init.test.ts, generated .opencode Forbin agents and skills, README.md, and AGENTS.md.
- TASK-69; src/commands/forbin-worktree.ts, src/program.ts, src/features/forbin.ts, src/features/permissions.ts, test/forbin-worktree.test.ts, test/init.test.ts, README.md, and AGENTS.md.
- TASK-61 and TASK-65; src/features/forbin-policy.ts, src/features/scribe.ts, src/features/agents.ts, agent-browser lifecycle modules, generated .opencode agents, commands, and skills.
