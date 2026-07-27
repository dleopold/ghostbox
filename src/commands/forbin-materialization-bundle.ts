import {
	type ManifestValidationResult,
	validateForbinManifest,
} from "./forbin-manifest.js";
import {
	FORBIN_HANDOFF_BUNDLE_ROOT,
	type PrivateBundleBinding,
	type PrivateBundleStoreOptions,
	canonicalBundleDigest as canonicalDigest,
	canonicalBundleJson as canonicalJson,
	createPrivateBundleBytes,
	isPrivateBundleId,
	loadPrivateBundleBytes,
	removePrivateBundleBytes,
	verifyPrivateBundlePathAbsent,
} from "./forbin-private-bundle-store.js";
import {
	type ForbinSplitLifecycleResult,
	evaluateForbinSplitLifecycle,
	splitChildProvenance,
} from "./forbin-split-lifecycle.js";

export const FORBIN_MATERIALIZATION_BUNDLE_VERSION = 1;
export const FORBIN_MATERIALIZATION_BUNDLE_ROOT = FORBIN_HANDOFF_BUNDLE_ROOT;

const BUNDLE_KIND = "forbin-materialization-bundle";
const RECEIPT_KIND = "forbin-materialization-receipt";
const DIGEST_PATTERN = /^[a-f0-9]{64}$/;

export type ForbinMaterializationAuthorizationKind =
	| "automatic"
	| "approved-and-run"
	| "approved-create-and-stop";

export interface ForbinMaterializationReceipt {
	version: typeof FORBIN_MATERIALIZATION_BUNDLE_VERSION;
	kind: typeof RECEIPT_KIND;
	bundleId: string;
	bundleDigest: string;
	taskId: string;
	attemptToken: string;
}

export interface ForbinMaterializationBundleIssue {
	code: string;
	path: string;
	message: string;
	disposition: "controller-fixable" | "terminal";
}

export interface ForbinMaterializationBundlePreparationResult {
	version: typeof FORBIN_MATERIALIZATION_BUNDLE_VERSION;
	valid: boolean;
	receipt: ForbinMaterializationReceipt | null;
	helperInputDigest: string | null;
	helperResultDigest: string | null;
	manifestValidation: ManifestValidationResult | null;
	helperResult: ForbinSplitLifecycleResult | null;
	issues: ForbinMaterializationBundleIssue[];
}

export interface ForbinMaterializationBundleEvaluationResult {
	version: typeof FORBIN_MATERIALIZATION_BUNDLE_VERSION;
	valid: boolean;
	receipt: ForbinMaterializationReceipt | null;
	authorizationKind: ForbinMaterializationAuthorizationKind | null;
	helperInputDigest: string | null;
	helperResultDigest: string | null;
	manifestValidation: ManifestValidationResult | null;
	helperResult: ForbinSplitLifecycleResult | null;
	childProvenance: Array<{ childId: string; provenance: string }>;
	materializationPlan: ForbinMaterializationPlan | null;
	issues: ForbinMaterializationBundleIssue[];
}

export interface ForbinMaterializationPlan {
	lineage: { rootTaskId: string; immediateParentTaskId: string };
	executionOrder: string[];
	children: Array<{
		id: string;
		outcome: string;
		criteria: string[];
		scopeExclusions: string[];
		verification: string[];
		dependsOn: string[];
		inheritedPrerequisites: string[];
		provenance: string;
	}>;
}

export interface ForbinMaterializationBundleCleanupResult {
	version: typeof FORBIN_MATERIALIZATION_BUNDLE_VERSION;
	valid: boolean;
	removed: boolean;
	absenceVerified: boolean;
	alreadyAbsent: boolean;
	issues: ForbinMaterializationBundleIssue[];
}

interface ForbinMaterializationBundleAuthorization {
	kind: ForbinMaterializationAuthorizationKind;
	approvalEvidence: unknown | null;
	approvedManifest: unknown | null;
	approvedValidatorResult: unknown | null;
}

interface ForbinMaterializationBundle {
	version: typeof FORBIN_MATERIALIZATION_BUNDLE_VERSION;
	kind: typeof BUNDLE_KIND;
	bundleId: string;
	taskId: string;
	attemptToken: string;
	authorization: ForbinMaterializationBundleAuthorization;
	lifecycleInput: Record<string, unknown>;
	helperInputDigest: string;
	manifestValidation: ManifestValidationResult;
	helperResult: ForbinSplitLifecycleResult;
	helperResultDigest: string;
}

interface BundleOptions extends PrivateBundleStoreOptions {
	allowAlreadyAbsent?: boolean;
}

export async function prepareForbinMaterializationBundleInput(
	input: string,
	options: BundleOptions = {},
): Promise<ForbinMaterializationBundlePreparationResult> {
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
	return prepareForbinMaterializationBundle(parsed, options);
}

export async function prepareForbinMaterializationBundle(
	input: unknown,
	options: BundleOptions = {},
): Promise<ForbinMaterializationBundlePreparationResult> {
	const parsed = parsePreparationInput(input);
	if (!parsed) {
		return preparationFailure(
			"bundle.envelope-incomplete",
			"$",
			"The complete version-1 task, attempt, authorization, and lifecycle input are required.",
		);
	}

	const manifestValidation = validateForbinManifest(
		parsed.lifecycleInput.manifest,
	);
	const helperResult = evaluateForbinSplitLifecycle(parsed.lifecycleInput);
	if ("revision" in parsed.lifecycleInput) {
		return preparationFailure(
			"bundle.revision-input-not-materializable",
			"lifecycleInput.revision",
			"Materialization requires the fully revalidated effective manifest as lifecycleInput.manifest and forbids revision evidence.",
			manifestValidation,
			helperResult,
		);
	}
	if (
		!materializationTaskMatches(parsed.taskId, parsed.lifecycleInput.manifest)
	) {
		return preparationFailure(
			"bundle.task-identity-mismatch",
			"taskId",
			"Bundle taskId must exactly match the manifest immediate parent.",
			manifestValidation,
			helperResult,
		);
	}
	const authorizationIssue = validateAuthorization(
		parsed.authorization,
		parsed.lifecycleInput.manifest,
		manifestValidation,
	);
	if (authorizationIssue) {
		return preparationFailure(
			authorizationIssue.code,
			authorizationIssue.path,
			authorizationIssue.message,
			manifestValidation,
			helperResult,
		);
	}
	if (
		!manifestValidation.valid ||
		!helperResult.valid ||
		!["proceed", "inspect-known-materialization-and-continue"].includes(
			helperResult.action,
		)
	) {
		return preparationFailure(
			"bundle.preflight-not-runnable",
			"lifecycleInput",
			"The canonical manifest and lifecycle input must already be validated and runnable before bundle creation.",
			manifestValidation,
			helperResult,
		);
	}

	if (options.bundleId !== undefined && !isPrivateBundleId(options.bundleId)) {
		return preparationFailure(
			"bundle.id-invalid",
			"bundleId",
			"The bundle ID must be 32 lowercase hexadecimal characters.",
			manifestValidation,
			helperResult,
		);
	}

	const helperInputDigest = canonicalDigest(parsed.lifecycleInput);
	const helperResultDigest = canonicalDigest(helperResult);
	let created: { bundleId: string; bundleDigest: string };
	try {
		created = await createPrivateBundleBytes(
			(bundleId) =>
				canonicalJson({
					version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
					kind: BUNDLE_KIND,
					bundleId,
					taskId: parsed.taskId,
					attemptToken: parsed.attemptToken,
					authorization: parsed.authorization,
					lifecycleInput: parsed.lifecycleInput,
					helperInputDigest,
					manifestValidation,
					helperResult,
					helperResultDigest,
				} satisfies ForbinMaterializationBundle),
			options,
		);
	} catch (error) {
		return preparationFailure(
			"bundle.write-failed",
			"bundle",
			`The canonical bundle could not be written exclusively: ${errorMessage(error)}`,
			manifestValidation,
			helperResult,
		);
	}
	const receipt: ForbinMaterializationReceipt = {
		version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
		kind: RECEIPT_KIND,
		bundleId: created.bundleId,
		bundleDigest: created.bundleDigest,
		taskId: parsed.taskId,
		attemptToken: parsed.attemptToken,
	};

	return {
		version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
		valid: true,
		receipt,
		helperInputDigest,
		helperResultDigest,
		manifestValidation,
		helperResult,
		issues: [],
	};
}

export async function evaluateForbinMaterializationBundleReceiptInput(
	receiptInput: string,
	options: BundleOptions = {},
): Promise<ForbinMaterializationBundleEvaluationResult> {
	const loaded = await loadBundle(receiptInput, options);
	if ("issue" in loaded) return evaluationFailure(loaded.issue);

	const { bundle, receipt } = loaded;
	const manifestValidation = validateForbinManifest(
		bundle.lifecycleInput.manifest,
	);
	const helperResult = evaluateForbinSplitLifecycle(bundle.lifecycleInput);
	const helperInputDigest = canonicalDigest(bundle.lifecycleInput);
	const helperResultDigest = canonicalDigest(helperResult);
	const directProvenance = splitChildProvenance(bundle.lifecycleInput.manifest);
	if (
		helperInputDigest !== bundle.helperInputDigest ||
		helperResultDigest !== bundle.helperResultDigest ||
		canonicalDigest(manifestValidation) !==
			canonicalDigest(bundle.manifestValidation) ||
		canonicalDigest(helperResult) !== canonicalDigest(bundle.helperResult) ||
		directProvenance === null ||
		canonicalDigest(directProvenance) !==
			canonicalDigest(helperResult.childProvenance)
	) {
		return evaluationFailure(
			issue(
				"bundle.derived-evidence-mismatch",
				"bundle",
				"Stored and freshly derived validator or lifecycle evidence differ.",
				"terminal",
			),
		);
	}
	if (
		!helperResult.valid ||
		!["proceed", "inspect-known-materialization-and-continue"].includes(
			helperResult.action,
		)
	) {
		return evaluationFailure(
			issue(
				"bundle.preflight-not-runnable",
				"helperResult.action",
				"The stored lifecycle generation is no longer a runnable materialization preflight.",
				"terminal",
			),
		);
	}
	const materializationPlan = buildMaterializationPlan(
		bundle.lifecycleInput.manifest,
		helperResult.childProvenance,
	);
	if (!materializationPlan) {
		return evaluationFailure(
			issue(
				"bundle.materialization-plan-invalid",
				"lifecycleInput.manifest",
				"The validated canonical manifest could not produce one exact materialization plan.",
				"terminal",
			),
		);
	}

	return {
		version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
		valid: true,
		receipt,
		authorizationKind: bundle.authorization.kind,
		helperInputDigest,
		helperResultDigest,
		manifestValidation,
		helperResult,
		childProvenance: helperResult.childProvenance,
		materializationPlan,
		issues: [],
	};
}

export async function cleanupForbinMaterializationBundleReceiptInput(
	receiptInput: string,
	options: BundleOptions = {},
): Promise<ForbinMaterializationBundleCleanupResult> {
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
					version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
					valid: true,
					removed: true,
					absenceVerified: true,
					alreadyAbsent: true,
					issues: [],
				};
			}
		}
		return {
			version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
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
			version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
			valid: false,
			removed: false,
			absenceVerified: false,
			alreadyAbsent: false,
			issues: [
				issue(
					cleanup.issue.code,
					cleanup.issue.path,
					cleanup.issue.message,
					"terminal",
				),
			],
		};
	}
	const absence = await verifyPrivateBundlePathAbsent(
		loaded.receipt.bundleId,
		options,
	);
	if (!absence.valid || !absence.absent) {
		return {
			version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
			valid: false,
			removed: false,
			absenceVerified: false,
			alreadyAbsent: false,
			issues: [
				issue(
					"bundle.cleanup-reread-failed",
					"bundle",
					"Cleanup did not produce an authoritative absent reread for the exact receipt path.",
					"terminal",
				),
			],
		};
	}
	return {
		version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
		valid: true,
		removed: true,
		absenceVerified: true,
		alreadyAbsent: false,
		issues: [],
	};
}

async function loadBundle(
	receiptInput: string,
	options: BundleOptions,
): Promise<
	| {
			receipt: ForbinMaterializationReceipt;
			bundle: ForbinMaterializationBundle;
			binding: PrivateBundleBinding;
	  }
	| { issue: ForbinMaterializationBundleIssue }
> {
	const receipt = parseReceipt(receiptInput);
	if (!receipt) {
		return {
			issue: issue(
				"receipt.invalid",
				"receipt",
				"Receipt must use the complete version-1 opaque bundle shape.",
				"terminal",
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
			issue: issue(
				loaded.issue.code,
				loaded.issue.path,
				loaded.issue.message,
				"terminal",
			),
		};
	}
	const content = loaded.content;
	const bundle = parseStoredBundle(content);
	if (
		!bundle ||
		canonicalJson(bundle) !== content ||
		bundle.bundleId !== receipt.bundleId ||
		bundle.taskId !== receipt.taskId ||
		bundle.attemptToken !== receipt.attemptToken
	) {
		return {
			issue: issue(
				"bundle.identity-mismatch",
				"bundle",
				"Stored canonical identity does not exactly match the receipt.",
				"terminal",
			),
		};
	}
	return { receipt, bundle, binding: loaded.binding };
}

function parsePreparationInput(input: unknown): {
	taskId: string;
	attemptToken: string;
	authorization: ForbinMaterializationBundleAuthorization;
	lifecycleInput: Record<string, unknown>;
} | null {
	if (
		!isRecord(input) ||
		!hasExactKeys(input, [
			"version",
			"taskId",
			"attemptToken",
			"authorization",
			"lifecycleInput",
		]) ||
		input.version !== FORBIN_MATERIALIZATION_BUNDLE_VERSION ||
		typeof input.taskId !== "string" ||
		input.taskId.length === 0 ||
		typeof input.attemptToken !== "string" ||
		input.attemptToken.length === 0 ||
		!isRecord(input.authorization) ||
		!isRecord(input.lifecycleInput)
	) {
		return null;
	}
	const authorization = parseAuthorization(input.authorization);
	if (!authorization) return null;
	return {
		taskId: input.taskId,
		attemptToken: input.attemptToken,
		authorization,
		lifecycleInput: input.lifecycleInput,
	};
}

function parseAuthorization(
	input: Record<string, unknown>,
): ForbinMaterializationBundleAuthorization | null {
	if (
		!hasExactKeys(input, [
			"kind",
			"approvalEvidence",
			"approvedManifest",
			"approvedValidatorResult",
		]) ||
		!isAuthorizationKind(input.kind) ||
		!("approvalEvidence" in input) ||
		!("approvedManifest" in input) ||
		!("approvedValidatorResult" in input)
	) {
		return null;
	}
	return {
		kind: input.kind,
		approvalEvidence: input.approvalEvidence ?? null,
		approvedManifest: input.approvedManifest ?? null,
		approvedValidatorResult: input.approvedValidatorResult ?? null,
	};
}

function validateAuthorization(
	authorization: ForbinMaterializationBundleAuthorization,
	manifest: unknown,
	validation: ManifestValidationResult,
): ForbinMaterializationBundleIssue | null {
	if (authorization.kind === "automatic") {
		if (
			authorization.approvalEvidence !== null ||
			authorization.approvedManifest !== null ||
			authorization.approvedValidatorResult !== null ||
			!validation.automaticEligible
		) {
			return issue(
				"authorization.automatic-invalid",
				"authorization",
				"Automatic authorization requires null approval fields and an automatically eligible manifest.",
				"terminal",
			);
		}
		return null;
	}
	if (
		authorization.approvalEvidence === null ||
		canonicalDigest(authorization.approvedManifest) !==
			canonicalDigest(manifest) ||
		canonicalDigest(authorization.approvedValidatorResult) !==
			canonicalDigest(validation)
	) {
		return issue(
			"authorization.approved-mismatch",
			"authorization",
			"Approved authorization must bind the exact manifest and validator result plus non-null approval evidence.",
			"terminal",
		);
	}
	return null;
}

function parseReceipt(input: string): ForbinMaterializationReceipt | null {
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
			"attemptToken",
		]) ||
		value.version !== FORBIN_MATERIALIZATION_BUNDLE_VERSION ||
		value.kind !== RECEIPT_KIND ||
		typeof value.bundleId !== "string" ||
		!isPrivateBundleId(value.bundleId) ||
		typeof value.bundleDigest !== "string" ||
		!DIGEST_PATTERN.test(value.bundleDigest) ||
		typeof value.taskId !== "string" ||
		value.taskId.length === 0 ||
		typeof value.attemptToken !== "string" ||
		value.attemptToken.length === 0
	) {
		return null;
	}
	return value as unknown as ForbinMaterializationReceipt;
}

function parseStoredBundle(
	content: string,
): ForbinMaterializationBundle | null {
	let value: unknown;
	try {
		value = JSON.parse(content);
	} catch {
		return null;
	}
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"kind",
			"bundleId",
			"taskId",
			"attemptToken",
			"authorization",
			"lifecycleInput",
			"helperInputDigest",
			"manifestValidation",
			"helperResult",
			"helperResultDigest",
		]) ||
		value.version !== FORBIN_MATERIALIZATION_BUNDLE_VERSION ||
		value.kind !== BUNDLE_KIND ||
		typeof value.bundleId !== "string" ||
		!isPrivateBundleId(value.bundleId) ||
		typeof value.taskId !== "string" ||
		typeof value.attemptToken !== "string" ||
		!isRecord(value.authorization) ||
		!parseAuthorization(value.authorization) ||
		!isRecord(value.lifecycleInput) ||
		typeof value.helperInputDigest !== "string" ||
		!DIGEST_PATTERN.test(value.helperInputDigest) ||
		!isRecord(value.manifestValidation) ||
		!isRecord(value.helperResult) ||
		typeof value.helperResultDigest !== "string" ||
		!DIGEST_PATTERN.test(value.helperResultDigest)
	) {
		return null;
	}
	return value as unknown as ForbinMaterializationBundle;
}

function preparationFailure(
	code: string,
	path: string,
	message: string,
	manifestValidation: ManifestValidationResult | null = null,
	helperResult: ForbinSplitLifecycleResult | null = null,
): ForbinMaterializationBundlePreparationResult {
	return {
		version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
		valid: false,
		receipt: null,
		helperInputDigest: null,
		helperResultDigest: helperResult ? canonicalDigest(helperResult) : null,
		manifestValidation,
		helperResult,
		issues: [issue(code, path, message, "terminal")],
	};
}

function evaluationFailure(
	bundleIssue: ForbinMaterializationBundleIssue,
): ForbinMaterializationBundleEvaluationResult {
	return {
		version: FORBIN_MATERIALIZATION_BUNDLE_VERSION,
		valid: false,
		receipt: null,
		authorizationKind: null,
		helperInputDigest: null,
		helperResultDigest: null,
		manifestValidation: null,
		helperResult: null,
		childProvenance: [],
		materializationPlan: null,
		issues: [bundleIssue],
	};
}

function buildMaterializationPlan(
	manifest: unknown,
	provenance: Array<{ childId: string; provenance: string }>,
): ForbinMaterializationPlan | null {
	if (
		!isRecord(manifest) ||
		!isRecord(manifest.lineage) ||
		typeof manifest.lineage.rootTaskId !== "string" ||
		typeof manifest.lineage.immediateParentTaskId !== "string" ||
		!Array.isArray(manifest.executionOrder) ||
		!manifest.executionOrder.every((entry) => typeof entry === "string") ||
		!Array.isArray(manifest.children)
	) {
		return null;
	}
	const provenanceById = new Map(
		provenance.map((entry) => [entry.childId, entry.provenance]),
	);
	const children = manifest.children.flatMap((child) => {
		if (
			!isRecord(child) ||
			typeof child.id !== "string" ||
			typeof child.outcome !== "string" ||
			!stringArray(child.criteria) ||
			!stringArray(child.scopeExclusions) ||
			!stringArray(child.verification) ||
			!stringArray(child.dependsOn) ||
			!stringArray(child.inheritedPrerequisites) ||
			!provenanceById.has(child.id)
		) {
			return [];
		}
		return [
			{
				id: child.id,
				outcome: child.outcome,
				criteria: child.criteria,
				scopeExclusions: child.scopeExclusions,
				verification: child.verification,
				dependsOn: child.dependsOn,
				inheritedPrerequisites: child.inheritedPrerequisites,
				provenance: provenanceById.get(child.id) as string,
			},
		];
	});
	if (children.length !== manifest.children.length) return null;
	return {
		lineage: {
			rootTaskId: manifest.lineage.rootTaskId,
			immediateParentTaskId: manifest.lineage.immediateParentTaskId,
		},
		executionOrder: manifest.executionOrder as string[],
		children,
	};
}

function issue(
	code: string,
	path: string,
	message: string,
	disposition: ForbinMaterializationBundleIssue["disposition"],
): ForbinMaterializationBundleIssue {
	return { code, path, message, disposition };
}

function isAuthorizationKind(
	value: unknown,
): value is ForbinMaterializationAuthorizationKind {
	return ["automatic", "approved-and-run", "approved-create-and-stop"].includes(
		String(value),
	);
}

function materializationTaskMatches(
	taskId: string,
	manifest: unknown,
): boolean {
	return (
		isRecord(manifest) &&
		isRecord(manifest.lineage) &&
		manifest.lineage.immediateParentTaskId === taskId
	);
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

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringArray(value: unknown): value is string[] {
	return (
		Array.isArray(value) && value.every((entry) => typeof entry === "string")
	);
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
