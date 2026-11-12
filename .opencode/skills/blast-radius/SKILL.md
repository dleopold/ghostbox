---
name: blast-radius
description: Assess what a proposed or implemented change could break beyond its direct callers. Use for explicit impact assessments, consequential cross-boundary changes, or uncertainty about compatibility, persisted data, deployment ordering, or asynchronous lifecycle effects. Keep routine bounded review lightweight.
license: MIT
---

# Blast radius

Identify the assumptions that make a change safe and the evidence that supports them. Follow consequences beyond the diff rather than producing a caller inventory or a list of speculative risks. Adapted from pstack; see [UPSTREAM.md](UPSTREAM.md).

## Match the caller's role

- **Architecture advice:** assess the proposed behavior, challenge safety assumptions, and identify compatibility or sequencing constraints before implementation. Distinguish the proposal from current behavior.
- **Review:** inspect the actual change and downstream contracts; assess supplied verification evidence and recommend focused missing checks. Icculus covers both advice and independent review, remains read-only, and does not execute tests. Orchestrator delegates behavioral checks to builders.
- **Implementation / Build or builders:** investigate the same contracts and execute the smallest useful check when authorized and permitted. Loading this skill does not authorize product changes, external side effects, or publication.
- Respect active-agent restrictions, including read-only planning and delegation boundaries. If execution is unavailable, return the specific check to the caller and mark the assumption unproven. Do not switch tools or delegate to bypass a denial.

## Investigate the change

1. **Establish the behavioral delta.** Read the proposal or diff, relevant requirements, project guidance, and nearby implementation. State what will behave differently, including implicit changes to timing, ownership, or stored representation. Clarify only ambiguity that materially changes the assessment.
2. **Find the critical assumptions.** Identify the few facts on which safety depends, without forcing every change into a single assumption. For each, describe a concrete failure if it is false. Prioritize the assumption that could clear or confirm the most consequential uncertainty.
3. **Follow relevant boundaries.** Trace direct consumers, then inspect what symbol searches miss: serialized fields and wire formats, old persisted records, other services or languages, event producers/consumers, retries, teardown and stale callbacks, flags, and deployment/version ordering. Inspect the pinned dependency version or local patch when its exact semantics matter. Use history and accepted decisions to understand constraints; distinguish recorded intent from inference. Follow supported leads, not every conceivable boundary.
4. **Test the explanation against evidence.** Cite source locations or authoritative contracts. Walk the failure path, including its prerequisites. A missing search result is evidence only about the search's scope, not proof that no external consumer exists. Separate confirmed defects, concerns cleared under stated conditions, and unresolved assumptions. Explain impact and reachability without inventing probability estimates.
5. **Resolve material uncertainty cheaply.** Prefer an existing targeted test, a small probe of the real code, or a mapped verification journey that would fail if the assumption were wrong. Check the actual contract and side effects, not only compilation, mocks of the behavior in question, or another agent's report. Execute only where the role and environment permit; otherwise specify the check and needed evidence. Use live interaction only when it resolves a concrete remaining gap, following the project's verification guidance and applicable UI/browser rules. Do not require new tests, full-suite runs, or live-app reproduction for every assessment.

## Report proportionately

Use the caller's existing response format; no separate impact report is required during ordinary review. For an explicit assessment, summarize:

- The behavioral change and affected boundaries.
- Critical assumptions, each with supporting evidence and remaining limits: source-supported, exercised by a named check, or unproven. Execution proves only the conditions actually checked.
- Confirmed risks with the failure mechanism, impact, and source references; briefly note significant cleared concerns when useful.
- The smallest next check or necessary compatibility/deployment constraint for unresolved material risks.

Do not turn unknowns into defects or treat absence of findings as proof of safety. Retain useful bounded conclusions when evidence is incomplete. Stop once the material questions are answered; independent review or broader verification is optional and must be justified by remaining uncertainty.
