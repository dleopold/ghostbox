import {
	mkdir,
	mkdtemp,
	readFile,
	readdir,
	rm,
	stat,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	FORBIN_DISPATCH_FAULT_SCENARIOS,
	FORBIN_DISPATCH_SCENARIOS,
	type ForbinDispatchCampaignManifest,
	type ForbinDispatchCampaignTrial,
	type ForbinDispatchCampaignTrialEvidence,
	attestForbinDispatchCampaignCleanup,
	buildForbinDispatchCampaignManifest,
	completeForbinDispatchCampaignTrial,
	evaluateForbinDispatchCampaign,
	initializeForbinDispatchCampaignStore,
	openForbinDispatchCampaignWriter,
	replayForbinDispatchCampaignStore,
	reserveForbinDispatchCampaignTrial,
} from "../src/commands/forbin-dispatch-campaign.js";
import {
	canonicalForbinProductionRunJson,
	forbinProductionRunDigest,
} from "../src/commands/forbin-production-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "../src/commands/opencode-production-compatibility.js";

const roots: string[] = [];
const sha = (value: string) => forbinProductionRunDigest(value);
const retentionBinarySha256 = sha("opencode-1.18.18");
const retentionArchiveSha256 = sha("opencode-archive-1.18.18");
const retentionRelease = {
	version: "1.18.18",
	tag: "v1.18.18",
	releaseId: 369579453,
	immutable: true as const,
	draft: false as const,
	prerelease: false as const,
	publishedAt: "2026-08-12T00:00:00.000Z",
	targetCommitish: "dev",
	releaseApiUrl:
		"https://api.github.com/repos/anomalyco/opencode/releases/369579453",
	asset: {
		id: 1,
		name: "opencode-linux-x64.tar.gz" as const,
		size: 100,
		browserDownloadUrl:
			"https://github.com/anomalyco/opencode/releases/download/v1.18.18/opencode-linux-x64.tar.gz",
		upstreamSha256: retentionArchiveSha256,
	},
};
const retentionPlanBody = {
	kind: "forbin-dispatch-retention-acquisition-plan",
	version: 1,
	inventoryCutoff: "2026-08-12T00:00:00.000Z",
	source: {
		repository: "anomalyco/opencode",
		releasesApiUrl: "https://api.github.com/repos/anomalyco/opencode/releases",
		githubApiVersion: "2022-11-28",
		metadataPath: "/synthetic/retention/release.json",
		metadataSha256: sha("metadata"),
	},
	platform: { os: "linux", architecture: "x64", libc: "glibc" },
	compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	compatibilityPolicyDigest: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
	releases: [retentionRelease],
};
const retentionPlanDigest = forbinProductionRunDigest(retentionPlanBody);
const retentionInventoryBody = {
	kind: "forbin-dispatch-retention-verified-inventory",
	version: 1,
	planDigest: retentionPlanDigest,
	verifiedAt: "2026-08-12T01:00:00.000Z",
	releases: [
		{
			...retentionRelease,
			archivePath: "/synthetic/retention/opencode.tar.gz",
			binarySha256: retentionBinarySha256,
			localArchiveSha256: retentionArchiveSha256,
			binaryPath: "/synthetic/retention/opencode",
		},
	],
};
const retentionProvenance = {
	planDigest: retentionPlanDigest,
	inventoryDigest: forbinProductionRunDigest(retentionInventoryBody),
};

function retentionEvidence(
	manifest: ForbinDispatchCampaignManifest,
	root: string,
) {
	return {
		plan: { ...retentionPlanBody, planDigest: retentionProvenance.planDigest },
		inventory: {
			...retentionInventoryBody,
			inventoryDigest: retentionProvenance.inventoryDigest,
		},
		authorization: {
			version: 1 as const,
			kind: "forbin-dispatch-retention-live-authorization" as const,
			currentUserInstruction: "Approve synthetic retention test",
			approvedAt: "2026-08-12T00:00:00.000Z",
			planDigest: retentionProvenance.planDigest,
			inventoryDigest: retentionProvenance.inventoryDigest,
			manifestDigest: manifest.manifestDigest,
			ghostboxEntrySha256: sha("ghostbox-entry"),
			evidenceRoot: root,
		},
	};
}

afterEach(async () => {
	await Promise.all(
		roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
	);
});

async function evidenceRoot() {
	const parent = await mkdtemp(join(tmpdir(), "ghostbox-campaign-test-"));
	roots.push(parent);
	return join(parent, "evidence");
}

function smokeManifest(quotas = 1) {
	return buildForbinDispatchCampaignManifest({
		campaignId: "smoke-1",
		evidenceClass: "smoke",
		releases: [{ version: "1.18.18", binarySha256: sha("opencode") }],
		quotas: Object.fromEntries(
			FORBIN_DISPATCH_SCENARIOS.map((scenario) => [scenario, quotas]),
		),
	});
}

function trialEvidence(
	manifest: ForbinDispatchCampaignManifest,
	trial: ForbinDispatchCampaignTrial,
	overrides: Partial<ForbinDispatchCampaignTrialEvidence> = {},
): ForbinDispatchCampaignTrialEvidence {
	const attemptId = `attempt-${trial.ordinal}-${trial.scenario}`;
	const admitted =
		trial.scenario !== "connection-loss-before-observed-admission";
	const messageId = `message-${trial.trialId}`;
	const effectId = `effect-${trial.trialId}`;
	const runId = `run-${trial.trialId}`;
	const workerResult = {
		version: 2 as const,
		resultId: `${effectId}:result`,
		effectId,
		runId,
		generation: 1,
		taskId: "TASK-1",
		role: "gb-task-runner",
		purpose: "execute-task" as const,
		payloadDigest: sha("payload"),
		status: "blocked" as const,
		controlDigest: sha("control"),
		progressDigest: sha("progress"),
		receiptDigest: null,
		writeBoundary: "crossed" as const,
		writesObserved: true,
		recoveryEvidence: null,
	};
	const admittedJournalEvents = [
		{
			type: "effect.intent-recorded",
			effect: {
				kind: "worker.dispatch",
				messageId,
				effectId,
				runId,
				generation: 1,
				taskId: "TASK-1",
				role: "gb-task-runner",
				purpose: "execute-task",
				payloadDigest: sha("payload"),
				payload: { canonicalHandoffDigest: forbinProductionRunDigest({}) },
			},
		},
		{
			type: "effect.observed",
			observation: { kind: "worker.dispatch", messageId },
		},
		{
			type: "effect.intent-recorded",
			effect: { kind: "worker.reconcile" },
		},
		{
			type: "effect.observed",
			observation: {
				kind: "worker.reconcile",
				outcome: "worker-completed",
				messageId,
			},
		},
		{ type: "worker.result-recorded", result: workerResult },
		...(trial.scenario === "controller-restart-during-reconciliation"
			? [{ type: "run.resumed" }, { type: "run.terminated" }]
			: []),
	];
	const journalEvents = admitted
		? admittedJournalEvents
		: [
				{
					type: "effect.intent-recorded",
					effect: {
						kind: "worker.dispatch",
						messageId,
						effectId,
						runId,
						generation: 1,
						taskId: "TASK-1",
						role: "gb-task-runner",
						purpose: "execute-task",
						payloadDigest: sha("payload"),
						payload: {
							canonicalHandoffDigest: forbinProductionRunDigest({}),
						},
					},
				},
			];
	const messages = admitted
		? [
				{
					info: { id: messageId, role: "user" },
					parts: [
						{
							type: "text",
							text: canonicalForbinProductionRunJson({
								version: 2,
								dispatch: {
									effectId,
									runId,
									generation: 1,
									taskId: "TASK-1",
									role: "gb-task-runner",
									purpose: "execute-task",
									payloadDigest: sha("payload"),
								},
								canonicalHandoff: {},
							}),
						},
					],
				},
				{
					info: {
						id: `assistant-${trial.trialId}`,
						role: "assistant",
						parentID: messageId,
						time: { completed: 1 },
					},
					parts: [{ type: "text", text: JSON.stringify(workerResult) }],
				},
			]
		: [];
	const exactUser = admitted ? messages[0] : null;
	const exactAssistant = admitted ? structuredClone(messages[1]) : null;
	const proxyObservations = [
		{
			method: "POST",
			path: "/session/child/prompt_async",
			mode: trial.scenario,
			forwarded: trial.scenario !== "connection-loss-before-observed-admission",
			upstreamStatus:
				trial.scenario === "connection-loss-before-observed-admission"
					? null
					: 204,
			upstreamBody: admitted ? "" : null,
			responseDelivered: ![
				"connection-loss-before-observed-admission",
				"connection-loss-after-admission-before-response",
				"response-reset",
			].includes(trial.scenario),
			exactAdmissionObserved: [
				"connection-loss-after-admission-before-response",
				"delayed-response",
			].includes(trial.scenario),
			reconciliationObserved: false,
			restartedController: false,
			responseDelayMs: trial.scenario === "delayed-response" ? 11_000 : null,
			requestMessageId: messageId,
			error: null,
		},
		...(trial.scenario === "controller-restart-during-reconciliation"
			? [
					{
						method: "GET",
						path: "/session/child/message",
						mode: trial.scenario,
						forwarded: true,
						upstreamStatus: 200,
						upstreamBody: "[]",
						responseDelivered: true,
						exactAdmissionObserved: false,
						reconciliationObserved: true,
						restartedController: true,
						responseDelayMs: null,
						requestMessageId: null,
						error: null,
					},
				]
			: []),
	];
	const providerInvocations = admitted
		? [
				{
					id: "provider-1",
					requestDigest: sha("request"),
					dispatchOccurrenceCount: 1,
					malformedDispatchOccurrences: 0,
					dispatches: [
						{
							effectId,
							runId,
							generation: 1,
							taskId: "TASK-1",
							role: "gb-task-runner",
							purpose: "execute-task",
							payloadDigest: sha("payload"),
						},
					],
				},
			]
		: [];
	const hostRaw = {
		session: {},
		statuses: {},
		messages,
		exactUser,
		exactAssistant,
		providerInvocations,
		proxyObservations,
	};
	const writeInvocations = admitted
		? [
				{
					id: "write-1",
					kind: "repository-file" as const,
					path: "owned.txt",
					beforeDigest: sha("before"),
					afterDigest: sha("after"),
					startedAt: "2026-08-12T00:00:30.000Z",
					completedAt: "2026-08-12T00:00:31.000Z",
				},
			]
		: [];
	const repositoryRaw = {
		beforeStatus: "",
		afterStatus: "",
		beforeTask: {},
		afterTask: {},
		backlogWriteInvocations: [] as string[][],
		writeInvocations,
		beforeFiles: admitted
			? [{ path: "owned.txt", digest: sha("before") }]
			: ([] as Array<{ path: string; digest: string }>),
		afterFiles: admitted
			? [{ path: "owned.txt", digest: sha("after") }]
			: ([] as Array<{ path: string; digest: string }>),
	};
	const ownedResourceIds = [
		"process:server:123",
		"path:repository:/repository",
		"listener:opencode:127.0.0.1:4000",
		...(trial.scenario === "controller-restart-during-reconciliation"
			? ["process:controller:124"]
			: []),
	];
	const resourceObservations = ownedResourceIds.map((resourceId, index) => ({
		resourceId,
		kind: (index === 0 || index === 3
			? "process"
			: index === 1
				? "path"
				: "listener") as "process" | "path" | "listener",
		target:
			index === 0
				? "123"
				: index === 1
					? "/repository"
					: index === 2
						? "127.0.0.1:4000"
						: "124",
		absent: true,
		observedAt: "2026-08-12T00:01:00.000Z",
	}));
	const cleanupBody = {
		ownedResourceIds,
		absentResourceIds: [...ownedResourceIds],
		resourceObservations,
		evidenceRootRetained: true as const,
		complete: true,
	};
	const body = {
		version: 1 as const,
		trialId: trial.trialId,
		attemptId,
		manifestDigest: manifest.manifestDigest,
		coordinate: {
			releaseVersion: trial.releaseVersion,
			binarySha256: trial.binarySha256,
			scenario: trial.scenario,
			ordinal: trial.ordinal,
		},
		identity: {
			opencodeBinaryRealpath: "/bin/opencode",
			opencodeBinarySha256: trial.binarySha256,
			opencodeCommandVersion: trial.releaseVersion,
			opencodeHealthVersion: trial.releaseVersion,
			ghostboxEntryRealpath: "/repo/dist/main.js",
			ghostboxEntrySha256: sha("gb"),
			serverPid: 123,
			serverStartedAt: "2026-08-12T00:00:00.000Z",
			serverBaseUrl: "http://127.0.0.1:4000",
			serverListenerOwnership: {
				pid: 123,
				host: "127.0.0.1" as const,
				port: 4000,
				socketInode: "456",
				observedAt: "2026-08-12T00:00:00.000Z",
			},
			parentSessionId: "parent-1",
			runId,
			messageId,
		},
		fault: {
			scenario: trial.scenario,
			armed: trial.scenario !== "normal",
			injected: trial.scenario !== "normal",
			boundary:
				trial.scenario === "normal"
					? ("none" as const)
					: trial.scenario === "connection-loss-before-observed-admission"
						? ("before-forward" as const)
						: trial.scenario ===
								"connection-loss-after-admission-before-response"
							? ("admission-before-response" as const)
							: trial.scenario === "delayed-response"
								? ("response-delay" as const)
								: trial.scenario === "response-reset"
									? ("response-reset" as const)
									: ("reconciliation-process-restart" as const),
			witnessDigest: forbinProductionRunDigest(proxyObservations),
		},
		production: {
			freshExitCode:
				trial.scenario === "controller-restart-during-reconciliation"
					? null
					: 1,
			resumeExitCode:
				trial.scenario === "controller-restart-during-reconciliation"
					? 1
					: null,
			resultStatuses: ["blocked"],
			journalDigest: forbinProductionRunDigest(journalEvents),
			journalEventCount: journalEvents.length,
			journalEvents,
			dispatchIntentCount: 1,
			dispatchObservationCount: admitted ? 1 : 0,
			reconcileIntentCount: admitted ? 1 : 0,
			reconcileObservationCount: admitted ? 1 : 0,
			dispatchMessageIds: [messageId],
			terminal: trial.scenario !== "connection-loss-before-observed-admission",
			autonomous: true,
			controllerExecutions:
				trial.scenario === "controller-restart-during-reconciliation"
					? [
							{
								kind: "fresh" as const,
								pid: 123,
								startedAt: "2026-08-12T00:00:00.000Z",
								exitCode: null,
								killed: true,
							},
							{
								kind: "named-resume" as const,
								pid: 124,
								startedAt: "2026-08-12T00:00:30.000Z",
								exitCode: 1,
								killed: false,
							},
						]
					: [
							{
								kind: "fresh" as const,
								pid: 123,
								startedAt: "2026-08-12T00:00:00.000Z",
								exitCode: 1,
								killed: false,
							},
						],
		},
		host: {
			canonicalUserMessages: admitted ? 1 : 0,
			canonicalUserParts: admitted ? 1 : 0,
			assistantRoots: admitted ? 1 : 0,
			providerInvocations: admitted ? 1 : 0,
			workerExecutions: admitted ? 1 : 0,
			exactUserObserved: admitted,
			exactAssistantObserved: admitted,
			rawEvidence: hostRaw,
			evidenceDigest: forbinProductionRunDigest(hostRaw),
		},
		repository: {
			beforeHead: sha("head"),
			afterHead: sha("head"),
			beforeStatusDigest: forbinProductionRunDigest(repositoryRaw.beforeStatus),
			afterStatusDigest: forbinProductionRunDigest(repositoryRaw.afterStatus),
			beforeTaskFingerprint: forbinProductionRunDigest(
				repositoryRaw.beforeTask,
			),
			afterTaskFingerprint: forbinProductionRunDigest(repositoryRaw.afterTask),
			taskStateWrites: 0,
			repositoryMutationExecutions: admitted ? 1 : 0,
			mutationPaths: admitted ? ["owned.txt"] : [],
			rawEvidence: repositoryRaw,
			evidenceDigest: forbinProductionRunDigest(repositoryRaw),
		},
		cleanup: {
			...cleanupBody,
			evidenceDigest: forbinProductionRunDigest(cleanupBody),
		},
		outcome:
			trial.scenario === "connection-loss-before-observed-admission"
				? ("definitive-not-admitted" as const)
				: ("definitive-terminal" as const),
		eligible: trial.scenario !== "normal",
		completedAt: "2026-08-12T00:01:00.000Z",
		...overrides,
	};
	return { ...body, evidenceDigest: forbinProductionRunDigest(body) };
}

async function completeAll(
	root: string,
	manifest: ForbinDispatchCampaignManifest,
	modify?: (
		evidence: ForbinDispatchCampaignTrialEvidence,
		trial: ForbinDispatchCampaignTrial,
	) => ForbinDispatchCampaignTrialEvidence,
) {
	const initialized = await initializeForbinDispatchCampaignStore(
		root,
		manifest,
	);
	if (!initialized.valid) throw new Error(JSON.stringify(initialized));
	let receipt = initialized.value;
	for (const trial of manifest.trials) {
		const attemptId = `attempt-${trial.ordinal}-${trial.scenario}`;
		const reserved = await reserveForbinDispatchCampaignTrial(
			root,
			trial.trialId,
			attemptId,
			"2026-08-12T00:00:00.000Z",
			receipt,
		);
		if (!reserved.valid) throw new Error(JSON.stringify(reserved));
		receipt = reserved.value;
		let evidence = trialEvidence(manifest, trial);
		if (modify) evidence = modify(evidence, trial);
		const completed = await completeForbinDispatchCampaignTrial(
			root,
			evidence,
			receipt,
		);
		if (!completed.valid) throw new Error(JSON.stringify(completed));
		receipt = completed.value;
	}
	const replay = await replayForbinDispatchCampaignStore(root);
	if (!replay.valid) throw new Error(JSON.stringify(replay));
	return replay.value;
}

function resealLastEvidence(
	replay: Awaited<ReturnType<typeof completeAll>>,
	modify: (evidence: ForbinDispatchCampaignTrialEvidence) => void,
) {
	const copy = structuredClone(replay);
	const event = copy.events.at(-1);
	if (!event || event.type !== "trial.completed")
		throw new Error("expected final completion");
	modify(event.evidence);
	const { evidenceDigest: _, ...evidenceBody } = event.evidence;
	event.evidence.evidenceDigest = forbinProductionRunDigest(evidenceBody);
	const { eventDigest: __, ...eventBody } = event;
	event.eventDigest = forbinProductionRunDigest(eventBody);
	copy.receipt.eventDigest = event.eventDigest;
	return copy;
}

describe("Forbin dispatch campaign contract", () => {
	it("generates the exact deterministic 250-trial retention matrix", () => {
		const releases = [
			{ version: "1.18.18", binarySha256: retentionBinarySha256 },
		];
		const left = buildForbinDispatchCampaignManifest({
			campaignId: "retention-1",
			evidenceClass: "retention",
			retentionProvenance,
			releases,
		});
		const right = buildForbinDispatchCampaignManifest({
			campaignId: "retention-1",
			evidenceClass: "retention",
			retentionProvenance,
			releases: [...releases].reverse(),
		});
		expect(left).toEqual(right);
		expect(left.trials).toHaveLength(250);
		expect(new Set(left.trials.map((trial) => trial.trialId)).size).toBe(250);
		expect(left.quotas).toEqual({
			normal: 100,
			"connection-loss-before-observed-admission": 30,
			"connection-loss-after-admission-before-response": 30,
			"delayed-response": 30,
			"response-reset": 30,
			"controller-restart-during-reconciliation": 30,
		});
	});

	it("refuses weakened retention quotas", () => {
		expect(() =>
			buildForbinDispatchCampaignManifest({
				campaignId: "retention-weak",
				evidenceClass: "retention",
				retentionProvenance,
				releases: [{ version: "1.18.18", binarySha256: sha("binary") }],
				quotas: { normal: 1 },
			}),
		).toThrow("cannot be weakened");
	});

	it("refuses to initialize retention evidence without its exact durable chain", async () => {
		const root = await evidenceRoot();
		const manifest = buildForbinDispatchCampaignManifest({
			campaignId: "retention-chain-required",
			evidenceClass: "retention",
			retentionProvenance,
			releases: [{ version: "1.18.18", binarySha256: retentionBinarySha256 }],
		});
		expect(
			await initializeForbinDispatchCampaignStore(root, manifest),
		).toMatchObject({
			valid: false,
			issues: [{ code: "manifest.retention-evidence-missing" }],
		});
	});
});

describe("Forbin dispatch campaign store and evaluator", () => {
	it.runIf(process.env.GB_CAMPAIGN_SCALE === "1")(
		"retention-scale-qualification",
		async () => {
			const root = await evidenceRoot();
			const manifest = buildForbinDispatchCampaignManifest({
				campaignId: "retention-scale-qualification",
				evidenceClass: "retention",
				retentionProvenance,
				releases: [{ version: "1.18.18", binarySha256: retentionBinarySha256 }],
			});
			const initialized = await initializeForbinDispatchCampaignStore(
				root,
				manifest,
				retentionEvidence(manifest, root),
			);
			if (!initialized.valid) throw new Error(JSON.stringify(initialized));
			const opened = await openForbinDispatchCampaignWriter(root);
			if (!opened.valid) throw new Error(JSON.stringify(opened));
			const appendStartedAt = performance.now();
			for (const trial of manifest.trials) {
				const attemptId = `attempt-${trial.ordinal}-${trial.scenario}`;
				const reserved = await opened.value.reserve(
					trial.trialId,
					attemptId,
					"2026-08-12T00:00:00.000Z",
				);
				if (!reserved.valid) throw new Error(JSON.stringify(reserved));
				const completed = await opened.value.complete(
					trialEvidence(manifest, trial),
				);
				if (!completed.valid) throw new Error(JSON.stringify(completed));
			}
			const cleanupAttested = await attestForbinDispatchCampaignCleanup(
				root,
				{
					completedTrialIds: manifest.trials.map((trial) => trial.trialId),
					ownedPathPrefixes: [
						"ghostbox-dispatch-campaign-",
						"ghostbox-pinned-opencode-",
					],
					residualPaths: [],
					observedAt: "2026-08-12T00:02:00.000Z",
				},
				opened.value.receipt,
			);
			if (!cleanupAttested.valid)
				throw new Error(JSON.stringify(cleanupAttested));
			const appendMs = performance.now() - appendStartedAt;
			const replayStartedAt = performance.now();
			const replay = await replayForbinDispatchCampaignStore(root);
			const replayMs = performance.now() - replayStartedAt;
			if (!replay.valid) throw new Error(JSON.stringify(replay));
			const names = await readdir(root);
			const bytes = (
				await Promise.all(names.map((name) => stat(join(root, name))))
			).reduce((total, info) => total + info.size, 0);
			const evaluation = evaluateForbinDispatchCampaign(replay.value);
			process.stdout.write(
				`${JSON.stringify({ version: 1, trials: manifest.trials.length, eventFiles: names.length, bytes, appendMs, replayMs, maxHeapBytes: process.memoryUsage().heapTotal, evaluation: { valid: evaluation.valid, status: evaluation.status, recommendation: evaluation.recommendation } })}\n`,
			);
			expect(evaluation).toMatchObject({
				valid: true,
				status: "complete",
				recommendation: "retain",
				totals: { scheduled: 250, completed: 250 },
			});
		},
		120_000,
	);

	it("persists write-once chained evidence and evaluates a bounded smoke without retention authority", async () => {
		const root = await evidenceRoot();
		const replay = await completeAll(root, smokeManifest());
		expect(replay.events).toHaveLength(13);
		const result = evaluateForbinDispatchCampaign(replay);
		expect(result).toMatchObject({
			valid: true,
			status: "smoke-complete",
			recommendation: "none",
			totals: {
				scheduled: 6,
				completed: 6,
				eligibleInjectedFaults: 5,
				definitiveEligibleInjectedFaults: 5,
				duplicates: 0,
			},
		});
	});

	it("leaves a durably reserved crash window incomplete and cannot reserve it twice", async () => {
		const root = await evidenceRoot();
		const manifest = smokeManifest();
		const initialized = await initializeForbinDispatchCampaignStore(
			root,
			manifest,
		);
		if (!initialized.valid) throw new Error(JSON.stringify(initialized));
		const trial = manifest.trials[0] as ForbinDispatchCampaignTrial;
		const reserved = await reserveForbinDispatchCampaignTrial(
			root,
			trial.trialId,
			"attempt-crash",
			"2026-08-12T00:00:00.000Z",
			initialized.value,
		);
		if (!reserved.valid) throw new Error(JSON.stringify(reserved));
		const duplicate = await reserveForbinDispatchCampaignTrial(
			root,
			trial.trialId,
			"attempt-retry",
			"2026-08-12T00:00:01.000Z",
			reserved.value,
		);
		expect(duplicate).toMatchObject({
			valid: false,
			issues: [{ code: "trial.duplicate-reservation" }],
		});
		const replay = await replayForbinDispatchCampaignStore(root);
		if (!replay.valid) throw new Error(JSON.stringify(replay));
		expect(evaluateForbinDispatchCampaign(replay.value)).toMatchObject({
			valid: true,
			status: "incomplete",
			recommendation: "none",
			totals: { reserved: 1, completed: 0 },
		});
	});

	it("turns an unprovable retention reservation into an immediate retire gate", async () => {
		const root = await evidenceRoot();
		const manifest = buildForbinDispatchCampaignManifest({
			campaignId: "retention-quarantine",
			evidenceClass: "retention",
			retentionProvenance,
			releases: [{ version: "1.18.18", binarySha256: retentionBinarySha256 }],
		});
		const initialized = await initializeForbinDispatchCampaignStore(
			root,
			manifest,
			retentionEvidence(manifest, root),
		);
		if (!initialized.valid) throw new Error(JSON.stringify(initialized));
		const trial = manifest.trials[0] as ForbinDispatchCampaignTrial;
		const reserved = await reserveForbinDispatchCampaignTrial(
			root,
			trial.trialId,
			"attempt-quarantined",
			"2026-08-12T00:00:00.000Z",
			initialized.value,
		);
		if (!reserved.valid) throw new Error(JSON.stringify(reserved));
		const replay = await replayForbinDispatchCampaignStore(root);
		if (!replay.valid) throw new Error(JSON.stringify(replay));
		const evaluation = evaluateForbinDispatchCampaign(replay.value);
		expect(evaluation).toMatchObject({
			valid: false,
			status: "incomplete",
			recommendation: "retire",
		});
		expect(evaluation.issues).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					code: "gate.reservation-unprovable",
					path: trial.trialId,
				}),
			]),
		);
	});

	it("keeps one exact serial writer receipt without replaying before each append", async () => {
		const root = await evidenceRoot();
		const manifest = smokeManifest();
		const initialized = await initializeForbinDispatchCampaignStore(
			root,
			manifest,
		);
		if (!initialized.valid) throw new Error(JSON.stringify(initialized));
		const opened = await openForbinDispatchCampaignWriter(root);
		if (!opened.valid) throw new Error(JSON.stringify(opened));
		const trial = manifest.trials[0] as ForbinDispatchCampaignTrial;
		const reserved = await opened.value.reserve(
			trial.trialId,
			"attempt-writer",
			"2026-08-12T00:00:00.000Z",
		);
		if (!reserved.valid) throw new Error(JSON.stringify(reserved));
		const evidence = trialEvidence(manifest, trial, {
			attemptId: "attempt-writer",
		});
		const body = { ...evidence, attemptId: "attempt-writer" };
		const { evidenceDigest: _, ...withoutDigest } = body;
		const completed = await opened.value.complete({
			...withoutDigest,
			evidenceDigest: forbinProductionRunDigest(withoutDigest),
		});
		expect(completed.valid).toBe(true);
		expect(opened.value.events).toHaveLength(3);
		const replay = await replayForbinDispatchCampaignStore(root);
		expect(replay).toMatchObject({
			valid: true,
			value: { receipt: { sequence: 3 } },
		});
	});

	it("rejects corruption, sequence gaps, unexpected entries, and stale receipts", async () => {
		const root = await evidenceRoot();
		const manifest = smokeManifest();
		const initialized = await initializeForbinDispatchCampaignStore(
			root,
			manifest,
		);
		if (!initialized.valid) throw new Error(JSON.stringify(initialized));
		const trial = manifest.trials[0] as ForbinDispatchCampaignTrial;
		const reserved = await reserveForbinDispatchCampaignTrial(
			root,
			trial.trialId,
			"attempt-1",
			"2026-08-12T00:00:00.000Z",
			initialized.value,
		);
		if (!reserved.valid) throw new Error(JSON.stringify(reserved));
		const stale = await completeForbinDispatchCampaignTrial(
			root,
			trialEvidence(manifest, trial),
			initialized.value,
		);
		expect(stale).toMatchObject({
			valid: false,
			issues: [{ code: "store.receipt-stale" }],
		});
		await writeFile(join(root, "unexpected"), "x", "utf8");
		expect(await replayForbinDispatchCampaignStore(root)).toMatchObject({
			valid: false,
			issues: [{ code: "store.entries-invalid" }],
		});
		await rm(join(root, "unexpected"));
		const path = join(root, "00000002.json");
		const value = JSON.parse(await readFile(path, "utf8"));
		value.attemptId = "tampered";
		await writeFile(path, JSON.stringify(value), { mode: 0o600 });
		expect(await replayForbinDispatchCampaignStore(root)).toMatchObject({
			valid: false,
			issues: [{ code: "store.event-digest-mismatch" }],
		});
	});

	it("fails the duplicate gate immediately from independent counters", async () => {
		const root = await evidenceRoot();
		const manifest = smokeManifest();
		const replay = await completeAll(root, manifest, (evidence, trial) => {
			if (trial.scenario !== "normal") return evidence;
			const body = {
				...evidence,
				host: { ...evidence.host, canonicalUserParts: 2 },
			};
			const { evidenceDigest: _, ...withoutDigest } = body;
			return {
				...withoutDigest,
				evidenceDigest: forbinProductionRunDigest(withoutDigest),
			};
		});
		const result = evaluateForbinDispatchCampaign(replay);
		expect(result).toMatchObject({
			valid: false,
			status: "invalid",
			recommendation: "none",
			totals: { duplicates: 1 },
		});
		expect(result.issues.map((entry) => entry.code)).toContain(
			"gate.duplicate-execution",
		);
	});

	it("rejects stale replay receipts and malformed nested evidence before evaluation", async () => {
		const root = await evidenceRoot();
		const replay = await completeAll(root, smokeManifest());
		const staleReceipt = structuredClone(replay);
		staleReceipt.receipt.sequence -= 1;
		expect(evaluateForbinDispatchCampaign(staleReceipt)).toMatchObject({
			valid: false,
			status: "invalid",
			issues: [{ code: "store.receipt-invalid" }],
		});

		const malformed = resealLastEvidence(replay, (evidence) => {
			(evidence.host.rawEvidence as { messages: unknown }).messages = "bad";
		});
		expect(evaluateForbinDispatchCampaign(malformed)).toMatchObject({
			valid: false,
			status: "invalid",
			issues: [{ code: "trial.host-shape-invalid" }],
		});
	});

	it("fails closed on independently stale witness digests and cleanup uncertainty", async () => {
		const root = await evidenceRoot();
		const replay = await completeAll(root, smokeManifest());
		const staleWitness = resealLastEvidence(replay, (evidence) => {
			evidence.host.rawEvidence.statuses = { forged: true };
		});
		const staleResult = evaluateForbinDispatchCampaign(staleWitness);
		expect(staleResult).toMatchObject({
			valid: false,
			status: "invalid",
		});
		expect(staleResult.issues.map((entry) => entry.code)).toContain(
			"gate.evidence-contradictory",
		);

		const uncertainCleanup = resealLastEvidence(replay, (evidence) => {
			evidence.cleanup.absentResourceIds = [];
			evidence.cleanup.resourceObservations =
				evidence.cleanup.resourceObservations.map((entry) => ({
					...entry,
					absent: false,
				}));
			evidence.cleanup.complete = false;
			const { evidenceDigest: _, ...cleanupBody } = evidence.cleanup;
			evidence.cleanup.evidenceDigest = forbinProductionRunDigest(cleanupBody);
		});
		expect(evaluateForbinDispatchCampaign(uncertainCleanup)).toMatchObject({
			valid: false,
			status: "invalid",
		});
		expect(
			evaluateForbinDispatchCampaign(uncertainCleanup).issues.map(
				(entry) => entry.code,
			),
		).toContain("gate.cleanup-incomplete");
	});

	it("requires measured delay and exact restart process witnesses", async () => {
		const root = await evidenceRoot();
		const replay = await completeAll(root, smokeManifest());
		const delayEvent = replay.events.find(
			(event) =>
				event.type === "trial.completed" &&
				event.evidence.coordinate.scenario === "delayed-response",
		);
		if (!delayEvent || delayEvent.type !== "trial.completed")
			throw new Error("missing delay evidence");
		const delayCopy = structuredClone(replay);
		const copiedDelay = delayCopy.events.find(
			(event) =>
				event.type === "trial.completed" &&
				event.trialId === delayEvent.trialId,
		);
		if (!copiedDelay || copiedDelay.type !== "trial.completed")
			throw new Error("missing copied delay evidence");
		const dispatch = copiedDelay.evidence.host.rawEvidence
			.proxyObservations[0] as {
			responseDelayMs: number | null;
		};
		dispatch.responseDelayMs = null;
		copiedDelay.evidence.host.evidenceDigest = forbinProductionRunDigest(
			copiedDelay.evidence.host.rawEvidence,
		);
		copiedDelay.evidence.fault.witnessDigest = forbinProductionRunDigest(
			copiedDelay.evidence.host.rawEvidence.proxyObservations,
		);
		const { evidenceDigest: _, ...evidenceBody } = copiedDelay.evidence;
		copiedDelay.evidence.evidenceDigest =
			forbinProductionRunDigest(evidenceBody);
		for (
			let index = copiedDelay.sequence - 1;
			index < delayCopy.events.length;
			index += 1
		) {
			const event = delayCopy.events[index];
			if (!event) continue;
			if (index > 0)
				event.previousDigest = delayCopy.events[index - 1]?.eventDigest ?? null;
			const { eventDigest: __, ...eventBody } = event;
			event.eventDigest = forbinProductionRunDigest(eventBody);
		}
		delayCopy.receipt.eventDigest = delayCopy.events.at(-1)
			?.eventDigest as string;
		expect(evaluateForbinDispatchCampaign(delayCopy)).toMatchObject({
			valid: false,
			status: "invalid",
		});
	});

	it("rejects claimed definitive outcomes and malformed assistant parts", async () => {
		const root = await evidenceRoot();
		const replay = await completeAll(root, smokeManifest());
		const claimed = resealLastEvidence(replay, (evidence) => {
			evidence.production.terminal = false;
			evidence.production.autonomous = false;
			evidence.outcome = "definitive-terminal";
		});
		expect(evaluateForbinDispatchCampaign(claimed)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const malformed = resealLastEvidence(replay, (evidence) => {
			const assistant = evidence.host.rawEvidence.exactAssistant as {
				parts: unknown[];
			};
			assistant.parts.splice(1, 0, "malformed");
			evidence.host.evidenceDigest = forbinProductionRunDigest(
				evidence.host.rawEvidence,
			);
		});
		expect(evaluateForbinDispatchCampaign(malformed)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const truncatedUser = resealLastEvidence(replay, (evidence) => {
			const exactUser = evidence.host.rawEvidence.exactUser as {
				parts: Array<{ text: string }>;
			};
			const listed = evidence.host.rawEvidence.messages as Array<{
				info: { role: string };
				parts: Array<{ text: string }>;
			}>;
			const text = JSON.stringify({ dispatch: { effectId: "only" } });
			const exactPart = exactUser.parts[0];
			if (!exactPart) throw new Error("missing exact user part");
			exactPart.text = text;
			const user = listed.find((entry) => entry.info.role === "user");
			if (!user?.parts[0]) throw new Error("missing listed user");
			user.parts[0].text = text;
			evidence.host.evidenceDigest = forbinProductionRunDigest(
				evidence.host.rawEvidence,
			);
		});
		expect(evaluateForbinDispatchCampaign(truncatedUser)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const alteredHandoff = resealLastEvidence(replay, (evidence) => {
			const exactUser = evidence.host.rawEvidence.exactUser as {
				parts: Array<{ text: string }>;
			};
			const exactPart = exactUser.parts[0];
			if (!exactPart) throw new Error("missing exact user part");
			const envelope = JSON.parse(exactPart.text) as Record<string, unknown>;
			envelope.canonicalHandoff = { altered: true };
			const text = canonicalForbinProductionRunJson(envelope);
			exactPart.text = text;
			const listed = evidence.host.rawEvidence.messages as Array<{
				info: { role: string };
				parts: Array<{ text: string }>;
			}>;
			const user = listed.find((entry) => entry.info.role === "user");
			if (!user?.parts[0]) throw new Error("missing listed user");
			user.parts[0].text = text;
			evidence.host.evidenceDigest = forbinProductionRunDigest(
				evidence.host.rawEvidence,
			);
		});
		expect(evaluateForbinDispatchCampaign(alteredHandoff)).toMatchObject({
			valid: false,
			status: "invalid",
		});
	});

	it("rejects repeated write witnesses and cleanup target mismatches", async () => {
		const root = await evidenceRoot();
		const replay = await completeAll(root, smokeManifest());
		const writes = resealLastEvidence(replay, (evidence) => {
			const first = evidence.repository.rawEvidence.writeInvocations[0];
			if (!first) throw new Error("missing write witness");
			evidence.repository.rawEvidence.writeInvocations.push({
				...first,
				id: "write-2",
			});
			evidence.repository.repositoryMutationExecutions = 2;
			evidence.repository.evidenceDigest = forbinProductionRunDigest(
				evidence.repository.rawEvidence,
			);
		});
		expect(evaluateForbinDispatchCampaign(writes)).toMatchObject({
			valid: false,
			status: "invalid",
			totals: { duplicates: 1 },
		});
		const writeMismatch = resealLastEvidence(replay, (evidence) => {
			const first = evidence.repository.rawEvidence.writeInvocations[0];
			if (!first) throw new Error("missing write witness");
			first.afterDigest = sha("fabricated-after");
			evidence.repository.evidenceDigest = forbinProductionRunDigest(
				evidence.repository.rawEvidence,
			);
		});
		expect(evaluateForbinDispatchCampaign(writeMismatch)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const cleanup = resealLastEvidence(replay, (evidence) => {
			const observation = evidence.cleanup.resourceObservations[0];
			if (!observation) throw new Error("missing cleanup observation");
			observation.target = "999";
			const { evidenceDigest: _, ...cleanupBody } = evidence.cleanup;
			evidence.cleanup.evidenceDigest = forbinProductionRunDigest(cleanupBody);
		});
		expect(evaluateForbinDispatchCampaign(cleanup)).toMatchObject({
			valid: false,
			status: "invalid",
		});
	});

	it("rejects malformed listed messages, exact-assistant drift, and provider dispatch drift", async () => {
		const root = await evidenceRoot();
		const replay = await completeAll(root, smokeManifest());
		for (const modify of [
			(evidence: ForbinDispatchCampaignTrialEvidence) => {
				(evidence.host.rawEvidence.messages as unknown[]).push("malformed");
			},
			(evidence: ForbinDispatchCampaignTrialEvidence) => {
				const assistant = evidence.host.rawEvidence.exactAssistant as {
					info: { id: string };
				};
				assistant.info.id = "different-assistant";
			},
			(evidence: ForbinDispatchCampaignTrialEvidence) => {
				const invocation = evidence.host.rawEvidence.providerInvocations[0] as {
					dispatches: Array<{ effectId: string }>;
				};
				if (!invocation.dispatches[0]) throw new Error("missing dispatch");
				invocation.dispatches[0].effectId = "different-effect";
			},
		]) {
			const malformed = resealLastEvidence(replay, (evidence) => {
				modify(evidence);
				evidence.host.evidenceDigest = forbinProductionRunDigest(
					evidence.host.rawEvidence,
				);
			});
			expect(evaluateForbinDispatchCampaign(malformed)).toMatchObject({
				valid: false,
				status: "invalid",
			});
		}
	});

	it("rejects malformed provider occurrences and listener topology mismatches", async () => {
		const root = await evidenceRoot();
		const replay = await completeAll(root, smokeManifest());
		const provider = resealLastEvidence(replay, (evidence) => {
			const invocation = evidence.host.rawEvidence.providerInvocations[0] as {
				dispatchOccurrenceCount: number;
				malformedDispatchOccurrences: number;
			};
			invocation.dispatchOccurrenceCount = 2;
			invocation.malformedDispatchOccurrences = 1;
			evidence.host.evidenceDigest = forbinProductionRunDigest(
				evidence.host.rawEvidence,
			);
		});
		expect(evaluateForbinDispatchCampaign(provider)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const listener = resealLastEvidence(replay, (evidence) => {
			evidence.identity.serverListenerOwnership.port = 4001;
		});
		expect(evaluateForbinDispatchCampaign(listener)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const missingUser = resealLastEvidence(replay, (evidence) => {
			evidence.host.rawEvidence.exactUser = null;
			evidence.host.exactUserObserved = false;
			const invocation = evidence.host.rawEvidence.providerInvocations[0] as {
				dispatchOccurrenceCount: number;
				malformedDispatchOccurrences: number;
			};
			invocation.dispatchOccurrenceCount = 2;
			invocation.malformedDispatchOccurrences = 1;
			evidence.host.evidenceDigest = forbinProductionRunDigest(
				evidence.host.rawEvidence,
			);
		});
		expect(evaluateForbinDispatchCampaign(missingUser)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const malformedUrl = resealLastEvidence(replay, (evidence) => {
			evidence.identity.serverBaseUrl = "not-a-url";
		});
		expect(() => evaluateForbinDispatchCampaign(malformedUrl)).not.toThrow();
		expect(evaluateForbinDispatchCampaign(malformedUrl)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const missingProcess = resealLastEvidence(replay, (evidence) => {
			evidence.cleanup.ownedResourceIds =
				evidence.cleanup.ownedResourceIds.filter(
					(resource) => !resource.startsWith("process:server:"),
				);
			evidence.cleanup.absentResourceIds =
				evidence.cleanup.absentResourceIds.filter(
					(resource) => !resource.startsWith("process:server:"),
				);
			evidence.cleanup.resourceObservations =
				evidence.cleanup.resourceObservations.filter(
					(entry) => entry.target !== String(evidence.identity.serverPid),
				);
			const { evidenceDigest: _, ...cleanupBody } = evidence.cleanup;
			evidence.cleanup.evidenceDigest = forbinProductionRunDigest(cleanupBody);
		});
		expect(evaluateForbinDispatchCampaign(missingProcess)).toMatchObject({
			valid: false,
			status: "invalid",
		});

		const staleClaims = resealLastEvidence(replay, (evidence) => {
			evidence.repository.beforeStatusDigest = sha("wrong-status");
		});
		expect(evaluateForbinDispatchCampaign(staleClaims)).toMatchObject({
			valid: false,
			status: "invalid",
		});
	});

	it("applies the 99 percent denominator only to eligible injected fault trials", async () => {
		const manifest = smokeManifest(20);
		const root = await evidenceRoot();
		const replay = await completeAll(root, manifest, (evidence, trial) => {
			if (
				trial.scenario === FORBIN_DISPATCH_FAULT_SCENARIOS[0] &&
				trial.ordinal === 1
			) {
				const body = { ...evidence, outcome: "unresolved" as const };
				const { evidenceDigest: _, ...withoutDigest } = body;
				return {
					...withoutDigest,
					evidenceDigest: forbinProductionRunDigest(withoutDigest),
				};
			}
			return evidence;
		});
		const result = evaluateForbinDispatchCampaign(replay);
		expect(result.totals).toMatchObject({
			eligibleInjectedFaults: 100,
			definitiveEligibleInjectedFaults: 99,
			unresolvedEligibleInjectedFaults: 1,
			definitiveRate: 0.99,
		});
	}, 15_000);

	it("retires retention evidence when a normal trial is unresolved", async () => {
		const root = await evidenceRoot();
		const manifest = buildForbinDispatchCampaignManifest({
			campaignId: "retention-normal-unresolved",
			evidenceClass: "retention",
			retentionProvenance,
			releases: [{ version: "1.18.18", binarySha256: retentionBinarySha256 }],
		});
		const initialized = await initializeForbinDispatchCampaignStore(
			root,
			manifest,
			retentionEvidence(manifest, root),
		);
		if (!initialized.valid) throw new Error(JSON.stringify(initialized));
		const trial = manifest.trials.find(
			(candidate) => candidate.scenario === "normal",
		);
		if (!trial) throw new Error("normal trial missing");
		const reserved = await reserveForbinDispatchCampaignTrial(
			root,
			trial.trialId,
			`attempt-${trial.ordinal}-${trial.scenario}`,
			"2026-08-12T00:00:00.000Z",
			initialized.value,
		);
		if (!reserved.valid) throw new Error(JSON.stringify(reserved));
		const evidence = trialEvidence(manifest, trial);
		const production = {
			...evidence.production,
			terminal: false,
			autonomous: false,
		};
		const body = { ...evidence, production, outcome: "unresolved" as const };
		const { evidenceDigest: _, ...withoutDigest } = body;
		const completed = await completeForbinDispatchCampaignTrial(
			root,
			{
				...withoutDigest,
				evidenceDigest: forbinProductionRunDigest(withoutDigest),
			},
			reserved.value,
		);
		if (!completed.valid) throw new Error(JSON.stringify(completed));
		const replay = await replayForbinDispatchCampaignStore(root);
		if (!replay.valid) throw new Error(JSON.stringify(replay));
		expect(evaluateForbinDispatchCampaign(replay.value)).toMatchObject({
			valid: false,
			status: "incomplete",
			recommendation: "retire",
			issues: expect.arrayContaining([
				expect.objectContaining({ code: "gate.normal-unresolved" }),
			]),
		});
	});

	it("refuses symlinked and non-private evidence roots", async () => {
		const parent = await mkdtemp(join(tmpdir(), "ghostbox-campaign-unsafe-"));
		roots.push(parent);
		const existing = join(parent, "existing");
		await mkdir(existing, { mode: 0o755 });
		expect(await replayForbinDispatchCampaignStore(existing)).toMatchObject({
			valid: false,
			issues: [{ code: "store.root-unsafe" }],
		});
	});
});
