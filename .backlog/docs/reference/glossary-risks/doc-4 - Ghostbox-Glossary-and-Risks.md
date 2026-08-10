---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-10 00:18'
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
- Global profile: reusable user-level OpenCode workflow installation managed by gb global-profile install, diagnose, and remove. It is dormant until a Ghostbox agent or workflow is explicitly invoked; it does not select a default agent.
- Global-profile manifest: .ghostbox/global-profile.json under the selected global configuration root. Its versioned ownership record binds managed artifact paths and hashes plus only configuration fields Ghostbox added; unmanaged global files and configuration remain user-owned. Historical manifest-owned model values are validated independently of current approved policy so verified prior ownership can migrate safely and remain removable.
- Model-policy ownership: the global-profile manifest records only model and variant fields Ghostbox added to complete managed agents. Existing user choices are unmanaged and preserved; the profile never creates promptless or model-only agents.
- Configured model provenance: the global or repository configuration source whose merged policy is displayed by CLI/TUI. It reports configured policy only, not proven runtime or active-session model selection.
- Observed session model evidence: read-only, non-persistent evidence from paired explicit --server-url and --session inputs to gb model list or the model TUI. It is reported separately from configured provenance and is not a Ghostbox override; native OpenCode session choices remain non-persistent. It requires credential-free GET-only health and exact-session responses, no redirects, a three-second bound, canonical OpenCode >=1.18.5 <1.19.0 membership, exact session identity, and provider/model fields. Neither server nor session identity is discovered from ambient processes, session inventories, or private OpenCode storage.
- Unavailable session variant: a missing optional variant in otherwise observed session evidence. It is displayed as unavailable rather than inferred; unavailable, malformed, unsupported, unreachable, or incomplete observation remains non-fatal unavailable evidence.
- Global/project precedence: supported global and project JSON/JSONC configuration sources merge with later project sources winning. Before a model write, a later repository JSONC source or same-name direct/nested project agent frontmatter that shadows a targeted field blocks mutation. Same-name unmanaged repository workflows are intentional overrides. Directory artifact loading is source-derived diagnostic evidence, not an upstream compatibility guarantee.
- Root-relative agent identity: an agent-file identity derived relative to the project agent root with slash normalization, such as team/gb-scout rather than a basename. Relevant duplicate singular/plural identities are ambiguous and fail closed.
- Repository enrollment: after global-profile installation, gb init applies selected project-specific state. A current-path Ghostbox-managed local workflow copy retires only when byte-identical to its current template; a changed matching managed artifact fails before retirement and remains intact. Unmanaged, foreign-managed, and legacy project artifacts use their respective conservative paths.
- Project model choices: explicit repository model and variant choices in .opencode/opencode.json. They override inherited global policy; gb model writes only these repository-visible overrides, and clearing one exposes the inherited configured value.
- Runtime identity: the version-1 gb_loop_runtime result containing the credential-free serverBaseUrl from GB_OPENCODE_SERVER_URL and parentSessionId from the active OpenCode tool context. It is the sole identity input for production-v2 invocation; prompts never transcribe or infer it.
- Future-run supersession: current owner authorization exactly naming supersede <run-id> at journal digest <digest> after read-only predecessor inspection. The fresh v1 request may carry exactly one matching runRelationships entry with relation supersedes. It creates a successor only; it never retries or mutates the predecessor.
- forbin: single-task-by-default Backlog executor and Chat-facing intent/owner-decision transport. In requested loop mode, production-v2 through foreground gb loop execute --input <exact-v1-json> is the sole serial loop-transition authority.
- Pre-queue boundary: trigger recognition, ordered-chain validation, entry authorization, and root-order normalization. It is non-recoverable: loop mode never repairs malformed input, reorders explicit roots, or derives authority from ambiguity.
- Recovery disposition: exactly one outcome for every non-done loop transition: generation-keyed bounded automatic recovery, visible pause/resume, named-owner deferral, or terminal stop.
- Split-lifecycle evaluator: pure loop gate that reports current action, relevant-state digest, write-authorization consumption, deterministic child provenance, and issues; it has no Backlog I/O, semantic interpretation, approval, or write authority.
- Relevant-state digest: canonical digest of only the split parent, lineage, prerequisites, generated children, and downstream dependency barriers. A changed digest is stale and fail-closed.
- Write-boundary consumption: materialization authorization is consumed only when the write boundary is crossed. Pre-write failures leave it available; partial, conflicting, and mismatched writes remain terminal.
- Canonical remediation/materialization bundle and receipt-only recovery: private canonical bytes bind exact inputs, results, identity, authorization, and plan; a worker receives only an opaque digest-bound receipt. One unchanged no-write recovery may resend only that receipt and cannot renew authority or reconstruct semantics.
- documentation-required: finalization pause after passed review or legitimate bypass and before finalize-task while bounded durable documentation is updated.
- Production-v2 controller: future fresh and named-resume authority only through foreground gb loop execute --input <exact-v1-json>. Version-1 input carries credential-free base URL, exact parent-session identity, and one typed request; missing or ambiguous identity blocks without ambient discovery. Prompt Forbin has no loop-transition, worker-dispatch, journal-import, fallback, takeover, or second-writer authority.
- Bounded compatibility: OpenCode >=1.18.5 <1.19.0, including 1.18.7, is necessary but insufficient. Fresh health/version, gb-task-runner role, endpoint/response shape, staged lifecycle, and durable attestation must pass; no upstream SemVer or server-API guarantee is assumed.
- Read-only run evidence: list, show, validate, shadow, and sealed-v1 compare are inspection surfaces only. Shadow is replay-only; comparison double-rereads exact sealed evidence and derives an authority-free 12-domain proposal. Neither creates authority, effects, or synthetic identity evidence.
- Typed cross-run relationship: persisted digest-bound depends-on or supersedes identity that is safe, bounded, non-self, and unique. supersedes retains its predecessor until the exact successor is terminal Done and reconciled; neither relation is inferred from tasks, paths, or arbitrary JSON.
- Continuous safety history: prior journals consulted before relevant write boundaries for unresolved or possibly overlapping effects; journals are never imported state.
- Live-process ownership: production-exclusive repository control held only by the active foreground controller and released by process exit, crash, or termination. Sessions, workers, journals, and stale markers cannot retain it.

## Risk Register

### Global Profile, Model Policy, Precedence, and Removal

Ownership conflicts, stale or changed managed artifacts, model-policy ownership ambiguity, precedence uncertainty, or unsafe removal could overwrite user state or make an upgrade/removal destructive. A configured source can also be mistaken for proof of active runtime selection. A model write shadowed by later repository JSONC or agent frontmatter can leave an ostensibly successful edit ineffective; basename-only nested-agent identity can misattribute precedence. Migrating a repository could remove a user-owned local workflow or partial task policy if ownership recognition broadens.

Mitigation: the manifest records exact owned artifacts and only model/variant fields Ghostbox added; install, upgrade, diagnose, and remove preserve unmanaged choices and fail closed on changed, missing, unmanaged, ambiguous, invalid-ownership, or symlink-traversing artifacts. Historical manifest-owned values validate independently of current approved policy, allowing verified prior values to migrate safely and remain removable without treating them as unmanaged. It does not create model-only or promptless agents. Removal also refuses unsafe policy/configuration-field removal. Supported global/project JSON/JSONC merging gives explicit project overrides precedence, while gb model writes only .opencode/opencode.json. Before a targeted model or variant mutation, later repository JSONC or same-name direct/nested agent frontmatter shadowing blocks the mutation before any write. Nested identities are root-relative and slash-normalized; relevant singular/plural duplicates fail closed. CLI/TUI report configured provenance rather than runtime/session attestation. Diagnose reports global/project overlaps before incremental migration. After global-profile installation, a current-path Ghostbox-managed local workflow copy must be byte-identical to its current template before gb init removes it; changed matching managed files fail before retirement and remain intact. Only a complete recognizable local Build/Plan policy signature is removed; unmanaged, foreign-managed, partial, and ambiguous local state is preserved or declined. Never delete the manifest to bypass a conflict. Global profile excludes repository-specific Backlog data, CodeGraph state, AGENTS.md guidance, UI-check decisions, explicit project model choices, and other project state.

### Explicit Session Observation and Runtime Identity

Configured provenance or one observed response can be mistaken for a persistent Ghostbox override, proof of broader runtime state, or permission to alter a native session choice. An unpaired or ambient server/session source, redirects, credentials, unsupported versions, identity mismatch, malformed payloads, or unavailable optional variant data could attribute evidence to the wrong session or overstate its certainty.

Mitigation: session observation accepts only paired explicit server URL and session ID; it performs credential-free GET-only health and exact-session reads with redirects disabled and a three-second bound. It requires canonical OpenCode >=1.18.5 <1.19.0 health, exact response identity, and narrow provider/model with optional-variant validation. No ambient process discovery, session-inventory lookup, private OpenCode storage dependency, persistence, or runtime mutation is used. Any missing, malformed, unsupported, unreachable, or incomplete response remains non-fatal unavailable evidence, and a missing variant is reported unavailable. Native session choices remain non-persistent; observation is read-only evidence rather than a Ghostbox override.

A stale OpenCode process can retain old installed artifacts, model policy, or missing environment configuration. Ambient identity inference can misattribute a run. An inferred, stale, or broad supersession can erase a blocked predecessor or authorize a new run without current owner intent.

Mitigation: restart OpenCode after every global-profile install, upgrade, removal, or persistent model-policy change. Configured model provenance does not establish a running session model. Configure credential-free GB_OPENCODE_SERVER_URL once in the OpenCode server environment and restart before production-v2 uses gb_loop_runtime. Missing, malformed, or mismatched tool evidence blocks; do not infer from processes, session inventories, prior runs, or model context. A successor requires exactly one current owner instruction, supersede <run-id> at journal digest <digest>, and one matching v1 supersedes relationship after read-only predecessor inspection. Missing, multiple, self, stale, mismatched, inferred, or non-supersedes evidence blocks before creation. The successor excludes only that exact predecessor from overlap evaluation, never mutates or retries it, and retains it unless the successor is terminal Done and reconciled.

### Shared Worktree and Controller Authority

Existing or concurrent changes can be mistaken for assigned output, and broad ownership claims can authorize overwriting another change.

Mitigation: requested loops preserve unrelated changes, report exact changed paths, and stop on concrete overlap or conflict. No controller or worker gains reset, stash, clean, revert, overwrite, commit, push, history-rewrite, or implicit-checkpoint authority.

### Recovery, Remediation, and Split Authority

Invisible retries, semantic reinterpretation, scope changes, unclear handoffs, and partial or unknown writes can turn a safety stop into autonomous planning.

Mitigation: every non-done transition has one explicit disposition; automatic action is generation-bound and cannot repeat unchanged input. Receipt evaluation verifies private ownership, identity, digests, and evidence; only the same receipt may recover once with unchanged no-write evidence. Stale or missing evidence, ambiguity, owner decisions, partial/conflicting/mismatched or unknown writes, repeated failure, no progress, regression, and exhausted budgets remain non-healable stops.

### Production-v2, Inspection, and Retention

Lost acknowledgement, stale observation, range-only compatibility, session-as-isolation, treating prompt or inspection surfaces as a second authority, or unsafe cleanup can duplicate work or erase safety history.

Mitigation: production-v2 accepts only foreground gb loop execute --input <exact-v1-json>; bounded range membership is never sufficient. Dispatch requires all current compatibility evidence and fails closed. Prompt Forbin has no controller authority. Shadow and compare are read-only; compare success is not readiness or authorization. Cleanup consumes only fresh exact-run preview evidence and refuses corrupt, stale, referenced, mismatched, active, unsuperseded blocked, uncertain, unreconciled, or ownership-conflicted journals. No automatic takeover, resume, pruning, prompt fallback, journal import/merge, cross-machine recovery, or runtime-journal-to-chat conversion is available.

### Generation-Bound Documentation Authority

Stale documentation evidence can route obsolete work or permit documentation change to masquerade as unchanged implementation evidence.

Mitigation: bind each classification and proposal to implementation state and verification, fresh task reread, dependency snapshot, documentation baseline, and named output. Only exact bounded updates of established facts retain passed implementation review; source, generated-artifact, test, acceptance-meaning, or verification changes require fresh review.

## Suggested Search Terms And Freshness

Search repository enrollment, byte-identical migration, current-path managed artifact, global profile, global-profile manifest, historical model-policy ownership, inherited global model defaults, global/project precedence, configured model provenance, explicit session observation, paired server session evidence, unavailable session variant, repository JSONC shadow conflict, root-relative agent identity, singular/plural agent ambiguity, runtime attestation, repository model override, model restart behavior, Context7, GB_OPENCODE_SERVER_URL, runtime identity, future-run supersedes, production-v2 controller, bounded compatibility, sealed-v1 comparison, documentation-required, relevant-state digest, write-boundary consumption, and reconciled supersedes.

## Evidence

- Repository enrollment and migration risk: TASK-80.1; src/lib/managed-template.ts, src/commands/init.ts, src/features/tools.ts, src/features/frontend.ts, src/features/icculus.ts, src/features/forbin.ts, src/features/scribe.ts, README.md, and test/init.test.ts. Init passed 208/208; tools runtime plus global profile passed 39/39; full suite passed 802/802 with NODE_OPTIONS=--no-deprecation; pnpm check, typecheck, build, and diff-check passed.
- Model-policy ownership and provenance: TASK-80.2; src/commands/global-profile.ts and src/commands/model.ts preserve unmanaged choices, refuse a mutation before it can be shadowed by later repository JSONC or same-name direct/nested agent frontmatter, use root-relative slash-normalized nested agent identities, and fail closed on relevant singular/plural ambiguity. Historical manifest-owned values validate independently of current policy, migrate safely when verified, and remain removable. CLI/TUI report configured provenance, not runtime/session attestation, and require restart after persistent changes. Final gb-reviewer verdict passed with no findings. pnpm check, pnpm typecheck, pnpm build, git diff --check, init 204/204, global-profile 31/31, and full suite 802/802 passed.
- Explicit session observation: TASK-80.3; src/commands/model-session-evidence.ts requires paired explicit server URL and session ID, credential-free GET-only health and exact-session reads without redirects under a three-second bound, canonical >=1.18.5 <1.19.0 membership, exact identity, and narrow provider/model with optional-variant validation. src/commands/model-tui.ts and src/program.ts present observed evidence separately from configured provenance, with no ambient discovery or persistence. test/model-session-evidence.test.ts passed 11/11 and test/init.test.ts 205/205; pnpm check, pnpm typecheck, pnpm test 814/814, pnpm build, and git diff --check passed. No live OpenCode/model/server exercise is recorded.
- Production-v2: TASK-88.13; controller sources in src/commands/forbin-production-controller.ts, src/commands/forbin-run-store.ts, src/commands/forbin-shadow-comparison.ts, src/commands/forbin-shadow-integration.ts, and src/commands/opencode-production-compatibility.ts; source templates in src/features/forbin.ts and src/features/forbin-policy.ts; global-profile coverage in src/commands/global-profile.ts and test/global-profile.test.ts. Focused verification, pnpm check, pnpm typecheck, pnpm build, full pnpm test, and git diff --check passed; no live OpenCode/model/server exercise ran.
- Owner-approved boundary: decision-1 remains accepted and unchanged.
