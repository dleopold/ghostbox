export const FORBIN_RESUME_VERSION = 1;

export interface ResumeValidationIssue {
	code: string;
	path: string;
	message: string;
}

export interface ResumeValidationResult {
	version: typeof FORBIN_RESUME_VERSION;
	valid: boolean;
	errors: ResumeValidationIssue[];
	limitations: string[];
}

const LIMITATIONS = [
	"Structural validation cannot prove current-user or same-conversation authorization, displayed instruction equality, correction or queue identity equality, Done status, real queue identity, authorization freshness, handoff worktree baseline presence or validity, worktree state, or prior consumption.",
	"Validation is stateless and read-free/write-free: it does not authorize resume, persist consumption, create a run ID, or provide replay safety.",
];

const taskIdPattern = /^TASK-[1-9]\d*(?:\.[1-9]\d*)*$/;
const reviewModes = ["auto", "ask", "off", "always"] as const;
const splitModes = ["bounded", "ask", "off"] as const;
const repairModes = ["bounded", "ask", "off"] as const;

export function validateForbinResumeInput(
	input: string,
): ResumeValidationResult {
	try {
		return validateForbinResume(JSON.parse(input));
	} catch {
		return invalid([
			issue(
				"input.malformed-json",
				"$",
				"Input must be a single JSON envelope.",
			),
		]);
	}
}

export function validateForbinResume(input: unknown): ResumeValidationResult {
	const errors: ResumeValidationIssue[] = [];
	if (!isRecord(input))
		return invalid([
			issue("envelope.invalid", "$", "Envelope must be an object."),
		]);

	if (input.version !== FORBIN_RESUME_VERSION)
		errors.push(
			issue(
				"version.unsupported",
				"version",
				`Version must be ${FORBIN_RESUME_VERSION}.`,
			),
		);
	rejectUnknownKeys(
		input,
		["version", "proposal", "authorization"],
		"$",
		errors,
	);

	const proposal = requiredRecord(input, "proposal", errors);
	if (proposal)
		rejectUnknownKeys(
			proposal,
			["correction", "originalQueue"],
			"proposal",
			errors,
		);
	const correction = proposal
		? requiredRecord(proposal, "correction", errors, "proposal")
		: null;
	if (correction) {
		rejectUnknownKeys(
			correction,
			["taskId", "requiredResult"],
			"proposal.correction",
			errors,
		);
		validateTaskId(correction.taskId, "proposal.correction.taskId", errors);
		if (correction.requiredResult !== "done")
			errors.push(
				issue(
					"required-result.invalid",
					"proposal.correction.requiredResult",
					'requiredResult must be "done".',
				),
			);
	}

	const originalQueue = proposal
		? requiredRecord(proposal, "originalQueue", errors, "proposal")
		: null;
	if (originalQueue) {
		rejectUnknownKeys(
			originalQueue,
			["requestedTaskIds", "options"],
			"proposal.originalQueue",
			errors,
		);
		const requestedTaskIds = validateTaskIds(
			originalQueue.requestedTaskIds,
			"proposal.originalQueue.requestedTaskIds",
			errors,
		);
		if (requestedTaskIds.length === 0)
			errors.push(
				issue(
					"queue.empty",
					"proposal.originalQueue.requestedTaskIds",
					"requestedTaskIds must contain at least one task ID.",
				),
			);
		if (new Set(requestedTaskIds).size !== requestedTaskIds.length)
			errors.push(
				issue(
					"queue.duplicate",
					"proposal.originalQueue.requestedTaskIds",
					"requestedTaskIds must be unique and retain their supplied order.",
				),
			);

		const options = requiredRecord(
			originalQueue,
			"options",
			errors,
			"proposal.originalQueue",
		);
		if (options) {
			rejectUnknownKeys(
				options,
				["reviewMode", "splitMode", "repairMode"],
				"proposal.originalQueue.options",
				errors,
			);
			validateMode(options.reviewMode, reviewModes, "reviewMode", errors);
			validateMode(options.splitMode, splitModes, "splitMode", errors);
			validateMode(options.repairMode, repairModes, "repairMode", errors);
		}
	}

	const authorization = requiredRecord(input, "authorization", errors);
	if (authorization) {
		rejectUnknownKeys(
			authorization,
			["currentUserInstruction", "approvedAt"],
			"authorization",
			errors,
		);
		validateNonEmptyString(
			authorization.currentUserInstruction,
			"authorization.currentUserInstruction",
			errors,
		);
		if (!isRfc3339Timestamp(authorization.approvedAt))
			errors.push(
				issue(
					"timestamp.invalid",
					"authorization.approvedAt",
					"authorization.approvedAt must be an RFC3339 timestamp.",
				),
			);
	}
	return errors.length === 0 ? valid() : invalid(errors);
}

function valid(): ResumeValidationResult {
	return {
		version: FORBIN_RESUME_VERSION,
		valid: true,
		errors: [],
		limitations: LIMITATIONS,
	};
}

function invalid(errors: ResumeValidationIssue[]): ResumeValidationResult {
	return {
		version: FORBIN_RESUME_VERSION,
		valid: false,
		errors,
		limitations: LIMITATIONS,
	};
}

function issue(
	code: string,
	path: string,
	message: string,
): ResumeValidationIssue {
	return { code, path, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredRecord(
	input: Record<string, unknown>,
	key: string,
	errors: ResumeValidationIssue[],
	prefix = "",
): Record<string, unknown> | null {
	const path = prefix ? `${prefix}.${key}` : key;
	if (!isRecord(input[key])) {
		errors.push(issue("field.required", path, `${path} must be an object.`));
		return null;
	}
	return input[key];
}

function rejectUnknownKeys(
	input: Record<string, unknown>,
	allowed: string[],
	path: string,
	errors: ResumeValidationIssue[],
): void {
	for (const key of Object.keys(input))
		if (!allowed.includes(key))
			errors.push(
				issue(
					"field.unknown",
					path,
					`${path} contains unknown field "${key}".`,
				),
			);
}

function validateTaskIds(
	value: unknown,
	path: string,
	errors: ResumeValidationIssue[],
): string[] {
	if (!Array.isArray(value)) {
		errors.push(issue("queue.invalid", path, `${path} must be an array.`));
		return [];
	}
	for (const [index, taskId] of value.entries())
		validateTaskId(taskId, `${path}[${index}]`, errors);
	return value.filter((taskId): taskId is string => typeof taskId === "string");
}

function validateTaskId(
	value: unknown,
	path: string,
	errors: ResumeValidationIssue[],
): void {
	if (typeof value !== "string" || !taskIdPattern.test(value))
		errors.push(
			issue(
				"task-id.invalid",
				path,
				"Task IDs must use the TASK-123 form with optional positive numeric hierarchy segments (for example, TASK-123.4).",
			),
		);
}

function validateMode(
	value: unknown,
	allowed: readonly string[],
	name: string,
	errors: ResumeValidationIssue[],
): void {
	if (!allowed.includes(value as string))
		errors.push(
			issue(
				`${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}.invalid`,
				`proposal.originalQueue.options.${name}`,
				`${name} must be one of: ${allowed.join(", ")}.`,
			),
		);
}

function validateNonEmptyString(
	value: unknown,
	path: string,
	errors: ResumeValidationIssue[],
): void {
	if (typeof value !== "string" || value.trim().length === 0)
		errors.push(
			issue("field.required", path, `${path} must be a non-empty string.`),
		);
}

function isRfc3339Timestamp(value: unknown): boolean {
	if (typeof value !== "string") return false;
	const match = value.match(
		/^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d+)?(?:Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/,
	);
	if (!match) return false;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (month === 0 || day === 0) return false;
	return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}
