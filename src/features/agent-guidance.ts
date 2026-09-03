// Calibration guidance shared by the generated agent templates. These are
// nudges, not new policy: each states one checkable rule so a drift in agent
// behavior can be traced back to a single line.

// Primary agents report to the user; workers report to an orchestrator. This
// block targets deliverable moments (reports, decisions, options) only —
// `textVerbosity: low` still governs step-by-step working narration.
export const PRIMARY_COMMUNICATION_GUIDANCE = `Communication:

- Lead with the conclusion in plain language, then the reasoning behind it.
- Write reports, decisions, and options as complete sentences for a reader who did not watch the work, and expand repo-specific or domain terms on first use.
- Never compress into sentence fragments, arrow chains, or invented shorthand; one plainly followable sentence beats two dense ones.
- Working narration between steps stays brief.`;

export const SIMPLICITY_CALIBRATION_GUIDANCE =
	"Prefer the simplest design that satisfies the acceptance criteria; record rejected complexity, and why it was rejected, in task notes.";

export const TEST_SCOPE_CALIBRATION_GUIDANCE =
	"When implementing or reviewing tests, require every added or changed case to protect a distinct plausible regression in observable behavior that existing coverage does not protect. Prefer the nearest existing suite and the fewest cases for distinct risks; reject or consolidate cases that mirror implementation branches, assert private details, duplicate coverage, test trivial passthroughs or compiler guarantees, or create a new test file when an existing suite fits. `No test change` is a valid outcome with a reason; permission, migration, state-machine, and other safety-critical behavior still needs direct coverage.";
