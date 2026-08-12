import { type ChildProcess, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import {
	type IncomingMessage,
	type ServerResponse,
	createServer,
} from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PROBE_VERSION = 1;
const DEFAULT_PROVIDER_DELAY_MS = 11_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
const POLL_INTERVAL_MS = 50;
const POLL_TIMEOUT_MS = 15_000;
const HTTP_TIMEOUT_MS = 5_000;
const DEFAULT_PROXY_TIMEOUT_MS = 30_000;
const PROCESS_TIMEOUT_MS = 15_000;
const CLEANUP_TIMEOUT_MS = 5_000;

type Endpoint = "message" | "prompt_async";
type FaultMode =
	| "pass"
	| "pre-admission-reset"
	| "reset-after-forward"
	| "drop-after-response"
	| "delay-after-response";
type ProviderMode = "success" | "error" | "delay" | "hold";
const SCENARIO_NAMES = [
	"prompt_async-normal",
	"prompt_async-sequential-duplicate",
	"prompt_async-concurrent-duplicate",
	"prompt_async-divergent-collision",
	"message-normal",
	"message-sequential-duplicate",
	"message-concurrent-duplicate",
	"message-divergent-collision",
	"prompt_async-provider-delay",
	"message-provider-delay",
	"prompt_async-reset-after-forward",
	"prompt_async-drop-after-response",
	"prompt_async-delay-after-response",
	"prompt_async-pre-admission-control",
	"prompt_async-terminal-error",
	"prompt_async-abort",
	"prompt_async-restart-after-admission",
] as const;

export interface ProbeOptions {
	opencodeBin: string;
	providerDelayMs?: number;
	requestTimeoutMs?: number;
	proxyTimeoutMs?: number;
	keepTemporaryRoot?: boolean;
	mode?: "setup" | "lifecycle" | "scenarios";
	scenarioNames?: string[];
}

interface HttpObservation {
	status: number | null;
	body: string | null;
	error: string | null;
	elapsedMs: number;
}

interface ProviderInvocation {
	id: string;
	startedAt: string;
	requestDigest: string;
	mode: ProviderMode;
	scenarioMarker: string | null;
}

interface ProxyObservation {
	mode: FaultMode;
	forwarded: boolean;
	upstreamStatus: number | null;
	responseDelivered: boolean;
	error: string | null;
}

interface ExactMessageObservation extends HttpObservation {
	validIdentity: boolean;
	partDigests: string[];
}

interface MessageSnapshot {
	userMatches: number;
	userPartMatches: number;
	assistantRoots: number;
	terminalAssistants: number;
	erroredAssistants: number;
	abortedAssistants: number;
	allMessageIds: string[];
	userTextDigests: string[];
}

export interface AdmissionScenarioEvidence {
	name: string;
	endpoint: Endpoint;
	requests: HttpObservation[];
	proxy: ProxyObservation[];
	messageId: string;
	exactMessage: ExactMessageObservation;
	snapshot: MessageSnapshot;
	status: unknown;
	providerInvocations: ProviderInvocation[];
	repositoryMutations: string[];
	settlementError: string | null;
	classification: ReturnType<typeof classifyAdmissionEvidence>;
}

export interface AdmissionProbeEvidence {
	version: typeof PROBE_VERSION;
	startedAt: string;
	completedAt: string;
	opencode: {
		binary: string;
		version: string;
		binarySha256: string | null;
	};
	isolation: {
		temporaryRoot: string;
		ambientCredentialsCopied: false;
		pluginsDisabled: true;
		toolsDenied: true;
		provider: "local-openai-compatible-double";
	};
	scenarios: AdmissionScenarioEvidence[];
	verdict: ReturnType<typeof summarizeAdmissionProbe>;
}

interface ProviderControl {
	mode: ProviderMode;
	delayMs: number;
	hold: Promise<void> | null;
	release: (() => void) | null;
}

interface ProxyControl {
	mode: FaultMode;
	delayMs: number;
	upstreamTimeoutMs: number;
	observations: ProxyObservation[];
}

interface RunningServer {
	port: number;
	close(): Promise<void>;
}

interface RunningOpencode {
	process: ChildProcess;
	baseUrl: string;
	stop(signal?: NodeJS.Signals): Promise<void>;
}

export function classifyAdmissionEvidence(input: {
	userMatches: number;
	userPartMatches: number;
	assistantRoots: number;
	terminalAssistants: number;
	erroredAssistants: number;
	abortedAssistants: number;
	providerInvocations: number;
	submissionCount: number;
	requestErrors: number;
	lastSessionStatus: string | null;
}) {
	const duplicate =
		input.userMatches > 1 ||
		input.userPartMatches > 1 ||
		input.assistantRoots > 1 ||
		(input.submissionCount > 1 && input.providerInvocations > 1);
	if (duplicate) return "duplicate-execution" as const;
	if (input.abortedAssistants === 1) return "terminal-abort" as const;
	if (input.erroredAssistants === 1) return "terminal-error" as const;
	if (input.terminalAssistants === 1) return "terminal-success" as const;
	if (input.lastSessionStatus === "retry")
		return "provider-error-retrying" as const;
	if (input.assistantRoots === 1 || input.providerInvocations === 1)
		return "admitted-running-or-incomplete" as const;
	if (input.userMatches === 1) return "admission-observed" as const;
	if (input.requestErrors > 0) return "ambiguous-absence" as const;
	return "no-admission-observed" as const;
}

export function summarizeAdmissionProbe(
	scenarios: AdmissionScenarioEvidence[],
) {
	const duplicates = scenarios.filter(
		(item) => item.classification === "duplicate-execution",
	);
	const ambiguous = scenarios.filter(
		(item) => item.classification === "ambiguous-absence",
	);
	const synchronousTimeout = scenarios.find(
		(item) =>
			item.name === "message-provider-delay" &&
			item.requests.some((request) => request.error === "timeout"),
	);
	return {
		sameIdResubmission: duplicates.length > 0 ? "unsafe" : "not-proven-safe",
		synchronousReplacement:
			synchronousTimeout === undefined ? "not-proven" : "not-recommended",
		authoritativeNegativeAdmissionFence: "not-established",
		duplicateScenarioNames: duplicates.map((item) => item.name),
		ambiguousScenarioNames: ambiguous.map((item) => item.name),
	};
}

export function validateProbeTiming(input: {
	providerDelayMs: number;
	requestTimeoutMs: number;
	proxyTimeoutMs: number;
}) {
	if (input.providerDelayMs <= input.requestTimeoutMs) {
		return "provider-delay-does-not-exceed-client-timeout" as const;
	}
	if (input.proxyTimeoutMs <= input.providerDelayMs) {
		return "proxy-timeout-can-preempt-provider" as const;
	}
	return "valid" as const;
}

export async function runOpencodeAdmissionProbe(
	options: ProbeOptions,
): Promise<AdmissionProbeEvidence> {
	validateProbeOptions(options);
	const startedAt = new Date().toISOString();
	const root = await mkdtemp(join(tmpdir(), "ghostbox-opencode-admission-"));
	progress(`setup ${root}`);
	const repository = join(root, "repository");
	const home = join(root, "home");
	const xdg = {
		config: join(root, "xdg-config"),
		data: join(root, "xdg-data"),
		cache: join(root, "xdg-cache"),
		state: join(root, "xdg-state"),
	};
	try {
		await Promise.all([
			mkdir(repository),
			mkdir(home),
			mkdir(xdg.config),
			mkdir(xdg.data),
			mkdir(xdg.cache),
			mkdir(xdg.state),
		]);
	} catch (error) {
		await rm(root, { recursive: true, force: true });
		throw error;
	}
	const gitEnv = isolatedEnvironment({ home, xdg, providerPort: 1 });
	try {
		await initializeRepository(repository, gitEnv);
	} catch (error) {
		await rm(root, { recursive: true, force: true });
		throw error;
	}
	if (options.mode === "setup") {
		try {
			const version = await commandOutput(
				options.opencodeBin,
				["--version"],
				gitEnv,
			);
			return {
				version: PROBE_VERSION,
				startedAt,
				completedAt: new Date().toISOString(),
				opencode: {
					binary: options.opencodeBin,
					version: version.trim(),
					binarySha256: await binaryDigest(options.opencodeBin),
				},
				isolation: {
					temporaryRoot: root,
					ambientCredentialsCopied: false,
					pluginsDisabled: true,
					toolsDenied: true,
					provider: "local-openai-compatible-double",
				},
				scenarios: [],
				verdict: summarizeAdmissionProbe([]),
			};
		} finally {
			if (!options.keepTemporaryRoot)
				await rm(root, { recursive: true, force: true });
		}
	}

	const providerInvocations: ProviderInvocation[] = [];
	const providerControl: ProviderControl = {
		mode: "success",
		delayMs: options.providerDelayMs ?? DEFAULT_PROVIDER_DELAY_MS,
		hold: null,
		release: null,
	};
	const provider = await startProvider(
		providerInvocations,
		providerControl,
	).catch(async (error: unknown) => {
		await rm(root, { recursive: true, force: true });
		throw error;
	});
	const proxyControl: ProxyControl = {
		mode: "pass",
		delayMs: 0,
		upstreamTimeoutMs: options.proxyTimeoutMs ?? DEFAULT_PROXY_TIMEOUT_MS,
		observations: [],
	};
	const opencodePort = await reservePort().catch(async (error: unknown) => {
		await provider.close().catch(() => undefined);
		await rm(root, { recursive: true, force: true });
		throw error;
	});
	const proxy = await startProxy(opencodePort, proxyControl).catch(
		async (error: unknown) => {
			await provider.close().catch(() => undefined);
			await rm(root, { recursive: true, force: true });
			throw error;
		},
	);
	const isolatedEnv = isolatedEnvironment({
		home,
		xdg,
		providerPort: provider.port,
	});
	let opencode = await startOpencode(
		options.opencodeBin,
		opencodePort,
		repository,
		isolatedEnv,
	).catch(async (error: unknown) => {
		await Promise.allSettled([proxy.close(), provider.close()]);
		await rm(root, { recursive: true, force: true });
		throw error;
	});
	const scenarios: AdmissionScenarioEvidence[] = [];
	const requestTimeoutMs =
		options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;

	const runScenario = async (input: {
		name: string;
		endpoint: Endpoint;
		providerMode?: ProviderMode;
		faultMode?: FaultMode;
		requests?: number;
		concurrent?: boolean;
		divergent?: boolean;
		requestTimeoutMs?: number;
		expectTerminal?: boolean;
		afterSubmit?: (context: {
			sessionId: string;
			messageId: string;
			providerInvocationStart: number;
		}) => Promise<void>;
	}) => {
		if (options.scenarioNames && !options.scenarioNames.includes(input.name)) {
			return null;
		}
		progress(`scenario ${input.name}`);
		providerControl.mode = input.providerMode ?? "success";
		if (providerControl.mode === "hold") setProviderHold(providerControl);
		proxyControl.mode = input.faultMode ?? "pass";
		proxyControl.delayMs =
			proxyControl.mode === "delay-after-response" ? 250 : 0;
		const providerStart = providerInvocations.length;
		const proxyStart = proxyControl.observations.length;
		const repositoryBefore = await repositoryMutations(repository, gitEnv);
		const sessionId = await createSession(opencode.baseUrl, repository);
		const messageId = messageIdFor(input.name);
		const scenarioMarker = `scenario:${input.name}:${messageId}`;
		const count = input.requests ?? 1;
		const send = (index: number) =>
			submitPrompt({
				baseUrl: proxyBaseUrl(proxy.port),
				repository,
				sessionId,
				messageId,
				endpoint: input.endpoint,
				text:
					input.divergent && index > 0
						? `${scenarioMarker}:divergent`
						: `${scenarioMarker}:original`,
				timeoutMs: input.requestTimeoutMs ?? requestTimeoutMs,
			});
		let requests: HttpObservation[];
		if (input.concurrent) {
			requests = await Promise.all(
				Array.from({ length: count }, (_, index) => send(index)),
			);
		} else {
			requests = [];
			for (let index = 0; index < count; index++) {
				requests.push(await send(index));
				if (index + 1 < count) {
					await waitForSettledMessage(opencode.baseUrl, repository, sessionId);
				}
			}
		}
		const statusSamples = [
			await exactSessionStatus(opencode.baseUrl, repository, sessionId),
		];
		await input.afterSubmit?.({
			sessionId,
			messageId,
			providerInvocationStart: providerStart,
		});
		let settlementError: string | null = null;
		if (providerControl.mode === "hold") providerControl.release?.();
		if (input.expectTerminal !== false) {
			await waitForSettledMessage(
				opencode.baseUrl,
				repository,
				sessionId,
				messageId,
			).catch((error: unknown) => {
				settlementError = boundedError(error);
			});
			if (settlementError === null) {
				await waitForStableEvidence(
					opencode.baseUrl,
					repository,
					sessionId,
					messageId,
				);
			}
		}
		const messages = await readMessages(
			opencode.baseUrl,
			repository,
			sessionId,
		);
		const snapshot = snapshotMessages(messages, messageId);
		const exactMessage = await readExactMessage(
			opencode.baseUrl,
			repository,
			sessionId,
			messageId,
		);
		statusSamples.push(
			await exactSessionStatus(opencode.baseUrl, repository, sessionId),
		);
		const invocations = providerInvocations.filter(
			(invocation) => invocation.scenarioMarker === scenarioMarker,
		);
		const repositoryAfter = await repositoryMutations(repository, gitEnv);
		const evidence: AdmissionScenarioEvidence = {
			name: input.name,
			endpoint: input.endpoint,
			requests,
			proxy: proxyControl.observations.slice(proxyStart),
			messageId,
			exactMessage,
			snapshot,
			status: statusSamples,
			providerInvocations: invocations,
			repositoryMutations: repositoryAfter.filter(
				(item) => !repositoryBefore.includes(item),
			),
			settlementError,
			classification: classifyAdmissionEvidence({
				userMatches: snapshot.userMatches,
				userPartMatches: snapshot.userPartMatches,
				assistantRoots: snapshot.assistantRoots,
				terminalAssistants: snapshot.terminalAssistants,
				erroredAssistants: snapshot.erroredAssistants,
				abortedAssistants: snapshot.abortedAssistants,
				providerInvocations: invocations.length,
				submissionCount: count,
				requestErrors: requests.filter((request) => request.error !== null)
					.length,
				lastSessionStatus: sessionStatusType(statusSamples.at(-1)),
			}),
		};
		scenarios.push(evidence);
		providerControl.mode = "success";
		providerControl.release?.();
		providerControl.hold = null;
		providerControl.release = null;
		proxyControl.mode = "pass";
		return evidence;
	};

	try {
		if (options.mode === "lifecycle") {
			progress("lifecycle health and cleanup");
		} else {
			for (const endpoint of ["prompt_async", "message"] as const) {
				await runScenario({ name: `${endpoint}-normal`, endpoint });
				await runScenario({
					name: `${endpoint}-sequential-duplicate`,
					endpoint,
					requests: 2,
				});
				await runScenario({
					name: `${endpoint}-concurrent-duplicate`,
					endpoint,
					requests: 2,
					concurrent: true,
				});
				await runScenario({
					name: `${endpoint}-divergent-collision`,
					endpoint,
					requests: 2,
					divergent: true,
				});
			}
			await runScenario({
				name: "prompt_async-provider-delay",
				endpoint: "prompt_async",
				providerMode: "delay",
				requestTimeoutMs,
			});
			await runScenario({
				name: "message-provider-delay",
				endpoint: "message",
				providerMode: "delay",
				requestTimeoutMs,
			});
			for (const faultMode of [
				"reset-after-forward",
				"drop-after-response",
				"delay-after-response",
			] as const) {
				await runScenario({
					name: `prompt_async-${faultMode}`,
					endpoint: "prompt_async",
					faultMode,
				});
			}
			await runScenario({
				name: "prompt_async-pre-admission-control",
				endpoint: "prompt_async",
				faultMode: "pre-admission-reset",
				expectTerminal: false,
			});
			await runScenario({
				name: "prompt_async-terminal-error",
				endpoint: "prompt_async",
				providerMode: "error",
			});
			await runScenario({
				name: "prompt_async-abort",
				endpoint: "prompt_async",
				providerMode: "hold",
				afterSubmit: async ({ sessionId, providerInvocationStart }) => {
					await waitForProviderInvocation(
						providerInvocations,
						providerInvocationStart,
					);
					await postJson(
						opencode.baseUrl,
						`/session/${encodeURIComponent(sessionId)}/abort`,
						repository,
						undefined,
					);
				},
			});
			await runScenario({
				name: "prompt_async-restart-after-admission",
				endpoint: "prompt_async",
				providerMode: "hold",
				faultMode: "drop-after-response",
				expectTerminal: false,
				afterSubmit: async ({ sessionId, messageId }) => {
					await waitForExactMessage(
						opencode.baseUrl,
						repository,
						sessionId,
						messageId,
					);
					await opencode.stop("SIGKILL");
					opencode = await startOpencode(
						options.opencodeBin,
						opencodePort,
						repository,
						isolatedEnv,
					);
				},
			});
		}

		const version = await commandOutput(options.opencodeBin, ["--version"], {
			...isolatedEnv,
		});
		return {
			version: PROBE_VERSION,
			startedAt,
			completedAt: new Date().toISOString(),
			opencode: {
				binary: options.opencodeBin,
				version: version.trim(),
				binarySha256: await binaryDigest(options.opencodeBin),
			},
			isolation: {
				temporaryRoot: root,
				ambientCredentialsCopied: false,
				pluginsDisabled: true,
				toolsDenied: true,
				provider: "local-openai-compatible-double",
			},
			scenarios,
			verdict: summarizeAdmissionProbe(scenarios),
		};
	} finally {
		providerControl.release?.();
		await Promise.allSettled([
			withTimeout(opencode.stop(), CLEANUP_TIMEOUT_MS, "OpenCode cleanup"),
			withTimeout(proxy.close(), CLEANUP_TIMEOUT_MS, "proxy cleanup"),
			withTimeout(provider.close(), CLEANUP_TIMEOUT_MS, "provider cleanup"),
		]);
		if (!options.keepTemporaryRoot)
			await rm(root, { recursive: true, force: true });
	}
}

function isolatedEnvironment(input: {
	home: string;
	xdg: { config: string; data: string; cache: string; state: string };
	providerPort: number;
}): NodeJS.ProcessEnv {
	const config = {
		$schema: "https://opencode.ai/config.json",
		autoupdate: false,
		share: "disabled",
		snapshot: false,
		model: "probe/probe-model",
		small_model: "probe/probe-model",
		enabled_providers: ["probe"],
		plugin: [],
		mcp: {},
		permission: { "*": "deny" },
		provider: {
			probe: {
				npm: "@ai-sdk/openai-compatible",
				name: "Ghostbox admission probe",
				options: {
					baseURL: `http://127.0.0.1:${input.providerPort}/v1`,
					apiKey: "probe-local-only",
				},
				models: {
					"probe-model": {
						name: "Probe model",
						limit: { context: 16_384, output: 1_024 },
					},
				},
			},
		},
	};
	return {
		HOME: input.home,
		PATH: process.env.PATH,
		SHELL: process.env.SHELL,
		LANG: process.env.LANG ?? "C.UTF-8",
		XDG_CONFIG_HOME: input.xdg.config,
		XDG_DATA_HOME: input.xdg.data,
		XDG_CACHE_HOME: input.xdg.cache,
		XDG_STATE_HOME: input.xdg.state,
		OPENCODE_CONFIG_CONTENT: JSON.stringify(config),
		NO_PROXY: "127.0.0.1,localhost",
	};
}

async function startProvider(
	invocations: ProviderInvocation[],
	control: ProviderControl,
): Promise<RunningServer> {
	return startHttpServer(async (request, response) => {
		if (request.method === "GET" && request.url === "/v1/models") {
			return jsonResponse(response, 200, {
				object: "list",
				data: [{ id: "probe-model", object: "model" }],
			});
		}
		if (request.method !== "POST" || request.url !== "/v1/chat/completions") {
			return jsonResponse(response, 404, { error: "not found" });
		}
		const raw = await readRequestBody(request);
		const parsed = JSON.parse(raw.toString("utf8")) as unknown;
		const scenarioMarker = providerScenarioMarker(parsed);
		const invocation: ProviderInvocation = {
			id: randomUUID(),
			startedAt: new Date().toISOString(),
			requestDigest: sha256(raw),
			mode: control.mode,
			scenarioMarker,
		};
		invocations.push(invocation);
		if (control.mode === "error") {
			return jsonResponse(response, 500, {
				error: { message: "controlled provider failure", type: "probe_error" },
			});
		}
		if (control.mode === "delay") await delay(control.delayMs);
		if (control.mode === "hold" && control.hold) await control.hold;
		response.writeHead(200, {
			"content-type": "text/event-stream",
			"cache-control": "no-cache",
			connection: "keep-alive",
		});
		const created = Math.floor(Date.now() / 1000);
		const common = {
			id: `chatcmpl-${invocation.id}`,
			object: "chat.completion.chunk",
			created,
			model: "probe-model",
		};
		response.write(
			`data: ${JSON.stringify({ ...common, choices: [{ index: 0, delta: { role: "assistant", content: "probe-ok" }, finish_reason: null }] })}\n\n`,
		);
		response.write(
			`data: ${JSON.stringify({ ...common, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })}\n\n`,
		);
		response.end("data: [DONE]\n\n");
	});
}

async function startProxy(
	upstreamPort: number,
	control: ProxyControl,
): Promise<RunningServer> {
	return startHttpServer(async (request, response) => {
		const mode = control.mode;
		const observation: ProxyObservation = {
			mode,
			forwarded: false,
			upstreamStatus: null,
			responseDelivered: false,
			error: null,
		};
		control.observations.push(observation);
		const body = await readRequestBody(request);
		if (mode === "pre-admission-reset") {
			response.destroy();
			return;
		}
		observation.forwarded = true;
		const upstream = fetch(
			`http://127.0.0.1:${upstreamPort}${request.url ?? "/"}`,
			{
				method: request.method,
				headers: request.headers as Record<string, string>,
				body: body.length === 0 ? undefined : body,
				signal: AbortSignal.timeout(control.upstreamTimeoutMs),
			},
		);
		if (mode === "reset-after-forward") {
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
		const result = await upstream.catch((error: unknown) => {
			observation.error = boundedError(error);
			throw error;
		});
		observation.upstreamStatus = result.status;
		const resultBody = Buffer.from(await result.arrayBuffer());
		if (mode === "drop-after-response") {
			response.destroy();
			return;
		}
		if (mode === "delay-after-response") await delay(control.delayMs);
		response.writeHead(
			result.status,
			Object.fromEntries(result.headers.entries()),
		);
		response.end(resultBody);
		observation.responseDelivered = true;
	});
}

async function startOpencode(
	binary: string,
	port: number,
	repository: string,
	env: NodeJS.ProcessEnv,
): Promise<RunningOpencode> {
	const child = spawn(
		binary,
		[
			"serve",
			"--pure",
			"--hostname",
			"127.0.0.1",
			"--port",
			String(port),
			"--log-level",
			"ERROR",
		],
		{ cwd: repository, env, stdio: ["ignore", "pipe", "pipe"] },
	);
	let spawnError: Error | null = null;
	child.once("error", (error) => {
		spawnError = error;
	});
	const stdoutTail = boundedStreamTail(child.stdout);
	const stderrTail = boundedStreamTail(child.stderr);
	const baseUrl = `http://127.0.0.1:${port}`;
	await waitForHealth(baseUrl, child, () => spawnError).catch(
		async (error: unknown) => {
			await terminateChild(child).catch(() => undefined);
			throw new Error(
				`${boundedError(error)}; stdout=${stdoutTail()} stderr=${stderrTail()}`,
			);
		},
	);
	return {
		process: child,
		baseUrl,
		async stop(signal = "SIGTERM") {
			if (child.exitCode !== null || child.signalCode !== null) return;
			child.kill(signal);
			await Promise.race([once(child, "exit"), delay(3_000)]);
			if (child.exitCode === null && child.signalCode === null) {
				await terminateChild(child);
			}
		},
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
			response.end(error instanceof Error ? error.message : "probe failure");
		});
	});
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	const address = server.address();
	if (address === null || typeof address === "string") {
		throw new Error("Probe server did not bind an IPv4 port.");
	}
	return {
		port: address.port,
		close: () =>
			new Promise<void>((resolve, reject) => {
				server.close((error) => (error ? reject(error) : resolve()));
				server.closeAllConnections();
			}),
	};
}

async function createSession(baseUrl: string, repository: string) {
	const value = await postJson(baseUrl, "/session", repository, {
		title: `TASK-94.1 probe ${randomUUID()}`,
	});
	if (!isRecord(value) || typeof value.id !== "string") {
		throw new Error("OpenCode session creation returned malformed evidence.");
	}
	return value.id;
}

async function submitPrompt(input: {
	baseUrl: string;
	repository: string;
	sessionId: string;
	messageId: string;
	endpoint: Endpoint;
	text: string;
	timeoutMs: number;
}): Promise<HttpObservation> {
	const started = Date.now();
	try {
		const response = await fetch(
			withDirectory(
				input.baseUrl,
				`/session/${encodeURIComponent(input.sessionId)}/${input.endpoint}`,
				input.repository,
			),
			{
				method: "POST",
				headers: {
					"content-type": "application/json",
					accept: "application/json",
				},
				body: JSON.stringify({
					messageID: input.messageId,
					model: { providerID: "probe", modelID: "probe-model" },
					parts: [{ type: "text", text: input.text }],
				}),
				signal: AbortSignal.timeout(input.timeoutMs),
			},
		);
		return {
			status: response.status,
			body: await response.text(),
			error: null,
			elapsedMs: Date.now() - started,
		};
	} catch (error) {
		return {
			status: null,
			body: null,
			error:
				error instanceof DOMException && error.name === "TimeoutError"
					? "timeout"
					: "network-error",
			elapsedMs: Date.now() - started,
		};
	}
}

async function readMessages(
	baseUrl: string,
	repository: string,
	sessionId: string,
): Promise<unknown[]> {
	const value = await getJson(
		baseUrl,
		`/session/${encodeURIComponent(sessionId)}/message`,
		repository,
	);
	return Array.isArray(value) ? value : [];
}

async function readExactMessage(
	baseUrl: string,
	repository: string,
	sessionId: string,
	messageId: string,
): Promise<ExactMessageObservation> {
	const started = Date.now();
	try {
		const response = await fetch(
			withDirectory(
				baseUrl,
				`/session/${encodeURIComponent(sessionId)}/message/${encodeURIComponent(messageId)}`,
				repository,
			),
			{
				headers: { accept: "application/json" },
				signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
			},
		);
		const body = await response.text();
		let value: unknown = null;
		try {
			value = body === "" ? null : (JSON.parse(body) as unknown);
		} catch {
			// The raw bounded response remains evidence.
		}
		const info = isRecord(value) && isRecord(value.info) ? value.info : null;
		const parts =
			isRecord(value) && Array.isArray(value.parts) ? value.parts : [];
		return {
			status: response.status,
			body: body.slice(0, 16_384),
			error: null,
			elapsedMs: Date.now() - started,
			validIdentity:
				response.status === 200 &&
				info !== null &&
				info.id === messageId &&
				info.sessionID === sessionId &&
				info.role === "user",
			partDigests: parts.map((part) => sha256(JSON.stringify(part))),
		};
	} catch (error) {
		return {
			status: null,
			body: null,
			error: boundedError(error),
			elapsedMs: Date.now() - started,
			validIdentity: false,
			partDigests: [],
		};
	}
}

export function snapshotMessages(
	messages: unknown[],
	messageId: string,
): MessageSnapshot {
	const entries = messages.filter(isRecord);
	const users = entries.filter(
		(entry) =>
			isRecord(entry.info) &&
			entry.info.id === messageId &&
			entry.info.role === "user",
	);
	const assistants = entries.filter(
		(entry) =>
			isRecord(entry.info) &&
			entry.info.role === "assistant" &&
			entry.info.parentID === messageId,
	);
	return {
		userMatches: users.length,
		userPartMatches: users.reduce(
			(total, entry) =>
				total + (Array.isArray(entry.parts) ? entry.parts.length : 0),
			0,
		),
		assistantRoots: assistants.length,
		terminalAssistants: assistants.filter((entry) => {
			const info = entry.info;
			return (
				isRecord(info) &&
				isRecord(info.time) &&
				typeof info.time.completed === "number"
			);
		}).length,
		erroredAssistants: assistants.filter(
			(entry) => isRecord(entry.info) && entry.info.error !== undefined,
		).length,
		abortedAssistants: assistants.filter(
			(entry) =>
				isRecord(entry.info) &&
				isRecord(entry.info.error) &&
				entry.info.error.name === "MessageAbortedError",
		).length,
		allMessageIds: entries.flatMap((entry) =>
			isRecord(entry.info) && typeof entry.info.id === "string"
				? [entry.info.id]
				: [],
		),
		userTextDigests: users.flatMap((entry) =>
			Array.isArray(entry.parts)
				? entry.parts.flatMap((part) =>
						isRecord(part) &&
						part.type === "text" &&
						typeof part.text === "string"
							? [sha256(part.text)]
							: [],
					)
				: [],
		),
	};
}

async function waitForSettledMessage(
	baseUrl: string,
	repository: string,
	sessionId: string,
	messageId?: string,
) {
	await poll(async () => {
		const messages = await readMessages(baseUrl, repository, sessionId);
		return messages.some(
			(entry) =>
				isRecord(entry) &&
				isRecord(entry.info) &&
				entry.info.role === "assistant" &&
				(messageId === undefined || entry.info.parentID === messageId) &&
				isRecord(entry.info.time) &&
				typeof entry.info.time.completed === "number",
		);
	});
}

async function waitForStableEvidence(
	baseUrl: string,
	repository: string,
	sessionId: string,
	messageId: string,
) {
	let previous: string | null = null;
	let stable = 0;
	await poll(async () => {
		const [messages, statuses] = await Promise.all([
			readMessages(baseUrl, repository, sessionId),
			getJson(baseUrl, "/session/status", repository),
		]);
		const snapshot = snapshotMessages(messages, messageId);
		const current = JSON.stringify(snapshot);
		const idle = !isRecord(statuses) || statuses[sessionId] === undefined;
		stable = current === previous && idle ? stable + 1 : 0;
		previous = current;
		if (stable >= 3) return true;
		await delay(100);
		return false;
	});
}

async function exactSessionStatus(
	baseUrl: string,
	repository: string,
	sessionId: string,
) {
	const statuses = await getJson(baseUrl, "/session/status", repository).catch(
		() => null,
	);
	return isRecord(statuses) ? (statuses[sessionId] ?? null) : null;
}

function sessionStatusType(value: unknown) {
	return isRecord(value) && typeof value.type === "string" ? value.type : null;
}

async function waitForExactMessage(
	baseUrl: string,
	repository: string,
	sessionId: string,
	messageId: string,
) {
	await poll(async () => {
		const response = await fetch(
			withDirectory(
				baseUrl,
				`/session/${encodeURIComponent(sessionId)}/message/${encodeURIComponent(messageId)}`,
				repository,
			),
			{ signal: AbortSignal.timeout(HTTP_TIMEOUT_MS) },
		);
		return response.status === 200;
	});
}

async function waitForProviderInvocation(
	invocations: ProviderInvocation[],
	baseline: number,
) {
	await poll(async () => invocations.length > baseline);
}

async function poll(check: () => Promise<boolean>) {
	const deadline = Date.now() + POLL_TIMEOUT_MS;
	while (Date.now() < deadline) {
		if (await withTimeout(check(), HTTP_TIMEOUT_MS, "probe poll check")) return;
		await delay(POLL_INTERVAL_MS);
	}
	throw new Error("Timed out waiting for probe evidence.");
}

async function postJson(
	baseUrl: string,
	path: string,
	repository: string,
	body: unknown,
) {
	const response = await fetch(withDirectory(baseUrl, path, repository), {
		method: "POST",
		headers: { "content-type": "application/json", accept: "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
		signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
	});
	if (!response.ok)
		throw new Error(`OpenCode POST ${path} failed: ${response.status}`);
	const text = await response.text();
	return text === "" ? null : (JSON.parse(text) as unknown);
}

async function getJson(baseUrl: string, path: string, repository: string) {
	const response = await fetch(withDirectory(baseUrl, path, repository), {
		headers: { accept: "application/json" },
		signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
	});
	if (!response.ok)
		throw new Error(`OpenCode GET ${path} failed: ${response.status}`);
	return (await response.json()) as unknown;
}

function withDirectory(baseUrl: string, path: string, repository: string) {
	const url = new URL(path, baseUrl);
	url.searchParams.set("directory", repository);
	return url;
}

function proxyBaseUrl(port: number) {
	return `http://127.0.0.1:${port}`;
}

async function initializeRepository(
	repository: string,
	env: NodeJS.ProcessEnv,
) {
	const gitArgs = [
		"-c",
		"commit.gpgsign=false",
		"-c",
		"core.hooksPath=/dev/null",
	];
	await commandOutput("git", [...gitArgs, "init", "--quiet"], env, repository);
	await writeFile(
		join(repository, "probe.txt"),
		"isolated admission probe\n",
		"utf8",
	);
	await commandOutput("git", [...gitArgs, "add", "probe.txt"], env, repository);
	await commandOutput(
		"git",
		[
			...gitArgs,
			"-c",
			"user.name=Ghostbox Probe",
			"-c",
			"user.email=probe@example.invalid",
			"commit",
			"--quiet",
			"-m",
			"seed",
		],
		env,
		repository,
	);
}

async function repositoryMutations(repository: string, env: NodeJS.ProcessEnv) {
	const output = await commandOutput(
		"git",
		["status", "--porcelain=v1", "--untracked-files=all"],
		env,
		repository,
	);
	return output.split("\n").filter((line) => line !== "");
}

async function commandOutput(
	command: string,
	args: string[],
	env: NodeJS.ProcessEnv,
	cwd?: string,
) {
	const child = spawn(command, args, {
		cwd,
		env,
		stdio: ["ignore", "pipe", "pipe"],
	});
	const stdout: Buffer[] = [];
	const stderr: Buffer[] = [];
	child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
	child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
	let code: number | null;
	try {
		code = await waitForChild(child, PROCESS_TIMEOUT_MS, `${command} exit`);
	} catch (error) {
		await terminateChild(child).catch(() => undefined);
		throw error;
	}
	if (code !== 0) {
		throw new Error(
			`${command} ${args.join(" ")} failed: ${Buffer.concat(stderr).toString("utf8")}`,
		);
	}
	return Buffer.concat(stdout).toString("utf8");
}

async function terminateChild(child: ChildProcess) {
	if (child.exitCode !== null || child.signalCode !== null) return;
	if (child.pid === undefined) return;
	child.kill("SIGKILL");
	await waitForChild(child, PROCESS_TIMEOUT_MS, "child exit");
}

async function waitForHealth(
	baseUrl: string,
	child: ChildProcess,
	spawnError: () => Error | null,
) {
	const deadline = Date.now() + POLL_TIMEOUT_MS;
	while (Date.now() < deadline) {
		const error = spawnError();
		if (error) throw error;
		if (child.exitCode !== null) {
			throw new Error("OpenCode exited before the probe health gate.");
		}
		try {
			const response = await fetch(`${baseUrl}/global/health`, {
				signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
			});
			if (response.ok) return;
		} catch {
			// The isolated server is still starting.
		}
		await delay(POLL_INTERVAL_MS);
	}
	throw new Error("Timed out waiting for isolated OpenCode health.");
}

function waitForChild(child: ChildProcess, ms: number, label: string) {
	return new Promise<number | null>((resolve, reject) => {
		const onExit = (code: number | null) => {
			cleanup();
			resolve(code);
		};
		const onError = (error: Error) => {
			cleanup();
			reject(error);
		};
		const timer = setTimeout(() => {
			cleanup();
			reject(new Error(`${label} timed out`));
		}, ms);
		timer.unref();
		const cleanup = () => {
			clearTimeout(timer);
			child.off("exit", onExit);
			child.off("error", onError);
		};
		child.once("exit", onExit);
		child.once("error", onError);
	});
}

async function reservePort() {
	const server = createServer();
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	const address = server.address();
	if (address === null || typeof address === "string") {
		throw new Error("Could not reserve an OpenCode probe port.");
	}
	const port = address.port;
	await new Promise<void>((resolve, reject) =>
		server.close((error) => (error ? reject(error) : resolve())),
	);
	return port;
}

function setProviderHold(control: ProviderControl) {
	control.hold = new Promise<void>((resolve) => {
		control.release = resolve;
	});
}

async function readRequestBody(request: IncomingMessage) {
	const chunks: Buffer[] = [];
	for await (const chunk of request) chunks.push(Buffer.from(chunk));
	return Buffer.concat(chunks);
}

function jsonResponse(
	response: ServerResponse,
	status: number,
	value: unknown,
) {
	response.writeHead(status, { "content-type": "application/json" });
	response.end(JSON.stringify(value));
}

function messageIdFor(name: string) {
	return `msg_${sha256(`${name}:${randomUUID()}`).slice(0, 26)}`;
}

function sha256(value: string | Buffer) {
	return createHash("sha256").update(value).digest("hex");
}

function providerScenarioMarker(value: unknown) {
	if (!isRecord(value) || !Array.isArray(value.messages)) return null;
	for (const message of value.messages) {
		if (!isRecord(message)) continue;
		const content = message.content;
		const strings =
			typeof content === "string"
				? [content]
				: Array.isArray(content)
					? content.flatMap((part) =>
							isRecord(part) && typeof part.text === "string"
								? [part.text]
								: [],
						)
					: [];
		for (const text of strings) {
			const match = text.match(/scenario:[^:\s]+:msg_[a-f0-9]+/);
			if (match) return match[0];
		}
	}
	return null;
}

function boundedStreamTail(stream: NodeJS.ReadableStream) {
	let tail = "";
	stream.on("data", (chunk: Buffer | string) => {
		tail = `${tail}${chunk.toString()}`.slice(-4_096);
	});
	return () => tail.replaceAll(/\s+/g, " ").trim();
}

function boundedError(error: unknown) {
	return (error instanceof Error ? error.message : String(error)).slice(
		0,
		1_024,
	);
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number, label: string) {
	return Promise.race([
		Promise.resolve(promise),
		new Promise<never>((_, reject) => {
			const timer = setTimeout(
				() => reject(new Error(`${label} timed out`)),
				ms,
			);
			timer.unref();
		}),
	]);
}

function progress(message: string) {
	process.stderr.write(`[opencode-admission-probe] ${message}\n`);
}

function validateProbeOptions(options: ProbeOptions) {
	for (const [name, value] of [
		["providerDelayMs", options.providerDelayMs],
		["requestTimeoutMs", options.requestTimeoutMs],
		["proxyTimeoutMs", options.proxyTimeoutMs],
	] as const) {
		if (
			value !== undefined &&
			(!Number.isInteger(value) || !Number.isFinite(value) || value <= 0)
		) {
			throw new Error(`${name} must be a positive integer.`);
		}
	}
	if (
		options.proxyTimeoutMs !== undefined &&
		options.requestTimeoutMs !== undefined &&
		options.proxyTimeoutMs <= options.requestTimeoutMs
	) {
		throw new Error("proxyTimeoutMs must exceed requestTimeoutMs.");
	}
	if (
		validateProbeTiming({
			providerDelayMs: options.providerDelayMs ?? DEFAULT_PROVIDER_DELAY_MS,
			requestTimeoutMs: options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS,
			proxyTimeoutMs: options.proxyTimeoutMs ?? DEFAULT_PROXY_TIMEOUT_MS,
		}) !== "valid"
	) {
		throw new Error(
			"Probe timing must order request timeout before provider delay before proxy timeout.",
		);
	}
	const known = new Set<string>(SCENARIO_NAMES);
	for (const name of options.scenarioNames ?? []) {
		if (!known.has(name)) throw new Error(`Unknown probe scenario: ${name}`);
	}
}

async function binaryDigest(binary: string) {
	const candidates = binary.includes("/")
		? [binary]
		: (process.env.PATH ?? "")
				.split(":")
				.filter((directory) => directory !== "")
				.map((directory) => join(directory, binary));
	for (const candidate of candidates) {
		try {
			return sha256(await readFile(candidate));
		} catch {
			// Continue through the configured PATH.
		}
	}
	return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function delay(ms: number) {
	return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
