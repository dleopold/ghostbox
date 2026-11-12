---
name: benchmark
description: Produce or assess trustworthy performance measurements for regressions, optimizations, and implementation or configuration comparisons. Use when running benchmarks or reporting, reviewing, or acting on measured latency, throughput, resource use, or speedup claims. Scale rigor to the decision; a requested ballpark can stay lightweight.
license: MIT
---

# Benchmark

Establish what a measurement supports before reporting or acting on it. Reuse the project's harness and realistic workload; the goal is decision-quality evidence, not a new benchmarking framework. Adapted from pstack; see [UPSTREAM.md](UPSTREAM.md).

## Scope and caller

- **Diagnosis / implementation:** measure and investigate when the request, active role, and environment permit. A measurement request does not authorize product optimization, dependency installation, shared-service load, or external mutations. Respect project verification guidance and clean up only owned resources.
- **Independent review / Icculus:** assess supplied scripts, conditions, and results; identify missing evidence and the smallest useful follow-up. Do not execute benchmarks or tests, or delegate around read-only restrictions.
- **Plan or limited access:** inspect and propose the experiment, labeling unmeasured claims. Never invent measurements or treat code inspection as evidence of a speedup.
- An explicitly requested rough estimate may use one run. Still establish that the intended work completed correctly, and label it a single-run ballpark. A claim that one option is better, a regression is fixed, or an optimization should ship needs comparative evidence.

## Define the measurement

1. State the question and the result that would change the decision. Name the metric, units, workload, and useful improvement threshold. Distinguish elapsed time, CPU time, memory, throughput, and request-latency percentiles; do not interchange them.
2. Read the harness. Identify the timed region, setup excluded or included, warmup, concurrency, output validation, failure handling, and work counters. Await asynchronous work, consume lazy results, and include completion of the user-visible operation when that is the claim. For each side, confirm the intended code/build actually ran.
3. Record relevant conditions: revision, dependency versions, build mode, data size and shape, configuration, cache state, resources, and machine/service load. Capture a baseline before modifying behavior when possible. If no comparable baseline exists, describe the current result without inventing an improvement.

## Check the evidence

### Correctness and completed work

Count failures, timeouts, retries, and non-success responses. Check outputs or side effects against the contract, not merely their presence. Count the intended work completed within the measured interval. Fast failures, skipped work, or unconsumed results are not performance wins. Report error rates alongside timing; do not silently drop failed samples or compare different amounts of work.

### Comparable conditions

Use equivalent workloads, versions where relevant, hardware, build modes, concurrency, and warm/cold conditions. Control or report startup, JIT, connection, and cache effects according to the user path being measured. If the machine is busy, interleave sides or rerun under suitable conditions; do not stop unrelated processes.

Choose configurations appropriate to the question. An as-deployed or default-configuration comparison is valid when that is the actual decision; label it accordingly. A debug/release mismatch or an untuned side cannot establish an inherent implementation advantage. Do not silently tune the baseline or change the workload after seeing results. When the measurement method changes, rerun both sides under the revised method.

### Repeatability and uncertainty

For comparative claims, repeat both sides and interleave or randomize their order to reduce drift. Start with a small budget appropriate to runtime and noise; five runs per side is a useful starting point for cheap checks, not a universal proof threshold. Report the run count and an appropriate summary and spread, retaining raw samples. Distinguish request-level p50/p95 from a median across runs; tail claims need enough observations to estimate them credibly.

Do not pick a winner from a single favorable sample or keep running until a desired result appears. Use the harness's suitable uncertainty analysis when a close decision warrants it; overlapping ranges alone neither prove equivalence nor rule out a real difference. Stop when evidence supports the decision, further runs cost more than they help, or a blocker prevents a meaningful comparison. Insufficient resolution supports “no clear difference detected” or “inconclusive,” not “identical performance.”

### Bottleneck and plausibility

For an optimization or causal claim, investigate what limits the result using a relevant profile or counters, including the load generator when applicable. Keep instrumented diagnostic runs separate from reported timing unless profiling overhead is part of the stated experiment. Map evidence to a code path or resource rather than guessing from source.

Check plausible bounds: bandwidth, CPU capacity, completed operations, and the fraction of total time affected by the change. Unexpectedly large gains warrant checking caches, errors, omitted work, and the timed region. A reproducible improvement can be reported without a proven bottleneck; distinguish the measured observation from the unconfirmed explanation and avoid extrapolating beyond the workload.

### User-visible relevance

Connect microbenchmarks to the end-to-end path when making a user-facing or adoption claim. State how much of that path the measured component represents and whether gains trade against errors, memory, throughput, or tail latency. If end-to-end evidence is unavailable, keep the conclusion local to the measured component. Do not launch an app merely because a microbenchmark exists; follow the project's runtime and browser boundaries.

## Report and hand off

Lead with the supported conclusion: faster, slower, no clear difference detected, inconclusive, or single-run estimate. State the workload and scope, before/after values with units, run/sample counts, variability, correctness/error/work checks, relevant conditions, and evidence location. Keep the summary concise; put raw samples, commands, and diagnostic artifacts in ignored artifacts or approved scratch space, not durable project docs. Preserve evidence through cleanup.

If reporting percentages, specify the measure: time reduction is `(before - after) / before`, while throughput gain is `(after - before) / before`; a speedup ratio for elapsed time is `before / after`. Handle zero baselines explicitly rather than reporting an undefined percentage.

Separate measured results, supported explanations, and unknowns. Missing correctness/work-completion evidence or a material uncontrolled confound blocks a comparative conclusion; name the narrow follow-up that would resolve it. Reviewing evidence does not mean rerunning everything, and using this skill creates no mandatory optimization loop, new tests, commits, or publication step.
