import { createHash } from "node:crypto";
import {
	FORBIN_SPLIT_POLICY,
	type ForbinSplitIssueDisposition,
} from "../features/forbin-policy.js";
import { validateForbinManifest } from "./forbin-manifest.js";

export const FORBIN_SPLIT_LIFECYCLE_VERSION = 1;

export interface ForbinSplitStateEntry {
	id: string;
	fingerprint: string;
}

export interface ForbinGeneratedChildState extends ForbinSplitStateEntry {
	taskId: string;
	provenance: string;
}

export interface ForbinRelevantSplitState {
	parent: ForbinSplitStateEntry;
	lineage: ForbinSplitStateEntry[];
	prerequisites: ForbinSplitStateEntry[];
	generatedChildren: ForbinGeneratedChildState[];
	downstreamBarriers: ForbinSplitStateEntry[];
	unrelatedActiveTasks?: ForbinSplitStateEntry[];
}

export interface ForbinSplitLifecycleIssue {
	code: string;
	path: string;
	message: string;
	disposition: ForbinSplitIssueDisposition;
}

export interface ForbinSplitLifecycleResult {
	version: typeof FORBIN_SPLIT_LIFECYCLE_VERSION;
	valid: boolean;
	action:
		| "proceed"
		| "repair-controller-and-retry"
		| "dispatch-split-reviser"
		| "request-owner"
		| "inspect-known-materialization-and-continue"
		| "stop";
	relevantStateDigest: { expected: string | null; current: string | null };
	writeAuthorizationConsumed: boolean;
	controllerRepairAttempt: "1/1" | null;
	revisionAttempt: string | null;
	childProvenance: Array<{ childId: string; provenance: string }>;
	issues: ForbinSplitLifecycleIssue[];
	limitations: string[];
}

const LIMITATIONS = [
	"The evaluator is pure and stateless: the controller must assemble snapshots from fresh Backlog rereads and independently enforce semantic, ownership, safety, approval, and write authority.",
	"Relevant-state digests detect only changes represented in the parent, lineage, prerequisites, generated children, and downstream dependency barriers; unrelated active tasks are intentionally excluded.",
	"Provenance proves deterministic manifest-child identity, not that a Backlog task was created correctly; exact task and relationship rereads remain required.",
];

export function evaluateForbinSplitLifecycleInput(
	input: string,
): ForbinSplitLifecycleResult {
	try {
		return evaluateForbinSplitLifecycle(JSON.parse(input));
	} catch {
		return invalid(
			"input.malformed-json",
			"$",
			"Input must be one JSON envelope.",
		);
	}
}

export function evaluateForbinSplitLifecycle(
	input: unknown,
): ForbinSplitLifecycleResult {
	if (!isRecord(input))
		return invalid("envelope.invalid", "$", "Envelope must be an object.");
	if (input.version !== FORBIN_SPLIT_LIFECYCLE_VERSION)
		return invalid("version.unsupported", "version", "Version must be 1.");

	const expected = parseState(input.expectedState);
	const current = parseState(input.currentState);
	const transport = isRecord(input.transport) ? input.transport : null;
	const revision = isRecord(input.revision) ? input.revision : null;
	if (!expected || !current || !transport)
		return invalid(
			"envelope.incomplete",
			"$",
			"expectedState, currentState, and transport must use the complete v1 shape.",
		);

	const expectedDigest = relevantStateDigest(expected);
	const currentDigest = relevantStateDigest(current);
	const writeBoundaryCrossed = transport.writeBoundaryCrossed === true;
	const writeOutcome = transport.writeOutcome;
	const controllerRepairAttempts = nonNegativeInteger(
		transport.controllerRepairAttempts,
	);
	if (
		controllerRepairAttempts === null ||
		!["none", "complete", "partial", "conflict", "mismatch"].includes(
			String(writeOutcome),
		)
	)
		return invalid(
			"transport.invalid",
			"transport",
			"Transport attempt and write-boundary fields are invalid.",
			expectedDigest,
			currentDigest,
		);
	if (
		(!writeBoundaryCrossed && writeOutcome !== "none") ||
		(writeBoundaryCrossed && writeOutcome === "none")
	)
		return invalid(
			"transport.write-boundary-inconsistent",
			"transport",
			"A pre-write state must have outcome none; a crossed write boundary must report its write outcome.",
			expectedDigest,
			currentDigest,
		);

	const childProvenance = splitChildProvenance(input.manifest);
	if (childProvenance === null)
		return invalid(
			"manifest.provenance-unavailable",
			"manifest",
			"The exact manifest must expose version, lineage, and uniquely identified children.",
			expectedDigest,
			currentDigest,
		);
	if (expectedDigest !== currentDigest)
		return output({
			action: "stop",
			expectedDigest,
			currentDigest,
			writeAuthorizationConsumed: writeBoundaryCrossed,
			childProvenance,
			issues: [
				issue(
					"state.relevant-drift",
					"currentState",
					"Relevant split state changed; unrelated active tasks do not participate in this digest.",
					"terminal",
				),
			],
		});

	if (
		writeBoundaryCrossed &&
		["partial", "conflict", "mismatch"].includes(String(writeOutcome))
	)
		return output({
			action: "stop",
			expectedDigest,
			currentDigest,
			writeAuthorizationConsumed: true,
			childProvenance,
			issues: [
				issue(
					`write.${String(writeOutcome)}`,
					"transport.writeOutcome",
					"A partial, conflicting, or mismatched materialization write is never retried automatically.",
					"terminal",
				),
			],
		});

	const manifestValidation = validateForbinManifest(input.manifest);
	if (!manifestValidation.valid && revision?.requested !== true)
		return output({
			action: "stop",
			expectedDigest,
			currentDigest,
			writeAuthorizationConsumed: writeBoundaryCrossed,
			childProvenance,
			issues: [
				issue(
					"manifest.revision-evidence-required",
					"manifest",
					"An invalid manifest requires the exact rejected-manifest revision evidence or a terminal stop.",
					"terminal",
				),
			],
		});
	if (manifestValidation.valid && manifestValidation.issues.length > 0) {
		const ownerRequired = manifestValidation.issues.every(
			(entry) => entry.disposition === "owner-required",
		);
		if (!ownerRequired || input.approvalSatisfied !== true)
			return output({
				action: ownerRequired ? "request-owner" : "stop",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: writeBoundaryCrossed,
				childProvenance,
				issues: manifestValidation.issues,
			});
	}

	const transportComplete = transport.complete === true;
	if (!transportComplete) {
		const repairKind = transport.repairKind;
		const deterministicRepairAvailable =
			transport.deterministicRepairAvailable === true &&
			(repairKind === "transport-omission" ||
				repairKind === "snapshot-omission");
		if (
			!writeBoundaryCrossed &&
			writeOutcome === "none" &&
			controllerRepairAttempts === 0 &&
			deterministicRepairAvailable
		)
			return output({
				action: "repair-controller-and-retry",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				controllerRepairAttempt: "1/1",
				childProvenance,
				issues: [
					issue(
						"transport.preflight-incomplete",
						"transport.complete",
						"The controller may restore the omitted deterministic transport data once before any write.",
						"controller-fixable",
					),
				],
			});
		return output({
			action: "stop",
			expectedDigest,
			currentDigest,
			writeAuthorizationConsumed: writeBoundaryCrossed,
			childProvenance,
			issues: [
				issue(
					"transport.preflight-repeated-or-written",
					"transport",
					"An incomplete preflight cannot be repaired after its one retry or after the write boundary.",
					"terminal",
				),
			],
		});
	}

	const knownChildren = current.generatedChildren;
	if (knownChildren.length > 0) {
		if (!writeBoundaryCrossed || writeOutcome !== "complete")
			return output({
				action: "stop",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: writeBoundaryCrossed,
				childProvenance,
				issues: [
					issue(
						"materialization.authorization-evidence-missing",
						"transport",
						"Known generated children require evidence that the prior materialization crossed and completed its write boundary.",
						"terminal",
					),
				],
			});
		const expectedById = new Map(
			childProvenance.map((entry) => [entry.childId, entry.provenance]),
		);
		const knownStateMatches =
			knownChildren.length === childProvenance.length &&
			knownChildren.every(
				(child) => expectedById.get(child.id) === child.provenance,
			);
		if (!knownStateMatches)
			return output({
				action: "stop",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: writeBoundaryCrossed,
				childProvenance,
				issues: [
					issue(
						"materialization.provenance-mismatch",
						"currentState.generatedChildren",
						"Known generated children do not exactly match the manifest provenance set.",
						"terminal",
					),
				],
			});
		return output({
			action: "inspect-known-materialization-and-continue",
			expectedDigest,
			currentDigest,
			writeAuthorizationConsumed: writeBoundaryCrossed,
			childProvenance,
			issues: [],
		});
	}

	if (revision?.requested === true) {
		const attempts = nonNegativeInteger(revision.attempts);
		const validatorIssues = Array.isArray(revision.validatorIssues)
			? revision.validatorIssues
			: [];
		if (
			attempts === null ||
			revision.rejectedManifest === null ||
			revision.rejectedManifest === undefined ||
			validatorIssues.length === 0
		)
			return output({
				action: "stop",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				childProvenance,
				issues: [
					issue(
						"revision.evidence-incomplete",
						"revision",
						"Revision requires the exact rejected manifest and validator issue evidence.",
						"terminal",
					),
				],
			});
		if (revision.ownerDecisionRequired === true)
			return output({
				action: "request-owner",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				childProvenance,
				issues: [
					issue(
						"revision.owner-decision-required",
						"revision.ownerDecisionRequired",
						"The proposed correction requires an owner decision.",
						"owner-required",
					),
				],
			});
		if (revision.semanticScopePreserved !== true || revision.safe !== true)
			return output({
				action: "stop",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				childProvenance,
				issues: [
					issue(
						"revision.semantic-or-safety-blocker",
						"revision",
						"Scope preservation and safety must be independently established before mechanical revision.",
						"terminal",
					),
				],
			});
		const dispositions = validatorIssues.flatMap((value) =>
			isRecord(value) && typeof value.disposition === "string"
				? [value.disposition]
				: [],
		);
		if (dispositions.length !== validatorIssues.length)
			return output({
				action: "stop",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				childProvenance,
				issues: [
					issue(
						"revision.issue-evidence-malformed",
						"revision.validatorIssues",
						"Every validator issue must carry one explicit lifecycle disposition.",
						"terminal",
					),
				],
			});
		if (dispositions.includes("owner-required"))
			return output({
				action: "request-owner",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				childProvenance,
				issues: [
					issue(
						"revision.owner-required",
						"revision.validatorIssues",
						"Validator evidence requires an owner decision rather than a revision worker.",
						"owner-required",
					),
				],
			});
		if (
			attempts >= FORBIN_SPLIT_POLICY.maxRevisionAttemptsPerParent ||
			!dispositions.every(
				(disposition) => disposition === "split-reviser-fixable",
			)
		)
			return output({
				action: "stop",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				childProvenance,
				issues: [
					issue(
						"revision.ineligible-or-exhausted",
						"revision",
						"Revision is non-eligible or its bounded per-parent attempt budget is exhausted.",
						"terminal",
					),
				],
			});
		const signature = splitRevisionSignature(
			revision.rejectedManifest,
			validatorIssues,
		);
		const priorSignatures = Array.isArray(revision.priorSignatures)
			? revision.priorSignatures
			: [];
		if (priorSignatures.includes(signature))
			return output({
				action: "stop",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				childProvenance,
				issues: [
					issue(
						"revision.equivalent-failure",
						"revision.priorSignatures",
						"The exact rejected manifest and issue generation already failed; unchanged-input repetition is terminal.",
						"terminal",
					),
				],
			});
		if (revision.replacementManifest !== undefined) {
			if (
				canonicalDigest(revision.replacementManifest) ===
				canonicalDigest(revision.rejectedManifest)
			)
				return output({
					action: "stop",
					expectedDigest,
					currentDigest,
					writeAuthorizationConsumed: false,
					childProvenance,
					issues: [
						issue(
							"revision.no-progress",
							"revision.replacementManifest",
							"The replacement is canonically identical to the rejected manifest.",
							"terminal",
						),
					],
				});
			const replacement = validateForbinManifest(revision.replacementManifest);
			if (!replacement.valid)
				return output({
					action: "stop",
					expectedDigest,
					currentDigest,
					writeAuthorizationConsumed: false,
					childProvenance,
					issues: [
						issue(
							"revision.replacement-invalid",
							"revision.replacementManifest",
							"A replacement manifest must pass full deterministic validation as a new envelope.",
							"terminal",
						),
					],
				});
			if (replacement.issues.length > 0)
				return output({
					action: replacement.issues.every(
						(entry) => entry.disposition === "owner-required",
					)
						? "request-owner"
						: "stop",
					expectedDigest,
					currentDigest,
					writeAuthorizationConsumed: false,
					childProvenance:
						splitChildProvenance(revision.replacementManifest) ?? [],
					issues: replacement.issues,
				});
			return output({
				action: "proceed",
				expectedDigest,
				currentDigest,
				writeAuthorizationConsumed: false,
				childProvenance:
					splitChildProvenance(revision.replacementManifest) ?? [],
				issues: [],
			});
		}
		return output({
			action: "dispatch-split-reviser",
			expectedDigest,
			currentDigest,
			writeAuthorizationConsumed: false,
			revisionAttempt: `${attempts + 1}/${FORBIN_SPLIT_POLICY.maxRevisionAttemptsPerParent}`,
			childProvenance,
			issues: [
				issue(
					"revision.mechanical-repair",
					"revision.validatorIssues",
					"The exact rejected manifest and validator evidence may be sent to one fresh bounded split reviser.",
					"split-reviser-fixable",
				),
			],
		});
	}

	if (writeBoundaryCrossed && writeOutcome === "complete")
		return output({
			action: "stop",
			expectedDigest,
			currentDigest,
			writeAuthorizationConsumed: true,
			childProvenance,
			issues: [
				issue(
					"materialization.completed-without-children",
					"currentState.generatedChildren",
					"A completed write boundary must have an exact generated-child provenance set.",
					"terminal",
				),
			],
		});

	return output({
		action: "proceed",
		expectedDigest,
		currentDigest,
		writeAuthorizationConsumed: writeBoundaryCrossed,
		childProvenance,
		issues: [],
	});
}

export function relevantStateDigest(state: ForbinRelevantSplitState): string {
	return canonicalDigest({
		parent: state.parent,
		lineage: sortedEntries(state.lineage),
		prerequisites: sortedEntries(state.prerequisites),
		generatedChildren: [...state.generatedChildren].sort((a, b) =>
			a.id.localeCompare(b.id),
		),
		downstreamBarriers: sortedEntries(state.downstreamBarriers),
	});
}

export function splitChildProvenance(
	manifest: unknown,
): Array<{ childId: string; provenance: string }> | null {
	if (
		!isRecord(manifest) ||
		manifest.version !== 1 ||
		!isRecord(manifest.lineage)
	)
		return null;
	if (!Array.isArray(manifest.children)) return null;
	const seen = new Set<string>();
	const result: Array<{ childId: string; provenance: string }> = [];
	for (const child of manifest.children) {
		if (
			!isRecord(child) ||
			typeof child.id !== "string" ||
			child.id.length === 0 ||
			seen.has(child.id)
		)
			return null;
		seen.add(child.id);
		result.push({
			childId: child.id,
			provenance: `forbin-split:v1:${canonicalDigest({
				lineage: manifest.lineage,
				child,
			})}`,
		});
	}
	return result;
}

export function splitRevisionSignature(
	rejectedManifest: unknown,
	validatorIssues: unknown,
): string {
	return canonicalDigest({
		manifest: rejectedManifest,
		issues: validatorIssues,
	});
}

function output(
	input: Omit<
		ForbinSplitLifecycleResult,
		| "version"
		| "valid"
		| "limitations"
		| "controllerRepairAttempt"
		| "revisionAttempt"
		| "relevantStateDigest"
	> & {
		expectedDigest: string;
		currentDigest: string;
		controllerRepairAttempt?: "1/1" | null;
		revisionAttempt?: string | null;
	},
): ForbinSplitLifecycleResult {
	const { expectedDigest, currentDigest, ...rest } = input;
	return {
		version: FORBIN_SPLIT_LIFECYCLE_VERSION,
		valid: true,
		relevantStateDigest: {
			expected: expectedDigest,
			current: currentDigest,
		},
		controllerRepairAttempt: null,
		revisionAttempt: null,
		limitations: LIMITATIONS,
		...rest,
	};
}

function invalid(
	code: string,
	path: string,
	message: string,
	expected: string | null = null,
	current: string | null = null,
): ForbinSplitLifecycleResult {
	return {
		version: FORBIN_SPLIT_LIFECYCLE_VERSION,
		valid: false,
		action: "stop",
		relevantStateDigest: { expected, current },
		writeAuthorizationConsumed: false,
		controllerRepairAttempt: null,
		revisionAttempt: null,
		childProvenance: [],
		issues: [issue(code, path, message, "terminal")],
		limitations: LIMITATIONS,
	};
}

function issue(
	code: string,
	path: string,
	message: string,
	disposition: ForbinSplitIssueDisposition,
): ForbinSplitLifecycleIssue {
	return { code, path, message, disposition };
}

function parseState(value: unknown): ForbinRelevantSplitState | null {
	if (!isRecord(value)) return null;
	const parent = parseEntry(value.parent);
	const lineage = parseEntries(value.lineage);
	const prerequisites = parseEntries(value.prerequisites);
	const downstreamBarriers = parseEntries(value.downstreamBarriers);
	if (
		!parent ||
		!lineage ||
		!prerequisites ||
		!downstreamBarriers ||
		!Array.isArray(value.generatedChildren)
	)
		return null;
	const generatedChildren = value.generatedChildren.map(parseGeneratedChild);
	if (generatedChildren.some((entry) => entry === null)) return null;
	const generatedIds = generatedChildren.map((entry) => entry?.id as string);
	const generatedTaskIds = generatedChildren.map(
		(entry) => entry?.taskId as string,
	);
	if (
		new Set(generatedIds).size !== generatedIds.length ||
		new Set(generatedTaskIds).size !== generatedTaskIds.length
	)
		return null;
	const unrelatedActiveTasks =
		value.unrelatedActiveTasks === undefined
			? undefined
			: parseEntries(value.unrelatedActiveTasks);
	if (unrelatedActiveTasks === null) return null;
	return {
		parent,
		lineage,
		prerequisites,
		generatedChildren: generatedChildren as ForbinGeneratedChildState[],
		downstreamBarriers,
		...(unrelatedActiveTasks ? { unrelatedActiveTasks } : {}),
	};
}

function parseGeneratedChild(value: unknown): ForbinGeneratedChildState | null {
	const entry = parseEntry(value);
	if (
		!entry ||
		!isRecord(value) ||
		typeof value.taskId !== "string" ||
		typeof value.provenance !== "string"
	)
		return null;
	return { ...entry, taskId: value.taskId, provenance: value.provenance };
}

function parseEntries(value: unknown): ForbinSplitStateEntry[] | null {
	if (!Array.isArray(value)) return null;
	const entries = value.map(parseEntry);
	const ids = entries.flatMap((entry) => (entry ? [entry.id] : []));
	return entries.some((entry) => entry === null) ||
		new Set(ids).size !== ids.length
		? null
		: (entries as ForbinSplitStateEntry[]);
}

function parseEntry(value: unknown): ForbinSplitStateEntry | null {
	if (
		!isRecord(value) ||
		typeof value.id !== "string" ||
		typeof value.fingerprint !== "string"
	)
		return null;
	return { id: value.id, fingerprint: value.fingerprint };
}

function sortedEntries(
	entries: ForbinSplitStateEntry[],
): ForbinSplitStateEntry[] {
	return [...entries].sort((a, b) => a.id.localeCompare(b.id));
}

function canonicalDigest(value: unknown): string {
	return createHash("sha256")
		.update(JSON.stringify(canonicalize(value)))
		.digest("hex");
}

function canonicalize(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(canonicalize);
	if (!isRecord(value)) return value ?? null;
	return Object.fromEntries(
		Object.keys(value)
			.sort()
			.map((key) => [key, canonicalize(value[key])]),
	);
}

function nonNegativeInteger(value: unknown): number | null {
	return typeof value === "number" && Number.isInteger(value) && value >= 0
		? value
		: null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
