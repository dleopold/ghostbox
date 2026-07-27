import {
	type ForbinRunEffect,
	type ForbinRunObservation,
	type ForbinRunObservationOutcome,
	forbinRunEffectPayloadDigest,
} from "./forbin-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
	isSupportedOpencodeProductionVersion,
	matchesOpencodeProductionCompatibilityPolicy,
} from "./opencode-production-compatibility.js";

export const OPENCODE_WORKER_HOST_CONTRACT_VERSION = 1;
export const OPENCODE_REQUIRED_CAPABILITIES = [
	"session.create",
	"session.get",
	"session.status",
	"session.messages",
	"session.promptAsync",
	"session.abort",
] as const;
export const OPENCODE_WORKER_HOST_LIMITATIONS = [
	"A fresh OpenCode session is a correlation boundary, not process, credential, tool, or filesystem isolation.",
	"prompt_async acknowledgement is not documented as idempotent; a missing acknowledgement remains indeterminate and is never automatically resubmitted.",
	"An accepted abort request does not prove provider, tool, or write termination; exact message evidence must be reconciled.",
	"SSE delivery, ordering, replay, and cursor recovery are not documented guarantees, so authoritative recovery uses session, status, and message reads.",
	"OpenCode session persistence across server replacement is not guaranteed by the documented API.",
] as const;

const MAX_RESPONSE_BYTES = 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 10_000;

export interface OpencodeHttpRequest {
	method: "GET" | "POST";
	path: string;
	directory: string;
	body?: unknown;
}

export interface OpencodeHttpResponse {
	status: number;
	contentType: string;
	body: string;
}

export interface OpencodeTransport {
	request(request: OpencodeHttpRequest): Promise<OpencodeHttpResponse>;
}

export interface OpencodeHostIssue {
	code: string;
	message: string;
	disposition: "blocked" | "terminal";
}

export type OpencodeHostResult<T> =
	| {
			version: typeof OPENCODE_WORKER_HOST_CONTRACT_VERSION;
			valid: true;
			value: T;
			issues: [];
	  }
	| {
			version: typeof OPENCODE_WORKER_HOST_CONTRACT_VERSION;
			valid: false;
			value: null;
			issues: OpencodeHostIssue[];
	  };

export interface OpencodeCompatibilityEvidence {
	serverVersion: string;
	compatibilityPolicy: typeof OPENCODE_PRODUCTION_COMPATIBILITY_POLICY;
	compatibilityPolicyDigest: string;
	role: string;
	roleMode: "subagent" | "all";
	directory: string;
	capabilities: typeof OPENCODE_REQUIRED_CAPABILITIES;
}

export interface OpencodeWorkerSession {
	sessionId: string;
	directory: string;
	role: string;
	fresh: true;
}

export interface OpencodeDispatchEvidence {
	status: "dispatch-accepted" | "dispatch-indeterminate";
	sessionId: string;
	messageId: string;
	role: string;
	writeBoundary: "unknown";
	automaticRedispatchAllowed: false;
}

export interface OpencodeAbortEvidence {
	status: "abort-accepted" | "abort-indeterminate";
	sessionId: string;
	messageId: string;
	terminationConfirmed: false;
	automaticRepeatAllowed: false;
}

export interface OpencodeReconciliationEvidence {
	status:
		| "dispatch-indeterminate"
		| "worker-running"
		| "worker-completed"
		| "worker-aborted"
		| "worker-error";
	sessionId: string;
	messageId: string;
	assistantMessageId: string | null;
	sessionStatus: "idle" | "busy" | "retry" | "unknown";
	terminalEvidence: boolean;
	automaticRedispatchAllowed: false;
}

export interface OpencodeWorkerHostOptions {
	transport: OpencodeTransport;
	directory: string;
	role: string;
}

export interface OpencodeObservationBinding {
	directory: string;
	role: string;
	sessionId: string | null;
	messageId: string | null;
}

export function bindOpencodeCompatibilityObservation(
	effect: ForbinRunEffect,
	evidence: OpencodeCompatibilityEvidence,
	binding: OpencodeObservationBinding,
	observationId: string,
): OpencodeHostResult<ForbinRunObservation> {
	if (
		!isSupportedOpencodeProductionVersion(evidence.serverVersion) ||
		!matchesOpencodeProductionCompatibilityPolicy(
			evidence.compatibilityPolicy,
		) ||
		evidence.compatibilityPolicyDigest !==
			OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST ||
		(evidence.roleMode !== "subagent" && evidence.roleMode !== "all") ||
		!sameCapabilities(evidence.capabilities) ||
		evidence.role !== binding.role ||
		evidence.directory !== binding.directory ||
		binding.sessionId !== null ||
		binding.messageId !== null
	) {
		return bindingFailure("Compatibility evidence is incomplete.");
	}
	return bindObservation(
		effect,
		"check-host-compatibility",
		"compatible",
		binding,
		observationId,
		null,
		null,
		"not-reached",
	);
}

export function bindOpencodeSessionObservation(
	effect: ForbinRunEffect,
	evidence: OpencodeWorkerSession,
	binding: OpencodeObservationBinding,
	observationId: string,
): OpencodeHostResult<ForbinRunObservation> {
	if (
		evidence.fresh !== true ||
		evidence.directory !== binding.directory ||
		evidence.role !== binding.role ||
		binding.sessionId !== null ||
		binding.messageId !== null
	) {
		return bindingFailure(
			"Session evidence must be fresh and match the durable repository and role scope.",
		);
	}
	return bindObservation(
		effect,
		"create-worker-session",
		"session-created",
		binding,
		observationId,
		evidence.sessionId,
		null,
		"not-reached",
	);
}

export function bindOpencodeDispatchObservation(
	effect: ForbinRunEffect,
	evidence: OpencodeDispatchEvidence,
	binding: OpencodeObservationBinding,
	observationId: string,
): OpencodeHostResult<ForbinRunObservation> {
	if (
		evidence.role !== binding.role ||
		evidence.sessionId !== binding.sessionId ||
		evidence.messageId !== binding.messageId
	) {
		return bindingFailure(
			"Dispatch evidence must match the durable role, session, and message scope.",
		);
	}
	return bindObservation(
		effect,
		"dispatch-worker",
		evidence.status,
		binding,
		observationId,
		evidence.sessionId,
		evidence.messageId,
		evidence.writeBoundary,
	);
}

export function bindOpencodeAbortObservation(
	effect: ForbinRunEffect,
	evidence: OpencodeAbortEvidence,
	binding: OpencodeObservationBinding,
	observationId: string,
): OpencodeHostResult<ForbinRunObservation> {
	if (
		evidence.sessionId !== binding.sessionId ||
		evidence.messageId !== binding.messageId
	) {
		return bindingFailure(
			"Abort evidence must match the durable worker identity.",
		);
	}
	return bindObservation(
		effect,
		"abort-worker",
		evidence.status,
		binding,
		observationId,
		evidence.sessionId,
		evidence.messageId,
		"unknown",
	);
}

export function bindOpencodeReconciliationObservation(
	effect: ForbinRunEffect,
	evidence: OpencodeReconciliationEvidence,
	binding: OpencodeObservationBinding,
	observationId: string,
): OpencodeHostResult<ForbinRunObservation> {
	const terminalStatus = [
		"worker-completed",
		"worker-aborted",
		"worker-error",
	].includes(evidence.status);
	if (
		evidence.sessionId !== binding.sessionId ||
		evidence.messageId !== binding.messageId ||
		terminalStatus !== evidence.terminalEvidence
	) {
		return bindingFailure(
			"Reconciliation evidence must match the durable worker identity and terminal-evidence status.",
		);
	}
	const outcome: ForbinRunObservationOutcome =
		evidence.status === "worker-running"
			? "dispatch-indeterminate"
			: evidence.status;
	return bindObservation(
		effect,
		"reconcile-worker",
		outcome,
		binding,
		observationId,
		evidence.sessionId,
		evidence.messageId,
		"unknown",
	);
}

export class OpencodeWorkerHost {
	readonly #transport: OpencodeTransport;
	readonly #directory: string;
	readonly #role: string;

	constructor(options: OpencodeWorkerHostOptions) {
		if (!isAbsolutePath(options.directory)) {
			throw new Error("OpenCode worker directory must be an absolute path");
		}
		if (options.role.length === 0) {
			throw new Error("OpenCode worker role is required");
		}
		this.#transport = options.transport;
		this.#directory = options.directory;
		this.#role = options.role;
	}

	async checkCompatibility(): Promise<
		OpencodeHostResult<OpencodeCompatibilityEvidence>
	> {
		let health: unknown;
		let agents: unknown;
		try {
			health = await this.#json("GET", "/global/health");
			agents = await this.#json("GET", "/agent");
		} catch {
			return failure(
				"host.compatibility-unavailable",
				"The OpenCode compatibility endpoints were unavailable or malformed.",
				"blocked",
			);
		}
		if (
			!isRecord(health) ||
			health.healthy !== true ||
			!isSupportedOpencodeProductionVersion(health.version)
		) {
			return failure(
				"host.version-unsupported",
				"OpenCode must use one canonical release in the owner-selected >=1.18.5 <1.19.0 range; range membership remains insufficient without all compatibility checks.",
				"blocked",
			);
		}
		if (!Array.isArray(agents)) {
			return failure(
				"host.agents-malformed",
				"OpenCode agent discovery did not return an array.",
				"blocked",
			);
		}
		const matches = agents.filter(
			(agent) => isRecord(agent) && agent.name === this.#role,
		);
		if (matches.length !== 1) {
			return failure(
				"host.role-unavailable",
				"The requested OpenCode worker role must resolve exactly once.",
				"blocked",
			);
		}
		const mode = matches[0]?.mode;
		if (mode !== "subagent" && mode !== "all") {
			return failure(
				"host.role-mode-unsupported",
				"The requested worker must be configured for subagent or all mode.",
				"blocked",
			);
		}
		return success({
			serverVersion: health.version,
			compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
			compatibilityPolicyDigest:
				OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
			role: this.#role,
			roleMode: mode,
			directory: this.#directory,
			capabilities: OPENCODE_REQUIRED_CAPABILITIES,
		});
	}

	async createFreshSession(
		runId: string,
	): Promise<OpencodeHostResult<OpencodeWorkerSession>> {
		if (runId.length === 0) {
			return failure(
				"session.run-id-missing",
				"A durable run identity is required before session creation.",
				"terminal",
			);
		}
		let value: unknown;
		try {
			value = await this.#json("POST", "/session", {
				title: `ghostbox:${runId}`,
			});
		} catch {
			return failure(
				"session.create-indeterminate",
				"Session creation did not return one valid correlated session.",
				"terminal",
			);
		}
		if (
			!isRecord(value) ||
			typeof value.id !== "string" ||
			value.id.length === 0 ||
			value.directory !== this.#directory ||
			value.parentID !== undefined
		) {
			return failure(
				"session.identity-mismatch",
				"Created session must be fresh, parentless, and bound to the exact repository directory.",
				"terminal",
			);
		}
		return success({
			sessionId: value.id,
			directory: this.#directory,
			role: this.#role,
			fresh: true,
		});
	}

	async dispatch(input: {
		sessionId: string;
		messageId: string;
		prompt: string;
	}): Promise<OpencodeHostResult<OpencodeDispatchEvidence>> {
		if (
			!completeIdentity(input.sessionId, input.messageId) ||
			input.prompt.length === 0
		) {
			return failure(
				"dispatch.input-invalid",
				"Dispatch requires pre-persisted session and message identities plus a prompt.",
				"terminal",
			);
		}
		try {
			const response = await this.#transport.request({
				method: "POST",
				path: `/session/${encodeURIComponent(input.sessionId)}/prompt_async`,
				directory: this.#directory,
				body: {
					messageID: input.messageId,
					agent: this.#role,
					parts: [{ type: "text", text: input.prompt }],
				},
			});
			if (response.status === 204 && response.body === "") {
				return success({
					status: "dispatch-accepted",
					sessionId: input.sessionId,
					messageId: input.messageId,
					role: this.#role,
					writeBoundary: "unknown",
					automaticRedispatchAllowed: false,
				});
			}
		} catch {
			// A lost response cannot establish whether OpenCode accepted the prompt.
		}
		return success({
			status: "dispatch-indeterminate",
			sessionId: input.sessionId,
			messageId: input.messageId,
			role: this.#role,
			writeBoundary: "unknown",
			automaticRedispatchAllowed: false,
		});
	}

	async requestAbort(input: {
		sessionId: string;
		messageId: string;
	}): Promise<OpencodeHostResult<OpencodeAbortEvidence>> {
		if (!completeIdentity(input.sessionId, input.messageId)) {
			return failure(
				"abort.input-invalid",
				"Abort requires the exact persisted session and message identities.",
				"terminal",
			);
		}
		let accepted = false;
		try {
			const value = await this.#json(
				"POST",
				`/session/${encodeURIComponent(input.sessionId)}/abort`,
			);
			accepted = value === true;
		} catch {
			// Missing acknowledgement remains indeterminate and is reconciled by reads.
		}
		return success({
			status: accepted ? "abort-accepted" : "abort-indeterminate",
			sessionId: input.sessionId,
			messageId: input.messageId,
			terminationConfirmed: false,
			automaticRepeatAllowed: false,
		});
	}

	async reconcile(input: {
		sessionId: string;
		messageId: string;
	}): Promise<OpencodeHostResult<OpencodeReconciliationEvidence>> {
		if (!completeIdentity(input.sessionId, input.messageId)) {
			return failure(
				"reconcile.input-invalid",
				"Reconciliation requires exact persisted worker identities.",
				"terminal",
			);
		}
		let session: unknown;
		let statuses: unknown;
		let messages: unknown;
		try {
			[session, statuses, messages] = await Promise.all([
				this.#json("GET", `/session/${encodeURIComponent(input.sessionId)}`),
				this.#json("GET", "/session/status"),
				this.#json(
					"GET",
					`/session/${encodeURIComponent(input.sessionId)}/message`,
				),
			]);
		} catch {
			return success(indeterminate(input, "unknown"));
		}
		if (
			!isRecord(session) ||
			session.id !== input.sessionId ||
			session.directory !== this.#directory ||
			!isRecord(statuses) ||
			!Array.isArray(messages)
		) {
			return failure(
				"reconcile.response-malformed",
				"Session, status, and message reads must match the documented OpenCode shapes.",
				"terminal",
			);
		}
		const sessionStatus = parseSessionStatus(statuses[input.sessionId]);
		const infos = messages.flatMap((entry) =>
			isRecord(entry) && isRecord(entry.info) ? [entry.info] : [],
		);
		if (infos.length !== messages.length) {
			return failure(
				"reconcile.messages-malformed",
				"Every OpenCode message entry must contain message information.",
				"terminal",
			);
		}
		const userMatches = infos.filter((info) => info.id === input.messageId);
		if (userMatches.length === 0) {
			return success(indeterminate(input, sessionStatus));
		}
		if (userMatches.length !== 1) {
			return failure(
				"reconcile.message-duplicate",
				"The persisted user message identity resolved more than once.",
				"terminal",
			);
		}
		const user = userMatches[0];
		if (
			user?.role !== "user" ||
			user.sessionID !== input.sessionId ||
			user.agent !== this.#role
		) {
			return failure(
				"reconcile.message-identity-mismatch",
				"The persisted message identity belongs to a different session or role.",
				"terminal",
			);
		}
		const assistants = infos.filter(
			(info) => info.role === "assistant" && info.parentID === input.messageId,
		);
		if (assistants.length > 1) {
			return failure(
				"reconcile.assistant-duplicate",
				"One user message must not resolve to multiple assistant results.",
				"terminal",
			);
		}
		const assistant = assistants[0];
		if (!assistant) {
			return success({
				...indeterminate(input, sessionStatus),
				status:
					sessionStatus === "busy"
						? "worker-running"
						: "dispatch-indeterminate",
			});
		}
		if (
			assistant.sessionID !== input.sessionId ||
			typeof assistant.id !== "string" ||
			assistant.id.length === 0
		) {
			return failure(
				"reconcile.assistant-identity-mismatch",
				"Assistant evidence must bind the exact session and have one identity.",
				"terminal",
			);
		}
		const hasError = Object.hasOwn(assistant, "error");
		const decodedError = hasError
			? decodeAssistantError(assistant.error)
			: null;
		if (hasError && decodedError === null) {
			return failure(
				"reconcile.assistant-error-malformed",
				"A present assistant error must use the exact supported bounded OpenCode contract shape.",
				"terminal",
			);
		}
		if (decodedError === "aborted") {
			return success(
				terminal(input, assistant.id, sessionStatus, "worker-aborted"),
			);
		}
		if (decodedError === "error") {
			return success(
				terminal(input, assistant.id, sessionStatus, "worker-error"),
			);
		}
		if (
			isRecord(assistant.time) &&
			typeof assistant.time.completed === "number" &&
			typeof assistant.finish === "string"
		) {
			return success(
				terminal(input, assistant.id, sessionStatus, "worker-completed"),
			);
		}
		return success({
			status: "worker-running",
			sessionId: input.sessionId,
			messageId: input.messageId,
			assistantMessageId: assistant.id,
			sessionStatus,
			terminalEvidence: false,
			automaticRedispatchAllowed: false,
		});
	}

	async #json(method: "GET" | "POST", path: string, body?: unknown) {
		const response = await this.#transport.request({
			method,
			path,
			directory: this.#directory,
			body,
		});
		if (
			response.status < 200 ||
			response.status >= 300 ||
			!response.contentType.toLowerCase().includes("application/json")
		) {
			throw new Error("OpenCode returned a non-JSON failure response");
		}
		return JSON.parse(response.body) as unknown;
	}
}

export function createOpencodeFetchTransport(
	baseUrl: string,
	options: {
		timeoutMs?: number;
		headers?: Readonly<Record<string, string>>;
		fetchImplementation?: typeof fetch;
	} = {},
): OpencodeTransport {
	const base = new URL(baseUrl);
	if (
		(base.protocol !== "http:" && base.protocol !== "https:") ||
		base.username !== "" ||
		base.password !== "" ||
		base.search !== "" ||
		base.hash !== ""
	) {
		throw new Error("OpenCode base URL must be credential-free HTTP(S)");
	}
	const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
	if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
		throw new Error("OpenCode request timeout must be a positive integer");
	}
	const fetchImplementation = options.fetchImplementation ?? fetch;
	return {
		async request(request) {
			const url = new URL(request.path, base);
			url.searchParams.set("directory", request.directory);
			const response = await fetchImplementation(url, {
				method: request.method,
				headers: {
					accept: "application/json",
					...(request.body === undefined
						? {}
						: { "content-type": "application/json" }),
					...options.headers,
				},
				body:
					request.body === undefined ? undefined : JSON.stringify(request.body),
				redirect: "error",
				signal: AbortSignal.timeout(timeoutMs),
			});
			const body = await readBoundedBody(response, MAX_RESPONSE_BYTES);
			return {
				status: response.status,
				contentType: response.headers.get("content-type") ?? "",
				body,
			};
		},
	};
}

async function readBoundedBody(
	response: Response,
	limit: number,
): Promise<string> {
	const length = Number(response.headers.get("content-length"));
	if (Number.isFinite(length) && length > limit) {
		await response.body?.cancel();
		throw new Error("OpenCode response exceeded the configured size limit");
	}
	if (!response.body) return "";
	const reader = response.body.getReader();
	const chunks: Buffer[] = [];
	let total = 0;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			total += value.byteLength;
			if (total > limit) {
				await reader.cancel();
				throw new Error("OpenCode response exceeded the configured size limit");
			}
			chunks.push(Buffer.from(value));
		}
	} finally {
		reader.releaseLock();
	}
	return Buffer.concat(chunks, total).toString("utf8");
}

function indeterminate(
	input: { sessionId: string; messageId: string },
	sessionStatus: OpencodeReconciliationEvidence["sessionStatus"],
): OpencodeReconciliationEvidence {
	return {
		status: "dispatch-indeterminate",
		sessionId: input.sessionId,
		messageId: input.messageId,
		assistantMessageId: null,
		sessionStatus,
		terminalEvidence: false,
		automaticRedispatchAllowed: false,
	};
}

function terminal(
	input: { sessionId: string; messageId: string },
	assistantMessageId: string,
	sessionStatus: OpencodeReconciliationEvidence["sessionStatus"],
	status: "worker-completed" | "worker-aborted" | "worker-error",
): OpencodeReconciliationEvidence {
	return {
		status,
		sessionId: input.sessionId,
		messageId: input.messageId,
		assistantMessageId,
		sessionStatus,
		terminalEvidence: true,
		automaticRedispatchAllowed: false,
	};
}

function parseSessionStatus(
	value: unknown,
): OpencodeReconciliationEvidence["sessionStatus"] {
	if (!isRecord(value)) return "unknown";
	return value.type === "idle" ||
		value.type === "busy" ||
		value.type === "retry"
		? value.type
		: "unknown";
}

function decodeAssistantError(value: unknown): "aborted" | "error" | null {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, ["name", "data"]) ||
		!isRecord(value.data) ||
		typeof value.name !== "string"
	) {
		return null;
	}
	if (value.name === "MessageAbortedError" || value.name === "UnknownError") {
		return hasExactKeys(value.data, ["message"]) &&
			typeof value.data.message === "string"
			? value.name === "MessageAbortedError"
				? "aborted"
				: "error"
			: null;
	}
	if (value.name === "ProviderAuthError") {
		return hasExactKeys(value.data, ["providerID", "message"]) &&
			typeof value.data.providerID === "string" &&
			typeof value.data.message === "string"
			? "error"
			: null;
	}
	if (value.name === "MessageOutputLengthError") return "error";
	if (value.name !== "APIError") return null;
	const allowed = new Set([
		"message",
		"statusCode",
		"isRetryable",
		"responseHeaders",
		"responseBody",
	]);
	if (
		Object.keys(value.data).some((key) => !allowed.has(key)) ||
		typeof value.data.message !== "string" ||
		typeof value.data.isRetryable !== "boolean" ||
		(value.data.statusCode !== undefined &&
			typeof value.data.statusCode !== "number") ||
		(value.data.responseBody !== undefined &&
			typeof value.data.responseBody !== "string") ||
		(value.data.responseHeaders !== undefined &&
			(!isRecord(value.data.responseHeaders) ||
				Object.values(value.data.responseHeaders).some(
					(header) => typeof header !== "string",
				)))
	) {
		return null;
	}
	return "error";
}

function completeIdentity(sessionId: string, messageId: string): boolean {
	return sessionId.length > 0 && messageId.length > 0;
}

function bindObservation(
	effect: ForbinRunEffect,
	expectedKind: ForbinRunEffect["kind"],
	outcome: ForbinRunObservationOutcome,
	binding: OpencodeObservationBinding,
	observationId: string,
	sessionId: string | null,
	messageId: string | null,
	writeBoundary: ForbinRunObservation["writeBoundary"],
): OpencodeHostResult<ForbinRunObservation> {
	if (
		effect.kind !== expectedKind ||
		effect.sessionId !== binding.sessionId ||
		effect.messageId !== binding.messageId ||
		effect.payloadDigest !==
			forbinRunEffectPayloadDigest({
				runId: effect.runId,
				generation: effect.generation,
				kind: effect.kind,
				taskId: effect.taskId,
				repository: binding.directory,
				workerRole: binding.role,
				sessionId: binding.sessionId,
				messageId: binding.messageId,
			}) ||
		observationId.length === 0 ||
		(sessionId !== null && sessionId.length === 0) ||
		(messageId !== null && messageId.length === 0)
	) {
		return bindingFailure(
			"Host evidence cannot bind to the supplied durable effect identity.",
		);
	}
	return success({
		version: 1,
		observationId,
		effectId: effect.effectId,
		runId: effect.runId,
		generation: effect.generation,
		kind: effect.kind,
		outcome,
		payloadDigest: effect.payloadDigest,
		sessionId,
		messageId,
		writeBoundary,
	});
}

function sameCapabilities(value: readonly string[]): boolean {
	return (
		value.length === OPENCODE_REQUIRED_CAPABILITIES.length &&
		value.every(
			(capability, index) =>
				capability === OPENCODE_REQUIRED_CAPABILITIES[index],
		)
	);
}

function bindingFailure(
	message: string,
): OpencodeHostResult<ForbinRunObservation> {
	return failure("observation.binding-mismatch", message, "terminal");
}

function isAbsolutePath(value: string): boolean {
	return value.startsWith("/");
}

function isRecord(value: unknown): value is Record<string, unknown> {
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

function success<T>(value: T): OpencodeHostResult<T> {
	return {
		version: OPENCODE_WORKER_HOST_CONTRACT_VERSION,
		valid: true,
		value,
		issues: [],
	};
}

function failure<T>(
	code: string,
	message: string,
	disposition: OpencodeHostIssue["disposition"],
): OpencodeHostResult<T> {
	return {
		version: OPENCODE_WORKER_HOST_CONTRACT_VERSION,
		valid: false,
		value: null,
		issues: [{ code, message, disposition }],
	};
}
