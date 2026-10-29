---
name: Diagnose
description: Investigate unclear bugs, intermittent failures, performance regressions, or repeated unsuccessful fixes using reproduction and hypothesis testing. Use when the user asks for diagnosis or the cause remains uncertain; keep obvious, bounded fixes lightweight.
slash: true
---

Find evidence that explains the reported failure and distinguishes a real fix from a plausible patch. Scale the investigation to the uncertainty rather than making every bug follow a lengthy procedure.

## Scope

- Follow the user's requested outcome and the active agent's permissions. Diagnosis-only ends with findings and next steps. Apply fixes only when requested and permitted; in Plan, keep investigation within its restrictions and ask for Build before edits or mutating probes.
- Read relevant project guidance, errors, logs, recent changes, and working examples. Use the repository's preferred exploration tools. Check current documentation for external contracts instead of guessing library behavior.
- Use existing test and verification facilities first. For UI work, load `gb-ui` and follow its browser gate. Keep probes within the authorized environment and redact credentials or private data from shared evidence.
- Load `benchmark` when producing or assessing performance measurements; establish comparable workloads, completed correct work, and uncertainty before claiming a regression or improvement.

## Investigation

1. **Define the failure.** State expected versus observed behavior, the affected path, and the conditions that trigger it. Separate observations from assumptions. Resolve ambiguity that would change which bug you investigate.
2. **Build a useful check.** Prefer the smallest repeatable test, command, request, or interaction that detects the user's exact symptom. Run it before changing behavior when possible. A successful build or absence of a crash is insufficient if the bug is wrong output. Minimize inputs while preserving the failure; control time, randomness, and external state when useful.
3. **Handle limited reproduction honestly.** For intermittent failures, record conditions and frequency; one passing run does not establish a fix. For performance, measure a baseline under a comparable workload. If reproduction is unavailable, continue bounded source or trace analysis, label hypotheses as unconfirmed, and identify the specific missing evidence or access. Do not claim a cause has been demonstrated.
4. **Test explanations.** Rank plausible causes by evidence. For each probe, state what observation would support or disprove the hypothesis. Change one relevant variable at a time and inspect the result. Trace values and ownership across the failing boundary; use targeted instrumentation rather than dumping everything. Keep only the instrumentation needed to answer the current question.
5. **Reassess when stuck.** If fixes repeatedly fail or require unrelated special cases, stop stacking patches. Revisit the reproduction, assumptions, and design. Summarize what has been ruled out and the next discriminating check; surface a consequential architectural decision rather than silently widening the task.

## Check history when motivation matters

- For a suspected regression or a guard, retry, or workaround whose purpose affects the diagnosis, anchor the question to the relevant symbols and behavior. Follow the introducing or behavior-changing commits and their linked PRs, issues, or accepted decisions as needed; the latest edit may only be a refactor. Keep the search bounded to evidence that could change the diagnosis, not a mandatory history or integration sweep.
- Distinguish what the code does now, what contemporary records say motivated it, and what you infer. Cite the supporting source; missing rationale is unknown, not proof that a safeguard is unnecessary. Historical intent explains a constraint but does not prove the current failure's cause.
- Check whether the original constraint still applies to current callers, dependencies, and deployment conditions. Before removing the behavior, identify what must be preserved and the focused check that would establish a safe change. If records are unavailable or conflict with current requirements, state the gap and continue useful investigation without inventing an explanation.

## Fix and verify

When implementation is requested:

- Address the supported cause with a scoped change. Keep unrelated cleanup out of the fix.
- Where useful regression coverage is possible, exercise the actual failure through a stable public boundary and confirm that the check detects the pre-fix defect. Assert observable results or effects, not implementation call sequences. Explain a coverage gap rather than inventing a test that cannot catch the bug.
- Re-run the original scenario and the affected checks. For intermittent or performance issues, compare the recorded conditions and measurements. Broaden verification only for a concrete remaining concern or repository requirement.
- Remove disposable instrumentation and clean up only resources created for this investigation. Preserve any intentionally retained diagnostic support explicitly.

Report the cause and its confidence, the correction if made, the evidence actually obtained, and remaining uncertainty. Distinguish a demonstrated fix from a proposed fix that could not be exercised.
