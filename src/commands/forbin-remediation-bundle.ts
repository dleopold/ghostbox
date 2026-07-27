import { FORBIN_REMEDIATION_POLICY } from "../features/forbin-policy.js";
import {
	FORBIN_HANDOFF_BUNDLE_ROOT,
	type PrivateBundleBinding,
	type PrivateBundleStoreOptions,
	canonicalBundleDigest,
	canonicalBundleJson,
	createPrivateBundleBytes,
	isPrivateBundleId,
	loadPrivateBundleBytes,
	removePrivateBundleBytes,
	verifyPrivateBundlePathAbsent,
} from "./forbin-private-bundle-store.js";
import {
	type RemediationEvaluationResult,
	evaluateForbinRemediation,
} from "./forbin-remediation.js";

export const FORBIN_REMEDIATION_BUNDLE_VERSION = 1;
export const FORBIN_REMEDIATION_BUNDLE_ROOT = FORBIN_HANDOFF_BUNDLE_ROOT;

const BUNDLE_KIND = "forbin-remediation-bundle";
const RECEIPT_KIND = "forbin-remediation-receipt";
const DIGEST_PATTERN = /^[a-f0-9]{64}$/;

export type ForbinRemediationAuthorizationKind = "automatic" | "approved";

export interface ForbinRemediationReceipt {
	version: typeof FORBIN_REMEDIATION_BUNDLE_VERSION;
	kind: typeof RECEIPT_KIND;
	bundleId: string;
	bundleDigest: string;
	taskId: string;
	attempt: number;
	attemptToken: string;
}

export interface ForbinRemediationBundleIssue {
	code: string;
	path: string;
	message: string;
	disposition: "terminal";
}

export interface ForbinRemediationProductionCustody {
	version: 1;
	runId: string;
	generation: number;
	taskFingerprint: string;
	reviewRequestDigest: string;
	reviewEvidenceDigest: string;
	repositoryIdentityDigest: string;
	backlogDigest: string;
	worktreeDigest: string;
	intentInputDigest: string;
	allowedPaths: string[];
	acceptanceCriteria: string[];
	maxPassesPerTask: number;
	maxUnresolvedPassesPerFinding: number;
}

export interface ForbinRemediationPlan {
	taskId: string;
	attempt: number;
	action: "automatic-repair" | "subset-repair" | "approval-required";
	findingKeys: string[];
	findings: Record<string, unknown>[];
}

export interface ForbinRemediationBundlePreparationResult {
	version: typeof FORBIN_REMEDIATION_BUNDLE_VERSION;
	valid: boolean;
	receipt: ForbinRemediationReceipt | null;
	helperInputDigest: string | null;
	helperResultDigest: string | null;
	helperResult: RemediationEvaluationResult | null;
	remediationPlan: ForbinRemediationPlan | null;
	productionCustody: ForbinRemediationProductionCustody | null;
	issues: ForbinRemediationBundleIssue[];
}

export interface ForbinRemediationBundleEvaluationResult {
	version: typeof FORBIN_REMEDIATION_BUNDLE_VERSION;
	valid: boolean;
	receipt: ForbinRemediationReceipt | null;
	authorizationKind: ForbinRemediationAuthorizationKind | null;
	helperInputDigest: string | null;
	helperResultDigest: string | null;
	remediationInput: Record<string, unknown> | null;
	helperResult: RemediationEvaluationResult | null;
	remediationPlan: ForbinRemediationPlan | null;
	productionCustody: ForbinRemediationProductionCustody | null;
	issues: ForbinRemediationBundleIssue[];
}

export interface ForbinRemediationBundleCleanupResult {
	version: typeof FORBIN_REMEDIATION_BUNDLE_VERSION;
	valid: boolean;
	removed: boolean;
	absenceVerified: boolean;
	alreadyAbsent: boolean;
	issues: ForbinRemediationBundleIssue[];
}

interface ForbinRemediationAuthorization {
	kind: ForbinRemediationAuthorizationKind;
	approvalEvidence: unknown | null;
}

interface ForbinRemediationBundle {
	version: typeof FORBIN_REMEDIATION_BUNDLE_VERSION;
	kind: typeof BUNDLE_KIND;
	bundleId: string;
	taskId: string;
	attempt: number;
	attemptToken: string;
	authorization: ForbinRemediationAuthorization;
	remediationInput: Record<string, unknown>;
	helperInputDigest: string;
	helperResult: RemediationEvaluationResult;
	helperResultDigest: string;
	remediationPlan: ForbinRemediationPlan;
	productionCustody?: ForbinRemediationProductionCustody;
}

interface RemediationBundleOptions extends PrivateBundleStoreOptions {
	allowAlreadyAbsent?: boolean;
}

export async function prepareForbinRemediationBundleInput(
	input: string,
	options: RemediationBundleOptions = {},
): Promise<ForbinRemediationBundlePreparationResult> {
	let parsed: unknown;
	try {
		parsed = JSON.parse(input);
	} catch {
		return preparationFailure(
			"input.malformed-json",
			"$",
			"Input must be one JSON envelope.",
		);
	}
	return prepareForbinRemediationBundle(parsed, options);
}

export async function prepareForbinRemediationBundle(
	input: unknown,
	options: RemediationBundleOptions = {},
): Promise<ForbinRemediationBundlePreparationResult> {
	const parsed = parsePreparationInput(input);
	if (!parsed) {
		return preparationFailure(
			"bundle.envelope-incomplete",
			"$",
			"The complete version-1 task, attempt, authorization, remediation input, and evaluator result are required.",
		);
	}
	if (options.bundleId !== undefined && !isPrivateBundleId(options.bundleId)) {
		return preparationFailure(
			"bundle.id-invalid",
			"bundleId",
			"The bundle ID must be 32 lowercase hexadecimal characters.",
		);
	}

	const helperResult = evaluateForbinRemediation(parsed.remediationInput);
	const helperInputDigest = canonicalBundleDigest(parsed.remediationInput);
	const helperResultDigest = canonicalBundleDigest(helperResult);
	if (canonicalBundleDigest(parsed.evaluatorResult) !== helperResultDigest) {
		return preparationFailure(
			"bundle.evaluator-result-mismatch",
			"evaluatorResult",
			"The supplied evaluator result must exactly match fresh deterministic evaluation.",
			helperResult,
		);
	}
	if (taskIdFromInput(parsed.remediationInput) !== parsed.taskId) {
		return preparationFailure(
			"bundle.task-identity-mismatch",
			"taskId",
			"Bundle taskId must exactly match remediationInput.task.taskId.",
			helperResult,
		);
	}
	if (helperResult.nextAttempt !== parsed.attempt) {
		return preparationFailure(
			"bundle.attempt-identity-mismatch",
			"attempt",
			"Bundle attempt must exactly match the evaluator nextAttempt.",
			helperResult,
		);
	}
	const authorizationIssue = validateAuthorization(
		parsed.authorization,
		helperResult,
	);
	if (authorizationIssue) {
		return preparationFailure(
			authorizationIssue.code,
			authorizationIssue.path,
			authorizationIssue.message,
			helperResult,
		);
	}
	const remediationPlan = buildRemediationPlan(
		parsed.taskId,
		parsed.attempt,
		parsed.remediationInput,
		helperResult,
	);
	if (!remediationPlan) {
		return preparationFailure(
			"bundle.preflight-not-runnable",
			"evaluatorResult.action",
			"The evaluator result must authorize one exact remediation action and finding set.",
			helperResult,
		);
	}
	if (
		parsed.productionCustody &&
		!productionCustodyMatchesGeneration(
			parsed.productionCustody,
			parsed.remediationInput,
			remediationPlan,
		)
	) {
		return preparationFailure(
			"bundle.production-custody-mismatch",
			"productionCustody",
			"Production custody must exactly match the evaluator task criteria, allowed finding paths, and bounded policy limits.",
			helperResult,
		);
	}

	let created: { bundleId: string; bundleDigest: string };
	const bundleContent = (bundleId: string) =>
		canonicalBundleJson({
			version: FORBIN_REMEDIATION_BUNDLE_VERSION,
			kind: BUNDLE_KIND,
			bundleId,
			taskId: parsed.taskId,
			attempt: parsed.attempt,
			attemptToken: parsed.attemptToken,
			authorization: parsed.authorization,
			remediationInput: parsed.remediationInput,
			helperInputDigest,
			helperResult,
			helperResultDigest,
			remediationPlan,
			...(parsed.productionCustody
				? { productionCustody: parsed.productionCustody }
				: {}),
		} satisfies ForbinRemediationBundle);
	try {
		created = await createPrivateBundleBytes(bundleContent, options);
	} catch (error) {
		if (options.bundleId) {
			const expectedContent = bundleContent(options.bundleId);
			const expectedDigest = canonicalBundleDigest(
				JSON.parse(expectedContent) as unknown,
			);
			const existing = await loadPrivateBundleBytes(
				options.bundleId,
				expectedDigest,
				options,
			);
			if (existing.valid && existing.content === expectedContent) {
				created = {
					bundleId: options.bundleId,
					bundleDigest: expectedDigest,
				};
			} else {
				return preparationFailure(
					"bundle.write-failed",
					"bundle",
					`The deterministic bundle identity could not be recovered byte-for-byte: ${errorMessage(error)}`,
					helperResult,
				);
			}
		} else {
			return preparationFailure(
				"bundle.write-failed",
				"bundle",
				`The canonical bundle could not be written exclusively: ${errorMessage(error)}`,
				helperResult,
			);
		}
	}

	return {
		version: FORBIN_REMEDIATION_BUNDLE_VERSION,
		valid: true,
		receipt: {
			version: FORBIN_REMEDIATION_BUNDLE_VERSION,
			kind: RECEIPT_KIND,
			bundleId: created.bundleId,
			bundleDigest: created.bundleDigest,
			taskId: parsed.taskId,
			attempt: parsed.attempt,
			attemptToken: parsed.attemptToken,
		},
		helperInputDigest,
		helperResultDigest,
		helperResult,
		remediationPlan,
		productionCustody: parsed.productionCustody,
		issues: [],
	};
}

export async function evaluateForbinRemediationBundleReceiptInput(
	receiptInput: string,
	options: RemediationBundleOptions = {},
): Promise<ForbinRemediationBundleEvaluationResult> {
	const loaded = await loadBundle(receiptInput, options);
	if ("issue" in loaded) return evaluationFailure(loaded.issue);
	const { bundle, receipt } = loaded;
	const helperResult = evaluateForbinRemediation(bundle.remediationInput);
	const helperInputDigest = canonicalBundleDigest(bundle.remediationInput);
	const helperResultDigest = canonicalBundleDigest(helperResult);
	const remediationPlan = buildRemediationPlan(
		bundle.taskId,
		bundle.attempt,
		bundle.remediationInput,
		helperResult,
	);
	if (
		helperInputDigest !== bundle.helperInputDigest ||
		helperResultDigest !== bundle.helperResultDigest ||
		canonicalBundleDigest(helperResult) !==
			canonicalBundleDigest(bundle.helperResult) ||
		remediationPlan === null ||
		canonicalBundleDigest(remediationPlan) !==
			canonicalBundleDigest(bundle.remediationPlan)
	) {
		return evaluationFailure(
			issue(
				"bundle.derived-evidence-mismatch",
				"bundle",
				"Stored and freshly derived remediation evidence differ.",
			),
		);
	}
	return {
		version: FORBIN_REMEDIATION_BUNDLE_VERSION,
		valid: true,
		receipt,
		authorizationKind: bundle.authorization.kind,
		helperInputDigest,
		helperResultDigest,
		remediationInput: bundle.remediationInput,
		helperResult,
		remediationPlan,
		productionCustody: bundle.productionCustody ?? null,
		issues: [],
	};
}

export async function cleanupForbinRemediationBundleReceiptInput(
	receiptInput: string,
	options: RemediationBundleOptions = {},
): Promise<ForbinRemediationBundleCleanupResult> {
	const loaded = await loadBundle(receiptInput, options);
	if ("issue" in loaded) {
		const receipt = parseReceipt(receiptInput);
		if (options.allowAlreadyAbsent && receipt) {
			const absence = await verifyPrivateBundlePathAbsent(
				receipt.bundleId,
				options,
			);
			if (absence.valid && absence.absent) {
				return {
					version: FORBIN_REMEDIATION_BUNDLE_VERSION,
					valid: true,
					removed: true,
					absenceVerified: true,
					alreadyAbsent: true,
					issues: [],
				};
			}
		}
		return {
			version: FORBIN_REMEDIATION_BUNDLE_VERSION,
			valid: false,
			removed: false,
			absenceVerified: false,
			alreadyAbsent: false,
			issues: [loaded.issue],
		};
	}
	const cleanup = await removePrivateBundleBytes(loaded.binding, options);
	if (!cleanup.valid) {
		return {
			version: FORBIN_REMEDIATION_BUNDLE_VERSION,
			valid: false,
			removed: false,
			absenceVerified: false,
			alreadyAbsent: false,
			issues: [
				issue(cleanup.issue.code, cleanup.issue.path, cleanup.issue.message),
			],
		};
	}
	const absence = await verifyPrivateBundlePathAbsent(
		loaded.receipt.bundleId,
		options,
	);
	if (!absence.valid || !absence.absent) {
		return {
			version: FORBIN_REMEDIATION_BUNDLE_VERSION,
			valid: false,
			removed: false,
			absenceVerified: false,
			alreadyAbsent: false,
			issues: [
				issue(
					"bundle.cleanup-reread-failed",
					"bundle",
					"Cleanup did not produce an authoritative absent reread for the exact receipt path.",
				),
			],
		};
	}
	return {
		version: FORBIN_REMEDIATION_BUNDLE_VERSION,
		valid: true,
		removed: true,
		absenceVerified: true,
		alreadyAbsent: false,
		issues: [],
	};
}

async function loadBundle(
	receiptInput: string,
	options: RemediationBundleOptions,
): Promise<
	| {
			receipt: ForbinRemediationReceipt;
			bundle: ForbinRemediationBundle;
			binding: PrivateBundleBinding;
	  }
	| { issue: ForbinRemediationBundleIssue }
> {
	const receipt = parseReceipt(receiptInput);
	if (!receipt) {
		return {
			issue: issue(
				"receipt.invalid",
				"receipt",
				"Receipt must use the complete version-1 opaque remediation bundle shape.",
			),
		};
	}
	const loaded = await loadPrivateBundleBytes(
		receipt.bundleId,
		receipt.bundleDigest,
		options,
	);
	if (!loaded.valid) {
		return {
			issue: issue(loaded.issue.code, loaded.issue.path, loaded.issue.message),
		};
	}
	const bundle = parseStoredBundle(loaded.content);
	if (
		!bundle ||
		canonicalBundleJson(bundle) !== loaded.content ||
		bundle.bundleId !== receipt.bundleId ||
		bundle.taskId !== receipt.taskId ||
		bundle.attempt !== receipt.attempt ||
		bundle.attemptToken !== receipt.attemptToken
	) {
		return {
			issue: issue(
				"bundle.identity-mismatch",
				"bundle",
				"Stored canonical identity does not exactly match the remediation receipt.",
			),
		};
	}
	return { receipt, bundle, binding: loaded.binding };
}

function parsePreparationInput(input: unknown): {
	taskId: string;
	attempt: number;
	attemptToken: string;
	authorization: ForbinRemediationAuthorization;
	remediationInput: Record<string, unknown>;
	evaluatorResult: RemediationEvaluationResult;
	productionCustody: ForbinRemediationProductionCustody | null;
} | null {
	if (
		!isRecord(input) ||
		!hasRequiredAndAllowedKeys(
			input,
			[
				"version",
				"taskId",
				"attempt",
				"attemptToken",
				"authorization",
				"remediationInput",
				"evaluatorResult",
			],
			["productionCustody"],
		) ||
		input.version !== FORBIN_REMEDIATION_BUNDLE_VERSION ||
		typeof input.taskId !== "string" ||
		input.taskId.length === 0 ||
		typeof input.attempt !== "number" ||
		!Number.isInteger(input.attempt) ||
		input.attempt < 1 ||
		typeof input.attemptToken !== "string" ||
		input.attemptToken.length === 0 ||
		!isRecord(input.authorization) ||
		!isRecord(input.remediationInput) ||
		!isRecord(input.evaluatorResult)
	) {
		return null;
	}
	const authorization = parseAuthorization(input.authorization);
	const productionCustody = Object.hasOwn(input, "productionCustody")
		? parseProductionCustody(input.productionCustody)
		: null;
	if (
		!authorization ||
		(Object.hasOwn(input, "productionCustody") && !productionCustody)
	)
		return null;
	return {
		taskId: input.taskId,
		attempt: input.attempt,
		attemptToken: input.attemptToken,
		authorization,
		remediationInput: input.remediationInput,
		evaluatorResult:
			input.evaluatorResult as unknown as RemediationEvaluationResult,
		productionCustody,
	};
}

function parseProductionCustody(
	value: unknown,
): ForbinRemediationProductionCustody | null {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"runId",
			"generation",
			"taskFingerprint",
			"reviewRequestDigest",
			"reviewEvidenceDigest",
			"repositoryIdentityDigest",
			"backlogDigest",
			"worktreeDigest",
			"intentInputDigest",
			"allowedPaths",
			"acceptanceCriteria",
			"maxPassesPerTask",
			"maxUnresolvedPassesPerFinding",
		]) ||
		value.version !== 1 ||
		typeof value.runId !== "string" ||
		value.runId.length === 0 ||
		typeof value.generation !== "number" ||
		!Number.isInteger(value.generation) ||
		value.generation < 1 ||
		![
			value.taskFingerprint,
			value.reviewRequestDigest,
			value.reviewEvidenceDigest,
			value.repositoryIdentityDigest,
			value.backlogDigest,
			value.worktreeDigest,
			value.intentInputDigest,
		].every((item) => typeof item === "string" && DIGEST_PATTERN.test(item)) ||
		!Array.isArray(value.allowedPaths) ||
		!value.allowedPaths.every(
			(item) => typeof item === "string" && item.length > 0,
		) ||
		new Set(value.allowedPaths).size !== value.allowedPaths.length ||
		!Array.isArray(value.acceptanceCriteria) ||
		!value.acceptanceCriteria.every(
			(item) => typeof item === "string" && item.length > 0,
		) ||
		typeof value.maxPassesPerTask !== "number" ||
		!Number.isInteger(value.maxPassesPerTask) ||
		value.maxPassesPerTask < 1 ||
		typeof value.maxUnresolvedPassesPerFinding !== "number" ||
		!Number.isInteger(value.maxUnresolvedPassesPerFinding) ||
		value.maxUnresolvedPassesPerFinding < 1
	) {
		return null;
	}
	return value as unknown as ForbinRemediationProductionCustody;
}

function parseAuthorization(
	input: Record<string, unknown>,
): ForbinRemediationAuthorization | null {
	if (
		!hasExactKeys(input, ["kind", "approvalEvidence"]) ||
		!isAuthorizationKind(input.kind) ||
		!("approvalEvidence" in input)
	) {
		return null;
	}
	return {
		kind: input.kind,
		approvalEvidence: input.approvalEvidence ?? null,
	};
}

function validateAuthorization(
	authorization: ForbinRemediationAuthorization,
	result: RemediationEvaluationResult,
): ForbinRemediationBundleIssue | null {
	if (authorization.kind === "automatic") {
		if (
			authorization.approvalEvidence !== null ||
			!(["automatic-repair", "subset-repair"] as const).includes(
				result.action as "automatic-repair" | "subset-repair",
			)
		) {
			return issue(
				"authorization.automatic-invalid",
				"authorization",
				"Automatic authorization requires null approval evidence and an automatic repair action.",
			);
		}
		return null;
	}
	if (
		authorization.approvalEvidence === null ||
		result.action !== "approval-required"
	) {
		return issue(
			"authorization.approved-invalid",
			"authorization",
			"Approved authorization requires non-null approval evidence and an approval-required evaluator action.",
		);
	}
	return null;
}

function parseReceipt(input: string): ForbinRemediationReceipt | null {
	let value: unknown;
	try {
		value = JSON.parse(input);
	} catch {
		return null;
	}
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"kind",
			"bundleId",
			"bundleDigest",
			"taskId",
			"attempt",
			"attemptToken",
		]) ||
		value.version !== FORBIN_REMEDIATION_BUNDLE_VERSION ||
		value.kind !== RECEIPT_KIND ||
		typeof value.bundleId !== "string" ||
		!isPrivateBundleId(value.bundleId) ||
		typeof value.bundleDigest !== "string" ||
		!DIGEST_PATTERN.test(value.bundleDigest) ||
		typeof value.taskId !== "string" ||
		value.taskId.length === 0 ||
		typeof value.attempt !== "number" ||
		!Number.isInteger(value.attempt) ||
		value.attempt < 1 ||
		typeof value.attemptToken !== "string" ||
		value.attemptToken.length === 0
	) {
		return null;
	}
	return value as unknown as ForbinRemediationReceipt;
}

function parseStoredBundle(content: string): ForbinRemediationBundle | null {
	let value: unknown;
	try {
		value = JSON.parse(content);
	} catch {
		return null;
	}
	if (
		!isRecord(value) ||
		!hasRequiredAndAllowedKeys(
			value,
			[
				"version",
				"kind",
				"bundleId",
				"taskId",
				"attempt",
				"attemptToken",
				"authorization",
				"remediationInput",
				"helperInputDigest",
				"helperResult",
				"helperResultDigest",
				"remediationPlan",
			],
			["productionCustody"],
		) ||
		value.version !== FORBIN_REMEDIATION_BUNDLE_VERSION ||
		value.kind !== BUNDLE_KIND ||
		typeof value.bundleId !== "string" ||
		!isPrivateBundleId(value.bundleId) ||
		typeof value.taskId !== "string" ||
		typeof value.attempt !== "number" ||
		!Number.isInteger(value.attempt) ||
		value.attempt < 1 ||
		typeof value.attemptToken !== "string" ||
		!isRecord(value.authorization) ||
		!parseAuthorization(value.authorization) ||
		!isRecord(value.remediationInput) ||
		typeof value.helperInputDigest !== "string" ||
		!DIGEST_PATTERN.test(value.helperInputDigest) ||
		!isRecord(value.helperResult) ||
		typeof value.helperResultDigest !== "string" ||
		!DIGEST_PATTERN.test(value.helperResultDigest) ||
		!isRecord(value.remediationPlan) ||
		(Object.hasOwn(value, "productionCustody") &&
			!parseProductionCustody(value.productionCustody))
	) {
		return null;
	}
	return value as unknown as ForbinRemediationBundle;
}

function buildRemediationPlan(
	taskId: string,
	attempt: number,
	input: Record<string, unknown>,
	result: RemediationEvaluationResult,
): ForbinRemediationPlan | null {
	if (
		!result.valid ||
		!(
			["automatic-repair", "subset-repair", "approval-required"] as const
		).includes(
			result.action as
				| "automatic-repair"
				| "subset-repair"
				| "approval-required",
		) ||
		result.nextAttempt !== attempt ||
		!Array.isArray(input.findings) ||
		!input.findings.every(isRecord)
	) {
		return null;
	}
	const findingByKey = new Map<string, Record<string, unknown>>();
	for (const finding of input.findings) {
		if (typeof finding.key !== "string" || findingByKey.has(finding.key))
			return null;
		findingByKey.set(finding.key, finding);
	}
	const findingKeys =
		result.subsetRepair === null
			? [...findingByKey.keys()]
			: result.subsetRepair.eligibleFindingKeys;
	const findings = findingKeys.flatMap((key) => {
		const finding = findingByKey.get(key);
		return finding ? [finding] : [];
	});
	if (findings.length !== findingKeys.length || findingKeys.length === 0)
		return null;
	return {
		taskId,
		attempt,
		action: result.action as ForbinRemediationPlan["action"],
		findingKeys,
		findings,
	};
}

function productionCustodyMatchesGeneration(
	custody: ForbinRemediationProductionCustody,
	input: Record<string, unknown>,
	plan: ForbinRemediationPlan,
): boolean {
	const criteria =
		isRecord(input.task) && Array.isArray(input.task.acceptanceCriteria)
			? input.task.acceptanceCriteria
			: null;
	const allowedPaths = [
		...new Set(
			plan.findings.flatMap((finding) =>
				Array.isArray(finding.paths)
					? finding.paths.filter(
							(path): path is string => typeof path === "string",
						)
					: [],
			),
		),
	].sort();
	return (
		criteria !== null &&
		canonicalBundleJson(criteria) ===
			canonicalBundleJson(custody.acceptanceCriteria) &&
		canonicalBundleJson(allowedPaths) ===
			canonicalBundleJson(custody.allowedPaths) &&
		custody.maxPassesPerTask === FORBIN_REMEDIATION_POLICY.maxPassesPerTask &&
		custody.maxUnresolvedPassesPerFinding ===
			FORBIN_REMEDIATION_POLICY.maxUnresolvedPassesPerFinding
	);
}

function taskIdFromInput(input: Record<string, unknown>): string | null {
	return isRecord(input.task) && typeof input.task.taskId === "string"
		? input.task.taskId
		: null;
}

function preparationFailure(
	code: string,
	path: string,
	message: string,
	helperResult: RemediationEvaluationResult | null = null,
): ForbinRemediationBundlePreparationResult {
	return {
		version: FORBIN_REMEDIATION_BUNDLE_VERSION,
		valid: false,
		receipt: null,
		helperInputDigest: null,
		helperResultDigest: helperResult
			? canonicalBundleDigest(helperResult)
			: null,
		helperResult,
		remediationPlan: null,
		productionCustody: null,
		issues: [issue(code, path, message)],
	};
}

function evaluationFailure(
	bundleIssue: ForbinRemediationBundleIssue,
): ForbinRemediationBundleEvaluationResult {
	return {
		version: FORBIN_REMEDIATION_BUNDLE_VERSION,
		valid: false,
		receipt: null,
		authorizationKind: null,
		helperInputDigest: null,
		helperResultDigest: null,
		remediationInput: null,
		helperResult: null,
		remediationPlan: null,
		productionCustody: null,
		issues: [bundleIssue],
	};
}

function issue(
	code: string,
	path: string,
	message: string,
): ForbinRemediationBundleIssue {
	return { code, path, message, disposition: "terminal" };
}

function hasExactKeys(
	value: Record<string, unknown>,
	expected: string[],
): boolean {
	const actual = Object.keys(value).sort();
	const sortedExpected = [...expected].sort();
	return (
		actual.length === sortedExpected.length &&
		actual.every((key, index) => key === sortedExpected[index])
	);
}

function hasRequiredAndAllowedKeys(
	value: Record<string, unknown>,
	required: string[],
	optional: string[],
): boolean {
	return (
		required.every((key) => Object.hasOwn(value, key)) &&
		Object.keys(value).every(
			(key) => required.includes(key) || optional.includes(key),
		)
	);
}

function isAuthorizationKind(
	value: unknown,
): value is ForbinRemediationAuthorizationKind {
	return value === "automatic" || value === "approved";
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
