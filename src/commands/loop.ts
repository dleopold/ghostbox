import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/**
 * Deterministic core of charter-based Forbin loop mode (decision-2). This module
 * owns `.gb/loop/state.json`: it records and validates loop state and the legal
 * transitions between states. It never sequences work, spawns sessions, or parses
 * agent output — it validates what agents did (counters, transitions, outcomes),
 * never interprets what agents said.
 */

export const LOOP_STATE_SCHEMA_VERSION = 1;
export const LOOP_STATE_RELATIVE_PATH = ".gb/loop/state.json";

/**
 * How many continuation injections may be handed to a session before the loop
 * parks itself. Budgets bound checkpoints, not injections: a session that goes
 * idle repeatedly without recording any transition (model confusion, failing
 * tools, denied commands) would otherwise be re-injected forever at no budget
 * cost. Any transition resets the counter, so this only ever fires on a genuine
 * no-progress spin.
 */
export const LOOP_MAX_IDLE_INJECTIONS = 3;

/** Top-level task status persisted in the ledger. */
export type TaskStatus = "pending" | "active" | "parked" | "done";
/** Sub-state of the single current task on its finalized-to-reconciled journey. */
export type TaskPhase = "in-progress" | "finalized" | "reconciled";
/** The only bounded reconciliation outcomes a downstream task may record. */
export type DependentImpact = "no-impact" | "bounded-edit" | "invalidated";
export type CheckpointKind = "iteration" | "review" | "finalize";

export interface LoopBudgets {
	maxIterations: number;
	maxReviewCycles: number;
}

export interface LoopGitPolicy {
	/** Commits land here per finalized task; workflow/* branches are never pushed. */
	branch: string;
	push: false;
}

export interface LoopCharter {
	/** Existing Backlog task ids in dependency order; the loop never adds to this. */
	tasks: string[];
	budgets: LoopBudgets;
	gitPolicy: LoopGitPolicy;
	/** Explicit charter authorization to allow ask-gated operations automatically. */
	autoApprove?: true;
}

export interface DependentOutcome {
	taskId: string;
	outcome: DependentImpact;
	note?: string;
}

export interface ReconciliationRecord {
	dependents: DependentOutcome[];
}

export interface CheckpointRecord {
	kind: CheckpointKind;
	iteration: number;
	reviewCycle: number;
	note?: string;
	/**
	 * Recorded on a review checkpoint whose review found nothing to fix. Only a
	 * pass is worth recording structurally: it is what makes finalize the single
	 * legal next step, including at an exhausted budget.
	 */
	reviewPassed?: true;
}

export interface TaskRecord {
	id: string;
	status: TaskStatus;
	/** Non-null only while the task is the current one (active or parked). */
	phase: TaskPhase | null;
	iteration: number;
	reviewCycle: number;
	checkpoints: CheckpointRecord[];
	reconciliation: ReconciliationRecord | null;
	/** Free-form operator note, e.g. a park reason; never load-bearing. */
	note?: string;
}

export interface LoopState {
	version: typeof LOOP_STATE_SCHEMA_VERSION;
	charter: LoopCharter;
	tasks: TaskRecord[];
	/**
	 * Continuation injections handed out since the last state transition. Absent
	 * is 0; every transition resets it. Optional so a ledger written by an older
	 * gb stays valid mid-charter — the loop's disposable state never migrates.
	 */
	injectionsSinceTransition?: number;
	/**
	 * OpenCode session bound to this loop on its first continuation injection.
	 * Idle events from any other session in the repository are ignored, so a
	 * second session opened in the same directory cannot be hijacked into the
	 * loop. Cleared by an explicit user resume so a restarted session can rebind.
	 */
	driverSessionID?: string;
}

export interface LoopStateIssue {
	code: string;
	path: string;
	message: string;
}

export interface LoopStateValidation {
	version: typeof LOOP_STATE_SCHEMA_VERSION;
	valid: boolean;
	errors: readonly LoopStateIssue[];
}

/** Raised by transitions and by read/write validation with an actionable message. */
export class LoopStateError extends Error {
	readonly code: string;
	readonly issues?: readonly LoopStateIssue[];
	constructor(
		code: string,
		message: string,
		issues?: readonly LoopStateIssue[],
	) {
		super(message);
		this.name = "LoopStateError";
		this.code = code;
		this.issues = issues;
	}
}

const DEPENDENT_IMPACTS: readonly DependentImpact[] = [
	"no-impact",
	"bounded-edit",
	"invalidated",
];
const CHECKPOINT_KINDS: readonly CheckpointKind[] = [
	"iteration",
	"review",
	"finalize",
];

// ---------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------

export interface CreateLoopStateInput {
	tasks: string[];
	branch: string;
	maxIterations: number;
	maxReviewCycles: number;
	autoApprove?: boolean;
}

/** Builds the initial ledger from a closed charter; the first task starts active. */
export function createLoopState(input: CreateLoopStateInput): LoopState {
	const tasks = input.tasks.map((task) => task.trim());
	if (tasks.length === 0)
		throw new LoopStateError(
			"charter.empty",
			"A charter needs at least one Backlog task id.",
		);
	if (tasks.some((task) => task === ""))
		throw new LoopStateError(
			"charter.task.empty",
			"Charter task ids must be non-empty.",
		);
	if (new Set(tasks).size !== tasks.length)
		throw new LoopStateError(
			"charter.task.duplicate",
			"Charter task ids must be unique.",
		);
	const branch = input.branch.trim();
	if (!branch.startsWith("workflow/"))
		throw new LoopStateError(
			"charter.branch.invalid",
			`Loop commits require a workflow/* branch; got "${input.branch}".`,
		);
	if (!isPositiveInteger(input.maxIterations))
		throw new LoopStateError(
			"charter.budget.invalid",
			"maxIterations must be a positive integer.",
		);
	if (!isPositiveInteger(input.maxReviewCycles))
		throw new LoopStateError(
			"charter.budget.invalid",
			"maxReviewCycles must be a positive integer.",
		);

	const state: LoopState = {
		version: LOOP_STATE_SCHEMA_VERSION,
		charter: {
			tasks,
			budgets: {
				maxIterations: input.maxIterations,
				maxReviewCycles: input.maxReviewCycles,
			},
			gitPolicy: { branch, push: false },
			...(input.autoApprove ? { autoApprove: true as const } : {}),
		},
		tasks: tasks.map((id, index) => ({
			id,
			status: index === 0 ? "active" : "pending",
			phase: index === 0 ? "in-progress" : null,
			iteration: 0,
			reviewCycle: 0,
			checkpoints: [],
			reconciliation: null,
		})),
	};
	assertValid(state, "charter.invalid");
	return state;
}

// ---------------------------------------------------------------------------
// Transitions (pure; each returns a fresh validated state or throws)
// ---------------------------------------------------------------------------

export interface CheckpointInput {
	/** Record a review cycle instead of a work iteration. */
	review?: boolean;
	/** Pass the mandatory review gate and finalize the current task. */
	finalize?: boolean;
	/**
	 * Records the review verdict on a review checkpoint. A recorded pass is what
	 * lets a resumed loop finalize at an exhausted budget instead of parking.
	 */
	reviewPassed?: boolean;
	note?: string;
}

/**
 * Records forward progress on the current task. Counters only ever increment by
 * one here — they are never accepted from free-form input — and each increment is
 * bounded by the charter budget.
 */
export function checkpointLoop(
	state: LoopState,
	input: CheckpointInput,
): LoopState {
	if (input.finalize && input.review)
		throw new LoopStateError(
			"checkpoint.mode.conflict",
			"Choose either --finalize or --review, not both.",
		);
	if (input.reviewPassed !== undefined && !input.review)
		throw new LoopStateError(
			"checkpoint.review-pass.illegal",
			"A review pass belongs to a review cycle; pass --review.",
		);
	const next = clearInjections(state);
	const task = requireCurrentTask(next);

	if (input.finalize) {
		if (task.phase !== "in-progress")
			throw new LoopStateError(
				"checkpoint.finalize.illegal",
				`Cannot finalize ${task.id}: it is already ${task.phase}.`,
			);
		if (task.reviewCycle < 1)
			throw new LoopStateError(
				"checkpoint.finalize.review-gate",
				`Cannot finalize ${task.id}: the mandatory review gate has no recorded review cycle. Run "gb loop checkpoint --review" first.`,
			);
		task.phase = "finalized";
		appendCheckpoint(task, "finalize", input.note);
		return validated(next);
	}

	if (task.phase !== "in-progress")
		throw new LoopStateError(
			"checkpoint.illegal",
			`Cannot record progress on ${task.id}: it is ${task.phase}, not in progress.`,
		);

	if (input.review) {
		if (task.reviewCycle >= next.charter.budgets.maxReviewCycles)
			throw new LoopStateError(
				"checkpoint.review.budget",
				`Review-cycle budget (${next.charter.budgets.maxReviewCycles}) is exhausted for ${task.id}. Park or stop.`,
			);
		task.reviewCycle += 1;
		appendCheckpoint(task, "review", input.note, {
			reviewPassed: input.reviewPassed === true,
		});
		return validated(next);
	}

	if (task.iteration >= next.charter.budgets.maxIterations)
		throw new LoopStateError(
			"checkpoint.iteration.budget",
			`Iteration budget (${next.charter.budgets.maxIterations}) is exhausted for ${task.id}. Park or stop.`,
		);
	task.iteration += 1;
	appendCheckpoint(task, "iteration", input.note);
	return validated(next);
}

/**
 * Records the mandatory post-finalization reconciliation. Every downstream charter
 * task must carry exactly one bounded outcome; a reconciliation record is required
 * before advancing even when every dependent is no-impact.
 */
export function reconcileLoop(
	state: LoopState,
	dependents: readonly DependentOutcome[],
): LoopState {
	const next = clearInjections(state);
	const index = currentIndex(next);
	const task = next.tasks[index];
	if (task.phase !== "finalized")
		throw new LoopStateError(
			"reconcile.before-finalization",
			task.phase === "reconciled"
				? `Cannot reconcile ${task.id}: it is already reconciled.`
				: `Cannot reconcile ${task.id}: it is not finalized (phase=${task.phase}). Run "gb loop checkpoint --finalize" after the review gate.`,
		);

	const required = next.charter.tasks.slice(index + 1);
	const requiredSet = new Set(required);
	const seen = new Set<string>();
	const normalized: DependentOutcome[] = [];
	for (const dependent of dependents) {
		const taskId = dependent.taskId?.trim();
		if (!taskId || !requiredSet.has(taskId))
			throw new LoopStateError(
				"reconcile.dependent.unknown",
				`${dependent.taskId} is not a downstream charter task of ${task.id}.`,
			);
		if (seen.has(taskId))
			throw new LoopStateError(
				"reconcile.dependent.duplicate",
				`Downstream task ${taskId} is reconciled more than once.`,
			);
		if (!DEPENDENT_IMPACTS.includes(dependent.outcome))
			throw new LoopStateError(
				"reconcile.outcome.invalid",
				`Reconciliation outcome for ${taskId} must be one of ${DEPENDENT_IMPACTS.join(", ")}.`,
			);
		seen.add(taskId);
		normalized.push(
			dependent.note?.trim()
				? { taskId, outcome: dependent.outcome, note: dependent.note.trim() }
				: { taskId, outcome: dependent.outcome },
		);
	}
	const missing = required.filter((id) => !seen.has(id));
	if (missing.length > 0)
		throw new LoopStateError(
			"reconcile.incomplete",
			`Reconcile every downstream charter task before advancing. Missing: ${missing.join(", ")}.`,
		);

	task.reconciliation = { dependents: normalized };
	task.phase = "reconciled";
	return validated(next);
}

/**
 * Completes the reconciled current task and activates the next pending one. Illegal
 * until a reconciliation record exists for the finalized task.
 */
export function advanceLoop(state: LoopState): LoopState {
	const next = clearInjections(state);
	const index = currentIndex(next);
	const task = next.tasks[index];
	if (task.phase !== "reconciled")
		throw new LoopStateError(
			"advance.before-reconciliation",
			task.phase === "finalized"
				? `Cannot advance ${task.id}: no reconciliation recorded. Run "gb loop reconcile" first.`
				: `Cannot advance ${task.id}: it is not finalized or reconciled (phase=${task.phase}).`,
		);
	task.status = "done";
	task.phase = null;
	const nextTask = next.tasks[index + 1];
	if (nextTask) {
		nextTask.status = "active";
		nextTask.phase = "in-progress";
	}
	return validated(next);
}

/** Parks the current task, e.g. on a blocker or budget-exhaustion stop signal. */
export function parkLoop(state: LoopState, reason?: string): LoopState {
	const next = clearInjections(state);
	const task = requireCurrentTask(next);
	task.status = "parked";
	const trimmed = reason?.trim();
	if (trimmed) task.note = trimmed;
	return validated(next);
}

/**
 * Unparks the parked task, the sanctioned recovery from every park route
 * (blocked, needs-split, unsafe, budget exhaustion). Counters, checkpoints, and
 * the reconciliation record survive untouched: resume is not a budget reset, it
 * only reopens the task the user decided to continue. The park reason is kept and
 * annotated rather than overwritten, so the recorded history stays readable.
 *
 * This is a user-only verb — it is deliberately absent from the loop agent's
 * permission rules, because a loop that can unpark itself has no stop signal.
 */
export function resumeLoop(state: LoopState, note?: string): LoopState {
	const next = clearInjections(state);
	const index = next.tasks.findIndex((task) => task.status === "parked");
	if (index === -1)
		throw new LoopStateError(
			"resume.no-parked-task",
			"There is no parked task to resume.",
		);
	const task = next.tasks[index];
	task.status = "active";
	const trimmed = note?.trim();
	if (trimmed)
		task.note = task.note ? `${task.note} | resumed: ${trimmed}` : trimmed;
	// A crashed or replaced session must be able to rebind on the next injection.
	next.driverSessionID = undefined;
	return validated(next);
}

/**
 * Records that a continuation prompt was handed to the driver session. This is
 * the one mutation that is bookkeeping rather than a task transition: the plugin
 * calls `gb loop continuation` on every idle event, and without a counter an
 * idle-spinning session re-injects forever at no budget cost.
 */
export function recordInjection(state: LoopState): LoopState {
	const next = structuredClone(state);
	next.injectionsSinceTransition = injectionCount(state) + 1;
	return validated(next);
}

/** Injections handed out since the last transition; an absent counter is 0. */
export function injectionCount(state: LoopState): number {
	return state.injectionsSinceTransition ?? 0;
}

/**
 * Binds the loop to the session that is driving it. The first continuation wins;
 * later sessions in the same directory are not the driver and are left alone.
 */
export function bindDriverSession(
	state: LoopState,
	sessionID: string,
): LoopState {
	const trimmed = sessionID.trim();
	if (!trimmed)
		throw new LoopStateError(
			"session.invalid",
			"A driver session id must be non-empty.",
		);
	const next = structuredClone(state);
	next.driverSessionID = trimmed;
	return validated(next);
}

/**
 * Whether an event from `sessionID` may drive the loop. An unbound loop accepts
 * any session (the next one binds it); a bound loop accepts only its driver. A
 * caller that cannot report a session id is treated as the user at a terminal.
 */
export function isDriverSession(
	state: LoopState,
	sessionID: string | undefined,
): boolean {
	if (!state.driverSessionID || !sessionID) return true;
	return state.driverSessionID === sessionID;
}

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export function formatLoopStatus(state: LoopState): string {
	const lines = [
		`Loop charter: ${state.tasks.length} task(s) on ${state.charter.gitPolicy.branch}`,
		`Budgets: ${state.charter.budgets.maxIterations} iteration(s), ${state.charter.budgets.maxReviewCycles} review cycle(s) per task`,
		`Permissions: ${state.charter.autoApprove === true ? "auto-approve asks" : "normal prompts"}`,
	];
	for (const task of state.tasks) {
		const marker =
			task.status === "done"
				? "✔"
				: task.status === "parked"
					? "⏸"
					: task.status === "active"
						? "▶"
						: "·";
		// Parked tasks show their counters too: resume preserves them, and seeing
		// them is how a user confirms nothing was discarded.
		const detail =
			task.status === "active" || task.status === "parked"
				? ` [${task.phase}] iter ${task.iteration}/${state.charter.budgets.maxIterations}, review ${task.reviewCycle}/${state.charter.budgets.maxReviewCycles}`
				: "";
		const note = task.note ? ` — ${task.note}` : "";
		lines.push(`  ${marker} ${task.id} (${task.status})${detail}${note}`);
	}
	if (state.tasks.some((task) => task.status === "parked"))
		lines.push(
			'Parked. After deciding, resume it yourself with: gb loop resume --note "<decision>" (counters and checkpoints are preserved; the loop agent cannot run this).',
		);
	return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export function loopStatePath(root: string): string {
	return join(root, LOOP_STATE_RELATIVE_PATH);
}

/** Reads and validates the ledger; throws LoopStateError on missing or invalid state. */
export async function readLoopState(root: string): Promise<LoopState> {
	const path = loopStatePath(root);
	let raw: string;
	try {
		raw = await readFile(path, "utf8");
	} catch {
		throw new LoopStateError(
			"state.missing",
			`No loop state at ${path}. Run "gb loop init" first.`,
		);
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch {
		throw new LoopStateError(
			"state.malformed-json",
			`Loop state at ${path} is not valid JSON.`,
		);
	}
	return assertValid(parsed, "state.invalid");
}

/**
 * Validates then writes the ledger; disposable operational state, never committed.
 * The write is atomic (temp file + rename) so a kill mid-write can never leave a
 * truncated ledger — crash resume depends on the last complete state surviving.
 */
export async function writeLoopState(
	root: string,
	state: LoopState,
): Promise<void> {
	assertValid(state, "state.invalid");
	const path = loopStatePath(root);
	await mkdir(dirname(path), { recursive: true });
	const temp = `${path}.tmp`;
	await writeFile(temp, `${JSON.stringify(state, null, 2)}\n`, "utf8");
	await rename(temp, path);
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/** Full schema + invariant validation, run on every read and write. */
export function validateLoopState(input: unknown): LoopStateValidation {
	const errors: LoopStateIssue[] = [];
	if (!isRecord(input))
		return validation([
			issue("state.invalid", "$", "State must be an object."),
		]);
	if (input.version !== LOOP_STATE_SCHEMA_VERSION)
		errors.push(
			issue(
				"version.unsupported",
				"version",
				`Version must be ${LOOP_STATE_SCHEMA_VERSION}.`,
			),
		);

	// Optional runtime bookkeeping: absent is the default on a ledger written by
	// an older gb, so these are validated only when present.
	if (
		input.injectionsSinceTransition !== undefined &&
		!isNonNegativeInteger(input.injectionsSinceTransition)
	)
		errors.push(
			issue(
				"injections.invalid",
				"injectionsSinceTransition",
				"injectionsSinceTransition must be a non-negative integer.",
			),
		);
	if (input.driverSessionID !== undefined)
		validateNonEmptyString(input.driverSessionID, "driverSessionID", errors);

	const charter = validateCharter(input.charter, errors);
	if (charter) validateTasks(input.tasks, charter, errors);
	return validation(errors);
}

function validateCharter(
	value: unknown,
	errors: LoopStateIssue[],
): LoopCharter | null {
	if (!isRecord(value)) {
		errors.push(
			issue("charter.invalid", "charter", "charter must be an object."),
		);
		return null;
	}
	const tasks = value.tasks;
	if (
		!Array.isArray(tasks) ||
		tasks.length === 0 ||
		tasks.some((task) => typeof task !== "string" || task.trim() === "")
	) {
		errors.push(
			issue(
				"charter.tasks.invalid",
				"charter.tasks",
				"charter.tasks must be a non-empty array of task ids.",
			),
		);
		return null;
	}
	if (new Set(tasks).size !== tasks.length)
		errors.push(
			issue(
				"charter.tasks.duplicate",
				"charter.tasks",
				"charter.tasks must be unique.",
			),
		);

	const budgets = value.budgets;
	if (
		!isRecord(budgets) ||
		!isPositiveInteger(budgets.maxIterations) ||
		!isPositiveInteger(budgets.maxReviewCycles)
	)
		errors.push(
			issue(
				"charter.budgets.invalid",
				"charter.budgets",
				"charter.budgets needs positive-integer maxIterations and maxReviewCycles.",
			),
		);

	const gitPolicy = value.gitPolicy;
	if (
		!isRecord(gitPolicy) ||
		typeof gitPolicy.branch !== "string" ||
		!gitPolicy.branch.startsWith("workflow/") ||
		gitPolicy.push !== false
	)
		errors.push(
			issue(
				"charter.gitPolicy.invalid",
				"charter.gitPolicy",
				"charter.gitPolicy needs a workflow/* branch and push: false.",
			),
		);
	if (value.autoApprove !== undefined && value.autoApprove !== true)
		errors.push(
			issue(
				"charter.autoApprove.invalid",
				"charter.autoApprove",
				"charter.autoApprove may only be true when explicitly enabled.",
			),
		);

	if (errors.some((error) => error.path.startsWith("charter"))) return null;
	return value as unknown as LoopCharter;
}

function validateTasks(
	value: unknown,
	charter: LoopCharter,
	errors: LoopStateIssue[],
): void {
	if (!Array.isArray(value) || value.length !== charter.tasks.length) {
		errors.push(
			issue(
				"tasks.length",
				"tasks",
				"tasks must have exactly one record per charter task.",
			),
		);
		return;
	}

	let seenNonDone = false;
	value.forEach((item, index) => {
		const path = `tasks[${index}]`;
		if (!isRecord(item)) {
			errors.push(
				issue("task.invalid", path, "Task record must be an object."),
			);
			return;
		}
		if (item.id !== charter.tasks[index])
			errors.push(
				issue(
					"task.id.mismatch",
					`${path}.id`,
					`Task id must equal charter task ${charter.tasks[index]}.`,
				),
			);
		if (
			!isOneOf(item.status, ["pending", "active", "parked", "done"] as const)
		) {
			errors.push(
				issue(
					"task.status.invalid",
					`${path}.status`,
					"Task status is invalid.",
				),
			);
			return;
		}
		const status = item.status;

		// Phase presence: current task (active/parked) carries a phase; others null.
		const current = status === "active" || status === "parked";
		if (current) {
			if (
				!isOneOf(item.phase, [
					"in-progress",
					"finalized",
					"reconciled",
				] as const)
			)
				errors.push(
					issue(
						"task.phase.invalid",
						`${path}.phase`,
						"Current task phase is invalid.",
					),
				);
		} else if (item.phase !== null) {
			errors.push(
				issue(
					"task.phase.unexpected",
					`${path}.phase`,
					"Only the current task may carry a phase.",
				),
			);
		}

		validateCounters(item, charter.budgets, path, errors);
		validateCheckpoints(item, path, errors);
		validateReconciliation(item, charter, index, errors);
		if (item.note !== undefined)
			validateNonEmptyString(item.note, `${path}.note`, errors);

		// Ordering invariant: a done prefix, then the single current task, then pending.
		if (status === "done") {
			if (seenNonDone)
				errors.push(
					issue(
						"tasks.order",
						path,
						"Done tasks must form the leading prefix of the charter.",
					),
				);
		} else if (!seenNonDone) {
			seenNonDone = true;
			// first non-done is the current task (active or parked) — enforced above.
		} else if (status !== "pending") {
			errors.push(
				issue(
					"tasks.order",
					path,
					"Tasks after the current one must be pending.",
				),
			);
		}
	});
}

function validateCounters(
	item: Record<string, unknown>,
	budgets: LoopBudgets,
	path: string,
	errors: LoopStateIssue[],
): void {
	if (!isCounter(item.iteration, budgets.maxIterations))
		errors.push(
			issue(
				"task.iteration.invalid",
				`${path}.iteration`,
				`iteration must be an integer in [0, ${budgets.maxIterations}].`,
			),
		);
	if (!isCounter(item.reviewCycle, budgets.maxReviewCycles))
		errors.push(
			issue(
				"task.reviewCycle.invalid",
				`${path}.reviewCycle`,
				`reviewCycle must be an integer in [0, ${budgets.maxReviewCycles}].`,
			),
		);
}

function validateCheckpoints(
	item: Record<string, unknown>,
	path: string,
	errors: LoopStateIssue[],
): void {
	const checkpoints = item.checkpoints;
	if (!Array.isArray(checkpoints)) {
		errors.push(
			issue(
				"task.checkpoints.invalid",
				`${path}.checkpoints`,
				"checkpoints must be an array.",
			),
		);
		return;
	}
	let prevIteration = 0;
	let prevReview = 0;
	checkpoints.forEach((entry, entryIndex) => {
		const entryPath = `${path}.checkpoints[${entryIndex}]`;
		if (!isRecord(entry)) {
			errors.push(
				issue("checkpoint.invalid", entryPath, "Checkpoint must be an object."),
			);
			return;
		}
		if (!isOneOf(entry.kind, CHECKPOINT_KINDS))
			errors.push(
				issue(
					"checkpoint.kind.invalid",
					`${entryPath}.kind`,
					"Checkpoint kind is invalid.",
				),
			);
		const iteration = entry.iteration;
		const reviewCycle = entry.reviewCycle;
		// Forward-only: recorded counters never move backward through the history.
		if (
			!isNonNegativeInteger(iteration) ||
			!isNonNegativeInteger(reviewCycle) ||
			iteration < prevIteration ||
			reviewCycle < prevReview
		)
			errors.push(
				issue(
					"checkpoint.counter.invalid",
					entryPath,
					"Checkpoint counters must be forward-only non-negative integers.",
				),
			);
		else {
			prevIteration = iteration;
			prevReview = reviewCycle;
		}
		if (entry.note !== undefined)
			validateNonEmptyString(entry.note, `${entryPath}.note`, errors);
		// Only a review cycle has a verdict to record, and only a pass.
		if (entry.reviewPassed !== undefined) {
			if (entry.reviewPassed !== true)
				errors.push(
					issue(
						"checkpoint.reviewPassed.invalid",
						`${entryPath}.reviewPassed`,
						"reviewPassed may only be recorded as true.",
					),
				);
			else if (entry.kind !== "review")
				errors.push(
					issue(
						"checkpoint.reviewPassed.unexpected",
						`${entryPath}.reviewPassed`,
						"Only review checkpoints may record a review pass.",
					),
				);
		}
	});
	// The latest checkpoint may not claim more progress than the task's counters.
	if (
		isNonNegativeInteger(item.iteration) &&
		isNonNegativeInteger(item.reviewCycle) &&
		(prevIteration > item.iteration || prevReview > item.reviewCycle)
	)
		errors.push(
			issue(
				"task.checkpoints.ahead",
				`${path}.checkpoints`,
				"Checkpoint counters cannot exceed the task counters.",
			),
		);
}

function validateReconciliation(
	item: Record<string, unknown>,
	charter: LoopCharter,
	index: number,
	errors: LoopStateIssue[],
): void {
	const path = `tasks[${index}].reconciliation`;
	const reconciliation = item.reconciliation;
	const requiresRecord = item.status === "done" || item.phase === "reconciled";

	if (reconciliation === null || reconciliation === undefined) {
		if (requiresRecord)
			errors.push(
				issue(
					"reconciliation.required",
					path,
					"Reconciled or done tasks must carry a reconciliation record.",
				),
			);
		return;
	}
	if (!requiresRecord) {
		errors.push(
			issue(
				"reconciliation.premature",
				path,
				"Only reconciled or done tasks may carry a reconciliation record.",
			),
		);
		return;
	}
	if (!isRecord(reconciliation) || !Array.isArray(reconciliation.dependents)) {
		errors.push(
			issue(
				"reconciliation.invalid",
				path,
				"reconciliation.dependents must be an array.",
			),
		);
		return;
	}

	const required = new Set(charter.tasks.slice(index + 1));
	const seen = new Set<string>();
	reconciliation.dependents.forEach((dependent, dependentIndex) => {
		const dependentPath = `${path}.dependents[${dependentIndex}]`;
		if (!isRecord(dependent)) {
			errors.push(
				issue(
					"dependent.invalid",
					dependentPath,
					"Dependent must be an object.",
				),
			);
			return;
		}
		if (typeof dependent.taskId !== "string" || !required.has(dependent.taskId))
			errors.push(
				issue(
					"dependent.taskId.invalid",
					`${dependentPath}.taskId`,
					"Dependent must be a downstream charter task.",
				),
			);
		else if (seen.has(dependent.taskId))
			errors.push(
				issue(
					"dependent.duplicate",
					`${dependentPath}.taskId`,
					"Downstream task reconciled more than once.",
				),
			);
		else seen.add(dependent.taskId);
		if (!isOneOf(dependent.outcome, DEPENDENT_IMPACTS))
			errors.push(
				issue(
					"dependent.outcome.invalid",
					`${dependentPath}.outcome`,
					`Outcome must be one of ${DEPENDENT_IMPACTS.join(", ")}.`,
				),
			);
		if (dependent.note !== undefined)
			validateNonEmptyString(dependent.note, `${dependentPath}.note`, errors);
	});
	if (seen.size !== required.size)
		errors.push(
			issue(
				"reconciliation.coverage",
				path,
				"Reconciliation must cover exactly the downstream charter tasks.",
			),
		);
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function currentIndex(state: LoopState): number {
	const index = state.tasks.findIndex((task) => task.status === "active");
	if (index === -1)
		throw new LoopStateError(
			"loop.no-active-task",
			"There is no active task; the loop is complete or parked.",
		);
	return index;
}

function requireCurrentTask(state: LoopState): TaskRecord {
	return state.tasks[currentIndex(state)];
}

function appendCheckpoint(
	task: TaskRecord,
	kind: CheckpointKind,
	note?: string,
	extra?: { reviewPassed?: boolean },
): void {
	const record: CheckpointRecord = {
		kind,
		iteration: task.iteration,
		reviewCycle: task.reviewCycle,
	};
	const trimmed = note?.trim();
	if (trimmed) record.note = trimmed;
	if (extra?.reviewPassed) record.reviewPassed = true;
	task.checkpoints.push(record);
}

/** Clones state for a transition; every transition clears the injection counter. */
function clearInjections(state: LoopState): LoopState {
	const next = structuredClone(state);
	next.injectionsSinceTransition = 0;
	return next;
}

function validated(state: LoopState): LoopState {
	return assertValid(state, "state.invalid");
}

function assertValid(input: unknown, code: string): LoopState {
	const result = validateLoopState(input);
	if (!result.valid) {
		const detail = result.errors
			.map((error) => `${error.path}: ${error.message}`)
			.join("; ");
		throw new LoopStateError(
			code,
			`Invalid loop state — ${detail}`,
			result.errors,
		);
	}
	return input as LoopState;
}

function isPositiveInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isCounter(value: unknown, max: number): value is number {
	return isNonNegativeInteger(value) && value <= max;
}

function validateNonEmptyString(
	value: unknown,
	path: string,
	errors: LoopStateIssue[],
): void {
	if (typeof value !== "string" || value.trim() === "")
		errors.push(
			issue("field.required", path, "Value must be a non-empty string."),
		);
}

function isOneOf<T extends string>(
	value: unknown,
	options: readonly T[],
): value is T {
	return typeof value === "string" && options.includes(value as T);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(code: string, path: string, message: string): LoopStateIssue {
	return { code, path, message };
}

function validation(errors: LoopStateIssue[]): LoopStateValidation {
	return {
		version: LOOP_STATE_SCHEMA_VERSION,
		valid: errors.length === 0,
		errors,
	};
}
