---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-23 22:40'
tags:
  - ghostbox
  - workflows
  - conventions
  - verification
  - safety
  - generated-files
  - forbin
  - loop
  - icculus
  - delegation
  - worktree-attribution
---
## Development Commands

Use pnpm. The lockfile and package metadata declare pnpm 9.15.9 and Node >=20.

- Install: pnpm install.
- Run source CLI: pnpm dev -- init --help or pnpm dev -- init [targets...]. Place options before variadic targets.
- Model UI and scripts: pnpm dev -- model, model list, set, unset, set-default, and set-small.
- Verify: pnpm check, pnpm typecheck, and pnpm test. Run pnpm build when changing CLI entrypoints, build configuration, emitted package shape, or default init surface.
- Focused worktree policy tests: pnpm vitest run test/forbin-worktree.test.ts.
- Focused generated workflow tests: pnpm vitest run test/init.test.ts -t forbin templates.

Biome owns lint and format with tab indentation.

## Init Target Contract

When changing user-facing init behavior, update applicable target types, registry, defaults, Commander help, source templates, regenerated .opencode artifacts, test/init.test.ts, README, durable docs, and compact managed AGENTS.md guidance. External command preflight applies only to selected features whose command is non-null, currently Backlog. CodeGraph remains optional.

Default target order: codegraph, backlog, tools, frontend, icculus, forbin, scribe.

- frontend: Tela plus gb-frontend-design. Browser work is explicit opt-in through gb-ui-check.
- icculus: planning-only workflow plus /interrogate.
- forbin: single-task execution, explicit /forbin-loop, tactical workers, review-ready bounded remediation, /curate-tests, commit commands, and lazy UI-check, parallel-wave, and remediation skills.
- scribe: durable Backlog documentation, lazy Project UI Style Guide, and /map-repo as the single context refresh. It does not install /init-gb.

## Forbin Loop Worktree Attribution

/forbin-loop is serial. At startup and every worker or transition boundary, the controller runs the read-only command gb loop evaluate-worktree with one exact v1 JSON policy envelope. Do not substitute manual status, filename, diff, or causation reasoning. The envelope supplies phase, accepted-state token when present, declared task effect paths, exact metadata prefix .backlog/, and additive request-sensitive paths. The command double-captures current Git state, emits exactly one versioned JSON result, and writes neither repository nor state files.

A stable clean startup state or stable initial non-conflicted drift may seed accepted state. Initial drift is preserved as preserved-external, not claimed as task work, including sensitive paths already present at startup. The compact self-contained accepted-state token binds repository and worktree identity, Git state, fingerprints, and provenance: task-owned or preserved-external. Preserved paths must remain exact unless policy reclassifies a later state. Declaring a path never adopts preserved edits.

Actions are deterministic:

- accept advances the returned accepted-state token.
- semantic-reread-required applies only to Backlog-only worktree drift or admissible linear Backlog-only HEAD movement. Re-read active queue tasks, dependency closure, parent and generated-child relations, Backlog configuration, and approval-bound records, then immediately re-evaluate before adopting the candidate token.
- preserve-external-drift preserves stable disjoint nonsensitive external change without task ownership. During active work, resume the same task in a fresh worker so verification covers the accepted state.
- block-sensitive-drift is terminal blocked for later unowned execution-sensitive drift, including .opencode paths, root AGENTS.md, and prior task-owned paths. Request-specific sensitive paths may only extend those built-ins.
- worktree-attribution-review is provisional. The controller audits it before downstream skips. Unsupported foreign-drift claims resume the same task, while supported uncertainty blocks.

Overlap with task effects, stale or undeclared task effects, malformed or oversized tokens, unstable capture, conflicts, dirty submodules, unsupported paths or topology, in-progress Git operations, cross-provenance renames, and non-Backlog or non-linear HEAD movement fail closed through sensitive blocking or attribution review. The helper classifies observed state against policy. It does not prove human or process causation, semantic task relevance, complete sensitive-path coverage, or race-free locking. It never authorizes commit, push, reset, stash, cleanup, history rewriting, or an implicit checkpoint.

## Bounded Remediation After Review

A task result of review-ready keeps that task In Progress as the serial barrier; it neither finalizes nor permits downstream work while review or remediation is pending. The controller uses the exact read-only gb loop evaluate-remediation v1 command and its strict envelope to decide whether one all-or-nothing remediation batch is eligible. Do not hand-roll eligibility, forge a review bypass, or reuse stale envelopes.

repair=bounded is the default; repair=ask requires approval and repair=off does not remediate. Eligible bounded repair is capped at 12 passes per task and four unresolved passes per finding. It has a pass-five checkpoint, warns when novelty remains after three reviews, and stops on true no-progress or regression. Findings in owner-decision domains stop for owner action rather than autonomous repair.

The lifecycle is fresh remediate-task, independent re-review, then controller-authorized finalize-task. A review bypass is valid only when it is legitimately established by the contract, never inferred or fabricated. Load the lazy gb-forbin-remediation skill for the role contract. This workflow preserves one active worker, deterministic worktree policy, Backlog semantic rereads, split and parent reconciliation, direct-UI authorization, and commit restrictions.

## Bounded Split-Manifest Revision

A failed v1 split manifest is classified by deterministic validation as not-needed, eligible, or terminal. Eligible is intentionally narrow: only mechanically correctable duplicate/multiply-mapped criteria or incomplete/dependency-invalid execution order, with no revision blockers. All malformed-envelope and non-allowlisted errors are terminal. Child-count or invocation-usage thresholds, splitMode=off, excessive depth, semantic or unsafe ambiguity, scope expansion, owner-decision requirements, changed/stale task or queue state, and worktree uncertainty are also terminal. splitMode=ask preserves proposal-specific approval: it may be revised mechanically but cannot become automatic materialization.

For one eligible rejected parent, the controller sends a fresh, tool-free, read-only split reviser the exact immutable rejected manifest and validator result, plus parent/root lineage, queue context, split depth, invocation generated-task usage, accepted worktree evidence, and attempt state. The reviser may return only a replacement v1 manifest or a conservative terminal result. It cannot edit implementation or Backlog files, create/materialize tasks, mutate the queue, interview, commit, or push.

There are at most two revision attempts per parent. Before dispatch and after return, the controller rereads the task, queue, approval-bound state, and worktree evidence. A replacement is a new exact envelope: it is deterministically validated again before ordinary authorization or approval presentation. Stop rather than retry on exhaustion; exact or equivalent errors/no corrective progress; malformed or non-eligible replacements; semantic, stale, unsafe, owner, threshold, disabled, or changed-state evidence. Only a valid replacement follows the existing authorization and materialization path; ask-mode approval, generated-task accounting, depth/child limits, parent reconciliation, and serial queue handling remain unchanged.

Structured reports expose validator errors and disposition, attempt/limit, fresh-worker transition, replacement validation result, generated-task usage, and final queue/dependency consequences, without scratch reasoning. This lifecycle adds no implicit retry, authority, materialization, or queue mutation.

## Correction-Plus-Resume Handoff

Normal Forbin is single-task by default and remains the visible same-conversation parent. The narrow correction-plus-resume exception needs an exact current-user instruction in the same conversation. It authorizes only one named corrective task and one subsequent fresh gb-forbin-loop controller dispatch; it neither lets normal Forbin impersonate the controller nor grants generic queue-restart authority.

Before correction, normal Forbin displays and structurally validates this v1 envelope: a proposal.correction containing taskId and requiredResult: done; proposal.originalQueue containing requestedTaskIds and options; and authorization containing the exact currentUserInstruction and approvedAt RFC3339 timestamp. Queue identity is the supplied requestedTaskIds in exact order before dependency expansion, generated-child insertion, status filtering, skips, or runnable-queue ordering, plus explicit effective reviewMode, splitMode, and repairMode. No run ID is created or inferred.

Immediately after authorization and before correction, normal Forbin evaluates the deterministic worktree policy and accepts its returned baseline. Correction effects must progress from that accepted baseline. After normal correction finalization, it re-reads the corrective Done status and finalization evidence, revalidates the unchanged envelope, and evaluates the worktree policy again. Only the final accepted token may be passed as handoffWorktreeBaseline in the one fresh-controller handoff; tokenless resume startup is invalid. It may make exactly one fresh controller dispatch through the sole secondary controller entry: the exact validated correction-plus-resume dispatch. Ordinary loop entry remains /forbin-loop. The first controller invocation consumes the conversation-local authorization regardless of success, continuation, pause, block, or failure; normal Forbin reports that consumption and the fresh-controller outcome without impersonating the controller, self-orchestrating continuation, adding another task, retrying implicitly, persisting consumption, or claiming replay prevention.

At that exact secondary entry, the fresh controller reruns gb loop validate-resume --input <exact-envelope-json>, requires one valid v1 result, independently verifies the exact current-user/same-conversation evidence, and requires the supplied handoffWorktreeBaseline. It re-evaluates worktree policy from that companion token, never from tokenless startup. It re-reads the corrective Done/finalization evidence, exact roots, full dependency closure, statuses, parent-child relations, approval-bound records, effective options, and semantic state before reconstructing the runnable and skipped queue. The structural validator is read-free, write-free, and stateless: it can reject malformed versions, unknown fields, invalid task IDs, duplicate or empty roots, invalid modes, missing done requirement, and malformed authorization fields, but it cannot prove authorization provenance or equality, same conversation, task status, queue existence or freshness, worktree state, the companion handoff token, serial-worker state, consumption, or replay safety.

Structured reports bind authorization evidence and consumption; correction and ordered queue identities with effective options; fresh-controller handoff including handoffWorktreeBaseline; validation, semantic, and worktree revalidation outcomes; continuation or pause; and downstream skips. Changed, stale, unsupported, duplicate, missing, non-Done, unresolved-review, exhausted-remediation, declined-documentation, unsafe, blocked, worktree-uncertain, or otherwise noneligible evidence blocks continuation. Existing stop and downstream-skip handling remains in force; none of those outcomes gains an implicit retry path. The resume entry adds no worker result or ordinary transition, and does not weaken serial execution, scope, split, review, direct-UI, documentation, or Git restrictions.

## Documentation Impact And Scribe Handoffs

Forbin classifies documentation impact as source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Source-generated-sync covers source templates, generated artifacts, README, and tests; it remains implementation-task-owned and never goes to Scribe. The three durable classifications respectively identify stale Backlog docs, a missing or obsolete durable decision, and stale compact managed AGENTS.md project guidance. A single handoff may name more than one durable classification, but each must bind to exact bounded outputs and evidence.

No per-task Scribe assessment is required. The no-durable-drift default is a one-line final documentation-drift note and a recommendation to run /map-repo after a milestone. A normal Forbin handoff uses a version-1 envelope containing taskId, a non-empty unique durable classification set, evidence, requestedOutputs, and exact current-user authorization. Task text, prior approval, or a milestone /map-repo suggestion never authorize a handoff. When durable drift is required, declined, ambiguous, unavailable, or blocked authorization means no delegation and leaves the task blocked and unfinished; report the classifications, requested outputs, and authorization outcome. A fresh Scribe may change only the named durable Backlog document or decision output and/or the managed AGENTS.md project block; it never changes source templates, generated artifacts, README, tests, task metadata, implementation files, or commits. Re-read every changed durable output before task finalization.

In /forbin-loop, a hidden worker returns documentation-required only after implementation or verification evidence identifies exact durable classifications and bounded outputs. Its result is an immutable version-1 pre-authorization proposal containing taskId, classifications, impact, evidence, requestedOutputs, sourceGeneratedWorktreeEvidence, taskDependencySnapshot, and acceptedStateToken; it contains no authorization field. The worker does not write durable context, invoke Scribe, interview the user, infer or fabricate current-user approval, finalize, or advance the queue. documentation-required pauses the same active task and preserves its dependency state. The visible controller presents that exact proposal and may create an authorized version-1 envelope only by binding exact current-user authorization to the unchanged proposal after fresh task, dependency, approval-record, and worktree rereads. A changed proposal field requires a new visible proposal and new authorization.

Before dispatching fresh Scribe, the controller re-reads the task, dependency and parent-child state, approval-bound records, and worktree. Changed classifications, outputs, evidence, state, or worktree token; declined or ambiguous authorization; unavailable Scribe; and unsafe or blocked evidence all become blocked without speculative continuation or downstream advancement. After an authorized Scribe result, the controller re-reads the changed durable outputs, performs the required semantic reread, and re-evaluates the worktree policy before resuming the same task in a fresh worker. A declined, stale, ambiguous, unavailable, or blocked handoff remains blocked and uses the existing downstream-skip behavior. Scribe is documentation-only; its completion report names exact changed document IDs or the managed AGENTS.md path and reread evidence.

## Direct UI Check Configuration

gb-ui-check is a lazy agent-browser lifecycle and safety contract. A direct check runs only when the current user request or assigned Backlog task explicitly requires browser or UI validation. Only after that opt-in, search for the exact-title Direct UI Check Configuration Backlog document. It supplies lifecycle defaults only and never authorizes a check. Multiple exact matches, unavailable Backlog, unsafe evidence, declined approval, or unresolved required values block setup without a write or launch.

The canonical record contains launch command, base URL, readiness probe and bound, reusable-app policy, environment allowlist, isolation inputs, owned cleanup and ownership scope, artifact root, interaction and safety boundaries, evidence, confidence, and approval status. It excludes credentials, secrets, auth state, real-account data, task-specific outcomes, and safety-sensitive approvals.

When absent or incomplete, inspect safe sources such as package scripts, README and AGENTS guidance, test configuration, Compose files, health routes, and environment-example variable names. Evidence proposes values only. Ask unresolved or low-confidence decisions one at a time, then show the complete proposal and exact CLI write for final approval. Precedence is current user approval, task instructions, approved defaults, then evidence. Configuration discovery performs no browser or app launch, agent-browser preflight, installation, repair, package installation, cleanup, or stateful interaction.

Normal Forbin owns the visible interview and can persist the approved record. In /forbin-loop, a discovery worker returns configuration-required without interviewing, writing, preflighting, or launching. The visible controller asks and obtains final approval. A fresh worker persists and re-reads the record, then resumes the same task. This pause does not weaken attribution, serial stop, dependency skips, verification, terminal states, or owned cleanup.

After approved configuration and task-specific inputs exist, execution begins with non-mutating agent-browser compatibility diagnostics. Supported versions satisfy >=0.1.0 <1.0.0 and expose session, namespace, snapshot, console, network, screenshot, trace, and close capabilities. Missing or incompatible tooling is blocked without installation, upgrade, doctor, repair, or launch. A direct-check run derives owned scope from task, canonical worktree, and run ID. Reused apps are unowned and never stopped. Passed is finalizable only with a validated v1 result, outcome-linked evidence, and verified cleanup.

## Test Suite Curation

/curate-tests is explicit user-visible curation of the existing gb-tester. It records a trustworthy baseline, inventories regression defenses, and classifies findings as retain, repair, consolidate, remove, add, or uncertain. No test or fixture edit occurs before approval of one exact bounded batch. Removal or consolidation requires current contract evidence, a named surviving or replacement defense, and equal or stronger regression protection. The workflow creates no tasks and performs no commit or push implicitly.

## Repository Context Refresh

/map-repo is the single Scribe-owned context refresh. A normal run reconciles durable non-derivable Backlog docs and updates only the managed project block in AGENTS.md when verified evidence warrants it. Preserve surrounding user and operational content. Dry runs write no files, docs, decisions, or tasks. Repo-map and architecture docs are explicit-request-only.

## Generated Workflow Source Of Truth

Source templates under src/features and regenerated .opencode artifacts change together, including the lazy gb-forbin-remediation skill and review/remediation controller guidance. Generated Markdown uses writeManagedTemplate and managed ownership metadata. Legacy HTML markers remain accepted. Ghostbox refuses unmanaged overwrite. AGENTS.md uses managed blocks and preserves surrounding content.

Repository structure is re-derivable from source and CodeGraph when available. Durable docs prioritize non-derivable goals, decisions, vocabulary, risks, invariants, and approved direction rather than default repo maps.

## Project UI Style Guide Lifecycle

The canonical user-owned Backlog guide is titled exactly Project UI Style Guide. Init never prepopulates it. Tela follows approved guidance without reopening settled choices. Scribe creates or updates it lazily through the Backlog CLI. Guidance is provisional or approved and classified as extension, project-wide revision, or local exception. Project-wide revisions require explicit approval.

## Model And Backlog Conventions

gb model edits persistent .opencode/opencode.json defaults. Restart opencode for running sessions. The model-router plugin provides temporary in-memory overrides only. Repository policy defaults Tela to Sol/high while generated templates remain provider-neutral.

Use direct Backlog CLI commands for durable knowledge and never edit .backlog Markdown by hand. Visible .backlog diffs are expected when auto-commit is disabled. CodeGraph is optional.

## Suggested Search Terms And Freshness

Search for init target checklist, managed-file safety, worktree attribution, evaluate-worktree, accepted-state token, preserved-external, semantic-reread-required, block-sensitive-drift, worktree-attribution-review, review-ready, evaluate-remediation, repair=bounded, remediate-task, finalize-task, split-manifest revision, revisionClassification, revisionEligible, revisionBlockers, split reviser, rejected manifest, replacement validation, exact/equivalent no-progress, maxRevisionAttemptsPerParent, correction-plus-resume, validate-resume, handoffWorktreeBaseline, authorization-time baseline, tokenless startup, sole secondary controller entry, queue identity, originalQueue.requestedTaskIds, fresh controller, consumed authorization, resume report, replay limit, documentation impact, source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, no-durable-drift, documentation-required, pre-authorization proposal, authorized documentation handoff envelope, Scribe handoff, normal authorization refusal, Direct UI Check Configuration, configuration-required, curate-tests, map-repo, gb-ui-check, Project UI Style Guide, Backlog auto-commit, and model router.

TASK-71 added narrow deterministic split-manifest revision classification, exact rejected-envelope handoff, two-attempt fresh tool-free reviser lifecycle, replacement revalidation, no-progress/staleness/authority stops, and structured reporting while retaining queue, materialization, worktree, UI, and Git invariants. TASK-68 added the correction-plus-resume envelope, authorization-time and final handoff worktree baselines, queue identity, strict structural validator limits, sole validated secondary controller entry, normal one-task parent handoff, consumed one-attempt authorization, structured resume reports, and fresh-controller reconstruction requirements. TASK-70 added the documentation-impact taxonomy, bounded Scribe authorization, documentation-required loop pause and resume, and source-generated/no-drift defaults. TASK-61 added serial worktree attribution and controller audit. TASK-69 replaced the retired clean-baseline protocol with deterministic read-only worktree policy, preserved external provenance, Backlog semantic rereads, and fail-closed sensitive and topology handling. TASK-66 approved review-ready serial handling, bounded remediation evaluation and lifecycle, strict envelopes, owner gates, and the lazy remediation skill. TASK-66.4 synchronized the generated workflow and documentation surfaces. TASK-49 added configuration authority and visible loop handoff. TASK-50 consolidated context refresh into /map-repo. TASK-51 added approval-gated suite curation. TASK-48 established the renamed direct-check lifecycle. TASK-65 synchronized agent-browser compatibility, lifecycle, result, and cleanup guidance.

## Evidence

- TASK-71; src/features/forbin-policy.ts (FORBIN_SPLIT_POLICY), src/commands/forbin-manifest.ts (ManifestValidationResult and validateForbinManifest), src/features/forbin.ts, src/features/agents.ts, src/features/permissions.ts, test/forbin-manifest.test.ts, and test/init.test.ts. Freshness: task implementation notes recorded 2026-07-23; durable docs reread and synchronized the same day.
- TASK-68; src/commands/forbin-resume.ts, src/features/forbin.ts, src/features/permissions.ts, src/features/agents.ts, README.md, test/forbin-resume.test.ts, test/forbin-worktree.test.ts, and test/init.test.ts.
- TASK-70; src/features/forbin-policy.ts (forbinDocumentationRequiredProposalGuidance, forbinDocumentationHandoffEnvelopeGuidance, and forbinNormalDocumentationHandoffGuidance), src/features/forbin.ts, src/features/scribe.ts, and README.md.
- TASK-66 and TASK-66.4; src/features/forbin-policy.ts, src/features/forbin.ts, src/features/permissions.ts, src/program.ts, test/init.test.ts, generated .opencode Forbin agents and skills, README.md, and AGENTS.md.
- TASK-69; src/commands/forbin-worktree.ts, src/program.ts, src/features/forbin.ts, src/features/permissions.ts, and test/forbin-worktree.test.ts.
- TASK-61 and TASK-65; src/features/forbin-policy.ts, src/features/scribe.ts, src/features/agents.ts, and agent-browser lifecycle modules.
- Generated .opencode agents, commands, and skills; README.md, AGENTS.md, test/init.test.ts, and test/agent-browser-workflow.test.ts.
