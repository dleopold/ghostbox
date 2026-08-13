import { constants } from "node:fs";
import type { FileHandle } from "node:fs/promises";
import {
	chmod,
	lstat,
	mkdir,
	open,
	readdir,
	realpath,
	stat,
} from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import {
	validateForbinDispatchRetentionAcquisitionPlan,
	validateForbinDispatchRetentionVerifiedInventory,
} from "./forbin-dispatch-retention.js";
import {
	canonicalForbinProductionRunJson,
	decodeForbinProductionWorkerResult,
	forbinProductionRunDigest,
} from "./forbin-production-run-protocol.js";
import { isSupportedOpencodeProductionVersion } from "./opencode-production-compatibility.js";

export const FORBIN_DISPATCH_CAMPAIGN_VERSION = 1;
export const FORBIN_DISPATCH_RETENTION_QUOTAS = Object.freeze({
	normal: 100,
	fault: 30,
});
export const FORBIN_DISPATCH_DEFINITIVE_RATE_MINIMUM = 0.99 as const;
export const FORBIN_DISPATCH_SCENARIOS = [
	"normal",
	"connection-loss-before-observed-admission",
	"connection-loss-after-admission-before-response",
	"delayed-response",
	"response-reset",
	"controller-restart-during-reconciliation",
] as const;
export const FORBIN_DISPATCH_FAULT_SCENARIOS = FORBIN_DISPATCH_SCENARIOS.filter(
	(scenario) => scenario !== "normal",
) as ForbinDispatchFaultScenario[];

export type ForbinDispatchScenario = (typeof FORBIN_DISPATCH_SCENARIOS)[number];
export type ForbinDispatchFaultScenario = Exclude<
	ForbinDispatchScenario,
	"normal"
>;

export interface ForbinDispatchCampaignRelease {
	version: string;
	binarySha256: string;
}

export interface ForbinDispatchCampaignRetentionProvenance {
	planDigest: string;
	inventoryDigest: string;
}

export interface ForbinDispatchCampaignLiveAuthorization {
	version: 1;
	kind: "forbin-dispatch-retention-live-authorization";
	currentUserInstruction: string;
	approvedAt: string;
	planDigest: string;
	inventoryDigest: string;
	manifestDigest: string;
	ghostboxEntrySha256: string;
	evidenceRoot: string;
}

export interface ForbinDispatchCampaignRetentionEvidence {
	plan: unknown;
	inventory: unknown;
	authorization: ForbinDispatchCampaignLiveAuthorization;
}

export interface ForbinDispatchCampaignCoordinate {
	releaseVersion: string;
	binarySha256: string;
	scenario: ForbinDispatchScenario;
	ordinal: number;
}

export interface ForbinDispatchCampaignTrial
	extends ForbinDispatchCampaignCoordinate {
	trialId: string;
}

export interface ForbinDispatchCampaignManifest {
	version: typeof FORBIN_DISPATCH_CAMPAIGN_VERSION;
	kind: "forbin-dispatch-campaign-manifest";
	campaignId: string;
	evidenceClass: "retention" | "smoke";
	retentionProvenance: ForbinDispatchCampaignRetentionProvenance | null;
	contract: {
		version: 1;
		retentionQuotas: typeof FORBIN_DISPATCH_RETENTION_QUOTAS;
		definitiveRateMinimum: typeof FORBIN_DISPATCH_DEFINITIVE_RATE_MINIMUM;
		scenarios: readonly ForbinDispatchScenario[];
		definitiveRateDenominator: "eligible-injected-fault-trials";
	};
	releases: ForbinDispatchCampaignRelease[];
	quotas: Record<ForbinDispatchScenario, number>;
	trials: ForbinDispatchCampaignTrial[];
	manifestDigest: string;
}

export interface ForbinDispatchCampaignTrialEvidence {
	version: typeof FORBIN_DISPATCH_CAMPAIGN_VERSION;
	trialId: string;
	attemptId: string;
	manifestDigest: string;
	coordinate: ForbinDispatchCampaignCoordinate;
	identity: {
		opencodeBinaryRealpath: string;
		opencodeBinarySha256: string;
		opencodeCommandVersion: string;
		opencodeHealthVersion: string;
		ghostboxEntryRealpath: string;
		ghostboxEntrySha256: string;
		serverPid: number;
		serverStartedAt: string;
		serverBaseUrl: string;
		serverListenerOwnership: {
			pid: number;
			host: "127.0.0.1";
			port: number;
			socketInode: string;
			observedAt: string;
		};
		parentSessionId: string;
		runId: string;
		messageId: string | null;
	};
	fault: {
		scenario: ForbinDispatchScenario;
		armed: boolean;
		injected: boolean;
		boundary:
			| "none"
			| "before-forward"
			| "admission-before-response"
			| "response-delay"
			| "response-reset"
			| "reconciliation-process-restart";
		witnessDigest: string;
	};
	production: {
		freshExitCode: number | null;
		resumeExitCode: number | null;
		resultStatuses: string[];
		journalDigest: string;
		journalEventCount: number;
		journalEvents: unknown[];
		dispatchIntentCount: number;
		dispatchObservationCount: number;
		reconcileIntentCount: number;
		reconcileObservationCount: number;
		dispatchMessageIds: string[];
		terminal: boolean;
		autonomous: boolean;
		controllerExecutions: Array<{
			kind: "fresh" | "named-resume";
			pid: number;
			startedAt: string;
			exitCode: number | null;
			killed: boolean;
		}>;
	};
	host: {
		canonicalUserMessages: number;
		canonicalUserParts: number;
		assistantRoots: number;
		providerInvocations: number;
		workerExecutions: number;
		exactUserObserved: boolean;
		exactAssistantObserved: boolean;
		rawEvidence: {
			session: unknown;
			statuses: unknown;
			messages: unknown;
			exactUser: unknown;
			exactAssistant: unknown;
			providerInvocations: unknown[];
			proxyObservations: unknown[];
		};
		evidenceDigest: string;
	};
	repository: {
		beforeHead: string;
		afterHead: string;
		beforeStatusDigest: string;
		afterStatusDigest: string;
		beforeTaskFingerprint: string;
		afterTaskFingerprint: string;
		taskStateWrites: number;
		repositoryMutationExecutions: number;
		mutationPaths: string[];
		rawEvidence: {
			beforeStatus: string;
			afterStatus: string;
			beforeTask: unknown;
			afterTask: unknown;
			backlogWriteInvocations: string[][];
			writeInvocations: Array<{
				id: string;
				kind: "repository-file";
				path: string;
				beforeDigest: string;
				afterDigest: string;
				startedAt: string;
				completedAt: string;
			}>;
			beforeFiles: Array<{ path: string; digest: string }>;
			afterFiles: Array<{ path: string; digest: string }>;
		};
		evidenceDigest: string;
	};
	cleanup: {
		ownedResourceIds: string[];
		absentResourceIds: string[];
		resourceObservations: Array<{
			resourceId: string;
			kind: "path" | "process" | "listener";
			target: string;
			absent: boolean;
			observedAt: string;
		}>;
		evidenceRootRetained: true;
		complete: boolean;
		evidenceDigest: string;
	};
	outcome:
		| "definitive-terminal"
		| "definitive-not-admitted"
		| "unresolved"
		| "infrastructure-invalid";
	eligible: boolean;
	completedAt: string;
	evidenceDigest: string;
}

export type ForbinDispatchCampaignEvent =
	| {
			version: typeof FORBIN_DISPATCH_CAMPAIGN_VERSION;
			type: "manifest.created";
			sequence: 1;
			previousDigest: null;
			manifest: ForbinDispatchCampaignManifest;
			retentionEvidence: ForbinDispatchCampaignRetentionEvidence | null;
			eventDigest: string;
	  }
	| {
			version: typeof FORBIN_DISPATCH_CAMPAIGN_VERSION;
			type: "trial.reserved";
			sequence: number;
			previousDigest: string;
			manifestDigest: string;
			trialId: string;
			attemptId: string;
			startedAt: string;
			eventDigest: string;
	  }
	| {
			version: typeof FORBIN_DISPATCH_CAMPAIGN_VERSION;
			type: "trial.completed";
			sequence: number;
			previousDigest: string;
			manifestDigest: string;
			trialId: string;
			attemptId: string;
			reservationDigest: string;
			evidence: ForbinDispatchCampaignTrialEvidence;
			eventDigest: string;
	  }
	| {
			version: typeof FORBIN_DISPATCH_CAMPAIGN_VERSION;
			type: "campaign.cleanup-attested";
			sequence: number;
			previousDigest: string;
			manifestDigest: string;
			completedTrialIds: string[];
			ownedPathPrefixes: [
				"ghostbox-dispatch-campaign-",
				"ghostbox-pinned-opencode-",
			];
			residualPaths: string[];
			observedAt: string;
			eventDigest: string;
	  };

export interface ForbinDispatchCampaignReceipt {
	version: typeof FORBIN_DISPATCH_CAMPAIGN_VERSION;
	root: string;
	sequence: number;
	eventDigest: string;
	manifestDigest: string;
}

export interface ForbinDispatchCampaignIssue {
	code: string;
	path: string;
	message: string;
}

export type ForbinDispatchCampaignStoreResult<T> =
	| { version: 1; valid: true; value: T; issues: [] }
	| {
			version: 1;
			valid: false;
			value: null;
			issues: ForbinDispatchCampaignIssue[];
	  };

export interface ForbinDispatchCampaignReplay {
	manifest: ForbinDispatchCampaignManifest;
	events: ForbinDispatchCampaignEvent[];
	receipt: ForbinDispatchCampaignReceipt;
}

export interface ForbinDispatchCampaignWriter {
	readonly manifest: ForbinDispatchCampaignManifest;
	readonly receipt: ForbinDispatchCampaignReceipt;
	readonly events: readonly ForbinDispatchCampaignEvent[];
	reserve(
		trialId: string,
		attemptId: string,
		startedAt: string,
	): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReceipt>>;
	complete(
		evidence: ForbinDispatchCampaignTrialEvidence,
	): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReceipt>>;
}

export interface ForbinDispatchCampaignEvaluation {
	version: typeof FORBIN_DISPATCH_CAMPAIGN_VERSION;
	valid: boolean;
	status: "invalid" | "incomplete" | "smoke-complete" | "complete";
	recommendation: "none" | "retain" | "retire";
	manifestDigest: string | null;
	totals: {
		scheduled: number;
		reserved: number;
		completed: number;
		eligibleInjectedFaults: number;
		definitiveEligibleInjectedFaults: number;
		unresolvedEligibleInjectedFaults: number;
		definitiveRate: number | null;
		duplicates: number;
		infrastructureInvalid: number;
	};
	releases: Array<{
		version: string;
		completedByScenario: Record<ForbinDispatchScenario, number>;
		quotaSatisfied: boolean;
	}>;
	issues: ForbinDispatchCampaignIssue[];
	evaluationDigest: string;
}

const CAMPAIGN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const DIGEST = /^[a-f0-9]{64}$/;
const ATTEMPT_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const EVENT_NAME = /^\d{8}\.json$/;
const PRIVATE_DIRECTORY_MODE = 0o700;
const PRIVATE_FILE_MODE = 0o600;

export function buildForbinDispatchCampaignManifest(input: {
	campaignId: string;
	evidenceClass: "retention" | "smoke";
	releases: ForbinDispatchCampaignRelease[];
	retentionProvenance?: ForbinDispatchCampaignRetentionProvenance;
	quotas?: Partial<Record<ForbinDispatchScenario, number>>;
}): ForbinDispatchCampaignManifest {
	if (!CAMPAIGN_ID.test(input.campaignId)) {
		throw new Error("Campaign ID must be a safe bounded identity.");
	}
	if (input.releases.length === 0) {
		throw new Error("Campaign requires at least one explicit release.");
	}
	const releases = [...input.releases]
		.map((release) => ({ ...release }))
		.sort((left, right) => compareRelease(left.version, right.version));
	if (
		new Set(releases.map((release) => release.version)).size !==
			releases.length ||
		releases.some(
			(release) =>
				!canonicalRelease(release.version) ||
				!DIGEST.test(release.binarySha256),
		)
	) {
		throw new Error(
			"Campaign releases must be unique canonical versions with SHA-256 identities.",
		);
	}
	if (
		input.evidenceClass === "retention" &&
		(releases.length !== 1 ||
			!isSupportedOpencodeProductionVersion(releases[0]?.version))
	) {
		throw new Error(
			"Retention campaigns require only the owner-selected exact OpenCode release.",
		);
	}
	const retentionProvenance = input.retentionProvenance
		? { ...input.retentionProvenance }
		: null;
	if (
		input.evidenceClass === "retention"
			? !retentionProvenance ||
				!DIGEST.test(retentionProvenance.planDigest) ||
				!DIGEST.test(retentionProvenance.inventoryDigest)
			: retentionProvenance !== null
	) {
		throw new Error(
			"Retention campaigns require exact acquisition-plan and verified-inventory provenance; smoke campaigns forbid it.",
		);
	}
	const quotas = Object.fromEntries(
		FORBIN_DISPATCH_SCENARIOS.map((scenario) => {
			const requested = input.quotas?.[scenario];
			const value =
				requested ??
				(scenario === "normal"
					? FORBIN_DISPATCH_RETENTION_QUOTAS.normal
					: FORBIN_DISPATCH_RETENTION_QUOTAS.fault);
			if (!Number.isInteger(value) || (value as number) <= 0) {
				throw new Error(
					"Every campaign scenario quota must be a positive integer.",
				);
			}
			return [scenario, value];
		}),
	) as Record<ForbinDispatchScenario, number>;
	if (
		input.evidenceClass === "retention" &&
		(quotas.normal !== FORBIN_DISPATCH_RETENTION_QUOTAS.normal ||
			FORBIN_DISPATCH_FAULT_SCENARIOS.some(
				(scenario) =>
					quotas[scenario] !== FORBIN_DISPATCH_RETENTION_QUOTAS.fault,
			))
	) {
		throw new Error(
			"Retention campaign quotas are fixed and cannot be weakened.",
		);
	}
	const contract = {
		version: 1 as const,
		retentionQuotas: FORBIN_DISPATCH_RETENTION_QUOTAS,
		definitiveRateMinimum: FORBIN_DISPATCH_DEFINITIVE_RATE_MINIMUM,
		scenarios: FORBIN_DISPATCH_SCENARIOS,
		definitiveRateDenominator: "eligible-injected-fault-trials" as const,
	};
	const trialBase = releases.flatMap((release) =>
		FORBIN_DISPATCH_SCENARIOS.flatMap((scenario) =>
			Array.from({ length: quotas[scenario] }, (_, index) => ({
				releaseVersion: release.version,
				binarySha256: release.binarySha256,
				scenario,
				ordinal: index + 1,
			})),
		),
	);
	const identity = {
		version: FORBIN_DISPATCH_CAMPAIGN_VERSION,
		campaignId: input.campaignId,
		evidenceClass: input.evidenceClass,
		retentionProvenance,
		contract,
		releases,
		quotas,
	};
	const trials = trialBase.map((coordinate) => ({
		...coordinate,
		trialId: `trial-${forbinProductionRunDigest({ ...identity, coordinate }).slice(0, 40)}`,
	}));
	const body = {
		version:
			FORBIN_DISPATCH_CAMPAIGN_VERSION as typeof FORBIN_DISPATCH_CAMPAIGN_VERSION,
		kind: "forbin-dispatch-campaign-manifest" as const,
		campaignId: input.campaignId,
		evidenceClass: input.evidenceClass,
		retentionProvenance,
		contract,
		releases,
		quotas,
		trials,
	};
	return { ...body, manifestDigest: forbinProductionRunDigest(body) };
}

export async function initializeForbinDispatchCampaignStore(
	root: string,
	manifest: ForbinDispatchCampaignManifest,
	retentionEvidence: ForbinDispatchCampaignRetentionEvidence | null = null,
): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReceipt>> {
	const manifestIssues = validateManifest(manifest);
	if (manifestIssues.length > 0) return failure(manifestIssues);
	const retentionIssues = validateRetentionEvidence(
		manifest,
		retentionEvidence,
		root,
	);
	if (retentionIssues.length > 0) return failure(retentionIssues);
	const rootIssue = await validateNewRoot(root);
	if (rootIssue) return failure([rootIssue]);
	try {
		await mkdir(root, { mode: PRIVATE_DIRECTORY_MODE });
		await chmod(root, PRIVATE_DIRECTORY_MODE);
		const event = sealEvent({
			version: FORBIN_DISPATCH_CAMPAIGN_VERSION,
			type: "manifest.created",
			sequence: 1 as const,
			previousDigest: null,
			manifest,
			retentionEvidence,
		});
		await writeExclusiveEvent(root, event);
		return success(
			receipt(root, event.sequence, event.eventDigest, manifest.manifestDigest),
		);
	} catch {
		return failure([
			issue(
				"store.initialize-failed",
				root,
				"The private campaign evidence root could not be initialized.",
			),
		]);
	}
}

export async function reserveForbinDispatchCampaignTrial(
	root: string,
	trialId: string,
	attemptId: string,
	startedAt: string,
	expectedReceipt: ForbinDispatchCampaignReceipt,
): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReceipt>> {
	if (!ATTEMPT_ID.test(attemptId) || Number.isNaN(Date.parse(startedAt))) {
		return failure([
			issue(
				"trial.reservation-invalid",
				trialId,
				"Trial reservation identity or timestamp is invalid.",
			),
		]);
	}
	return appendEvent(root, expectedReceipt, (replay) => {
		if (!replay.manifest.trials.some((trial) => trial.trialId === trialId)) {
			throw new CampaignStoreError(
				"trial.unknown",
				"Trial is not present in the exact manifest.",
			);
		}
		if (
			replay.events.some(
				(event) => event.type === "trial.reserved" && event.trialId === trialId,
			)
		) {
			throw new CampaignStoreError(
				"trial.duplicate-reservation",
				"A trial coordinate may be reserved exactly once.",
			);
		}
		return sealEvent({
			version: FORBIN_DISPATCH_CAMPAIGN_VERSION,
			type: "trial.reserved",
			sequence: replay.receipt.sequence + 1,
			previousDigest: replay.receipt.eventDigest,
			manifestDigest: replay.manifest.manifestDigest,
			trialId,
			attemptId,
			startedAt,
		});
	});
}

export async function completeForbinDispatchCampaignTrial(
	root: string,
	evidence: ForbinDispatchCampaignTrialEvidence,
	expectedReceipt: ForbinDispatchCampaignReceipt,
): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReceipt>> {
	return appendEvent(root, expectedReceipt, (replay) => {
		const reservation = replay.events.find(
			(event) =>
				event.type === "trial.reserved" && event.trialId === evidence.trialId,
		);
		if (!reservation || reservation.type !== "trial.reserved") {
			throw new CampaignStoreError(
				"trial.reservation-missing",
				"Trial completion requires its exact durable reservation.",
			);
		}
		if (reservation.attemptId !== evidence.attemptId) {
			throw new CampaignStoreError(
				"trial.attempt-mismatch",
				"Completion attempt does not match the reservation.",
			);
		}
		if (
			replay.events.some(
				(event) =>
					event.type === "trial.completed" &&
					event.trialId === evidence.trialId,
			)
		) {
			throw new CampaignStoreError(
				"trial.duplicate-completion",
				"A trial coordinate may complete exactly once.",
			);
		}
		const evidenceIssues = validateTrialEvidence(evidence, replay.manifest);
		if (evidenceIssues.length > 0) {
			throw new CampaignStoreError(
				evidenceIssues[0]?.code ?? "trial.evidence-invalid",
				evidenceIssues[0]?.message ?? "Trial evidence is invalid.",
			);
		}
		return sealEvent({
			version: FORBIN_DISPATCH_CAMPAIGN_VERSION,
			type: "trial.completed",
			sequence: replay.receipt.sequence + 1,
			previousDigest: replay.receipt.eventDigest,
			manifestDigest: replay.manifest.manifestDigest,
			trialId: evidence.trialId,
			attemptId: evidence.attemptId,
			reservationDigest: reservation.eventDigest,
			evidence,
		});
	});
}

export async function attestForbinDispatchCampaignCleanup(
	root: string,
	input: {
		completedTrialIds: string[];
		ownedPathPrefixes: [
			"ghostbox-dispatch-campaign-",
			"ghostbox-pinned-opencode-",
		];
		residualPaths: string[];
		observedAt: string;
	},
	expectedReceipt: ForbinDispatchCampaignReceipt,
): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReceipt>> {
	return appendEvent(root, expectedReceipt, (replay) => {
		if (replay.manifest.evidenceClass !== "retention")
			throw new CampaignStoreError(
				"cleanup.attestation-forbidden",
				"Cleanup attestation is reserved for retention campaigns.",
			);
		if (
			replay.events.some((event) => event.type === "campaign.cleanup-attested")
		)
			throw new CampaignStoreError(
				"cleanup.attestation-duplicate",
				"Campaign cleanup may be attested exactly once.",
			);
		const completedTrialIds = replay.events.flatMap((event) =>
			event.type === "trial.completed" ? [event.trialId] : [],
		);
		if (
			canonicalForbinProductionRunJson([...input.completedTrialIds].sort()) !==
				canonicalForbinProductionRunJson([...completedTrialIds].sort()) ||
			completedTrialIds.length !== replay.manifest.trials.length
		)
			throw new CampaignStoreError(
				"cleanup.attestation-trials-mismatch",
				"Cleanup attestation must bind every exact completed trial.",
			);
		if (input.residualPaths.length > 0)
			throw new CampaignStoreError(
				"cleanup.attestation-residual-paths",
				`Cleanup attestation found residual owned paths: ${input.residualPaths.join(", ")}.`,
			);
		if (
			Number.isNaN(Date.parse(input.observedAt)) ||
			canonicalForbinProductionRunJson(input.ownedPathPrefixes) !==
				canonicalForbinProductionRunJson([
					"ghostbox-dispatch-campaign-",
					"ghostbox-pinned-opencode-",
				])
		)
			throw new CampaignStoreError(
				"cleanup.attestation-identity-invalid",
				"Cleanup attestation timestamp or owned path prefixes are invalid.",
			);
		return sealEvent({
			version: FORBIN_DISPATCH_CAMPAIGN_VERSION,
			type: "campaign.cleanup-attested",
			sequence: replay.receipt.sequence + 1,
			previousDigest: replay.receipt.eventDigest,
			manifestDigest: replay.manifest.manifestDigest,
			completedTrialIds: [...input.completedTrialIds].sort(),
			ownedPathPrefixes: input.ownedPathPrefixes,
			residualPaths: [],
			observedAt: input.observedAt,
		});
	});
}

export async function replayForbinDispatchCampaignStore(
	root: string,
): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReplay>> {
	const rootIssue = await validateExistingRoot(root);
	if (rootIssue) return failure([rootIssue]);
	try {
		const names = await readdir(root);
		if (names.length === 0 || names.some((name) => !EVENT_NAME.test(name))) {
			return failure([
				issue(
					"store.entries-invalid",
					root,
					"Evidence root must contain only contiguous immutable event segments.",
				),
			]);
		}
		names.sort();
		const events: ForbinDispatchCampaignEvent[] = [];
		let previousDigest: string | null = null;
		for (const [index, name] of names.entries()) {
			if (name !== eventName(index + 1)) {
				return failure([
					issue(
						"store.sequence-gap",
						name,
						"Campaign event sequence is not contiguous.",
					),
				]);
			}
			const handle = await open(
				join(root, name),
				constants.O_RDONLY | constants.O_NOFOLLOW,
			);
			let text: string;
			try {
				const metadata = await handle.stat();
				if (!metadata.isFile() || (metadata.mode & 0o077) !== 0) {
					return failure([
						issue(
							"store.event-permissions-invalid",
							name,
							"Campaign events must be private regular files.",
						),
					]);
				}
				text = await handle.readFile("utf8");
			} finally {
				await handle.close();
			}
			let value: unknown;
			try {
				value = JSON.parse(text);
			} catch {
				return failure([
					issue("store.event-malformed", name, "Campaign event is not JSON."),
				]);
			}
			const eventIssues = validateEvent(value, index + 1, previousDigest);
			if (eventIssues.length > 0) return failure(eventIssues);
			const event = value as ForbinDispatchCampaignEvent;
			events.push(event);
			previousDigest = event.eventDigest;
		}
		const first = events[0];
		if (!first || first.type !== "manifest.created") {
			return failure([
				issue(
					"store.manifest-missing",
					eventName(1),
					"First event must create the manifest.",
				),
			]);
		}
		const manifestIssues = validateManifest(first.manifest);
		if (manifestIssues.length > 0) return failure(manifestIssues);
		const semanticIssues = validateEventSemantics(events, first.manifest);
		if (semanticIssues.length > 0) return failure(semanticIssues);
		const last = events.at(-1) as ForbinDispatchCampaignEvent;
		return success({
			manifest: first.manifest,
			events,
			receipt: receipt(
				root,
				last.sequence,
				last.eventDigest,
				first.manifest.manifestDigest,
			),
		});
	} catch {
		return failure([
			issue(
				"store.replay-unavailable",
				root,
				"Campaign evidence could not be read safely.",
			),
		]);
	}
}

export async function openForbinDispatchCampaignWriter(
	root: string,
): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignWriter>> {
	const replay = await replayForbinDispatchCampaignStore(root);
	if (!replay.valid) return replay;
	let current = replay.value;
	const append = async (
		event: ForbinDispatchCampaignEvent,
	): Promise<
		ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReceipt>
	> => {
		try {
			await writeExclusiveEvent(root, event);
			const nextReceipt = receipt(
				root,
				event.sequence,
				event.eventDigest,
				current.manifest.manifestDigest,
			);
			current = {
				manifest: current.manifest,
				events: [...current.events, event],
				receipt: nextReceipt,
			};
			return success(nextReceipt);
		} catch (error) {
			return failure([
				issue(
					error instanceof CampaignStoreError
						? error.code
						: "store.append-failed",
					root,
					error instanceof Error
						? error.message
						: "Campaign event append failed.",
				),
			]);
		}
	};
	const writer: ForbinDispatchCampaignWriter = {
		get manifest() {
			return current.manifest;
		},
		get receipt() {
			return current.receipt;
		},
		get events() {
			return current.events;
		},
		async reserve(trialId, attemptId, startedAt) {
			if (!ATTEMPT_ID.test(attemptId) || Number.isNaN(Date.parse(startedAt)))
				return failure([
					issue(
						"trial.reservation-invalid",
						trialId,
						"Trial reservation identity or timestamp is invalid.",
					),
				]);
			if (!current.manifest.trials.some((trial) => trial.trialId === trialId))
				return failure([
					issue(
						"trial.unknown",
						trialId,
						"Trial is not present in the exact manifest.",
					),
				]);
			if (
				current.events.some(
					(event) =>
						event.type === "trial.reserved" && event.trialId === trialId,
				)
			)
				return failure([
					issue(
						"trial.duplicate-reservation",
						trialId,
						"A trial coordinate may be reserved exactly once.",
					),
				]);
			return append(
				sealEvent({
					version: FORBIN_DISPATCH_CAMPAIGN_VERSION,
					type: "trial.reserved",
					sequence: current.receipt.sequence + 1,
					previousDigest: current.receipt.eventDigest,
					manifestDigest: current.manifest.manifestDigest,
					trialId,
					attemptId,
					startedAt,
				}),
			);
		},
		async complete(evidence) {
			const reservation = current.events.find(
				(event) =>
					event.type === "trial.reserved" && event.trialId === evidence.trialId,
			);
			if (!reservation || reservation.type !== "trial.reserved")
				return failure([
					issue(
						"trial.reservation-missing",
						evidence.trialId,
						"Trial completion requires its exact durable reservation.",
					),
				]);
			if (reservation.attemptId !== evidence.attemptId)
				return failure([
					issue(
						"trial.attempt-mismatch",
						evidence.trialId,
						"Completion attempt does not match the reservation.",
					),
				]);
			if (
				current.events.some(
					(event) =>
						event.type === "trial.completed" &&
						event.trialId === evidence.trialId,
				)
			)
				return failure([
					issue(
						"trial.duplicate-completion",
						evidence.trialId,
						"A trial coordinate may complete exactly once.",
					),
				]);
			const evidenceIssues = validateTrialEvidence(evidence, current.manifest);
			if (evidenceIssues.length > 0) return failure(evidenceIssues);
			return append(
				sealEvent({
					version: FORBIN_DISPATCH_CAMPAIGN_VERSION,
					type: "trial.completed",
					sequence: current.receipt.sequence + 1,
					previousDigest: current.receipt.eventDigest,
					manifestDigest: current.manifest.manifestDigest,
					trialId: evidence.trialId,
					attemptId: evidence.attemptId,
					reservationDigest: reservation.eventDigest,
					evidence,
				}),
			);
		},
	};
	return success(writer);
}

export function evaluateForbinDispatchCampaign(
	replay: ForbinDispatchCampaignReplay | unknown,
): ForbinDispatchCampaignEvaluation {
	const parseIssues = validateReplayValue(replay);
	if (parseIssues.length > 0 || !record(replay)) {
		return evaluationResult({
			valid: false,
			status: "invalid",
			recommendation: "none",
			manifestDigest: null,
			totals: emptyTotals(),
			releases: [],
			issues: parseIssues,
		});
	}
	const exact = replay as unknown as ForbinDispatchCampaignReplay;
	const manifest = exact.manifest;
	const firstEvent = exact.events[0];
	const reservations = exact.events.filter(
		(
			event,
		): event is Extract<
			ForbinDispatchCampaignEvent,
			{ type: "trial.reserved" }
		> => event.type === "trial.reserved",
	);
	const completions = exact.events.filter(
		(
			event,
		): event is Extract<
			ForbinDispatchCampaignEvent,
			{ type: "trial.completed" }
		> => event.type === "trial.completed",
	);
	const issues: ForbinDispatchCampaignIssue[] = [];
	const cleanupAttestations = exact.events.filter(
		(event) => event.type === "campaign.cleanup-attested",
	);
	const cleanupAttestation = cleanupAttestations[0];
	const exactCompletedTrialIds = exact.events
		.flatMap((event) =>
			event.type === "trial.completed" ? [event.trialId] : [],
		)
		.sort();
	const cleanupAttestationValid =
		cleanupAttestation !== undefined &&
		cleanupAttestations.length === 1 &&
		exact.events.at(-1) === cleanupAttestation &&
		cleanupAttestation.residualPaths.length === 0 &&
		new Set(cleanupAttestation.completedTrialIds).size ===
			cleanupAttestation.completedTrialIds.length &&
		canonicalForbinProductionRunJson(
			[...cleanupAttestation.completedTrialIds].sort(),
		) === canonicalForbinProductionRunJson(exactCompletedTrialIds) &&
		canonicalForbinProductionRunJson(cleanupAttestation.ownedPathPrefixes) ===
			canonicalForbinProductionRunJson([
				"ghostbox-dispatch-campaign-",
				"ghostbox-pinned-opencode-",
			]);
	if (manifest.evidenceClass === "retention" && !cleanupAttestationValid) {
		issues.push(
			issue(
				"gate.campaign-cleanup-unattested",
				"events",
				"Retention recommendation requires one append-only zero-residual campaign cleanup attestation.",
			),
		);
	}
	if (
		manifest.evidenceClass === "retention" &&
		(!firstEvent ||
			firstEvent.type !== "manifest.created" ||
			validateRetentionEvidence(
				manifest,
				firstEvent.retentionEvidence,
				exact.receipt.root,
			).length > 0)
	) {
		issues.push(
			issue(
				"gate.retention-evidence-unbound",
				"events[0].retentionEvidence",
				"Retention recommendation requires exact durable plan, inventory, and live-authorization evidence.",
			),
		);
	}
	let duplicateCount = 0;
	let infrastructureInvalid = 0;
	let eligibleInjectedFaults = 0;
	let definitiveEligibleInjectedFaults = 0;
	let unresolvedEligibleInjectedFaults = 0;
	for (const completion of completions) {
		const evidence = completion.evidence;
		const contradictions = trialEvidenceContradictions(evidence);
		for (const contradiction of contradictions) {
			issues.push(
				issue("gate.evidence-contradictory", evidence.trialId, contradiction),
			);
		}
		const duplicateReasons = duplicateReasonsFor(evidence);
		if (duplicateReasons.length > 0) {
			duplicateCount += 1;
			issues.push(
				issue(
					"gate.duplicate-execution",
					evidence.trialId,
					`Duplicate execution evidence: ${duplicateReasons.join(", ")}.`,
				),
			);
		}
		if (evidence.outcome === "infrastructure-invalid")
			infrastructureInvalid += 1;
		if (
			manifest.evidenceClass === "retention" &&
			evidence.coordinate.scenario === "normal" &&
			(evidence.outcome !== "definitive-terminal" ||
				!evidence.production.terminal ||
				!evidence.production.autonomous)
		) {
			issues.push(
				issue(
					"gate.normal-unresolved",
					evidence.trialId,
					"Normal retention trials must reconcile autonomously to definitive terminal evidence.",
				),
			);
		}
		if (
			evidence.coordinate.scenario !== "normal" &&
			evidence.eligible &&
			evidence.fault.injected
		) {
			eligibleInjectedFaults += 1;
			if (evidence.outcome.startsWith("definitive-")) {
				definitiveEligibleInjectedFaults += 1;
			} else {
				unresolvedEligibleInjectedFaults += 1;
			}
		}
		if (!evidence.cleanup.complete) {
			issues.push(
				issue(
					"gate.cleanup-incomplete",
					evidence.trialId,
					"Owned runtime cleanup is incomplete.",
				),
			);
		}
		if (
			[
				"connection-loss-after-admission-before-response",
				"delayed-response",
				"response-reset",
				"controller-restart-during-reconciliation",
			].includes(evidence.coordinate.scenario) &&
			evidence.host.exactUserObserved &&
			(!evidence.production.autonomous ||
				evidence.outcome !== "definitive-terminal")
		) {
			issues.push(
				issue(
					"gate.post-admission-unreconciled",
					evidence.trialId,
					"Post-admission failure did not reconcile autonomously to terminal evidence.",
				),
			);
		}
	}
	const completedByTrial = new Map(
		completions.map((event) => [event.trialId, event]),
	);
	const unprovableReservations =
		manifest.evidenceClass === "retention"
			? reservations.filter(
					(reservation) => !completedByTrial.has(reservation.trialId),
				)
			: [];
	for (const reservation of unprovableReservations) {
		issues.push(
			issue(
				"gate.reservation-unprovable",
				reservation.trialId,
				"A durable trial reservation has no exact completion evidence and cannot be retried safely.",
			),
		);
	}
	const releases = manifest.releases.map((release) => {
		const completedByScenario = Object.fromEntries(
			FORBIN_DISPATCH_SCENARIOS.map((scenario) => [
				scenario,
				manifest.trials.filter(
					(trial) =>
						trial.releaseVersion === release.version &&
						trial.scenario === scenario &&
						completedByTrial.has(trial.trialId),
				).length,
			]),
		) as Record<ForbinDispatchScenario, number>;
		return {
			version: release.version,
			completedByScenario,
			quotaSatisfied: FORBIN_DISPATCH_SCENARIOS.every(
				(scenario) =>
					completedByScenario[scenario] === manifest.quotas[scenario],
			),
		};
	});
	const definitiveRate =
		eligibleInjectedFaults === 0
			? null
			: definitiveEligibleInjectedFaults / eligibleInjectedFaults;
	const allCompleted = completions.length === manifest.trials.length;
	const quotasSatisfied = releases.every((release) => release.quotaSatisfied);
	const hardFailure =
		duplicateCount > 0 ||
		infrastructureInvalid > 0 ||
		unprovableReservations.length > 0 ||
		issues.some((entry) => entry.code.startsWith("gate.")) ||
		(allCompleted &&
			(definitiveRate === null ||
				definitiveRate < FORBIN_DISPATCH_DEFINITIVE_RATE_MINIMUM));
	if (
		allCompleted &&
		definitiveRate !== null &&
		definitiveRate < FORBIN_DISPATCH_DEFINITIVE_RATE_MINIMUM
	) {
		issues.push(
			issue(
				"gate.definitive-rate-below-threshold",
				"totals.definitiveRate",
				"Fewer than 99 percent of eligible injected faults reached a definitive outcome.",
			),
		);
	}
	const totals = {
		scheduled: manifest.trials.length,
		reserved: reservations.length,
		completed: completions.length,
		eligibleInjectedFaults,
		definitiveEligibleInjectedFaults,
		unresolvedEligibleInjectedFaults,
		definitiveRate,
		duplicates: duplicateCount,
		infrastructureInvalid,
	};
	if (!allCompleted || !quotasSatisfied) {
		return evaluationResult({
			valid: !hardFailure,
			status: "incomplete",
			recommendation:
				hardFailure && manifest.evidenceClass === "retention"
					? "retire"
					: "none",
			manifestDigest: manifest.manifestDigest,
			totals,
			releases,
			issues: issues.sort(compareIssues),
		});
	}
	if (hardFailure) {
		return evaluationResult({
			valid: false,
			status: "invalid",
			recommendation:
				manifest.evidenceClass === "retention" ? "retire" : "none",
			manifestDigest: manifest.manifestDigest,
			totals,
			releases,
			issues: issues.sort(compareIssues),
		});
	}
	if (manifest.evidenceClass === "smoke") {
		return evaluationResult({
			valid: true,
			status: "smoke-complete",
			recommendation: "none",
			manifestDigest: manifest.manifestDigest,
			totals,
			releases,
			issues: issues.sort(compareIssues),
		});
	}
	return evaluationResult({
		valid: true,
		status: "complete",
		recommendation: hardFailure ? "retire" : "retain",
		manifestDigest: manifest.manifestDigest,
		totals,
		releases,
		issues: issues.sort(compareIssues),
	});
}

function trialEvidenceContradictions(
	evidence: ForbinDispatchCampaignTrialEvidence,
): string[] {
	const contradictions: string[] = [];
	if (
		evidence.identity.opencodeBinarySha256 !==
			evidence.coordinate.binarySha256 ||
		evidence.identity.opencodeCommandVersion !==
			evidence.coordinate.releaseVersion ||
		evidence.identity.opencodeHealthVersion !==
			evidence.coordinate.releaseVersion
	) {
		contradictions.push(
			"Release identity does not match the scheduled coordinate.",
		);
	}
	const rawMessages = evidence.host.rawEvidence.messages;
	if (
		!Array.isArray(rawMessages) ||
		rawMessages.some((entry) => !record(entry))
	) {
		contradictions.push("Every listed OpenCode message must be an object.");
		return contradictions;
	}
	const messages = rawMessages as Array<Record<string, unknown>>;
	const users = messages.filter(
		(entry) =>
			record(entry.info) &&
			entry.info.id === evidence.identity.messageId &&
			entry.info.role === "user",
	);
	const assistants = messages.filter(
		(entry) =>
			record(entry.info) &&
			entry.info.parentID === evidence.identity.messageId &&
			entry.info.role === "assistant",
	);
	const parts = users.reduce(
		(total, entry) =>
			total + (Array.isArray(entry.parts) ? entry.parts.length : 0),
		0,
	);
	const exactUser = evidence.host.rawEvidence.exactUser;
	const exactUserBound =
		users.length === 1 &&
		canonicalForbinProductionRunJson(exactUser) ===
			canonicalForbinProductionRunJson(users[0]) &&
		exactUserDispatchEnvelope(exactUser) !== null;
	const exactAssistant = evidence.host.rawEvidence.exactAssistant;
	const exactAssistantBound =
		assistants.length === 1 &&
		canonicalForbinProductionRunJson(exactAssistant) ===
			canonicalForbinProductionRunJson(assistants[0]);
	if (
		users.length !== evidence.host.canonicalUserMessages ||
		parts !== evidence.host.canonicalUserParts ||
		assistants.length !== evidence.host.assistantRoots ||
		evidence.host.rawEvidence.providerInvocations.length !==
			evidence.host.providerInvocations ||
		evidence.host.providerInvocations !== evidence.host.workerExecutions
	) {
		contradictions.push(
			"Raw OpenCode topology or provider invocations disagree with derived counters.",
		);
	}
	if (evidence.host.exactUserObserved && !exactUserBound) {
		contradictions.push(
			"Exact user evidence does not match the listed canonical dispatch envelope.",
		);
	}
	if (evidence.host.exactAssistantObserved && !exactAssistantBound) {
		contradictions.push(
			"Exact assistant evidence does not match the sole listed assistant.",
		);
	}
	if (
		(evidence.host.rawEvidence.exactUser !== null) !==
			evidence.host.exactUserObserved ||
		(evidence.host.rawEvidence.exactAssistant !== null) !==
			evidence.host.exactAssistantObserved
	) {
		contradictions.push(
			"Exact-message observations disagree with their counters.",
		);
	}
	const journalEvents = evidence.production.journalEvents.filter(record);
	const effectEntries = (type: string, kind: string) =>
		journalEvents.filter((event) => {
			if (event.type !== type) return false;
			const detail =
				type === "effect.intent-recorded" ? event.effect : event.observation;
			return record(detail) && detail.kind === kind;
		}).length;
	if (
		forbinProductionRunDigest(evidence.production.journalEvents) !==
			evidence.production.journalDigest ||
		journalEvents.length !== evidence.production.journalEventCount ||
		effectEntries("effect.intent-recorded", "worker.dispatch") !==
			evidence.production.dispatchIntentCount ||
		effectEntries("effect.observed", "worker.dispatch") !==
			evidence.production.dispatchObservationCount ||
		effectEntries("effect.intent-recorded", "worker.reconcile") !==
			evidence.production.reconcileIntentCount ||
		effectEntries("effect.observed", "worker.reconcile") !==
			evidence.production.reconcileObservationCount
	) {
		contradictions.push(
			"Raw production journal events disagree with dispatch or reconciliation counters.",
		);
	}
	if (
		forbinProductionRunDigest(evidence.host.rawEvidence) !==
			evidence.host.evidenceDigest ||
		forbinProductionRunDigest(evidence.host.rawEvidence.proxyObservations) !==
			evidence.fault.witnessDigest ||
		forbinProductionRunDigest(evidence.repository.rawEvidence) !==
			evidence.repository.evidenceDigest
	) {
		contradictions.push(
			"Nested raw evidence does not match its independently bound digest.",
		);
	}
	if (
		evidence.repository.beforeHead !== evidence.repository.afterHead ||
		forbinProductionRunDigest(evidence.repository.rawEvidence.beforeStatus) !==
			evidence.repository.beforeStatusDigest ||
		forbinProductionRunDigest(evidence.repository.rawEvidence.afterStatus) !==
			evidence.repository.afterStatusDigest ||
		forbinProductionRunDigest(evidence.repository.rawEvidence.beforeTask) !==
			evidence.repository.beforeTaskFingerprint ||
		forbinProductionRunDigest(evidence.repository.rawEvidence.afterTask) !==
			evidence.repository.afterTaskFingerprint
	) {
		contradictions.push(
			"Git, status, or task identity claims do not match their raw snapshots.",
		);
	}
	const taskChanged =
		canonicalForbinProductionRunJson(
			evidence.repository.rawEvidence.beforeTask,
		) !==
		canonicalForbinProductionRunJson(evidence.repository.rawEvidence.afterTask);
	const beforeFiles = new Map(
		evidence.repository.rawEvidence.beforeFiles.map((entry) => [
			entry.path,
			entry.digest,
		]),
	);
	const afterFiles = new Map(
		evidence.repository.rawEvidence.afterFiles.map((entry) => [
			entry.path,
			entry.digest,
		]),
	);
	const changedPaths = [
		...new Set([...beforeFiles.keys(), ...afterFiles.keys()]),
	]
		.filter((path) => beforeFiles.get(path) !== afterFiles.get(path))
		.sort();
	const writeInvocations = evidence.repository.rawEvidence.writeInvocations;
	const writePaths = [
		...new Set(writeInvocations.map((entry) => entry.path)),
	].sort();
	const writeChainsValid = writePaths.every((path) => {
		const entries = writeInvocations.filter((entry) => entry.path === path);
		let digest = beforeFiles.get(path);
		if (!digest) return false;
		for (const entry of entries) {
			if (entry.beforeDigest !== digest) return false;
			digest = entry.afterDigest;
		}
		return digest === afterFiles.get(path) && digest !== beforeFiles.get(path);
	});
	if (
		(taskChanged ? 1 : 0) !== evidence.repository.taskStateWrites ||
		canonicalForbinProductionRunJson(changedPaths) !==
			canonicalForbinProductionRunJson(evidence.repository.mutationPaths) ||
		writeInvocations.length !==
			evidence.repository.repositoryMutationExecutions ||
		canonicalForbinProductionRunJson(writePaths) !==
			canonicalForbinProductionRunJson(changedPaths) ||
		!writeChainsValid ||
		evidence.repository.rawEvidence.backlogWriteInvocations.length !==
			evidence.repository.taskStateWrites
	) {
		contradictions.push(
			"Raw Backlog or repository snapshots disagree with mutation counters.",
		);
	}
	const cleanupBody = {
		ownedResourceIds: evidence.cleanup.ownedResourceIds,
		absentResourceIds: evidence.cleanup.absentResourceIds,
		resourceObservations: evidence.cleanup.resourceObservations,
		evidenceRootRetained: evidence.cleanup.evidenceRootRetained,
		complete: evidence.cleanup.complete,
	};
	const owned = new Set(evidence.cleanup.ownedResourceIds);
	const absent = new Set(evidence.cleanup.absentResourceIds);
	const observed = new Map(
		evidence.cleanup.resourceObservations.map((entry) => [
			entry.resourceId,
			entry.absent,
		]),
	);
	const observationBindingsValid = evidence.cleanup.resourceObservations.every(
		(entry) =>
			entry.resourceId ===
				`${entry.kind}:${entry.resourceId.split(":").slice(1).join(":")}` &&
			(entry.kind === "path"
				? entry.resourceId.endsWith(`:${entry.target}`)
				: entry.kind === "process"
					? entry.resourceId.endsWith(`:${entry.target}`) &&
						/^\d+$/.test(entry.target)
					: entry.resourceId.endsWith(`:${entry.target}`) &&
						/^127\.0\.0\.1:\d+$/.test(entry.target)),
	);
	let serverUrl: URL | null = null;
	try {
		serverUrl = new URL(evidence.identity.serverBaseUrl);
	} catch {
		serverUrl = null;
	}
	const ownership = evidence.identity.serverListenerOwnership;
	const opencodeListeners = evidence.cleanup.resourceObservations.filter(
		(entry) => entry.resourceId.startsWith("listener:opencode:"),
	);
	const serverTopologyBound =
		serverUrl !== null &&
		serverUrl.protocol === "http:" &&
		serverUrl.hostname === ownership.host &&
		Number(serverUrl.port) === ownership.port &&
		opencodeListeners.length === 1 &&
		opencodeListeners[0]?.target === `${ownership.host}:${ownership.port}`;
	const requiredProcessTargets = new Set([
		String(evidence.identity.serverPid),
		...evidence.production.controllerExecutions.map((entry) =>
			String(entry.pid),
		),
	]);
	const observedProcessTargets = new Set(
		evidence.cleanup.resourceObservations
			.filter((entry) => entry.kind === "process" && entry.absent)
			.map((entry) => entry.target),
	);
	const requiredProcessesAbsent = [...requiredProcessTargets].every((target) =>
		observedProcessTargets.has(target),
	);
	if (
		forbinProductionRunDigest(cleanupBody) !==
			evidence.cleanup.evidenceDigest ||
		owned.size !== evidence.cleanup.ownedResourceIds.length ||
		absent.size !== evidence.cleanup.absentResourceIds.length ||
		evidence.cleanup.resourceObservations.length !== owned.size ||
		!observationBindingsValid ||
		!serverTopologyBound ||
		!requiredProcessesAbsent ||
		[...owned].some(
			(resource) => !absent.has(resource) || observed.get(resource) !== true,
		) ||
		[...absent].some((resource) => !owned.has(resource)) ||
		evidence.cleanup.complete !==
			([...owned].every((resource) => absent.has(resource)) &&
				evidence.cleanup.resourceObservations.length === owned.size)
	) {
		contradictions.push(
			"Cleanup completeness disagrees with unique per-resource absence witnesses.",
		);
	}
	contradictions.push(...scenarioWitnessContradictions(evidence));
	return contradictions;
}

function duplicateReasonsFor(
	evidence: ForbinDispatchCampaignTrialEvidence,
): string[] {
	const reasons: string[] = [];
	if (evidence.host.canonicalUserMessages > 1)
		reasons.push("canonical-user-message");
	if (evidence.host.canonicalUserParts > 1) reasons.push("canonical-user-part");
	if (evidence.host.assistantRoots > 1) reasons.push("assistant-root");
	if (evidence.host.providerInvocations > 1)
		reasons.push("provider-invocation");
	if (evidence.host.workerExecutions > 1) reasons.push("worker-execution");
	if (evidence.repository.taskStateWrites > 1) reasons.push("task-state-write");
	if (evidence.repository.repositoryMutationExecutions > 1)
		reasons.push("repository-mutation-execution");
	if (
		new Set(
			evidence.repository.rawEvidence.writeInvocations.map((entry) => entry.id),
		).size !== evidence.repository.rawEvidence.writeInvocations.length
	)
		reasons.push("repository-write-identity");
	if (evidence.production.dispatchIntentCount > 1)
		reasons.push("dispatch-intent");
	if (
		evidence.production.dispatchMessageIds.length > 1 ||
		new Set(evidence.production.dispatchMessageIds).size !==
			evidence.production.dispatchMessageIds.length
	)
		reasons.push("dispatch-identity");
	const providerIds = evidence.host.rawEvidence.providerInvocations.flatMap(
		(entry) =>
			record(entry) && typeof entry.id === "string" ? [entry.id] : [],
	);
	if (
		providerIds.length !==
			evidence.host.rawEvidence.providerInvocations.length ||
		new Set(providerIds).size !== providerIds.length
	)
		reasons.push("provider-identity");
	return reasons;
}

function scenarioWitnessContradictions(
	evidence: ForbinDispatchCampaignTrialEvidence,
): string[] {
	const scenario = evidence.coordinate.scenario;
	const proxy = evidence.host.rawEvidence.proxyObservations.filter(record);
	const dispatch = proxy.find(
		(entry) =>
			typeof entry.path === "string" && entry.path.endsWith("/prompt_async"),
	);
	const journal = evidence.production.journalEvents.filter(record);
	const dispatchIntent = journal.find(
		(event) =>
			event.type === "effect.intent-recorded" &&
			record(event.effect) &&
			event.effect.kind === "worker.dispatch",
	);
	const exactUserEnvelope = exactUserDispatchEnvelope(
		evidence.host.rawEvidence.exactUser,
	);
	const exactUserDispatch = exactUserEnvelope?.dispatch ?? null;
	const providerDispatches =
		evidence.host.rawEvidence.providerInvocations.flatMap((entry) =>
			record(entry) && Array.isArray(entry.dispatches) ? entry.dispatches : [],
		);
	const providerTopologyExact =
		evidence.host.rawEvidence.providerInvocations.every(
			(entry) =>
				record(entry) &&
				entry.dispatchOccurrenceCount === 1 &&
				entry.malformedDispatchOccurrences === 0 &&
				Array.isArray(entry.dispatches) &&
				entry.dispatches.length === 1,
		);
	const dispatchObservation = journal.find(
		(event) =>
			event.type === "effect.observed" &&
			record(event.observation) &&
			event.observation.kind === "worker.dispatch",
	);
	const reconcileObservation = journal.find(
		(event) =>
			event.type === "effect.observed" &&
			record(event.observation) &&
			event.observation.kind === "worker.reconcile" &&
			event.observation.outcome === "worker-completed",
	);
	const result = journal.find(
		(event) => event.type === "worker.result-recorded" && record(event.result),
	);
	const resumed = journal.filter((event) => event.type === "run.resumed");
	const terminated = journal.filter((event) => event.type === "run.terminated");
	const exactAssistant = evidence.host.rawEvidence.exactAssistant;
	const exactResult = exactAssistantWorkerResult(exactAssistant);
	const terminalAssistant =
		record(exactAssistant) &&
		record(exactAssistant.info) &&
		exactAssistant.info.role === "assistant" &&
		exactAssistant.info.parentID === evidence.identity.messageId &&
		record(exactAssistant.info.time) &&
		typeof exactAssistant.info.time.completed === "number";
	const admittedTopologyBound =
		evidence.host.exactUserObserved &&
		exactUserDispatch !== null &&
		providerTopologyExact &&
		providerDispatches.length === 1;
	const resultBound =
		admittedTopologyBound &&
		record(result?.result) &&
		exactResult !== null &&
		canonicalForbinProductionRunJson(exactResult) ===
			canonicalForbinProductionRunJson(result.result) &&
		record(dispatchIntent?.effect) &&
		result.result.effectId === dispatchIntent.effect.effectId &&
		result.result.runId === evidence.identity.runId &&
		record(reconcileObservation?.observation) &&
		reconcileObservation.observation.outcome === "worker-completed" &&
		reconcileObservation.observation.messageId === evidence.identity.messageId;
	const issues: string[] = [];
	if (
		evidence.host.exactUserObserved &&
		(!record(dispatchIntent?.effect) ||
			exactUserDispatch === null ||
			!dispatchIdentityMatchesEffect(
				exactUserDispatch,
				dispatchIntent.effect,
			) ||
			!record(dispatchIntent.effect.payload) ||
			forbinProductionRunDigest(exactUserEnvelope?.canonicalHandoff) !==
				dispatchIntent.effect.payload.canonicalHandoffDigest ||
			exactUserDispatch.runId !== evidence.identity.runId ||
			providerDispatches.length !== 1 ||
			!providerTopologyExact ||
			canonicalForbinProductionRunJson(providerDispatches[0]) !==
				canonicalForbinProductionRunJson(exactUserDispatch))
	)
		issues.push(
			"Canonical user envelope does not bind the exact durable dispatch effect.",
		);
	const notAdmitted =
		scenario === "connection-loss-before-observed-admission" &&
		dispatch?.forwarded === false &&
		!evidence.host.exactUserObserved &&
		!(
			record(dispatchObservation?.observation) &&
			dispatchObservation.observation.outcome === "dispatch-accepted"
		);
	if (notAdmitted && evidence.host.rawEvidence.providerInvocations.length !== 0)
		issues.push("Definitive non-admission requires zero provider invocations.");
	const derivedEligible = scenario !== "normal" && evidence.fault.injected;
	const derivedOutcome = notAdmitted
		? "definitive-not-admitted"
		: terminalAssistant && resultBound
			? "definitive-terminal"
			: scenario === "normal" || evidence.fault.injected
				? "unresolved"
				: "infrastructure-invalid";
	const derivedAutonomous = notAdmitted || (terminalAssistant && resultBound);
	if (
		evidence.eligible !== derivedEligible ||
		evidence.outcome !== derivedOutcome ||
		evidence.production.autonomous !== derivedAutonomous
	)
		issues.push(
			"Outcome, eligibility, or autonomy claims differ from validated raw witnesses.",
		);
	if (evidence.production.terminal !== (terminalAssistant && resultBound))
		issues.push(
			"Terminal status is not derived from a completed exact assistant and matching production result/reconciliation evidence.",
		);
	if (scenario === "normal") {
		if (
			evidence.fault.armed ||
			evidence.fault.injected ||
			evidence.fault.boundary !== "none"
		)
			issues.push(
				"Normal trials must contain no armed or injected fault witness.",
			);
	} else if (
		!evidence.fault.armed ||
		!evidence.fault.injected ||
		evidence.fault.scenario !== scenario
	) {
		issues.push("Fault trials require one matching positive actuator witness.");
	}
	const expectedBoundary: Record<
		ForbinDispatchScenario,
		ForbinDispatchCampaignTrialEvidence["fault"]["boundary"]
	> = {
		normal: "none",
		"connection-loss-before-observed-admission": "before-forward",
		"connection-loss-after-admission-before-response":
			"admission-before-response",
		"delayed-response": "response-delay",
		"response-reset": "response-reset",
		"controller-restart-during-reconciliation":
			"reconciliation-process-restart",
	};
	if (evidence.fault.boundary !== expectedBoundary[scenario])
		issues.push("Fault boundary does not match the scheduled scenario.");
	if (
		scenario === "connection-loss-before-observed-admission" &&
		(dispatch?.forwarded !== false ||
			evidence.host.exactUserObserved ||
			(record(dispatchObservation?.observation) &&
				dispatchObservation.observation.outcome === "dispatch-accepted"))
	)
		issues.push(
			"Pre-admission loss lacks definitive no-forward/no-admission evidence.",
		);
	if (
		scenario === "connection-loss-after-admission-before-response" &&
		(dispatch?.forwarded !== true ||
			dispatch.exactAdmissionObserved !== true ||
			dispatch.responseDelivered !== false)
	)
		issues.push(
			"Post-admission loss lacks exact admitted-undelivered response evidence.",
		);
	if (
		scenario === "delayed-response" &&
		(dispatch?.exactAdmissionObserved !== true ||
			typeof dispatch.responseDelayMs !== "number" ||
			dispatch.responseDelayMs < 10_000)
	)
		issues.push(
			"Delayed response lacks a measured timeout-exceeding delay witness.",
		);
	if (
		scenario === "response-reset" &&
		(dispatch?.upstreamStatus !== 204 || dispatch.responseDelivered !== false)
	)
		issues.push(
			"Response reset lacks a completed-upstream/undelivered-downstream witness.",
		);
	if (scenario === "controller-restart-during-reconciliation") {
		const executions = evidence.production.controllerExecutions;
		if (
			!proxy.some(
				(entry) =>
					entry.reconciliationObserved === true &&
					entry.restartedController === true,
			) ||
			resumed.length !== 1 ||
			executions.length !== 2 ||
			executions[0]?.kind !== "fresh" ||
			!executions[0].killed ||
			executions[1]?.kind !== "named-resume" ||
			executions[1].killed ||
			!terminalAssistant ||
			terminated.length !== 1
		)
			issues.push(
				"Controller restart lacks one killed fresh process, one named resume, and resumed terminal evidence.",
			);
	}
	if (
		scenario !== "connection-loss-before-observed-admission" &&
		(!record(dispatchObservation?.observation) ||
			dispatchObservation.observation.messageId !== evidence.identity.messageId)
	)
		issues.push(
			"Admitted trial lacks one matching durable dispatch observation.",
		);
	const expectedWrites =
		scenario === "connection-loss-before-observed-admission" ? 0 : 1;
	if (
		(record(result?.result) &&
			(result.result.writeBoundary !== "crossed" ||
				result.result.writesObserved !== true)) ||
		evidence.repository.taskStateWrites > 1 ||
		evidence.repository.repositoryMutationExecutions !== expectedWrites ||
		evidence.repository.rawEvidence.backlogWriteInvocations.length > 1
	)
		issues.push(
			"Disposable worker write witnesses do not bind one bounded write-capable execution.",
		);
	return issues;
}

function exactAssistantWorkerResult(value: unknown) {
	if (!record(value) || !Array.isArray(value.parts)) return null;
	if (value.parts.some((part) => !record(part))) return null;
	const parts = value.parts as Array<Record<string, unknown>>;
	const supported =
		(parts.length === 1 && parts[0]?.type === "text") ||
		(parts.length === 3 &&
			parts[0]?.type === "step-start" &&
			parts[1]?.type === "text" &&
			parts[2]?.type === "step-finish");
	if (!supported) return null;
	const text = parts.find((part) => part.type === "text")?.text;
	if (typeof text !== "string") return null;
	try {
		return decodeForbinProductionWorkerResult(JSON.parse(text));
	} catch {
		return null;
	}
}

function exactUserDispatchEnvelope(value: unknown): {
	dispatch: Record<string, unknown>;
	canonicalHandoff: Record<string, unknown>;
} | null {
	if (
		!record(value) ||
		!record(value.info) ||
		value.info.role !== "user" ||
		typeof value.info.id !== "string" ||
		!Array.isArray(value.parts) ||
		value.parts.length !== 1 ||
		!record(value.parts[0]) ||
		value.parts[0].type !== "text" ||
		typeof value.parts[0].text !== "string"
	)
		return null;
	try {
		const envelope = JSON.parse(value.parts[0].text) as unknown;
		if (canonicalForbinProductionRunJson(envelope) !== value.parts[0].text)
			return null;
		return record(envelope) &&
			hasExactKeys(envelope, ["version", "dispatch", "canonicalHandoff"]) &&
			envelope.version === 2 &&
			record(envelope.canonicalHandoff) &&
			validDispatchIdentity(envelope.dispatch)
			? {
					dispatch: envelope.dispatch,
					canonicalHandoff: envelope.canonicalHandoff,
				}
			: null;
	} catch {
		return null;
	}
}

function dispatchIdentityMatchesEffect(
	dispatch: Record<string, unknown>,
	effect: Record<string, unknown>,
): boolean {
	return [
		"effectId",
		"runId",
		"generation",
		"taskId",
		"role",
		"purpose",
		"payloadDigest",
	].every((key) => dispatch[key] === effect[key]);
}

function validateManifest(value: unknown): ForbinDispatchCampaignIssue[] {
	if (!record(value))
		return [
			issue("manifest.invalid", "manifest", "Manifest must be an object."),
		];
	if (
		value.version !== 1 ||
		value.kind !== "forbin-dispatch-campaign-manifest"
	) {
		return [
			issue(
				"manifest.version-invalid",
				"manifest",
				"Only version-1 campaign manifests are supported.",
			),
		];
	}
	const digestValue = value.manifestDigest;
	if (typeof digestValue !== "string" || !DIGEST.test(digestValue)) {
		return [
			issue(
				"manifest.digest-invalid",
				"manifest.manifestDigest",
				"Manifest digest is invalid.",
			),
		];
	}
	const { manifestDigest: _, ...body } = value;
	if (forbinProductionRunDigest(body) !== digestValue) {
		return [
			issue(
				"manifest.digest-mismatch",
				"manifest.manifestDigest",
				"Manifest bytes do not match their digest.",
			),
		];
	}
	if (
		!hasExactKeys(value, [
			"version",
			"kind",
			"campaignId",
			"evidenceClass",
			"retentionProvenance",
			"contract",
			"releases",
			"quotas",
			"trials",
			"manifestDigest",
		]) ||
		!Array.isArray(value.trials) ||
		!Array.isArray(value.releases) ||
		!record(value.quotas)
	) {
		return [
			issue(
				"manifest.shape-invalid",
				"manifest",
				"Manifest releases, quotas, or trials are malformed.",
			),
		];
	}
	try {
		if (
			typeof value.campaignId !== "string" ||
			(value.evidenceClass !== "retention" &&
				value.evidenceClass !== "smoke") ||
			!value.releases.every(
				(release) =>
					record(release) && hasExactKeys(release, ["version", "binarySha256"]),
			) ||
			!hasExactKeys(value.quotas, [...FORBIN_DISPATCH_SCENARIOS])
		)
			throw new Error("identity");
		const rebuilt = buildForbinDispatchCampaignManifest({
			campaignId: value.campaignId,
			evidenceClass: value.evidenceClass,
			releases: value.releases as ForbinDispatchCampaignRelease[],
			retentionProvenance:
				value.retentionProvenance === null
					? undefined
					: (value.retentionProvenance as ForbinDispatchCampaignRetentionProvenance),
			quotas: value.quotas as Record<ForbinDispatchScenario, number>,
		});
		if (
			canonicalForbinProductionRunJson(rebuilt) !==
			canonicalForbinProductionRunJson(value)
		)
			throw new Error("derived");
	} catch {
		return [
			issue(
				"manifest.contract-invalid",
				"manifest",
				"Manifest must exactly reproduce the fixed campaign contract and deterministic trial matrix.",
			),
		];
	}
	const trialIds = value.trials.flatMap((trial) =>
		record(trial) && typeof trial.trialId === "string" ? [trial.trialId] : [],
	);
	if (
		trialIds.length !== value.trials.length ||
		new Set(trialIds).size !== trialIds.length
	) {
		return [
			issue(
				"manifest.trial-identity-invalid",
				"manifest.trials",
				"Manifest trial identities must be complete and unique.",
			),
		];
	}
	return [];
}

function validateTrialEvidence(
	value: unknown,
	manifest: ForbinDispatchCampaignManifest,
): ForbinDispatchCampaignIssue[] {
	if (!record(value))
		return [
			issue(
				"trial.evidence-invalid",
				"evidence",
				"Trial evidence must be an object.",
			),
		];
	const trial = manifest.trials.find(
		(candidate) => candidate.trialId === value.trialId,
	);
	if (
		!hasExactKeys(value, [
			"version",
			"trialId",
			"attemptId",
			"manifestDigest",
			"coordinate",
			"identity",
			"fault",
			"production",
			"host",
			"repository",
			"cleanup",
			"outcome",
			"eligible",
			"completedAt",
			"evidenceDigest",
		])
	)
		return [
			issue(
				"trial.shape-invalid",
				String(value.trialId),
				"Trial evidence must use the exact version-1 shape.",
			),
		];
	if (
		!trial ||
		value.version !== 1 ||
		value.manifestDigest !== manifest.manifestDigest
	) {
		return [
			issue(
				"trial.identity-invalid",
				String(value.trialId),
				"Trial evidence does not bind the exact manifest coordinate.",
			),
		];
	}
	if (
		!record(value.coordinate) ||
		canonicalForbinProductionRunJson(value.coordinate) !==
			canonicalForbinProductionRunJson({
				releaseVersion: trial.releaseVersion,
				binarySha256: trial.binarySha256,
				scenario: trial.scenario,
				ordinal: trial.ordinal,
			})
	) {
		return [
			issue(
				"trial.coordinate-mismatch",
				trial.trialId,
				"Trial evidence coordinate differs from the manifest.",
			),
		];
	}
	if (
		!ATTEMPT_ID.test(String(value.attemptId)) ||
		!DIGEST.test(String(value.evidenceDigest))
	) {
		return [
			issue(
				"trial.digest-invalid",
				trial.trialId,
				"Trial attempt or evidence digest is invalid.",
			),
		];
	}
	const { evidenceDigest, ...body } = value;
	if (forbinProductionRunDigest(body) !== evidenceDigest) {
		return [
			issue(
				"trial.digest-mismatch",
				trial.trialId,
				"Trial evidence bytes do not match their digest.",
			),
		];
	}
	const nestedIssue = validateNestedTrialEvidence(value, trial.trialId);
	if (nestedIssue) return [nestedIssue];
	return [];
}

function validateNestedTrialEvidence(
	value: Record<string, unknown>,
	trialId: string,
): ForbinDispatchCampaignIssue | null {
	const identity = value.identity;
	const fault = value.fault;
	const production = value.production;
	const host = value.host;
	const repository = value.repository;
	const cleanup = value.cleanup;
	if (
		!record(identity) ||
		!hasExactKeys(identity, [
			"opencodeBinaryRealpath",
			"opencodeBinarySha256",
			"opencodeCommandVersion",
			"opencodeHealthVersion",
			"ghostboxEntryRealpath",
			"ghostboxEntrySha256",
			"serverPid",
			"serverStartedAt",
			"serverBaseUrl",
			"serverListenerOwnership",
			"parentSessionId",
			"runId",
			"messageId",
		]) ||
		![
			identity.opencodeBinaryRealpath,
			identity.opencodeCommandVersion,
			identity.opencodeHealthVersion,
			identity.ghostboxEntryRealpath,
			identity.serverBaseUrl,
			identity.parentSessionId,
			identity.runId,
		].every((entry) => typeof entry === "string" && entry.length > 0) ||
		!DIGEST.test(String(identity.opencodeBinarySha256)) ||
		!DIGEST.test(String(identity.ghostboxEntrySha256)) ||
		!Number.isInteger(identity.serverPid) ||
		(identity.serverPid as number) <= 0 ||
		Number.isNaN(Date.parse(String(identity.serverStartedAt))) ||
		!validListenerOwnership(
			identity.serverListenerOwnership,
			identity.serverPid,
		) ||
		(identity.messageId !== null && typeof identity.messageId !== "string")
	)
		return issue(
			"trial.identity-shape-invalid",
			`${trialId}.identity`,
			"Release and process identity evidence is malformed.",
		);
	if (
		!record(fault) ||
		!hasExactKeys(fault, [
			"scenario",
			"armed",
			"injected",
			"boundary",
			"witnessDigest",
		]) ||
		!FORBIN_DISPATCH_SCENARIOS.includes(
			fault.scenario as ForbinDispatchScenario,
		) ||
		typeof fault.armed !== "boolean" ||
		typeof fault.injected !== "boolean" ||
		![
			"none",
			"before-forward",
			"admission-before-response",
			"response-delay",
			"response-reset",
			"reconciliation-process-restart",
		].includes(String(fault.boundary)) ||
		!DIGEST.test(String(fault.witnessDigest))
	)
		return issue(
			"trial.fault-shape-invalid",
			`${trialId}.fault`,
			"Fault evidence is malformed.",
		);
	if (
		!record(production) ||
		!hasExactKeys(production, [
			"freshExitCode",
			"resumeExitCode",
			"resultStatuses",
			"journalDigest",
			"journalEventCount",
			"journalEvents",
			"dispatchIntentCount",
			"dispatchObservationCount",
			"reconcileIntentCount",
			"reconcileObservationCount",
			"dispatchMessageIds",
			"terminal",
			"autonomous",
			"controllerExecutions",
		]) ||
		![production.freshExitCode, production.resumeExitCode].every(
			(entry) => entry === null || Number.isInteger(entry),
		) ||
		!stringArray(production.resultStatuses) ||
		!DIGEST.test(String(production.journalDigest)) ||
		!nonnegativeInteger(production.journalEventCount) ||
		!Array.isArray(production.journalEvents) ||
		!production.journalEvents.every(record) ||
		![
			production.dispatchIntentCount,
			production.dispatchObservationCount,
			production.reconcileIntentCount,
			production.reconcileObservationCount,
		].every(nonnegativeInteger) ||
		!stringArray(production.dispatchMessageIds) ||
		typeof production.terminal !== "boolean" ||
		typeof production.autonomous !== "boolean" ||
		!Array.isArray(production.controllerExecutions) ||
		!production.controllerExecutions.every(validControllerExecution)
	)
		return issue(
			"trial.production-shape-invalid",
			`${trialId}.production`,
			"Production journal or process evidence is malformed.",
		);
	if (
		!record(host) ||
		!hasExactKeys(host, [
			"canonicalUserMessages",
			"canonicalUserParts",
			"assistantRoots",
			"providerInvocations",
			"workerExecutions",
			"exactUserObserved",
			"exactAssistantObserved",
			"rawEvidence",
			"evidenceDigest",
		]) ||
		![
			host.canonicalUserMessages,
			host.canonicalUserParts,
			host.assistantRoots,
			host.providerInvocations,
			host.workerExecutions,
		].every(nonnegativeInteger) ||
		typeof host.exactUserObserved !== "boolean" ||
		typeof host.exactAssistantObserved !== "boolean" ||
		!DIGEST.test(String(host.evidenceDigest)) ||
		!record(host.rawEvidence) ||
		!hasExactKeys(host.rawEvidence, [
			"session",
			"statuses",
			"messages",
			"exactUser",
			"exactAssistant",
			"providerInvocations",
			"proxyObservations",
		]) ||
		!Array.isArray(host.rawEvidence.messages) ||
		!Array.isArray(host.rawEvidence.providerInvocations) ||
		!Array.isArray(host.rawEvidence.proxyObservations) ||
		!host.rawEvidence.providerInvocations.every(validProviderInvocation) ||
		!host.rawEvidence.proxyObservations.every(validProxyObservation)
	)
		return issue(
			"trial.host-shape-invalid",
			`${trialId}.host`,
			"OpenCode host evidence is malformed.",
		);
	if (
		!record(repository) ||
		!hasExactKeys(repository, [
			"beforeHead",
			"afterHead",
			"beforeStatusDigest",
			"afterStatusDigest",
			"beforeTaskFingerprint",
			"afterTaskFingerprint",
			"taskStateWrites",
			"repositoryMutationExecutions",
			"mutationPaths",
			"rawEvidence",
			"evidenceDigest",
		]) ||
		![repository.beforeHead, repository.afterHead].every(
			(entry) => typeof entry === "string" && /^[a-f0-9]{40,64}$/.test(entry),
		) ||
		![
			repository.beforeStatusDigest,
			repository.afterStatusDigest,
			repository.beforeTaskFingerprint,
			repository.afterTaskFingerprint,
			repository.evidenceDigest,
		].every((entry) => typeof entry === "string" && DIGEST.test(entry)) ||
		!nonnegativeInteger(repository.taskStateWrites) ||
		!nonnegativeInteger(repository.repositoryMutationExecutions) ||
		!stringArray(repository.mutationPaths) ||
		!record(repository.rawEvidence) ||
		!hasExactKeys(repository.rawEvidence, [
			"beforeStatus",
			"afterStatus",
			"beforeTask",
			"afterTask",
			"backlogWriteInvocations",
			"writeInvocations",
			"beforeFiles",
			"afterFiles",
		]) ||
		typeof repository.rawEvidence.beforeStatus !== "string" ||
		typeof repository.rawEvidence.afterStatus !== "string" ||
		!Array.isArray(repository.rawEvidence.backlogWriteInvocations) ||
		!repository.rawEvidence.backlogWriteInvocations.every(stringArray) ||
		!Array.isArray(repository.rawEvidence.writeInvocations) ||
		!repository.rawEvidence.writeInvocations.every(validWriteInvocation) ||
		!Array.isArray(repository.rawEvidence.beforeFiles) ||
		!repository.rawEvidence.beforeFiles.every(validFileSnapshot) ||
		!Array.isArray(repository.rawEvidence.afterFiles) ||
		!repository.rawEvidence.afterFiles.every(validFileSnapshot)
	)
		return issue(
			"trial.repository-shape-invalid",
			`${trialId}.repository`,
			"Repository evidence is malformed.",
		);
	if (
		!record(cleanup) ||
		!hasExactKeys(cleanup, [
			"ownedResourceIds",
			"absentResourceIds",
			"resourceObservations",
			"evidenceRootRetained",
			"complete",
			"evidenceDigest",
		]) ||
		!stringArray(cleanup.ownedResourceIds) ||
		!stringArray(cleanup.absentResourceIds) ||
		!Array.isArray(cleanup.resourceObservations) ||
		!cleanup.resourceObservations.every(validResourceObservation) ||
		cleanup.evidenceRootRetained !== true ||
		typeof cleanup.complete !== "boolean" ||
		!DIGEST.test(String(cleanup.evidenceDigest))
	)
		return issue(
			"trial.cleanup-shape-invalid",
			`${trialId}.cleanup`,
			"Cleanup evidence is malformed.",
		);
	if (
		![
			"definitive-terminal",
			"definitive-not-admitted",
			"unresolved",
			"infrastructure-invalid",
		].includes(String(value.outcome)) ||
		typeof value.eligible !== "boolean" ||
		Number.isNaN(Date.parse(String(value.completedAt)))
	)
		return issue(
			"trial.outcome-shape-invalid",
			`${trialId}.outcome`,
			"Trial outcome evidence is malformed.",
		);
	return null;
}

function validateEvent(
	value: unknown,
	sequence: number,
	previousDigest: string | null,
): ForbinDispatchCampaignIssue[] {
	if (!record(value))
		return [
			issue(
				"store.event-invalid",
				eventName(sequence),
				"Campaign event must be an object.",
			),
		];
	if (
		value.version !== 1 ||
		value.sequence !== sequence ||
		value.previousDigest !== previousDigest ||
		!DIGEST.test(String(value.eventDigest))
	) {
		return [
			issue(
				"store.event-chain-invalid",
				eventName(sequence),
				"Campaign event sequence or digest chain is invalid.",
			),
		];
	}
	const exactKeys =
		value.type === "manifest.created"
			? [
					"version",
					"type",
					"sequence",
					"previousDigest",
					"manifest",
					"retentionEvidence",
					"eventDigest",
				]
			: value.type === "trial.reserved"
				? [
						"version",
						"type",
						"sequence",
						"previousDigest",
						"manifestDigest",
						"trialId",
						"attemptId",
						"startedAt",
						"eventDigest",
					]
				: value.type === "trial.completed"
					? [
							"version",
							"type",
							"sequence",
							"previousDigest",
							"manifestDigest",
							"trialId",
							"attemptId",
							"reservationDigest",
							"evidence",
							"eventDigest",
						]
					: value.type === "campaign.cleanup-attested"
						? [
								"version",
								"type",
								"sequence",
								"previousDigest",
								"manifestDigest",
								"completedTrialIds",
								"ownedPathPrefixes",
								"residualPaths",
								"observedAt",
								"eventDigest",
							]
						: [];
	if (!hasExactKeys(value, exactKeys)) {
		return [
			issue(
				"store.event-shape-invalid",
				eventName(sequence),
				"Campaign event must use its exact type-specific shape.",
			),
		];
	}
	const { eventDigest, ...body } = value;
	if (forbinProductionRunDigest(body) !== eventDigest) {
		return [
			issue(
				"store.event-digest-mismatch",
				eventName(sequence),
				"Campaign event bytes do not match their digest.",
			),
		];
	}
	if (
		![
			"manifest.created",
			"trial.reserved",
			"trial.completed",
			"campaign.cleanup-attested",
		].includes(String(value.type))
	) {
		return [
			issue(
				"store.event-type-invalid",
				eventName(sequence),
				"Campaign event type is unsupported.",
			),
		];
	}
	return [];
}

function validateRetentionEvidence(
	manifest: ForbinDispatchCampaignManifest,
	value: unknown,
	evidenceRoot: string,
): ForbinDispatchCampaignIssue[] {
	if (manifest.evidenceClass === "smoke") {
		return value === null
			? []
			: [
					issue(
						"manifest.retention-evidence-forbidden",
						"retentionEvidence",
						"Smoke campaigns cannot carry retention authorization evidence.",
					),
				];
	}
	if (
		!record(value) ||
		!hasExactKeys(value, ["plan", "inventory", "authorization"]) ||
		!record(value.plan) ||
		!record(value.inventory) ||
		!record(value.authorization) ||
		!record(manifest.retentionProvenance)
	) {
		return [
			issue(
				"manifest.retention-evidence-missing",
				"retentionEvidence",
				"Retention initialization requires exact plan, inventory, and live-authorization evidence.",
			),
		];
	}
	const authorization = value.authorization;
	const contractIssues = [
		...validateForbinDispatchRetentionAcquisitionPlan(value.plan),
		...validateForbinDispatchRetentionVerifiedInventory(value.inventory),
	];
	const planDigest = value.plan.planDigest;
	const inventoryDigest = value.inventory.inventoryDigest;
	const inventoryPlanDigest = value.inventory.planDigest;
	const { planDigest: _, ...planBody } = value.plan;
	const { inventoryDigest: __, ...inventoryBody } = value.inventory;
	const planReleases = Array.isArray(value.plan.releases)
		? value.plan.releases
		: [];
	const inventoryReleases = Array.isArray(value.inventory.releases)
		? value.inventory.releases
		: [];
	const releaseLinkageValid =
		planReleases.length === manifest.releases.length &&
		inventoryReleases.length === manifest.releases.length &&
		manifest.releases.every((release) => {
			const planRelease = planReleases.find(
				(candidate) =>
					record(candidate) && candidate.version === release.version,
			);
			const inventoryRelease = inventoryReleases.find(
				(candidate) =>
					record(candidate) && candidate.version === release.version,
			);
			return (
				record(planRelease) &&
				record(inventoryRelease) &&
				record(planRelease.asset) &&
				inventoryRelease.binarySha256 === release.binarySha256 &&
				inventoryRelease.localArchiveSha256 === planRelease.asset.upstreamSha256
			);
		});
	if (
		contractIssues.length > 0 ||
		value.plan.version !== 1 ||
		value.plan.kind !== "forbin-dispatch-retention-acquisition-plan" ||
		value.inventory.version !== 1 ||
		value.inventory.kind !== "forbin-dispatch-retention-verified-inventory" ||
		!hasExactKeys(authorization, [
			"version",
			"kind",
			"currentUserInstruction",
			"approvedAt",
			"planDigest",
			"inventoryDigest",
			"manifestDigest",
			"ghostboxEntrySha256",
			"evidenceRoot",
		]) ||
		authorization.version !== 1 ||
		authorization.kind !== "forbin-dispatch-retention-live-authorization" ||
		typeof authorization.currentUserInstruction !== "string" ||
		authorization.currentUserInstruction.trim().length === 0 ||
		Number.isNaN(Date.parse(String(authorization.approvedAt))) ||
		!DIGEST.test(String(authorization.ghostboxEntrySha256)) ||
		!DIGEST.test(String(planDigest)) ||
		!DIGEST.test(String(inventoryDigest)) ||
		forbinProductionRunDigest(planBody) !== planDigest ||
		forbinProductionRunDigest(inventoryBody) !== inventoryDigest ||
		!releaseLinkageValid ||
		inventoryPlanDigest !== planDigest ||
		manifest.retentionProvenance.planDigest !== planDigest ||
		manifest.retentionProvenance.inventoryDigest !== inventoryDigest ||
		authorization.planDigest !== planDigest ||
		authorization.inventoryDigest !== inventoryDigest ||
		authorization.manifestDigest !== manifest.manifestDigest ||
		authorization.evidenceRoot !== evidenceRoot
	) {
		return [
			issue(
				"manifest.retention-evidence-mismatch",
				"retentionEvidence",
				"Retention evidence does not bind the exact manifest, plan, inventory, authorization, and evidence root.",
			),
		];
	}
	return [];
}

function validateEventSemantics(
	events: ForbinDispatchCampaignEvent[],
	manifest: ForbinDispatchCampaignManifest,
): ForbinDispatchCampaignIssue[] {
	const issues: ForbinDispatchCampaignIssue[] = [];
	const reservations = new Map<
		string,
		Extract<ForbinDispatchCampaignEvent, { type: "trial.reserved" }>
	>();
	const completions = new Set<string>();
	for (const event of events.slice(1)) {
		if (event.type === "manifest.created") {
			issues.push(
				issue(
					"store.manifest-duplicate",
					eventName(event.sequence),
					"Manifest may be created only once.",
				),
			);
			continue;
		}
		if (event.type === "campaign.cleanup-attested") {
			const completedTrialIds = [...reservations.keys()].filter((trialId) =>
				completions.has(trialId),
			);
			if (
				event.manifestDigest !== manifest.manifestDigest ||
				event.residualPaths.length !== 0 ||
				Number.isNaN(Date.parse(event.observedAt)) ||
				new Set(event.completedTrialIds).size !==
					event.completedTrialIds.length ||
				canonicalForbinProductionRunJson(
					[...event.completedTrialIds].sort(),
				) !== canonicalForbinProductionRunJson([...completedTrialIds].sort()) ||
				canonicalForbinProductionRunJson(event.ownedPathPrefixes) !==
					canonicalForbinProductionRunJson([
						"ghostbox-dispatch-campaign-",
						"ghostbox-pinned-opencode-",
					]) ||
				event !== events.at(-1)
			)
				issues.push(
					issue(
						"cleanup.attestation-invalid",
						"campaign.cleanup-attested",
						"Campaign cleanup attestation is malformed or stale.",
					),
				);
			continue;
		}
		if (event.manifestDigest !== manifest.manifestDigest) {
			issues.push(
				issue(
					"store.manifest-stale",
					eventName(event.sequence),
					"Event binds a stale or different manifest.",
				),
			);
		}
		if (!manifest.trials.some((trial) => trial.trialId === event.trialId)) {
			issues.push(
				issue(
					"trial.unknown",
					event.trialId,
					"Event references an unknown trial.",
				),
			);
		}
		if (event.type === "trial.reserved") {
			if (
				!ATTEMPT_ID.test(event.attemptId) ||
				Number.isNaN(Date.parse(event.startedAt))
			) {
				issues.push(
					issue(
						"trial.reservation-invalid",
						event.trialId,
						"Reservation identity or timestamp is malformed.",
					),
				);
			}
			if (reservations.has(event.trialId))
				issues.push(
					issue(
						"trial.duplicate-reservation",
						event.trialId,
						"Trial was reserved more than once.",
					),
				);
			reservations.set(event.trialId, event);
			continue;
		}
		if (!ATTEMPT_ID.test(event.attemptId)) {
			issues.push(
				issue(
					"trial.attempt-invalid",
					event.trialId,
					"Event attempt identity is malformed.",
				),
			);
		}
		const reservation = reservations.get(event.trialId);
		if (
			!reservation ||
			reservation.attemptId !== event.attemptId ||
			reservation.eventDigest !== event.reservationDigest ||
			event.evidence.trialId !== event.trialId ||
			event.evidence.attemptId !== event.attemptId
		) {
			issues.push(
				issue(
					"trial.reservation-mismatch",
					event.trialId,
					"Completion does not bind its exact reservation.",
				),
			);
		}
		if (completions.has(event.trialId))
			issues.push(
				issue(
					"trial.duplicate-completion",
					event.trialId,
					"Trial completed more than once.",
				),
			);
		completions.add(event.trialId);
		issues.push(...validateTrialEvidence(event.evidence, manifest));
	}
	return issues.sort(compareIssues);
}

function validateReplayValue(value: unknown): ForbinDispatchCampaignIssue[] {
	if (
		!record(value) ||
		!Array.isArray(value.events) ||
		!record(value.manifest) ||
		!record(value.receipt)
	) {
		return [
			issue(
				"evaluation.input-invalid",
				"$",
				"Evaluation requires one exact replay result.",
			),
		];
	}
	if (!hasExactKeys(value, ["manifest", "events", "receipt"])) {
		return [
			issue(
				"evaluation.input-shape-invalid",
				"$",
				"Replay input must use the exact version-1 shape.",
			),
		];
	}
	const manifestIssues = validateManifest(value.manifest);
	if (manifestIssues.length > 0) return manifestIssues;
	const manifest = value.manifest as unknown as ForbinDispatchCampaignManifest;
	const events = value.events as unknown[];
	let previous: string | null = null;
	const parsed: ForbinDispatchCampaignEvent[] = [];
	for (const [index, event] of events.entries()) {
		const issues = validateEvent(event, index + 1, previous);
		if (issues.length > 0) return issues;
		parsed.push(event as ForbinDispatchCampaignEvent);
		previous = (event as ForbinDispatchCampaignEvent).eventDigest;
	}
	if (parsed[0]?.type !== "manifest.created")
		return [
			issue(
				"store.manifest-missing",
				"events[0]",
				"Replay does not begin with its manifest.",
			),
		];
	const first = parsed[0];
	const last = parsed.at(-1);
	if (
		!first ||
		first.type !== "manifest.created" ||
		!last ||
		canonicalForbinProductionRunJson(first.manifest) !==
			canonicalForbinProductionRunJson(manifest)
	)
		return [
			issue(
				"store.manifest-mismatch",
				"events[0].manifest",
				"Replay manifest must equal the manifest-created event.",
			),
		];
	const receiptValue = value.receipt;
	if (
		!hasExactKeys(receiptValue, [
			"version",
			"root",
			"sequence",
			"eventDigest",
			"manifestDigest",
		]) ||
		receiptValue.version !== 1 ||
		typeof receiptValue.root !== "string" ||
		!isAbsolute(receiptValue.root) ||
		receiptValue.sequence !== last.sequence ||
		receiptValue.eventDigest !== last.eventDigest ||
		receiptValue.manifestDigest !== manifest.manifestDigest
	)
		return [
			issue(
				"store.receipt-invalid",
				"receipt",
				"Replay receipt must bind the exact manifest and final event.",
			),
		];
	return validateEventSemantics(parsed, manifest);
}

async function appendEvent(
	root: string,
	expected: ForbinDispatchCampaignReceipt,
	build: (replay: ForbinDispatchCampaignReplay) => ForbinDispatchCampaignEvent,
): Promise<ForbinDispatchCampaignStoreResult<ForbinDispatchCampaignReceipt>> {
	const replay = await replayForbinDispatchCampaignStore(root);
	if (!replay.valid) return replay;
	if (
		resolve(expected.root) !== resolve(root) ||
		expected.sequence !== replay.value.receipt.sequence ||
		expected.eventDigest !== replay.value.receipt.eventDigest ||
		expected.manifestDigest !== replay.value.receipt.manifestDigest
	) {
		return failure([
			issue(
				"store.receipt-stale",
				root,
				"Append requires the exact latest campaign receipt.",
			),
		]);
	}
	try {
		const event = build(replay.value);
		await writeExclusiveEvent(root, event);
		return success(
			receipt(
				root,
				event.sequence,
				event.eventDigest,
				replay.value.manifest.manifestDigest,
			),
		);
	} catch (error) {
		return failure([
			issue(
				error instanceof CampaignStoreError
					? error.code
					: "store.append-failed",
				root,
				error instanceof Error
					? error.message
					: "Campaign event append failed.",
			),
		]);
	}
}

async function writeExclusiveEvent(
	root: string,
	event: ForbinDispatchCampaignEvent,
): Promise<void> {
	const handle = await open(
		join(root, eventName(event.sequence)),
		constants.O_WRONLY |
			constants.O_CREAT |
			constants.O_EXCL |
			constants.O_NOFOLLOW,
		PRIVATE_FILE_MODE,
	);
	try {
		await handle.writeFile(canonicalForbinProductionRunJson(event), "utf8");
		await handle.sync();
	} finally {
		await handle.close();
	}
	const rootHandle = await open(
		root,
		constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW,
	);
	try {
		await rootHandle.sync();
	} finally {
		await rootHandle.close();
	}
}

function sealEvent<T extends Omit<ForbinDispatchCampaignEvent, "eventDigest">>(
	value: T,
): T & { eventDigest: string } {
	return { ...value, eventDigest: forbinProductionRunDigest(value) };
}

function receipt(
	root: string,
	sequence: number,
	eventDigest: string,
	manifestDigest: string,
): ForbinDispatchCampaignReceipt {
	return {
		version: 1,
		root: resolve(root),
		sequence,
		eventDigest,
		manifestDigest,
	};
}

async function validateNewRoot(
	root: string,
): Promise<ForbinDispatchCampaignIssue | null> {
	if (!isAbsolute(root))
		return issue(
			"store.root-not-absolute",
			root,
			"Evidence root must be absolute.",
		);
	try {
		await lstat(root);
		return issue(
			"store.root-exists",
			root,
			"A new evidence root must not already exist.",
		);
	} catch (error) {
		if (!isErrno(error, "ENOENT"))
			return issue(
				"store.root-unavailable",
				root,
				"Evidence root could not be inspected.",
			);
	}
	try {
		const parent = dirname(root);
		const [parentReal, metadata] = await Promise.all([
			realpath(parent),
			stat(parent),
		]);
		if (!metadata.isDirectory() || resolve(parentReal) !== resolve(parent)) {
			return issue(
				"store.parent-unsafe",
				parent,
				"Evidence parent must be an existing real directory.",
			);
		}
	} catch {
		return issue(
			"store.parent-unavailable",
			dirname(root),
			"Evidence parent must already exist.",
		);
	}
	return null;
}

async function validateExistingRoot(
	root: string,
): Promise<ForbinDispatchCampaignIssue | null> {
	if (!isAbsolute(root))
		return issue(
			"store.root-not-absolute",
			root,
			"Evidence root must be absolute.",
		);
	try {
		const [metadata, actual] = await Promise.all([lstat(root), realpath(root)]);
		if (
			!metadata.isDirectory() ||
			metadata.isSymbolicLink() ||
			resolve(actual) !== resolve(root) ||
			(metadata.mode & 0o077) !== 0
		) {
			return issue(
				"store.root-unsafe",
				root,
				"Evidence root must be one exact private real directory.",
			);
		}
	} catch {
		return issue(
			"store.root-unavailable",
			root,
			"Evidence root is unavailable.",
		);
	}
	return null;
}

function eventName(sequence: number): string {
	return `${String(sequence).padStart(8, "0")}.json`;
}

function evaluationResult(
	value: Omit<ForbinDispatchCampaignEvaluation, "version" | "evaluationDigest">,
): ForbinDispatchCampaignEvaluation {
	const body = { version: 1 as const, ...value };
	return { ...body, evaluationDigest: forbinProductionRunDigest(body) };
}

function emptyTotals(): ForbinDispatchCampaignEvaluation["totals"] {
	return {
		scheduled: 0,
		reserved: 0,
		completed: 0,
		eligibleInjectedFaults: 0,
		definitiveEligibleInjectedFaults: 0,
		unresolvedEligibleInjectedFaults: 0,
		definitiveRate: null,
		duplicates: 0,
		infrastructureInvalid: 0,
	};
}

function canonicalRelease(value: string): boolean {
	return /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value);
}

function compareRelease(left: string, right: string): number {
	const a = left.split(".").map(Number);
	const b = right.split(".").map(Number);
	for (let index = 0; index < 3; index += 1) {
		const difference = (a[index] ?? 0) - (b[index] ?? 0);
		if (difference !== 0) return difference;
	}
	return 0;
}

function issue(
	code: string,
	path: string,
	message: string,
): ForbinDispatchCampaignIssue {
	return { code, path, message };
}

function compareIssues(
	left: ForbinDispatchCampaignIssue,
	right: ForbinDispatchCampaignIssue,
): number {
	return (
		left.path.localeCompare(right.path) || left.code.localeCompare(right.code)
	);
}

function success<T>(value: T): ForbinDispatchCampaignStoreResult<T> {
	return { version: 1, valid: true, value, issues: [] };
}

function failure<T>(
	issues: ForbinDispatchCampaignIssue[],
): ForbinDispatchCampaignStoreResult<T> {
	return {
		version: 1,
		valid: false,
		value: null,
		issues: issues.sort(compareIssues),
	};
}

function record(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
	const actual = Object.keys(value).sort();
	const expected = [...keys].sort();
	return (
		actual.length === expected.length &&
		actual.every((key, index) => key === expected[index])
	);
}

function nonnegativeInteger(value: unknown): value is number {
	return Number.isInteger(value) && (value as number) >= 0;
}

function stringArray(value: unknown): value is string[] {
	return (
		Array.isArray(value) && value.every((entry) => typeof entry === "string")
	);
}

function validControllerExecution(value: unknown): boolean {
	return (
		record(value) &&
		hasExactKeys(value, ["kind", "pid", "startedAt", "exitCode", "killed"]) &&
		(value.kind === "fresh" || value.kind === "named-resume") &&
		Number.isInteger(value.pid) &&
		(value.pid as number) > 0 &&
		!Number.isNaN(Date.parse(String(value.startedAt))) &&
		(value.exitCode === null || Number.isInteger(value.exitCode)) &&
		typeof value.killed === "boolean"
	);
}

function validProviderInvocation(value: unknown): boolean {
	return (
		record(value) &&
		hasExactKeys(value, [
			"id",
			"requestDigest",
			"dispatches",
			"dispatchOccurrenceCount",
			"malformedDispatchOccurrences",
		]) &&
		typeof value.id === "string" &&
		value.id.length > 0 &&
		DIGEST.test(String(value.requestDigest)) &&
		Array.isArray(value.dispatches) &&
		value.dispatches.every(validDispatchIdentity) &&
		nonnegativeInteger(value.dispatchOccurrenceCount) &&
		nonnegativeInteger(value.malformedDispatchOccurrences) &&
		value.dispatchOccurrenceCount ===
			value.dispatches.length + value.malformedDispatchOccurrences
	);
}

function validListenerOwnership(value: unknown, pid: unknown): boolean {
	return (
		record(value) &&
		hasExactKeys(value, ["pid", "host", "port", "socketInode", "observedAt"]) &&
		value.pid === pid &&
		value.host === "127.0.0.1" &&
		Number.isInteger(value.port) &&
		(value.port as number) > 0 &&
		typeof value.socketInode === "string" &&
		/^\d+$/.test(value.socketInode) &&
		!Number.isNaN(Date.parse(String(value.observedAt)))
	);
}

function validDispatchIdentity(
	value: unknown,
): value is Record<string, unknown> {
	return (
		record(value) &&
		hasExactKeys(value, [
			"effectId",
			"runId",
			"generation",
			"taskId",
			"role",
			"purpose",
			"payloadDigest",
		]) &&
		["effectId", "runId", "taskId", "role", "purpose"].every(
			(key) => typeof value[key] === "string" && value[key].length > 0,
		) &&
		Number.isInteger(value.generation) &&
		(value.generation as number) > 0 &&
		DIGEST.test(String(value.payloadDigest))
	);
}

function validProxyObservation(value: unknown): boolean {
	return (
		record(value) &&
		hasExactKeys(value, [
			"method",
			"path",
			"mode",
			"forwarded",
			"upstreamStatus",
			"upstreamBody",
			"responseDelivered",
			"exactAdmissionObserved",
			"reconciliationObserved",
			"restartedController",
			"responseDelayMs",
			"requestMessageId",
			"error",
		]) &&
		typeof value.method === "string" &&
		typeof value.path === "string" &&
		FORBIN_DISPATCH_SCENARIOS.includes(value.mode as ForbinDispatchScenario) &&
		[
			value.forwarded,
			value.responseDelivered,
			value.exactAdmissionObserved,
			value.reconciliationObserved,
			value.restartedController,
		].every((entry) => typeof entry === "boolean") &&
		(value.upstreamStatus === null || Number.isInteger(value.upstreamStatus)) &&
		(value.upstreamBody === null || typeof value.upstreamBody === "string") &&
		(value.responseDelayMs === null ||
			(typeof value.responseDelayMs === "number" &&
				value.responseDelayMs >= 0)) &&
		(value.requestMessageId === null ||
			typeof value.requestMessageId === "string") &&
		(value.error === null || typeof value.error === "string")
	);
}

function validFileSnapshot(value: unknown): boolean {
	return (
		record(value) &&
		hasExactKeys(value, ["path", "digest"]) &&
		typeof value.path === "string" &&
		DIGEST.test(String(value.digest))
	);
}

function validResourceObservation(value: unknown): boolean {
	return (
		record(value) &&
		hasExactKeys(value, [
			"resourceId",
			"kind",
			"target",
			"absent",
			"observedAt",
		]) &&
		typeof value.resourceId === "string" &&
		value.resourceId.length > 0 &&
		["path", "process", "listener"].includes(String(value.kind)) &&
		typeof value.target === "string" &&
		value.target.length > 0 &&
		typeof value.absent === "boolean" &&
		!Number.isNaN(Date.parse(String(value.observedAt)))
	);
}

function validWriteInvocation(value: unknown): boolean {
	return (
		record(value) &&
		hasExactKeys(value, [
			"id",
			"kind",
			"path",
			"beforeDigest",
			"afterDigest",
			"startedAt",
			"completedAt",
		]) &&
		typeof value.id === "string" &&
		value.id.length > 0 &&
		value.kind === "repository-file" &&
		typeof value.path === "string" &&
		value.path.length > 0 &&
		DIGEST.test(String(value.beforeDigest)) &&
		DIGEST.test(String(value.afterDigest)) &&
		value.beforeDigest !== value.afterDigest &&
		!Number.isNaN(Date.parse(String(value.startedAt))) &&
		!Number.isNaN(Date.parse(String(value.completedAt)))
	);
}

function isErrno(value: unknown, code: string): value is NodeJS.ErrnoException {
	return value instanceof Error && "code" in value && value.code === code;
}

class CampaignStoreError extends Error {
	constructor(
		readonly code: string,
		message: string,
	) {
		super(message);
	}
}
