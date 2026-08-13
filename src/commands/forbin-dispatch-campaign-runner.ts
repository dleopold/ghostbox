import { type ChildProcess, execFile, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { constants } from "node:fs";
import {
	chmod,
	mkdir,
	mkdtemp,
	open,
	readFile,
	readdir,
	readlink,
	realpath,
	rm,
	stat,
	writeFile,
} from "node:fs/promises";
import {
	type IncomingMessage,
	type ServerResponse,
	createServer,
} from "node:http";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { promisify } from "node:util";
import {
	type ForbinDispatchCampaignTrial,
	type ForbinDispatchCampaignTrialEvidence,
	type ForbinDispatchCampaignWriter,
	completeForbinDispatchCampaignTrial,
	replayForbinDispatchCampaignStore,
	reserveForbinDispatchCampaignTrial,
} from "./forbin-dispatch-campaign.js";
import {
	type ForbinDispatchRetentionAcquisitionPlan,
	type ForbinDispatchRetentionAuthorization,
	type ForbinDispatchRetentionVerifiedInventory,
	validateForbinDispatchRetentionAuthorization,
} from "./forbin-dispatch-retention.js";
import {
	type ForbinProductionWorkerResult,
	canonicalForbinProductionRunJson,
	decodeForbinProductionWorkerResult,
	forbinProductionRunDigest,
} from "./forbin-production-run-protocol.js";
import { inspectForbinProductionRun } from "./forbin-run-store.js";
import { isSupportedOpencodeProductionVersion } from "./opencode-production-compatibility.js";

export const FORBIN_DISPATCH_CAMPAIGN_RUNNER_VERSION = 1;

const execute = promisify(execFile);
const PROCESS_TIMEOUT_MS = 45_000;
const HTTP_TIMEOUT_MS = 5_000;
const POLL_INTERVAL_MS = 25;
const POLL_TIMEOUT_MS = 15_000;
const MAX_PROCESS_OUTPUT_BYTES = 256 * 1024;

export interface ForbinDispatchLiveTrialOptions {
	evidenceRoot: string;
	trialId: string;
	opencodeBin: string;
	ghostboxEntry: string;
	keepRuntimeRoot?: boolean;
	executionObserver?: (
		stage:
			| "reservation-durable"
			| "version-execution"
			| "server-start"
			| "session-create",
	) => void | Promise<void>;
}

export interface ForbinDispatchRetentionLiveTrialOptions
	extends ForbinDispatchLiveTrialOptions {
	plan: ForbinDispatchRetentionAcquisitionPlan;
	inventory: ForbinDispatchRetentionVerifiedInventory;
	authorization: ForbinDispatchRetentionAuthorization;
	writer?: ForbinDispatchCampaignWriter;
}

interface ProviderInvocation {
	id: string;
	requestDigest: string;
	dispatches: DispatchIdentity[];
	dispatchOccurrenceCount: number;
	malformedDispatchOccurrences: number;
}

interface WriteInvocation {
	id: string;
	kind: "repository-file";
	path: string;
	beforeDigest: string;
	afterDigest: string;
	startedAt: string;
	completedAt: string;
}

interface DispatchIdentity {
	effectId: string;
	runId: string;
	generation: number;
	taskId: string;
	role: string;
	purpose: string;
	payloadDigest: string;
}

interface ProviderControl {
	hold: boolean;
	release: (() => void) | null;
	gate: Promise<void> | null;
}

interface ProxyObservation {
	method: string;
	path: string;
	mode: ForbinDispatchCampaignTrial["scenario"];
	forwarded: boolean;
	upstreamStatus: number | null;
	upstreamBody: string | null;
	responseDelivered: boolean;
	exactAdmissionObserved: boolean;
	reconciliationObserved: boolean;
	restartedController: boolean;
	responseDelayMs: number | null;
	requestMessageId: string | null;
	error: string | null;
}

interface ProxyControl {
	scenario: ForbinDispatchCampaignTrial["scenario"];
	opencodeBaseUrl: string;
	repository: string;
	dispatchObserved: boolean;
	restartController: (() => void) | null;
	observations: ProxyObservation[];
}

interface RunningServer {
	port: number;
	close(): Promise<void>;
}

interface RunningChild {
	pid: number;
	startedAt: string;
	stdoutTail(): string;
	stderrTail(): string;
	stop(signal?: NodeJS.Signals): Promise<void>;
}

interface ControllerResult {
	pid: number;
	startedAt: string;
	exitCode: number | null;
	stdout: string;
	stderr: string;
	killed: boolean;
}

export async function runForbinDispatchCampaignLiveTrial(
	options: ForbinDispatchLiveTrialOptions,
): Promise<ForbinDispatchCampaignTrialEvidence> {
	return runLiveTrial(options, "smoke");
}

export async function runForbinDispatchRetentionLiveTrial(
	options: ForbinDispatchRetentionLiveTrialOptions,
): Promise<ForbinDispatchCampaignTrialEvidence> {
	for (const [name, path] of [
		["evidence root", options.evidenceRoot],
		["OpenCode binary", options.opencodeBin],
		["Ghostbox entry", options.ghostboxEntry],
	] as const) {
		if (!path.startsWith("/")) throw new Error(`${name} must be absolute.`);
	}
	const replay = options.writer
		? { valid: true as const, value: { manifest: options.writer.manifest } }
		: await replayForbinDispatchCampaignStore(options.evidenceRoot);
	if (!replay.valid) throw new Error(formatIssues(replay.issues));
	const authorizationIssues =
		await validateForbinDispatchRetentionAuthorization({
			authorization: options.authorization,
			plan: options.plan,
			inventory: options.inventory,
			manifest: replay.value.manifest,
			ghostboxEntry: options.ghostboxEntry,
			evidenceRoot: options.evidenceRoot,
		});
	if (authorizationIssues.length > 0)
		throw new Error(authorizationIssues.join("\n"));
	const trial = replay.value.manifest.trials.find(
		(candidate) => candidate.trialId === options.trialId,
	);
	const verifiedRelease = trial
		? options.inventory.releases.find(
				(release) => release.version === trial.releaseVersion,
			)
		: null;
	if (!trial || !verifiedRelease)
		throw new Error(
			"Trial is not bound to the exact verified release inventory.",
		);
	const binaryRealpath = await realpath(options.opencodeBin);
	if (binaryRealpath !== verifiedRelease.binaryPath)
		throw new Error(
			"OpenCode binary path is not the exact verified inventory path.",
		);
	return runLiveTrial(options, "retention", options.writer);
}

async function runLiveTrial(
	options: ForbinDispatchLiveTrialOptions,
	expectedEvidenceClass: "smoke" | "retention",
	writer?: ForbinDispatchCampaignWriter,
): Promise<ForbinDispatchCampaignTrialEvidence> {
	for (const [name, path] of [
		["evidence root", options.evidenceRoot],
		["OpenCode binary", options.opencodeBin],
		["Ghostbox entry", options.ghostboxEntry],
	] as const) {
		if (!path.startsWith("/")) throw new Error(`${name} must be absolute.`);
	}
	const replay = writer
		? {
				valid: true as const,
				value: { manifest: writer.manifest, receipt: writer.receipt },
			}
		: await replayForbinDispatchCampaignStore(options.evidenceRoot);
	if (!replay.valid) throw new Error(formatIssues(replay.issues));
	const manifest = replay.value.manifest;
	if (manifest.evidenceClass !== expectedEvidenceClass) {
		throw new Error(
			expectedEvidenceClass === "smoke"
				? "This bounded runner accepts only a separately identified smoke manifest; use the approval-bound retention launcher for retention evidence."
				: "The approval-bound retention launcher accepts only a retention manifest.",
		);
	}
	const trial = manifest.trials.find(
		(candidate) => candidate.trialId === options.trialId,
	);
	if (!trial)
		throw new Error("Trial ID is not present in the exact campaign manifest.");
	const [binaryRealpath, ghostboxRealpath] = await Promise.all([
		realpath(options.opencodeBin),
		realpath(options.ghostboxEntry),
	]);
	const [binaryBytes, ghostboxSha256] = await Promise.all([
		readFile(binaryRealpath),
		fileSha256(ghostboxRealpath),
	]);
	const binarySha256 = createHash("sha256").update(binaryBytes).digest("hex");
	if (binarySha256 !== trial.binarySha256) {
		throw new Error("OpenCode binary digest does not match the manifest.");
	}
	const attemptId = `attempt-${randomUUID()}`;
	const reserved = writer
		? await writer.reserve(trial.trialId, attemptId, new Date().toISOString())
		: await reserveForbinDispatchCampaignTrial(
				options.evidenceRoot,
				trial.trialId,
				attemptId,
				new Date().toISOString(),
				replay.value.receipt,
			);
	if (!reserved.valid) throw new Error(formatIssues(reserved.issues));
	const reservedReceipt = reserved.value;
	await options.executionObserver?.("reservation-durable");
	let pinnedBinary: Awaited<
		ReturnType<typeof createImmutableBinarySnapshot>
	> | null = null;
	let commandVersion = "";
	let runtimeRoot: string | null = null;
	let repository = "";
	let home = "";
	let xdg = { config: "", data: "", cache: "", state: "" };
	const providerInvocations: ProviderInvocation[] = [];
	const writeInvocations: WriteInvocation[] = [];
	const providerControl: ProviderControl = {
		hold: false,
		release: null,
		gate: null,
	};
	let provider: RunningServer | null = null;
	let proxy: RunningServer | null = null;
	let opencode: RunningChild | null = null;
	let controllerProcess: ChildProcess | null = null;
	let evidence: ForbinDispatchCampaignTrialEvidence | null = null;
	let opencodePid: number | null = null;
	let opencodePort: number | null = null;
	let proxyPort: number | null = null;
	let providerPort: number | null = null;
	const controllerExecutions: ControllerResult[] = [];
	let ownedResourceIds: string[] = [];
	try {
		pinnedBinary = await createImmutableBinarySnapshot(binaryBytes);
		await options.executionObserver?.("version-execution");
		commandVersion = await commandOutputFromPinnedFile(
			pinnedBinary.fd,
			["--version"],
			process.env,
		);
		if (
			commandVersion.trim() !== trial.releaseVersion ||
			!isSupportedOpencodeProductionVersion(commandVersion.trim())
		) {
			throw new Error(
				"OpenCode reported version does not match the manifest and compatibility policy.",
			);
		}
		runtimeRoot = await mkdtemp(join(tmpdir(), "ghostbox-dispatch-campaign-"));
		repository = join(runtimeRoot, "repository");
		home = join(runtimeRoot, "home");
		xdg = {
			config: join(runtimeRoot, "xdg-config"),
			data: join(runtimeRoot, "xdg-data"),
			cache: join(runtimeRoot, "xdg-cache"),
			state: join(runtimeRoot, "xdg-state"),
		};
		await Promise.all([
			mkdir(repository),
			mkdir(home),
			mkdir(xdg.config),
			mkdir(xdg.data),
			mkdir(xdg.cache),
			mkdir(xdg.state),
		]);
		await prepareForbinDispatchCampaignConfigIsolation(xdg.config);
		provider = await startProvider(
			providerInvocations,
			writeInvocations,
			providerControl,
			repository,
		);
		providerPort = provider.port;
		const isolatedEnv = isolatedEnvironment(home, xdg, provider.port);
		await initializeRepository(repository, isolatedEnv);
		opencodePort = await reservePort();
		const opencodeBaseUrl = `http://127.0.0.1:${opencodePort}`;
		const proxyControl: ProxyControl = {
			scenario: trial.scenario,
			opencodeBaseUrl,
			repository,
			dispatchObserved: false,
			restartController: null,
			observations: [],
		};
		proxy = await startFaultProxy(proxyControl);
		proxyPort = proxy.port;
		await options.executionObserver?.("server-start");
		opencode = await startOpencode(
			pinnedBinary.fd,
			opencodePort,
			repository,
			isolatedEnv,
		);
		opencodePid = opencode.pid;
		const health = await getJson(opencodeBaseUrl, "/global/health", repository);
		if (
			!record(health) ||
			health.healthy !== true ||
			health.version !== trial.releaseVersion
		) {
			throw new Error(
				"OpenCode health identity does not match the manifest release.",
			);
		}
		const agents = await getJson(opencodeBaseUrl, "/agent", repository);
		const serverListenerOwnership = await observeListenerOwnership(
			opencode.pid,
			opencodePort,
		);
		const campaignRoles = Array.isArray(agents)
			? agents.filter(
					(agent) => record(agent) && agent.name === "gb-task-runner",
				)
			: [];
		if (
			campaignRoles.length !== 1 ||
			!record(campaignRoles[0]) ||
			!(["subagent", "all"] as unknown[]).includes(campaignRoles[0].mode)
		) {
			throw new Error(
				`Isolated OpenCode server does not expose exactly one supported gb-task-runner role: ${JSON.stringify(agents).slice(0, 4096)}`,
			);
		}
		await options.executionObserver?.("session-create");
		const parentSession = await postJson(
			opencodeBaseUrl,
			"/session",
			repository,
			{
				title: `Ghostbox campaign ${trial.trialId}`,
			},
		);
		if (!record(parentSession) || typeof parentSession.id !== "string") {
			throw new Error("Campaign parent session could not be established.");
		}
		const parentSessionId = parentSession.id;
		const before = await repositoryEvidence(repository, isolatedEnv);
		const runId = `campaign-${trial.trialId.slice(-40)}`;
		if (trial.scenario === "controller-restart-during-reconciliation") {
			providerControl.hold = true;
			providerControl.gate = new Promise<void>((resolveGate) => {
				providerControl.release = resolveGate;
			});
		}
		const freshInput = productionEnvelope({
			kind: "fresh",
			runId,
			parentSessionId,
			serverBaseUrl: `http://127.0.0.1:${proxy.port}`,
		});
		const freshPromise = spawnController(
			ghostboxRealpath,
			repository,
			freshInput,
			isolatedEnv,
			(process) => {
				controllerProcess = process;
			},
		);
		proxyControl.restartController = () => {
			if (controllerProcess && controllerProcess.exitCode === null) {
				controllerProcess.kill("SIGKILL");
			}
		};
		const freshResult = await freshPromise;
		controllerExecutions.push(freshResult);
		if (trial.scenario === "delayed-response") {
			await waitFor(() =>
				proxyControl.observations.some(
					(item) =>
						item.path.endsWith("/prompt_async") &&
						typeof item.responseDelayMs === "number" &&
						item.responseDelayMs >= 10_000,
				),
			);
		}
		let resumeResult: ControllerResult | null = null;
		if (trial.scenario === "controller-restart-during-reconciliation") {
			providerControl.release?.();
			providerControl.hold = false;
			await waitFor(() => providerInvocations.length === 1);
			await waitForTerminalAssistant(opencodeBaseUrl, repository, runId);
			resumeResult = await spawnController(
				ghostboxRealpath,
				repository,
				productionEnvelope({
					kind: "named-resume",
					runId,
					parentSessionId,
					serverBaseUrl: `http://127.0.0.1:${proxy.port}`,
				}),
				isolatedEnv,
			);
			controllerExecutions.push(resumeResult);
		}

		const inspected = await inspectForbinProductionRun(repository, runId);
		if (!inspected.valid) {
			throw new Error(
				`${formatIssues(inspected.issues)}; controller stdout=${freshResult.stdout.slice(-4096)} stderr=${freshResult.stderr.slice(-4096)}`,
			);
		}
		const events = inspected.value.events;
		const dispatchEffects = events.flatMap((event) =>
			record(event) &&
			event.type === "effect.intent-recorded" &&
			record(event.effect) &&
			event.effect.kind === "worker.dispatch"
				? [event.effect]
				: [],
		);
		const reconcileIntents = events.filter(
			(event) =>
				record(event) &&
				event.type === "effect.intent-recorded" &&
				record(event.effect) &&
				event.effect.kind === "worker.reconcile",
		);
		const dispatchObservations = events.filter(
			(event) =>
				record(event) &&
				event.type === "effect.observed" &&
				record(event.observation) &&
				event.observation.kind === "worker.dispatch",
		);
		const reconcileObservations = events.filter(
			(event) =>
				record(event) &&
				event.type === "effect.observed" &&
				record(event.observation) &&
				event.observation.kind === "worker.reconcile",
		);
		const childSessionId = dispatchEffects.find(
			(effect) => typeof effect.sessionId === "string",
		)?.sessionId as string | undefined;
		const messageId = dispatchEffects.find(
			(effect) => typeof effect.messageId === "string",
		)?.messageId as string | undefined;
		await waitForHostSettlement(
			opencodeBaseUrl,
			repository,
			childSessionId ?? null,
			messageId ?? null,
			trial.scenario,
			providerInvocations,
		);
		const host = await collectHostEvidence(
			opencodeBaseUrl,
			repository,
			childSessionId ?? null,
			messageId ?? null,
			providerInvocations,
			proxyControl.observations,
		);
		if (
			host.canonicalUserMessages === 1 &&
			host.assistantRoots === 1 &&
			host.providerInvocations === 0
		) {
			throw new Error(
				`OpenCode persisted an assistant root but never contacted the isolated provider; stdout=${opencode.stdoutTail()} stderr=${opencode.stderrTail()}`,
			);
		}
		const after = await repositoryEvidence(repository, isolatedEnv);
		const faultWitness = faultWitnessFor(trial, proxyControl.observations);
		const resultStatuses = [freshResult, resumeResult].flatMap((result) =>
			result ? parseControllerStatus(result.stdout) : [],
		);
		const workerTerminal = terminalWorkerWitness(
			events,
			host.rawEvidence.exactAssistant,
			messageId ?? null,
			runId,
		);
		const postAdmission = host.exactUserObserved;
		const outcome =
			trial.scenario === "connection-loss-before-observed-admission" &&
			faultWitness.injected &&
			!host.exactUserObserved &&
			!proxyControl.observations.some(
				(item) => item.path.endsWith("/prompt_async") && item.forwarded,
			)
				? ("definitive-not-admitted" as const)
				: workerTerminal
					? ("definitive-terminal" as const)
					: faultWitness.injected
						? ("unresolved" as const)
						: ("infrastructure-invalid" as const);
		const repositoryMutations = changedFiles(before.files, after.files);
		const taskStateWrites = 0;
		ownedResourceIds = [
			`path:pinned-binary-root:${pinnedBinary.root}`,
			`path:runtime-root:${runtimeRoot}`,
			`process:opencode:${opencode.pid}`,
			`listener:opencode:127.0.0.1:${opencodePort}`,
			`listener:fault-proxy:127.0.0.1:${proxy.port}`,
			`listener:local-provider:127.0.0.1:${provider.port}`,
			...controllerExecutions.map(
				(result) => `process:controller:${result.pid}`,
			),
		];
		const body = {
			version: 1 as const,
			trialId: trial.trialId,
			attemptId,
			manifestDigest: manifest.manifestDigest,
			coordinate: coordinate(trial),
			identity: {
				opencodeBinaryRealpath: binaryRealpath,
				opencodeBinarySha256: binarySha256,
				opencodeCommandVersion: commandVersion.trim(),
				opencodeHealthVersion: String(health.version),
				ghostboxEntryRealpath: ghostboxRealpath,
				ghostboxEntrySha256: ghostboxSha256,
				serverPid: opencode.pid,
				serverStartedAt: opencode.startedAt,
				serverBaseUrl: opencodeBaseUrl,
				serverListenerOwnership,
				parentSessionId,
				runId,
				messageId: messageId ?? null,
			},
			fault: {
				scenario: trial.scenario,
				armed: trial.scenario !== "normal",
				injected: faultWitness.injected,
				boundary: faultWitness.boundary,
				witnessDigest: forbinProductionRunDigest(proxyControl.observations),
			},
			production: {
				freshExitCode: freshResult.exitCode,
				resumeExitCode: resumeResult?.exitCode ?? null,
				resultStatuses,
				journalDigest: forbinProductionRunDigest(events),
				journalEventCount: events.length,
				journalEvents: events,
				dispatchIntentCount: dispatchEffects.length,
				dispatchObservationCount: dispatchObservations.length,
				reconcileIntentCount: reconcileIntents.length,
				reconcileObservationCount: reconcileObservations.length,
				dispatchMessageIds: dispatchEffects.flatMap((effect) =>
					typeof effect.messageId === "string" ? [effect.messageId] : [],
				),
				terminal: workerTerminal,
				autonomous:
					trial.scenario === "controller-restart-during-reconciliation"
						? resumeResult !== null && workerTerminal
						: postAdmission
							? workerTerminal
							: outcome === "definitive-not-admitted",
				controllerExecutions: controllerExecutions.map((result, index) => ({
					kind: index === 0 ? ("fresh" as const) : ("named-resume" as const),
					pid: result.pid,
					startedAt: result.startedAt,
					exitCode: result.exitCode,
					killed: result.killed,
				})),
			},
			host,
			repository: {
				beforeHead: before.head,
				afterHead: after.head,
				beforeStatusDigest: forbinProductionRunDigest(before.status),
				afterStatusDigest: forbinProductionRunDigest(after.status),
				beforeTaskFingerprint: forbinProductionRunDigest(before.task),
				afterTaskFingerprint: forbinProductionRunDigest(after.task),
				taskStateWrites,
				repositoryMutationExecutions: writeInvocations.length,
				mutationPaths: repositoryMutations,
				rawEvidence: {
					beforeStatus: before.status,
					afterStatus: after.status,
					beforeTask: before.task,
					afterTask: after.task,
					backlogWriteInvocations: [],
					writeInvocations: structuredClone(writeInvocations),
					beforeFiles: before.files,
					afterFiles: after.files,
				},
				evidenceDigest: forbinProductionRunDigest({
					beforeStatus: before.status,
					afterStatus: after.status,
					beforeTask: before.task,
					afterTask: after.task,
					backlogWriteInvocations: [],
					writeInvocations: structuredClone(writeInvocations),
					beforeFiles: before.files,
					afterFiles: after.files,
				}),
			},
			cleanup: {
				ownedResourceIds,
				absentResourceIds: [] as string[],
				resourceObservations: [],
				evidenceRootRetained: true as const,
				complete: false,
				evidenceDigest: forbinProductionRunDigest({ status: "pending" }),
			},
			outcome,
			eligible: trial.scenario !== "normal" && faultWitness.injected,
			completedAt: new Date().toISOString(),
		};
		evidence = { ...body, evidenceDigest: forbinProductionRunDigest(body) };
	} finally {
		providerControl.release?.();
		const activeController = controllerProcess as ChildProcess | null;
		if (activeController && activeController.exitCode === null) {
			activeController.kill("SIGKILL");
		}
		await Promise.allSettled([
			opencode?.stop(),
			proxy?.close(),
			provider?.close(),
		]);
		await pinnedBinary?.close().catch(() => undefined);
		if (runtimeRoot && !options.keepRuntimeRoot) {
			await rm(runtimeRoot, { recursive: true, force: true });
		}
	}
	if (!evidence || !reservedReceipt) {
		throw new Error(
			"Live trial stopped before complete reproducible evidence was assembled.",
		);
	}
	const observedAt = new Date().toISOString();
	const resourceObservations = [
		{
			resourceId: ownedResourceIds[0] as string,
			kind: "path" as const,
			target: pinnedBinary?.root ?? "",
			absent: pinnedBinary !== null && (await pathAbsent(pinnedBinary.root)),
			observedAt,
		},
		{
			resourceId: ownedResourceIds[1] as string,
			kind: "path" as const,
			target: runtimeRoot ?? "",
			absent:
				runtimeRoot !== null &&
				(options.keepRuntimeRoot ? false : await pathAbsent(runtimeRoot)),
			observedAt,
		},
		{
			resourceId: ownedResourceIds[2] as string,
			kind: "process" as const,
			target: String(opencodePid),
			absent: opencodePid !== null && !processAlive(opencodePid),
			observedAt,
		},
		{
			resourceId: ownedResourceIds[3] as string,
			kind: "listener" as const,
			target: `127.0.0.1:${opencodePort}`,
			absent: opencodePort !== null && (await portClosed(opencodePort)),
			observedAt,
		},
		{
			resourceId: ownedResourceIds[4] as string,
			kind: "listener" as const,
			target: `127.0.0.1:${proxyPort}`,
			absent: proxyPort !== null && (await portClosed(proxyPort)),
			observedAt,
		},
		{
			resourceId: ownedResourceIds[5] as string,
			kind: "listener" as const,
			target: `127.0.0.1:${providerPort}`,
			absent: providerPort !== null && (await portClosed(providerPort)),
			observedAt,
		},
		...controllerExecutions.map((result, index) => ({
			resourceId: ownedResourceIds[index + 6] as string,
			kind: "process" as const,
			target: String(result.pid),
			absent: !processAlive(result.pid),
			observedAt,
		})),
	];
	const absentResourceIds = resourceObservations
		.filter((entry) => entry.absent)
		.map((entry) => entry.resourceId);
	const cleanupComplete = absentResourceIds.length === ownedResourceIds.length;
	const cleanup = {
		...evidence.cleanup,
		absentResourceIds,
		resourceObservations,
		complete: cleanupComplete,
		evidenceDigest: "",
	};
	const { evidenceDigest: _cleanupDigest, ...cleanupBody } = cleanup;
	cleanup.evidenceDigest = forbinProductionRunDigest(cleanupBody);
	const { evidenceDigest: _, ...priorBody } = evidence;
	const completedEvidenceBody = { ...priorBody, cleanup };
	const completedEvidence = {
		...completedEvidenceBody,
		evidenceDigest: forbinProductionRunDigest(completedEvidenceBody),
	};
	const completed = writer
		? await writer.complete(completedEvidence)
		: await completeForbinDispatchCampaignTrial(
				options.evidenceRoot,
				completedEvidence,
				reservedReceipt,
			);
	if (!completed.valid) throw new Error(formatIssues(completed.issues));
	return completedEvidence;
}

function productionEnvelope(input: {
	kind: "fresh" | "named-resume";
	runId: string;
	parentSessionId: string;
	serverBaseUrl: string;
}) {
	return {
		version: 1,
		serverBaseUrl: input.serverBaseUrl,
		authorization: {
			currentUserInstruction: `Execute TASK-1 in disposable campaign run ${input.runId}`,
			approvedAt: new Date().toISOString(),
		},
		request:
			input.kind === "fresh"
				? {
						kind: "fresh",
						runId: input.runId,
						requestedTaskIds: ["TASK-1"],
						modes: {
							reviewMode: "off",
							splitMode: "off",
							repairMode: "off",
						},
						parentSessionId: input.parentSessionId,
					}
				: {
						kind: "named-resume",
						runId: input.runId,
						parentSessionId: input.parentSessionId,
					},
		ownerDecision: null,
	};
}

async function spawnController(
	entry: string,
	repository: string,
	input: unknown,
	env: NodeJS.ProcessEnv,
	onSpawn?: (child: ReturnType<typeof spawn>) => void,
): Promise<ControllerResult> {
	return new Promise((complete, reject) => {
		const startedAt = new Date().toISOString();
		const child = spawn(
			process.execPath,
			[entry, "loop", "execute", "--input", JSON.stringify(input)],
			{
				cwd: repository,
				env,
				stdio: ["ignore", "pipe", "pipe"],
			},
		);
		onSpawn?.(child);
		let stdout = "";
		let stderr = "";
		let killed = false;
		const timer = setTimeout(() => {
			killed = true;
			child.kill("SIGKILL");
		}, PROCESS_TIMEOUT_MS);
		child.stdout?.on("data", (chunk: Buffer) => {
			stdout = boundedAppend(stdout, chunk.toString("utf8"));
		});
		child.stderr?.on("data", (chunk: Buffer) => {
			stderr = boundedAppend(stderr, chunk.toString("utf8"));
		});
		child.once("error", (error) => {
			clearTimeout(timer);
			reject(error);
		});
		child.once("exit", (code, signal) => {
			clearTimeout(timer);
			complete({
				pid: child.pid as number,
				startedAt,
				exitCode: code,
				stdout,
				stderr,
				killed: killed || signal === "SIGKILL",
			});
		});
	});
}

async function startProvider(
	invocations: ProviderInvocation[],
	writes: WriteInvocation[],
	control: ProviderControl,
	repository: string,
): Promise<RunningServer> {
	return startHttpServer(async (request, response) => {
		const pathname = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
		if (request.method === "GET" && pathname === "/v1/models") {
			return json(response, 200, {
				object: "list",
				data: [{ id: "campaign-model", object: "model" }],
			});
		}
		if (request.method !== "POST" || pathname !== "/v1/chat/completions") {
			return json(response, 404, { error: "not found" });
		}
		const raw = await readBody(request);
		const parsed = JSON.parse(raw.toString("utf8")) as unknown;
		const topology = extractDispatchTopology(parsed);
		invocations.push({
			id: randomUUID(),
			requestDigest: sha256(raw),
			dispatches: topology.dispatches,
			dispatchOccurrenceCount: topology.occurrences,
			malformedDispatchOccurrences: topology.malformed,
		});
		if (control.hold && control.gate) await control.gate;
		if (
			topology.occurrences !== 1 ||
			topology.malformed !== 0 ||
			topology.dispatches.length !== 1
		)
			return json(response, 500, {
				error: "exactly one dispatch identity required",
			});
		const dispatch = topology.dispatches[0] as DispatchIdentity;
		const writePath = join(repository, "owned.txt");
		const beforeBytes = await readFile(writePath);
		const startedAt = new Date().toISOString();
		const afterBytes = Buffer.from(
			`${beforeBytes.toString("utf8")}worker ${dispatch.effectId}\n`,
			"utf8",
		);
		await writeFile(writePath, afterBytes);
		writes.push({
			id: randomUUID(),
			kind: "repository-file",
			path: "owned.txt",
			beforeDigest: sha256(beforeBytes),
			afterDigest: sha256(afterBytes),
			startedAt,
			completedAt: new Date().toISOString(),
		});
		const result = {
			version: 2,
			resultId: `${dispatch.effectId}:campaign-result`,
			effectId: dispatch.effectId,
			runId: dispatch.runId,
			generation: dispatch.generation,
			taskId: dispatch.taskId,
			role: dispatch.role,
			purpose: dispatch.purpose,
			payloadDigest: dispatch.payloadDigest,
			status: "blocked",
			controlDigest: forbinProductionRunDigest({
				campaign: dispatch.effectId,
				kind: "control",
			}),
			progressDigest: forbinProductionRunDigest({
				campaign: dispatch.effectId,
				kind: "progress",
			}),
			receiptDigest: null,
			writeBoundary: "crossed",
			writesObserved: true,
			recoveryEvidence: null,
		};
		const content = canonicalForbinProductionRunJson(result);
		response.writeHead(200, {
			"content-type": "text/event-stream",
			"cache-control": "no-cache",
			connection: "keep-alive",
		});
		const common = {
			id: `chatcmpl-${randomUUID()}`,
			object: "chat.completion.chunk",
			created: Math.floor(Date.now() / 1000),
			model: "campaign-model",
		};
		response.write(
			`data: ${JSON.stringify({ ...common, choices: [{ index: 0, delta: { role: "assistant", content }, finish_reason: null }] })}\n\n`,
		);
		response.write(
			`data: ${JSON.stringify({ ...common, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })}\n\n`,
		);
		response.end("data: [DONE]\n\n");
	});
}

async function startFaultProxy(control: ProxyControl): Promise<RunningServer> {
	return startHttpServer(async (request, response) => {
		const url = new URL(request.url ?? "/", control.opencodeBaseUrl);
		const isDispatch =
			request.method === "POST" && url.pathname.endsWith("/prompt_async");
		const isReconciliationRead =
			control.dispatchObserved &&
			request.method === "GET" &&
			url.pathname.includes("/message");
		const observation: ProxyObservation = {
			method: request.method ?? "GET",
			path: url.pathname,
			mode: control.scenario,
			forwarded: false,
			upstreamStatus: null,
			upstreamBody: null,
			responseDelivered: false,
			exactAdmissionObserved: false,
			reconciliationObserved: isReconciliationRead,
			restartedController: false,
			responseDelayMs: null,
			requestMessageId: null,
			error: null,
		};
		control.observations.push(observation);
		const body = await readBody(request);
		if (isDispatch) observation.requestMessageId = requestMessageId(body);
		if (
			isDispatch &&
			control.scenario === "connection-loss-before-observed-admission"
		) {
			response.destroy();
			return;
		}
		observation.forwarded = true;
		const upstream = fetch(url, {
			method: request.method,
			headers: request.headers as Record<string, string>,
			body: body.length === 0 ? undefined : body,
			signal: AbortSignal.timeout(HTTP_TIMEOUT_MS * 3),
		});
		if (isDispatch) control.dispatchObserved = true;
		if (
			isDispatch &&
			control.scenario === "connection-loss-after-admission-before-response"
		) {
			const messageId = observation.requestMessageId;
			if (messageId) {
				await waitForExactMessage(
					control.opencodeBaseUrl,
					control.repository,
					url.pathname,
					messageId,
				);
				observation.exactAdmissionObserved = true;
			}
			response.destroy();
			void upstream.then(
				(result) => {
					observation.upstreamStatus = result.status;
				},
				(error: unknown) => {
					observation.error = boundedError(error);
				},
			);
			return;
		}
		const result = await upstream;
		observation.upstreamStatus = result.status;
		const resultBody = Buffer.from(await result.arrayBuffer());
		observation.upstreamBody = resultBody.toString("utf8").slice(0, 4096);
		if (isDispatch && control.scenario === "delayed-response") {
			observation.exactAdmissionObserved = true;
			const delayStartedAt = Date.now();
			await delay(11_000);
			observation.responseDelayMs = Date.now() - delayStartedAt;
		}
		if (isDispatch && control.scenario === "response-reset") {
			observation.exactAdmissionObserved = true;
			response.destroy();
			return;
		}
		if (
			isReconciliationRead &&
			control.scenario === "controller-restart-during-reconciliation" &&
			!control.observations.some((item) => item.restartedController)
		) {
			observation.restartedController = true;
			control.restartController?.();
		}
		const responseHeaders = Object.fromEntries(
			[...result.headers.entries()].filter(
				([name]) =>
					!["content-encoding", "content-length", "transfer-encoding"].includes(
						name.toLowerCase(),
					),
			),
		);
		responseHeaders["content-length"] = String(resultBody.length);
		response.writeHead(result.status, responseHeaders);
		response.end(resultBody);
		observation.responseDelivered = true;
	});
}

async function startOpencode(
	binaryFd: number,
	port: number,
	repository: string,
	env: NodeJS.ProcessEnv,
): Promise<RunningChild> {
	const startedAt = new Date().toISOString();
	const child = spawn(
		"/proc/self/fd/3",
		[
			"serve",
			"--pure",
			"--hostname",
			"127.0.0.1",
			"--port",
			String(port),
			"--log-level",
			"DEBUG",
		],
		{ cwd: repository, env, stdio: ["ignore", "pipe", "pipe", binaryFd] },
	);
	const stdout = boundedStream(child.stdout);
	const stderr = boundedStream(child.stderr);
	await waitFor(async () => {
		if (child.exitCode !== null)
			throw new Error(`OpenCode exited: ${stdout()} ${stderr()}`);
		try {
			const health = await getJson(
				`http://127.0.0.1:${port}`,
				"/global/health",
				repository,
			);
			return record(health) && health.healthy === true;
		} catch {
			return false;
		}
	});
	return {
		pid: child.pid as number,
		startedAt,
		stdoutTail: stdout,
		stderrTail: stderr,
		async stop(signal = "SIGTERM") {
			if (child.exitCode !== null || child.signalCode !== null) return;
			child.kill(signal);
			await Promise.race([once(child, "exit"), delay(3_000)]);
			if (child.exitCode === null && child.signalCode === null) {
				child.kill("SIGKILL");
				await once(child, "exit");
			}
		},
	};
}

async function initializeRepository(
	repository: string,
	env: NodeJS.ProcessEnv,
) {
	await execute("git", ["init", "--quiet"], { cwd: repository, env });
	await writeFile(join(repository, ".gitignore"), ".gb/forbin/\n", "utf8");
	await writeFile(join(repository, "owned.txt"), "campaign baseline\n", "utf8");
	await mkdir(join(repository, ".backlog", "tasks"), { recursive: true });
	await writeFile(
		join(repository, ".backlog", "config.yml"),
		[
			'project_name: "ghostbox-campaign"',
			'default_status: "To Do"',
			'statuses: ["To Do", "In Progress", "Done"]',
			"labels: []",
			"auto_commit: false",
			'task_prefix: "task"',
			"",
		].join("\n"),
		"utf8",
	);
	await writeFile(
		join(
			repository,
			".backlog",
			"tasks",
			"task-campaign - Disposable-campaign-task.md",
		),
		[
			"---",
			"id: TASK-1",
			"title: Disposable campaign task",
			"status: To Do",
			"assignee: []",
			"created_date: '2026-08-12 00:00'",
			"labels: []",
			"dependencies: []",
			"priority: high",
			"type: task",
			"ordinal: 1",
			"---",
			"",
			"## Description",
			"",
			"<!-- SECTION:DESCRIPTION:BEGIN -->",
			"Disposable campaign task. Do not mutate it.",
			"<!-- SECTION:DESCRIPTION:END -->",
			"",
			"## Acceptance Criteria",
			"<!-- AC:BEGIN -->",
			"- [ ] #1 Return bounded campaign evidence",
			"<!-- AC:END -->",
			"",
		].join("\n"),
		"utf8",
	);
	await execute("git", ["add", ".gitignore", "owned.txt", ".backlog"], {
		cwd: repository,
		env,
	});
	await execute(
		"git",
		[
			"-c",
			"user.name=Ghostbox Campaign",
			"-c",
			"user.email=campaign@example.invalid",
			"-c",
			"commit.gpgsign=false",
			"commit",
			"--quiet",
			"-m",
			"campaign baseline",
		],
		{ cwd: repository, env },
	);
}

function isolatedEnvironment(
	home: string,
	xdg: { config: string; data: string; cache: string; state: string },
	providerPort: number,
): NodeJS.ProcessEnv {
	const config = {
		$schema: "https://opencode.ai/config.json",
		autoupdate: false,
		share: "disabled",
		snapshot: false,
		model: "campaign/campaign-model",
		small_model: "campaign/campaign-model",
		enabled_providers: ["campaign"],
		plugin: [],
		mcp: {},
		permission: { "*": "deny" },
		agent: {
			"gb-task-runner": {
				mode: "subagent",
				model: "campaign/campaign-model",
				prompt:
					"Return exactly the structured result requested by the dispatch envelope. Do not use tools.",
				permission: { "*": "deny" },
			},
		},
		provider: {
			campaign: {
				npm: "@ai-sdk/openai-compatible",
				name: "Ghostbox dispatch campaign",
				options: {
					baseURL: `http://127.0.0.1:${providerPort}/v1`,
					apiKey: "campaign-local-only",
				},
				models: {
					"campaign-model": {
						name: "Campaign model",
						limit: { context: 65536, output: 4096 },
					},
				},
			},
		},
	};
	return {
		HOME: home,
		PATH: process.env.PATH,
		SHELL: process.env.SHELL,
		LANG: process.env.LANG ?? "C.UTF-8",
		XDG_CONFIG_HOME: xdg.config,
		XDG_DATA_HOME: xdg.data,
		XDG_CACHE_HOME: xdg.cache,
		XDG_STATE_HOME: xdg.state,
		OPENCODE_CONFIG_CONTENT: JSON.stringify(config),
		OPENCODE_DISABLE_DEFAULT_PLUGINS: "true",
		OPENCODE_DISABLE_EXTERNAL_SKILLS: "true",
		OPENCODE_DISABLE_CLAUDE_CODE: "true",
		OPENCODE_DISABLE_PROJECT_CONFIG: "true",
		NO_PROXY: "127.0.0.1,localhost",
	};
}

export async function prepareForbinDispatchCampaignConfigIsolation(
	configRoot: string,
): Promise<string> {
	const opencodeConfigRoot = join(configRoot, "opencode");
	await mkdir(opencodeConfigRoot);
	await chmod(opencodeConfigRoot, 0o500);
	return opencodeConfigRoot;
}

async function collectHostEvidence(
	baseUrl: string,
	repository: string,
	sessionId: string | null,
	messageId: string | null,
	providerInvocations: ProviderInvocation[],
	proxyObservations: ProxyObservation[],
): Promise<ForbinDispatchCampaignTrialEvidence["host"]> {
	const session = sessionId
		? await getJson(
				baseUrl,
				`/session/${encodeURIComponent(sessionId)}`,
				repository,
			).catch(() => null)
		: null;
	const statuses = await getJson(baseUrl, "/session/status", repository).catch(
		() => null,
	);
	const messages = sessionId
		? await getJson(
				baseUrl,
				`/session/${encodeURIComponent(sessionId)}/message`,
				repository,
			).catch(() => [])
		: [];
	const entries = Array.isArray(messages) ? messages.filter(record) : [];
	const users = messageId
		? entries.filter(
				(entry) =>
					record(entry.info) &&
					entry.info.id === messageId &&
					entry.info.role === "user",
			)
		: [];
	const assistants = messageId
		? entries.filter(
				(entry) =>
					record(entry.info) &&
					entry.info.parentID === messageId &&
					entry.info.role === "assistant",
			)
		: [];
	const exactUser =
		sessionId && messageId
			? await getJson(
					baseUrl,
					`/session/${encodeURIComponent(sessionId)}/message/${encodeURIComponent(messageId)}`,
					repository,
				).catch(() => null)
			: null;
	const assistantId = assistants.flatMap((entry) =>
		record(entry.info) && typeof entry.info.id === "string"
			? [entry.info.id]
			: [],
	)[0];
	const exactAssistant =
		sessionId && assistantId
			? await getJson(
					baseUrl,
					`/session/${encodeURIComponent(sessionId)}/message/${encodeURIComponent(assistantId)}`,
					repository,
				).catch(() => null)
			: null;
	const canonicalUserParts = users.reduce(
		(total, user) =>
			total + (Array.isArray(user.parts) ? user.parts.length : 0),
		0,
	);
	const rawEvidence = {
		session,
		statuses,
		messages,
		exactUser,
		exactAssistant,
		providerInvocations: structuredClone(providerInvocations),
		proxyObservations: structuredClone(proxyObservations),
	};
	return {
		canonicalUserMessages: users.length,
		canonicalUserParts,
		assistantRoots: assistants.length,
		providerInvocations: providerInvocations.length,
		workerExecutions: providerInvocations.length,
		exactUserObserved: exactUser !== null,
		exactAssistantObserved: exactAssistant !== null,
		rawEvidence,
		evidenceDigest: forbinProductionRunDigest(rawEvidence),
	};
}

async function repositoryEvidence(repository: string, env: NodeJS.ProcessEnv) {
	const task = await commandOutput(
		"backlog",
		["task", "view", "TASK-1", "--json"],
		env,
		repository,
	).then(JSON.parse);
	const [head, status, files] = await Promise.all([
		commandOutput("git", ["rev-parse", "HEAD"], env, repository),
		commandOutput(
			"git",
			["status", "--porcelain=v1", "--untracked-files=all"],
			env,
			repository,
		),
		snapshotFiles(repository),
	]);
	return { head: head.trim(), status, task, files };
}

async function snapshotFiles(root: string) {
	const output: Array<{ path: string; digest: string }> = [];
	const walk = async (directory: string) => {
		for (const entry of await readdir(directory, { withFileTypes: true })) {
			const path = join(directory, entry.name);
			const relativePath = relative(root, path);
			if (
				relativePath === ".git" ||
				relativePath.startsWith(".git/") ||
				relativePath === ".gb" ||
				relativePath.startsWith(".gb/")
			)
				continue;
			if (entry.isDirectory()) await walk(path);
			else if (entry.isFile())
				output.push({ path: relativePath, digest: await fileSha256(path) });
		}
	};
	await walk(root);
	return output.sort((left, right) => left.path.localeCompare(right.path));
}

function changedFiles(
	before: Array<{ path: string; digest: string }>,
	after: Array<{ path: string; digest: string }>,
): string[] {
	const left = new Map(before.map((entry) => [entry.path, entry.digest]));
	const right = new Map(after.map((entry) => [entry.path, entry.digest]));
	return [...new Set([...left.keys(), ...right.keys()])]
		.filter((path) => left.get(path) !== right.get(path))
		.sort();
}

function faultWitnessFor(
	trial: ForbinDispatchCampaignTrial,
	observations: ProxyObservation[],
): {
	injected: boolean;
	boundary: ForbinDispatchCampaignTrialEvidence["fault"]["boundary"];
} {
	if (trial.scenario === "normal") return { injected: false, boundary: "none" };
	const dispatch = observations.find((item) =>
		item.path.endsWith("/prompt_async"),
	);
	if (trial.scenario === "connection-loss-before-observed-admission") {
		return {
			injected: dispatch?.forwarded === false,
			boundary: "before-forward",
		};
	}
	if (trial.scenario === "connection-loss-after-admission-before-response") {
		return {
			injected:
				dispatch?.exactAdmissionObserved === true &&
				!dispatch.responseDelivered,
			boundary: "admission-before-response",
		};
	}
	if (trial.scenario === "delayed-response") {
		return {
			injected: dispatch?.exactAdmissionObserved === true,
			boundary: "response-delay",
		};
	}
	if (trial.scenario === "response-reset") {
		return {
			injected: dispatch?.upstreamStatus === 204 && !dispatch.responseDelivered,
			boundary: "response-reset",
		};
	}
	return {
		injected: observations.some((item) => item.restartedController),
		boundary: "reconciliation-process-restart",
	};
}

function extractDispatchTopology(value: unknown): {
	dispatches: DispatchIdentity[];
	occurrences: number;
	malformed: number;
} {
	const found: DispatchIdentity[] = [];
	let occurrences = 0;
	let malformed = 0;
	const visit = (current: unknown): void => {
		if (typeof current === "string") {
			try {
				visit(JSON.parse(current));
			} catch {
				return;
			}
			return;
		}
		if (Array.isArray(current)) {
			for (const item of current) visit(item);
			return;
		}
		if (!record(current)) return;
		if (Object.hasOwn(current, "dispatch")) {
			occurrences += 1;
			if (!record(current.dispatch)) {
				malformed += 1;
			} else {
				const dispatch = current.dispatch;
				if (
					typeof dispatch.effectId === "string" &&
					typeof dispatch.runId === "string" &&
					Number.isInteger(dispatch.generation) &&
					typeof dispatch.taskId === "string" &&
					typeof dispatch.role === "string" &&
					typeof dispatch.purpose === "string" &&
					typeof dispatch.payloadDigest === "string"
				) {
					found.push(dispatch as unknown as DispatchIdentity);
				} else malformed += 1;
			}
		}
		for (const nested of Object.values(current)) visit(nested);
	};
	visit(value);
	return { dispatches: found, occurrences, malformed };
}

async function waitForExactMessage(
	baseUrl: string,
	repository: string,
	dispatchPath: string,
	messageId: string,
) {
	const sessionPath = dispatchPath.slice(0, -"/prompt_async".length);
	await waitFor(async () => {
		try {
			const value = await getJson(
				baseUrl,
				`${sessionPath}/message/${encodeURIComponent(messageId)}`,
				repository,
			);
			return record(value) && record(value.info) && value.info.id === messageId;
		} catch {
			return false;
		}
	});
}

async function waitForTerminalAssistant(
	baseUrl: string,
	repository: string,
	_runId: string,
) {
	await waitFor(async () => {
		const statuses = await getJson(
			baseUrl,
			"/session/status",
			repository,
		).catch(() => null);
		return record(statuses) && Object.keys(statuses).length === 0;
	});
}

async function waitForHostSettlement(
	baseUrl: string,
	repository: string,
	sessionId: string | null,
	messageId: string | null,
	scenario: ForbinDispatchCampaignTrial["scenario"],
	providerInvocations: ProviderInvocation[],
) {
	if (scenario === "connection-loss-before-observed-admission") return;
	if (!sessionId || !messageId)
		throw new Error("Admitted campaign trial lacks its exact host identity.");
	await waitFor(async () => {
		if (providerInvocations.length > 1)
			throw new Error("Campaign provider executed more than once.");
		const messages = await getJson(
			baseUrl,
			`/session/${encodeURIComponent(sessionId)}/message`,
			repository,
		).catch(() => null);
		if (!Array.isArray(messages)) return false;
		const entries = messages.filter(record);
		const users = entries.filter(
			(entry) =>
				record(entry.info) &&
				entry.info.id === messageId &&
				entry.info.role === "user",
		);
		const assistants = entries.filter(
			(entry) =>
				record(entry.info) &&
				entry.info.parentID === messageId &&
				entry.info.role === "assistant",
		);
		if (users.length > 1 || assistants.length > 1)
			throw new Error("Campaign host produced duplicate correlated messages.");
		if (users.length !== 1 || assistants.length !== 1) return false;
		const assistant = assistants[0];
		if (
			!assistant ||
			!record(assistant.info) ||
			typeof assistant.info.id !== "string"
		)
			return false;
		const exact = await getJson(
			baseUrl,
			`/session/${encodeURIComponent(sessionId)}/message/${encodeURIComponent(assistant.info.id)}`,
			repository,
		).catch(() => null);
		return (
			providerInvocations.length === 1 &&
			record(exact) &&
			record(exact.info) &&
			exact.info.parentID === messageId &&
			record(exact.info.time) &&
			typeof exact.info.time.completed === "number"
		);
	});
}

function requestMessageId(body: Buffer): string | null {
	try {
		const value = JSON.parse(body.toString("utf8")) as unknown;
		return record(value) && typeof value.messageID === "string"
			? value.messageID
			: null;
	} catch {
		return null;
	}
}

function parseControllerStatus(output: string): string[] {
	try {
		const lines = output.trim().split("\n");
		const value = JSON.parse(lines.at(-1) ?? "null") as unknown;
		return record(value) &&
			record(value.result) &&
			typeof value.result.status === "string"
			? [value.result.status]
			: [];
	} catch {
		return [];
	}
}

function coordinate(trial: ForbinDispatchCampaignTrial) {
	return {
		releaseVersion: trial.releaseVersion,
		binarySha256: trial.binarySha256,
		scenario: trial.scenario,
		ordinal: trial.ordinal,
	};
}

async function startHttpServer(
	handler: (
		request: IncomingMessage,
		response: ServerResponse,
	) => Promise<void>,
): Promise<RunningServer> {
	const server = createServer((request, response) => {
		void handler(request, response).catch((error: unknown) => {
			if (!response.headersSent) response.writeHead(500);
			response.end(boundedError(error));
		});
	});
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	const address = server.address();
	if (!address || typeof address === "string")
		throw new Error("Campaign server did not bind.");
	return {
		port: address.port,
		close: () =>
			new Promise<void>((complete) => {
				server.close(() => complete());
				server.closeAllConnections();
			}),
	};
}

async function reservePort(): Promise<number> {
	const server = await startHttpServer(async (_request, response) => {
		response.end();
	});
	const port = server.port;
	await server.close();
	return port;
}

async function getJson(baseUrl: string, path: string, repository: string) {
	const url = new URL(path, baseUrl);
	url.searchParams.set("directory", repository);
	const response = await fetch(url, {
		headers: { accept: "application/json" },
		redirect: "error",
		signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
	});
	if (!response.ok) throw new Error(`GET ${path} failed: ${response.status}`);
	return (await response.json()) as unknown;
}

async function postJson(
	baseUrl: string,
	path: string,
	repository: string,
	body: unknown,
) {
	const url = new URL(path, baseUrl);
	url.searchParams.set("directory", repository);
	const response = await fetch(url, {
		method: "POST",
		headers: { accept: "application/json", "content-type": "application/json" },
		body: JSON.stringify(body),
		redirect: "error",
		signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
	});
	if (!response.ok) throw new Error(`POST ${path} failed: ${response.status}`);
	const text = await response.text();
	return text === "" ? null : (JSON.parse(text) as unknown);
}

async function readBody(request: IncomingMessage): Promise<Buffer> {
	const chunks: Buffer[] = [];
	let bytes = 0;
	for await (const chunk of request) {
		const value = Buffer.from(chunk);
		bytes += value.length;
		if (bytes > 1024 * 1024)
			throw new Error("Campaign request exceeded one MiB.");
		chunks.push(value);
	}
	return Buffer.concat(chunks, bytes);
}

function json(response: ServerResponse, status: number, value: unknown) {
	const body = JSON.stringify(value);
	response.writeHead(status, {
		"content-type": "application/json",
		"content-length": Buffer.byteLength(body),
	});
	response.end(body);
}

async function commandOutput(
	command: string,
	args: string[],
	env: NodeJS.ProcessEnv,
	cwd?: string,
) {
	const result = await execute(command, args, {
		env,
		cwd,
		timeout: PROCESS_TIMEOUT_MS,
		maxBuffer: MAX_PROCESS_OUTPUT_BYTES,
	});
	return result.stdout;
}

async function commandOutputFromPinnedFile(
	fileDescriptor: number,
	args: string[],
	env: NodeJS.ProcessEnv,
) {
	const child = spawn("/proc/self/fd/3", args, {
		env,
		stdio: ["ignore", "pipe", "pipe", fileDescriptor],
	});
	const stdout = boundedStream(child.stdout);
	const stderr = boundedStream(child.stderr);
	const timeout = setTimeout(() => child.kill("SIGKILL"), PROCESS_TIMEOUT_MS);
	const [exitCode] = (await once(child, "exit")) as [number | null];
	clearTimeout(timeout);
	if (exitCode !== 0)
		throw new Error(
			`Pinned command exited ${String(exitCode)}: ${stdout()} ${stderr()}`,
		);
	return stdout();
}

async function createImmutableBinarySnapshot(bytes: Uint8Array) {
	const root = await mkdtemp(join(tmpdir(), "ghostbox-pinned-opencode-"));
	const path = join(root, "opencode");
	try {
		await writeFile(path, bytes, { flag: "wx", mode: 0o700 });
		const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
		const info = await handle.stat();
		if (!info.isFile()) {
			await handle.close();
			throw new Error("Pinned OpenCode snapshot is not a regular file.");
		}
		return {
			fd: handle.fd,
			root,
			async close() {
				await handle.close();
				await rm(root, { recursive: true, force: true });
			},
		};
	} catch (error) {
		await rm(root, { recursive: true, force: true });
		throw error;
	}
}

async function fileSha256(path: string) {
	return sha256(await readFile(path));
}

function sha256(value: Buffer | string) {
	return createHash("sha256").update(value).digest("hex");
}

async function waitFor(check: () => boolean | Promise<boolean>) {
	const deadline = Date.now() + POLL_TIMEOUT_MS;
	while (Date.now() < deadline) {
		if (await check()) return;
		await delay(POLL_INTERVAL_MS);
	}
	throw new Error("Timed out waiting for campaign evidence.");
}

function delay(ms: number) {
	return new Promise<void>((complete) => setTimeout(complete, ms));
}

function boundedAppend(current: string, addition: string) {
	const combined = current + addition;
	return combined.length <= MAX_PROCESS_OUTPUT_BYTES
		? combined
		: combined.slice(combined.length - MAX_PROCESS_OUTPUT_BYTES);
}

function boundedStream(stream: NodeJS.ReadableStream | null) {
	let value = "";
	stream?.on("data", (chunk: Buffer) => {
		value = boundedAppend(value, chunk.toString("utf8"));
	});
	return () => value;
}

function boundedError(error: unknown) {
	return (
		error instanceof Error ? `${error.name}: ${error.message}` : String(error)
	).slice(0, 2048);
}

async function pathAbsent(path: string) {
	try {
		await stat(path);
		return false;
	} catch (error) {
		return error instanceof Error && "code" in error && error.code === "ENOENT";
	}
}

function processAlive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return !(
			error instanceof Error &&
			"code" in error &&
			error.code === "ESRCH"
		);
	}
}

async function portClosed(port: number): Promise<boolean> {
	return new Promise<boolean>((resolveClosed, rejectUncertain) => {
		const socket = connect({ host: "127.0.0.1", port });
		const timer = setTimeout(() => {
			socket.destroy();
			rejectUncertain(new Error("Listener absence probe timed out."));
		}, 500);
		socket.once("connect", () => {
			clearTimeout(timer);
			socket.destroy();
			resolveClosed(false);
		});
		socket.once("error", (error: NodeJS.ErrnoException) => {
			clearTimeout(timer);
			if (error.code === "ECONNREFUSED") resolveClosed(true);
			else rejectUncertain(error);
		});
	});
}

async function observeListenerOwnership(pid: number, port: number) {
	const socketInodes = new Set<string>();
	for (const file of ["/proc/net/tcp", "/proc/net/tcp6"]) {
		const rows = await readFile(file, "utf8").catch(() => "");
		for (const row of rows.trim().split("\n").slice(1)) {
			const columns = row.trim().split(/\s+/);
			const local = columns[1];
			const state = columns[3];
			const inode = columns[9];
			if (!local || state !== "0A" || !inode) continue;
			const encodedPort = local.split(":").at(-1);
			if (Number.parseInt(encodedPort ?? "", 16) === port)
				socketInodes.add(inode);
		}
	}
	const handles = await readdir(`/proc/${pid}/fd`);
	const owned = [] as string[];
	for (const handle of handles) {
		const target = await readlink(`/proc/${pid}/fd/${handle}`).catch(() => "");
		const match = /^socket:\[(\d+)\]$/.exec(target);
		if (match?.[1] && socketInodes.has(match[1])) owned.push(match[1]);
	}
	if (owned.length !== 1)
		throw new Error("OpenCode PID does not own exactly one expected listener.");
	return {
		pid,
		host: "127.0.0.1" as const,
		port,
		socketInode: owned[0] as string,
		observedAt: new Date().toISOString(),
	};
}

function terminalWorkerWitness(
	events: unknown[],
	exactAssistant: unknown,
	messageId: string | null,
	runId: string,
): boolean {
	if (!record(exactAssistant) || !record(exactAssistant.info)) return false;
	if (
		exactAssistant.info.role !== "assistant" ||
		exactAssistant.info.parentID !== messageId ||
		!record(exactAssistant.info.time) ||
		typeof exactAssistant.info.time.completed !== "number" ||
		!Array.isArray(exactAssistant.parts)
	)
		return false;
	if (exactAssistant.parts.some((part) => !record(part))) return false;
	const parts = exactAssistant.parts as Array<Record<string, unknown>>;
	const supported =
		(parts.length === 1 && parts[0]?.type === "text") ||
		(parts.length === 3 &&
			parts[0]?.type === "step-start" &&
			parts[1]?.type === "text" &&
			parts[2]?.type === "step-finish");
	if (!supported) return false;
	const text = parts.find((part) => part.type === "text")?.text;
	if (typeof text !== "string") return false;
	let decoded: ForbinProductionWorkerResult | null;
	try {
		decoded = decodeForbinProductionWorkerResult(JSON.parse(text));
	} catch {
		return false;
	}
	if (!decoded || decoded.runId !== runId) return false;
	return (
		events.some(
			(event) =>
				record(event) &&
				event.type === "worker.result-recorded" &&
				record(event.result) &&
				canonicalForbinProductionRunJson(event.result) ===
					canonicalForbinProductionRunJson(decoded),
		) &&
		events.some(
			(event) =>
				record(event) &&
				event.type === "effect.observed" &&
				record(event.observation) &&
				event.observation.kind === "worker.reconcile" &&
				event.observation.outcome === "worker-completed" &&
				event.observation.messageId === messageId,
		)
	);
}

function formatIssues(issues: Array<{ code: string; message: string }>) {
	return issues.map((entry) => `${entry.code}: ${entry.message}`).join("; ");
}

function record(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
