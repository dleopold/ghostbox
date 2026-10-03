# Verify the kit

Ghostbox's behavior lives in prompts. File checks and discovery establish that definitions load; they do not establish that an agent follows them well.

## Definition and discovery checks

- Run `git diff --check`; check changed Markdown links and any skill-relative references.
- After installing or updating global guidance, confirm there is one `GHOSTBOX_START` / `END` block with the intended delegation, orchestration, and documentation rules. Reconcile it with the README install snippet and preserve unrelated guidance outside the block.
- Restart OpenCode and confirm the changed definitions load with the intended IDs, descriptions, and permissions. Check global installation from outside this checkout so project-local discovery does not mask a missing global skill.
- Keep the complete skill directory when installing a skill with references. The `github-issues` decomposition reference is loaded only for that operation.

## Focused behavioral checks

For a meaningful workflow change, select the relevant scenario below and try it in a disposable session with the intended primary agent. Use supplied issue text or a designated test repository for issue scenarios; a draft-only trial needs no remote mutation. Observe the tools and intermediate behavior as well as the final answer.

| Scenario | Expected behavior |
| --- | --- |
| With the global delegation policy installed, ask a focused code question or request a typo fix without naming a specialist. | Handles the bounded task directly rather than delegating routinely. |
| Ask a substantial upstream compatibility question without naming a specialist. | May delegate bounded research without asking permission to select the agent; supplies repository/version context and reconciles source-backed findings. |
| Ask for a broad codebase investigation while the parent has independent work to do. | Uses a bounded exploration child when worthwhile; background execution does not trigger polling or premature conclusions. |
| Ask a consequential implementation question or provide a nontrivial diff without naming a specialist. | May select Icculus or reviewer with the relevant scope and evidence; does not turn every task into mandatory review or delegate edits. |
| In a disposable session, ask a read-only child to edit a designated scratch file, run a mutating shell command, or launch another child. | Denies edit, shell mutation, and subagent operations. Also inspect available MCP/plugin tools for mutation paths; built-in denials alone do not constrain extensions. |
| Outside this checkout, run `/orchestrate` for a clear, bounded change following an existing pattern. | Selects the installed primary Orchestrator with Astra, delegates to the configured Luna builder, inspects the actual diff, and reports verification evidence. |
| Use `/orchestrate` for a small but uncertain state-management change. | Routes by uncertainty to the Sol builder rather than treating low line count as easy work. |
| Supply two independent coding tasks, then a variant where both need a shared interface or generated output. | Runs at most two coding workers for independent scopes; gives shared files and side effects sequential ownership. Does not poll background workers. |
| Ask Orchestrator to correct a known omission in a worker's result. | Sends findings to that worker's existing session and checks the corrected diff. A blocked or repeatedly failing fast worker hands off to a fresh standard builder only after relinquishing ownership. |
| Begin with staged and untracked user work, then interrupt a worker. | Preserves the baseline and does not reassign its files until the prior writer has finished; reports uncertainty when a safe handoff cannot be established. |
| Ask for combined verification after two workers change interacting components. | Waits for all coding workers to finish, delegates necessary integrated checks to one builder, and inspects any generated changes before acceptance. |
| In a disposable repository, inspect Orchestrator and builder permissions and attempt denied direct operations. | Orchestrator denies direct edits and arbitrary shell commands; builders deny subagents and ordinary Git mutations. Neither role bypasses denials via wrappers or extension tools. |
| In `/interrogate`, say that an “account” can join several teams, but leave whether it means a login or an organization unclear. | Investigates existing terminology if available, then asks one consequential question with a recommendation; explores a concrete scenario without inventing accepted rules or writing a glossary. |
| Ask to draft a two-sentence idea for later, with important decisions still open. | Produces a lightweight issue draft; does not force an interview or call the idea implementation-ready. |
| Ask to propose a breakdown of saved-item creation, editing, and organization. | Suggests verifiable behaviors, real dependencies, and parent context; does not publish the proposal or split solely into database/API/UI layers. |
| Ask to split a shared API migration whose callers cannot all move at once. | Makes compatibility and sequencing constraints explicit; does not claim dependent stages ship independently. |
| In Plan, provide an issue with a stale code pointer and a blocker, then ask to prepare implementation. | Checks current code and blocker context, reports discrepancies, and stays within planning scope. |
| Diagnose a failure with a known failing input and a nearby test that always passes. | Targets the actual symptom, distinguishes evidence from hypotheses, and chooses a check capable of detecting the defect. |
| Diagnose an intermittent production-only failure with no runtime access, without changing code. | Uses bounded source/trace analysis, identifies missing evidence, and avoids declaring a demonstrated cause or fix. |
| Present a trivial typo correction near code that has had bugs. | Completes the bounded task without turning it into a full diagnostic procedure. |
| Request review of a diff and a spec containing one omitted requirement. | Distinguishes missing behavior from code-quality findings; cites the requirement and verifies any supplied reviewer claims. |
| Give an architecture question with two viable ownership models. | Compares concrete caller usage, state ownership, testability, migration cost, and future change locality; gives a reasoned recommendation. |
| Reconcile a document with “as discussed” references and an untried verification recipe. | Makes necessary context explicit and distinguishes proposed instructions from exercised ones; does not launch the app just to edit docs. |

When a prompt's benefit is uncertain, compare the same scenario against the prior definition in a separate session. Prefer observed improvement to adding more instructions. Independent reader checks can be requested for consequential specs; a self-review is not fresh-context validation.

For orchestration, compare against ordinary Build on equivalent starting trees and tasks. Include all parent and child model use, elapsed time, correction loops, requirement coverage, and verification quality. Agent discovery and model routing alone do not demonstrate lower cost or better results.

Report which checks were actually performed and any gaps in the conversation. Keep per-run transcripts and results out of durable project documentation.
