---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-13 16:39'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
  - forbin
  - icculus
  - delegation
  - shared-worktree
---
## Glossary

- gb: shipped CLI built from src/main.ts into dist/main.js.
- Global profile: reusable user-level OpenCode workflow installation managed by gb global-profile install, diagnose, and remove. Its manifest (.ghostbox/global-profile.json) binds exact managed artifacts and hashes plus only configuration fields Ghostbox added; unmanaged global files and configuration remain user-owned.
- Repository enrollment: after global-profile installation, gb init applies selected project-specific state. Normal migration retires a current-path Ghostbox-managed local workflow copy only when byte-identical to its current template; a changed matching managed artifact fails before retirement and remains intact. --force additionally authorizes selected targets to retire matching Ghostbox-managed copies despite content drift, but never unmanaged or foreign-managed files.
- Readiness result: the v1, strictly read-only gb start result. Ready means Git-root execution, a compatible managed global profile, initialized and available Backlog, and the managed-equivalent repository Context7 entry; CodeGraph is optional unless an existing index creates an expectation. Default output is one ready line or at most three action lines; --json is stable automation output, --verbose is bounded, and non-ready states exit 1.
- Approval-gated setup: the globally managed /gb-setup workflow. It reads gb start --json, proposes exact gb init targets, and waits for explicit current-user approval before one gb init invocation. It never adds --force without explicit approval of both the Git-root bypass and changed managed-artifact retirement. It is not gb start, a gb setup alias, OpenCode /init, retired /init-gb or gb-init semantics, or documentation mapping; it may suggest but never invoke /map-repo.
- Primary-only readiness probe: one automatic gb start probe in each complete global Tela, icculus, and Forbin template. Scribe, workers, commands, and skills do not probe unless their explicit workflow requires fresh state.
- Configured model provenance: the global or repository configuration source whose merged policy is displayed by CLI/TUI. It reports configured policy only, not proven runtime or active-session model selection.
- Observed session model evidence: read-only, non-persistent evidence from paired explicit --server-url and --session inputs to gb model list or the model TUI. It is reported separately from configured provenance and is not a Ghostbox override; native OpenCode session choices remain non-persistent.
- Global/project precedence: supported global and project JSON/JSONC configuration sources merge with later project sources winning. Later repository JSONC or same-name direct/nested project agent frontmatter that shadows a targeted model field blocks mutation before any write.
- Runtime identity: the version-1 gb_loop_runtime result containing the credential-free serverBaseUrl from GB_OPENCODE_SERVER_URL and parentSessionId from the active OpenCode tool context. It is the sole identity input for production-v2 invocation; prompts never transcribe or infer it.
- Future-run supersession: current owner authorization exactly naming supersede <run-id> at journal digest <digest> after read-only predecessor inspection. It creates a successor only; it never retries or mutates the predecessor.
- documentation-required: finalization pause after passed review or legitimate bypass and before finalize-task while bounded durable documentation is updated.
- Production-v2 controller: future fresh and named-resume authority only through foreground gb loop execute --input <exact-v1-json>. Missing or ambiguous runtime identity blocks without ambient discovery; prompt Forbin has no transition, worker-dispatch, journal-import, fallback, takeover, or second-writer authority.

## Risk Register

### Readiness And Setup Drift

A readiness probe that mutates repository state, treats optional CodeGraph as mandatory, emits unbounded instructions, or silently conflates partial enrollment with readiness could turn a diagnostic into an unsafe setup path. A setup command that detects state independently, invokes init without fresh current-user approval, retries mutation, or invokes mapping could bypass user intent or blur established command ownership.

Mitigation: gb start has a bounded v1 read-only contract: it detects only Git root, compatible profile, Backlog, managed-equivalent Context7, and existing-index CodeGraph expectations; normal output is limited to the next action and action states exit 1. /gb-setup consumes its JSON result, presents exact target selection, requires explicit current-user approval, invokes only gb init once, and only suggests /map-repo. Only primary Tela, icculus, and Forbin run one automatic probe, preventing redundant probes by subagents, commands, or skills.

### Global Profile, Model Policy, Precedence, and Removal

Ownership conflicts, stale or changed managed artifacts, model-policy ownership ambiguity, precedence uncertainty, or unsafe removal could overwrite user state or make an upgrade/removal destructive. A configured source can also be mistaken for proof of active runtime selection. A model write shadowed by later repository JSONC or agent frontmatter can leave an ostensibly successful edit ineffective; basename-only nested-agent identity can misattribute precedence. Migrating a repository could remove a user-owned local workflow or partial task policy if ownership recognition broadens.

Mitigation: the manifest records exact owned artifacts and only model/variant fields Ghostbox added; global-profile install, upgrade, diagnose, and remove preserve unmanaged choices and fail closed on changed, missing, unmanaged, ambiguous, invalid-ownership, or symlink-traversing artifacts. Repository init normally requires byte-identical current managed artifacts; its explicit --force path may ignore content drift only after matching Ghostbox ownership is recognized and never broadens structured configuration removal. Historical manifest-owned values validate independently of current approved policy. Supported global/project JSON/JSONC merging gives explicit project overrides precedence, while gb model writes only .opencode/opencode.json and blocks a later shadow before any write. Nested identities are root-relative and slash-normalized; relevant singular/plural duplicates fail closed. CLI/TUI report configured provenance rather than runtime/session attestation. Never delete the manifest to bypass a conflict.

### Production-v2, Inspection, and Retention

Lost acknowledgement, stale observation, incorrect OpenCode version identity, session-as-isolation, treating prompt or inspection surfaces as a second authority, or unsafe cleanup can duplicate work or erase safety history. The current policy accepts only exact OpenCode 1.18.18; version identity remains insufficient without fresh health, role, endpoint/shape, lifecycle, and durable-attestation evidence. TASK-94.3.2 retained the exact 1.18.18 result after 250/250 trials (100 normal plus 30 per five fault classes), with 150/150 definitive eligible faults, zero duplicates, unresolved, or infrastructure-invalid trials, and terminal append-only cleanup attestation. This mitigation is limited to exact 1.18.18: it makes no backward or forward compatibility claim. Current-release OpenCode 1.18.16 evidence also shows that a caller-supplied same ID is correlation rather than idempotency: sequential, concurrent, and divergent duplicates can persist multiple parts under one user identity. A synchronous /message timeout does not remove admission ambiguity because execution may continue to terminal completion; prompt_async response loss has the same reconciliation need. Exact-message reads can prove positive admission or terminal state, but absence, idle status, timeout, disconnect, and restart are not authoritative negative-admission evidence.

TASK-94.2 adds a distinct monitored-dispatch risk boundary: before its one prompt_async dispatch, production-v2 persists absolute admission and execution deadlines plus a bounded sample policy. An accepted or lost acknowledgement enters same-foreground, exact-session/user/assistant read-only monitoring; restart and named resume retain the original identity. No branch redispatches that ID. Inspection exposes only bounded lifecycle, cause, deadline, sample, and terminal evidence, never response bodies. Focused verification passed 177/177; pnpm check, pnpm typecheck, full tests 848/848, pnpm build, and git diff --check passed after fresh review.

Mitigation: production-v2 accepts only foreground gb loop execute --input <exact-v1-json>. Exact OpenCode 1.18.18 version identity is necessary but never sufficient; dispatch also requires fresh health/version, gb-task-runner role, endpoint and response-shape validation, staged lifecycle checks, and durable attestation, and fails closed otherwise. The TASK-94.3.2 campaign replay retained exact 1.18.18 at evaluation digest 7ab5e1cbd4d04946a882c85cdada3e2e544db0ebaab12bbaee8ccb34d47ed6f6 after final review; its evidence must not be generalized to other OpenCode versions. Prompt Forbin has no controller authority. Persist the monitor bounds before the sole dispatch, reconcile accepted or lost acknowledgements only through same-foreground exact read-only evidence, and retain the original identity on restart or named resume. Never convert a missing acknowledgement or absent read evidence into same-ID redispatch authority. Shadow and compare are read-only; compare success is not readiness or authorization. Cleanup consumes only fresh exact-run preview evidence and refuses corrupt, stale, referenced, mismatched, active, unsuperseded blocked, uncertain, unreconciled, or ownership-conflicted journals. No automatic takeover, resume, pruning, prompt fallback, journal import/merge, cross-machine recovery, or runtime-journal-to-chat conversion is available.

### Generation-Bound Documentation Authority

Stale documentation evidence can route obsolete work or permit documentation change to masquerade as unchanged implementation evidence.

Mitigation: bind each classification and proposal to implementation state and verification, fresh task reread, dependency snapshot, documentation baseline, and named output. Only exact bounded updates of established facts retain passed implementation review; source, generated-artifact, test, acceptance-meaning, or verification changes require fresh review.

## Suggested Search Terms And Freshness

Search gb start, readiness result, approval-gated setup, primary-only readiness probe, repository enrollment, byte-identical migration, force-managed migration, global profile, global-profile manifest, configured model provenance, explicit session observation, runtime identity, future-run supersedes, production-v2 controller, OpenCode admission semantics, same-ID correlation, exact-message reconciliation, no-negative-admission fence, bounded monitoring, persisted admission deadline, execution deadline, sample policy, bounded lifecycle inspection, documentation-required, exact OpenCode 1.18.18 compatibility, TASK-94.3.2 retention evidence, and reconciled supersedes.

## Evidence

- Readiness and approval-gated setup: TASK-81; src/commands/start.ts, src/commands/global-profile.ts, src/program.ts, src/features/setup.ts, primary templates/permissions, test/start.test.ts, and test/global-profile.test.ts. Focused tests passed 243/243; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed; full suite passed 821/821 with NODE_OPTIONS=--no-deprecation.
- Repository enrollment and migration risk: TASK-80.1; src/lib/managed-template.ts, src/commands/init.ts, src/features/tools.ts, src/features/frontend.ts, src/features/icculus.ts, src/features/forbin.ts, src/features/scribe.ts, README.md, and test/init.test.ts. Init passed 208/208; tools runtime plus global profile passed 39/39; full suite passed 802/802 with NODE_OPTIONS=--no-deprecation; pnpm check, typecheck, build, and diff-check passed.
- Model-policy ownership and provenance: TASK-80.2; src/commands/global-profile.ts and src/commands/model.ts preserve unmanaged choices, block effective shadowed writes, and fail closed on relevant singular/plural ambiguity. CLI/TUI report configured provenance, not runtime/session attestation, and require restart after persistent changes.
- Current-release OpenCode admission risk: TASK-94.1; installed OpenCode 1.18.16 binary SHA-256 8e4ac80fe535537e6ee03cee1a8e23af3d0da56db1ae0ce3fffad3ea188a1768. Same-ID sequential, concurrent, and divergent submissions persisted duplicate parts under one user identity; synchronous timeout, prompt_async reset/drop, and abrupt restart were reconciled only through exact evidence as described above. Focused tests 9/9, pnpm check, pnpm typecheck, pnpm build, and git diff --check passed; full suite 838/838 with NODE_OPTIONS=--no-deprecation; independent re-review passed.
- Durable monitored dispatch risk: TASK-94.2; persisted absolute admission/execution deadlines and bounded sample policy precede one prompt_async dispatch; accepted/lost acknowledgement monitoring uses exact session/user/assistant read-only evidence, preserves identity across restart/named resume, and never redispatches the same ID. Inspection does not retain bodies. Fresh review passed; focused tests 177/177, pnpm check, pnpm typecheck, full suite 848/848, pnpm build, and git diff --check passed.
- Current exact-version policy and retention evidence: TASK-94.3.2; exact OpenCode 1.18.18 is required while health, role, endpoint/shape, lifecycle, and durable-attestation checks remain independently required. Manifest aa636bb3cd4e0bcef7c8aeb74a3a739d1745d1a40d06366239991204251c3699 completed 250/250 trials, with 150/150 definitive eligible injected faults, zero duplicates, unresolved, or infrastructure-invalid trials, terminal append-only cleanup attestation, and final-review pass; replay retained exact 1.18.18 only at evaluation digest 7ab5e1cbd4d04946a882c85cdada3e2e544db0ebaab12bbaee8ccb34d47ed6f6. Full suite passed 885 tests with one scale-only skip when the Node DEP0190 warning was suppressed; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed.
- Owner-approved boundary: decision-1 remains accepted and unchanged.
