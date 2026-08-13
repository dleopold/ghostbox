import {
	FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
	type ForbinProductionEffect,
	type ForbinProductionObservation,
	type ForbinProductionWorkerLifecycleEvidence,
	type ForbinProductionWorkerReadEvidence,
	type ForbinProductionWorkerResult,
	canonicalForbinProductionRunJson,
	decodeForbinProductionWorkerResult,
	forbinProductionRunDigest,
} from "./forbin-production-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
	isSupportedOpencodeProductionVersion,
} from "./opencode-production-compatibility.js";

export const OPENCODE_PRODUCTION_HOST_VERSION = 2;
export const OPENCODE_PRODUCTION_REQUIRED_CAPABILITIES = [
	"session.create",
	"session.get",
	"session.children",
	"session.status",
	"session.messages",
	"session.promptAsync",
	"session.abort",
] as const;

const MAX_RESPONSE_BYTES = 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 10_000;

export interface OpencodeProductionRequest {
	method: "GET" | "POST";
	path: string;
	directory: string;
	body?: unknown;
	timeoutClass?: "dispatch" | "evidence";
}

export interface OpencodeProductionResponse {
	status: number;
	contentType: string;
	body: string;
}

export interface OpencodeProductionTransport {
	request(
		request: OpencodeProductionRequest,
	): Promise<OpencodeProductionResponse>;
}

export type OpencodeProductionHostResult<T> =
	| { version: 2; valid: true; value: T; issues: [] }
	| {
			version: 2;
			valid: false;
			value: null;
			issues: Array<{
				code: string;
				message: string;
				disposition: "blocked" | "terminal-stop";
			}>;
	  };

export interface OpencodeProductionHostOptions {
	transport: OpencodeProductionTransport;
	directory: string;
	role: string;
}

export interface OpencodeProductionCompatibilityAttestation {
	version: 2;
	serverVersion: string;
	compatibilityPolicy: typeof OPENCODE_PRODUCTION_COMPATIBILITY_POLICY;
	compatibilityPolicyDigest: string;
	capabilities: readonly string[];
	directory: string;
	role: string;
	roleMode: "subagent" | "all";
}

export interface OpencodeProductionCompatibilityEvidence {
	attestation: OpencodeProductionCompatibilityAttestation;
	digest: string;
}

export interface OpencodeProductionReconciliation {
	observation: ForbinProductionObservation;
	outcome:
		| "worker-completed"
		| "worker-aborted"
		| "worker-error"
		| "indeterminate";
	assistantMessageId: string | null;
	workerResult: ForbinProductionWorkerResult | null;
}

/** Production-v2 boundary: host outcomes are evidence only, never transitions. */
export class OpencodeProductionWorkerHost {
	readonly #transport: OpencodeProductionTransport;
	readonly #directory: string;
	readonly #role: string;
	#compatibilityAttestationDigest: string | null = null;
	#creationAttempted = false;
	readonly #dispatchedMessageIds = new Set<string>();
	readonly #abortEffectIds = new Set<string>();

	constructor(options: OpencodeProductionHostOptions) {
		if (!options.directory.startsWith("/") || !nonEmpty(options.role)) {
			throw new Error(
				"Production OpenCode host requires absolute directory and role.",
			);
		}
		this.#transport = options.transport;
		this.#directory = options.directory;
		this.#role = options.role;
	}

	async checkCompatibility(
		effect: ForbinProductionEffect,
	): Promise<OpencodeProductionHostResult<ForbinProductionObservation>> {
		this.#compatibilityAttestationDigest = null;
		if (
			!matches(effect, "host.check-compatibility", this.#role, null, null) ||
			effect.writeCapable ||
			effect.payload.compatibilityAttestationDigest !== null ||
			effect.payload.parentSessionId !== null ||
			effect.payload.canonicalHandoffDigest !== null ||
			effect.payload.workerDispatchBinding !== null
		) {
			return invalid(
				"host.effect-mismatch",
				"Compatibility must bind one exact unqualified v2 host effect.",
			);
		}
		const refreshed = await this.refreshCompatibility(null);
		if (!refreshed.valid) return refreshed;
		try {
			return success(
				observation(
					effect,
					"compatible",
					null,
					null,
					"not-reached",
					false,
					refreshed.value.attestation,
				),
			);
		} catch {
			return blocked(
				"host.compatibility-unavailable",
				"Compatibility evidence could not be bound to the effect.",
			);
		}
	}

	/**
	 * Re-establishes read-only compatibility evidence in a fresh controller
	 * process. This never creates a session or dispatches a model request.
	 */
	async refreshCompatibility(
		expectedDigest: string | null,
	): Promise<
		OpencodeProductionHostResult<OpencodeProductionCompatibilityEvidence>
	> {
		this.#compatibilityAttestationDigest = null;
		try {
			const health = await this.#json("GET", "/global/health");
			const agents = await this.#json("GET", "/agent");
			if (
				!record(health) ||
				health.healthy !== true ||
				!isSupportedOpencodeProductionVersion(health.version) ||
				!Array.isArray(agents)
			) {
				return blocked(
					"host.compatibility-unsupported",
					"OpenCode health or the owner-selected >=1.18.5 <1.19.0 release contract is unsupported.",
				);
			}
			const roles = agents.filter(
				(agent) => record(agent) && agent.name === this.#role,
			);
			const roleMode = roles[0]?.mode;
			if (
				roles.length !== 1 ||
				(roleMode !== "subagent" && roleMode !== "all")
			) {
				return blocked(
					"host.compatibility-unsupported",
					"The exact production worker role is unavailable or unsupported.",
				);
			}
			const attestation: OpencodeProductionCompatibilityAttestation = {
				version: OPENCODE_PRODUCTION_HOST_VERSION,
				serverVersion: health.version as string,
				compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
				compatibilityPolicyDigest:
					OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
				capabilities: [...OPENCODE_PRODUCTION_REQUIRED_CAPABILITIES],
				directory: this.#directory,
				role: this.#role,
				roleMode,
			};
			const digest = forbinProductionRunDigest(attestation);
			if (expectedDigest !== null && digest !== expectedDigest) {
				return blocked(
					"host.compatibility-stale",
					"Fresh host compatibility no longer matches the durable attestation.",
				);
			}
			this.#compatibilityAttestationDigest = digest;
			return success({ attestation, digest });
		} catch {
			return blocked(
				"host.compatibility-unavailable",
				"Compatibility reads were unavailable or malformed.",
			);
		}
	}

	async createDirectChild(
		effect: ForbinProductionEffect,
	): Promise<OpencodeProductionHostResult<ForbinProductionObservation>> {
		if (
			!matches(effect, "worker.create-session", this.#role, null, null) ||
			!effect.writeCapable ||
			!this.#attestationMatches(effect) ||
			!nonEmpty(effect.payload.parentSessionId) ||
			effect.payload.canonicalHandoffDigest !== null ||
			effect.payload.workerDispatchBinding !== null
		) {
			return invalid(
				"session.effect-mismatch",
				"Session creation requires the current attestation and active parent identity.",
			);
		}
		if (this.#creationAttempted) {
			return invalid(
				"session.create-already-attempted",
				"One host instance may attempt exactly one direct-child creation.",
			);
		}
		const parentSessionId = effect.payload.parentSessionId;
		let before: Map<string, Record<string, unknown>>;
		try {
			const parent = await this.#json(
				"GET",
				`/session/${encodeURIComponent(parentSessionId)}`,
			);
			if (!this.#isExactSession(parent, parentSessionId, undefined)) {
				return invalid(
					"session.parent-mismatch",
					"The active parent session does not match the exact repository.",
				);
			}
			const children = await this.#json(
				"GET",
				`/session/${encodeURIComponent(parentSessionId)}/children`,
			);
			before = this.#directChildren(children, parentSessionId);
		} catch {
			return invalid(
				"session.parent-evidence-invalid",
				"Active-parent and pre-create child evidence must be authoritative.",
			);
		}

		let child: unknown;
		this.#creationAttempted = true;
		try {
			child = await this.#json("POST", "/session", {
				parentID: parentSessionId,
				title: `ghostbox:${effect.runId}`,
			});
		} catch {
			return success(
				observation(effect, "indeterminate", null, null, "unknown", true, {
					acknowledgement: "lost",
					parentSessionId,
				}),
			);
		}
		if (
			!record(child) ||
			!nonEmpty(child.id) ||
			child.directory !== this.#directory ||
			child.parentID !== parentSessionId ||
			before.has(child.id)
		) {
			return success(
				observation(
					effect,
					"mismatch",
					record(child) && nonEmpty(child.id) ? child.id : null,
					null,
					"crossed",
					true,
					{ mismatch: "created-child", parentSessionId },
				),
			);
		}

		try {
			const parentAfter = await this.#json(
				"GET",
				`/session/${encodeURIComponent(parentSessionId)}`,
			);
			const childrenAfter = await this.#json(
				"GET",
				`/session/${encodeURIComponent(parentSessionId)}/children`,
			);
			const after = this.#directChildren(childrenAfter, parentSessionId);
			const added = [...after.keys()].filter((id) => !before.has(id));
			const removed = [...before.keys()].filter((id) => !after.has(id));
			if (
				!this.#isExactSession(parentAfter, parentSessionId, undefined) ||
				added.length !== 1 ||
				added[0] !== child.id ||
				removed.length !== 0 ||
				after.size !== before.size + 1
			) {
				return success(
					observation(effect, "mismatch", child.id, null, "crossed", true, {
						added,
						removed,
						parentSessionId,
					}),
				);
			}
			return success(
				observation(
					effect,
					"session-created",
					child.id,
					null,
					"crossed",
					true,
					{
						parentSessionId,
						childSessionId: child.id,
						beforeChildIds: [...before.keys()].sort(),
						afterChildIds: [...after.keys()].sort(),
					},
				),
			);
		} catch {
			return success(
				observation(effect, "indeterminate", child.id, null, "unknown", true, {
					reconciliation: "unavailable",
					parentSessionId,
				}),
			);
		}
	}

	async dispatch(
		effect: ForbinProductionEffect,
		canonicalHandoffJson: string,
	): Promise<OpencodeProductionHostResult<ForbinProductionObservation>> {
		const handoff = decodeCanonicalJson(canonicalHandoffJson);
		if (
			!matches(
				effect,
				"worker.dispatch",
				this.#role,
				effect.sessionId,
				effect.messageId,
			) ||
			!effect.writeCapable ||
			!this.#attestationMatches(effect) ||
			!nonEmpty(effect.payload.parentSessionId) ||
			!digest(effect.payload.canonicalHandoffDigest) ||
			effect.payload.workerDispatchBinding !== null ||
			handoff === null ||
			forbinProductionRunDigest(handoff) !==
				effect.payload.canonicalHandoffDigest
		) {
			return invalid(
				"dispatch.effect-mismatch",
				"Dispatch requires the exact attested worker identities and canonical handoff bytes.",
			);
		}
		if (this.#dispatchedMessageIds.has(effect.messageId as string)) {
			return invalid(
				"dispatch.already-attempted",
				"A durable message identity cannot be dispatched more than once.",
			);
		}
		if (!(await this.#workerSessionMatches(effect))) {
			return invalid(
				"dispatch.session-mismatch",
				"Dispatch cannot target stale, missing, or reparented worker evidence.",
			);
		}
		this.#dispatchedMessageIds.add(effect.messageId as string);
		const dispatchEnvelope = canonicalOpencodeProductionDispatchEnvelope(
			effect,
			canonicalHandoffJson,
		);
		const policy = effect.payload.workerMonitorPolicy;
		const observedAtMs = Date.now();
		try {
			const response = await this.#transport.request({
				method: "POST",
				path: `/session/${encodeURIComponent(effect.sessionId as string)}/prompt_async`,
				directory: this.#directory,
				body: {
					messageID: effect.messageId,
					agent: this.#role,
					parts: [{ type: "text", text: dispatchEnvelope }],
				},
				timeoutClass: "dispatch",
			});
			if (response.status === 204 && response.body === "") {
				return success(
					observation(
						effect,
						"dispatch-accepted",
						effect.sessionId,
						effect.messageId,
						"crossed",
						true,
						{ accepted: true },
						undefined,
						policy
							? dispatchLifecycle(
									effect,
									observedAtMs,
									"dispatch-acknowledged",
									null,
								)
							: undefined,
					),
				);
			}
			return success(
				observation(
					effect,
					"indeterminate",
					effect.sessionId,
					effect.messageId,
					"unknown",
					true,
					response.status === 204
						? { acknowledgement: "lost", cause: "unexpected-body" }
						: {
								acknowledgement: "lost",
								cause: "unexpected-status",
								httpStatus: boundedHttpStatus(response.status),
							},
					undefined,
					policy
						? dispatchLifecycle(
								effect,
								observedAtMs,
								"acknowledgement-lost",
								response.status === 204
									? "unexpected-body"
									: "unexpected-status",
							)
						: undefined,
				),
			);
		} catch (error) {
			// A lost acknowledgement cannot prove the handoff was not accepted.
			return success(
				observation(
					effect,
					"indeterminate",
					effect.sessionId,
					effect.messageId,
					"unknown",
					true,
					{
						acknowledgement: "lost",
						cause: dispatchFailureCause(error),
					},
					undefined,
					policy
						? dispatchLifecycle(
								effect,
								observedAtMs,
								"acknowledgement-lost",
								lifecycleFailureCause(error),
							)
						: undefined,
				),
			);
		}
	}

	async abort(
		effect: ForbinProductionEffect,
	): Promise<OpencodeProductionHostResult<ForbinProductionObservation>> {
		if (
			!matches(
				effect,
				"worker.abort",
				this.#role,
				effect.sessionId,
				effect.messageId,
			) ||
			!effect.writeCapable ||
			!this.#attestationMatches(effect) ||
			!nonEmpty(effect.payload.parentSessionId) ||
			!digest(effect.payload.canonicalHandoffDigest) ||
			!dispatchBindingMatches(effect)
		) {
			return invalid(
				"abort.effect-mismatch",
				"Abort requires the exact attested worker and handoff identities.",
			);
		}
		if (this.#abortEffectIds.has(effect.effectId)) {
			return invalid(
				"abort.already-attempted",
				"A durable abort effect cannot be attempted more than once.",
			);
		}
		if (!(await this.#workerSessionMatches(effect))) {
			return invalid(
				"abort.session-mismatch",
				"Abort cannot target stale, missing, or reparented worker evidence.",
			);
		}
		this.#abortEffectIds.add(effect.effectId);
		try {
			const accepted = await this.#json(
				"POST",
				`/session/${encodeURIComponent(effect.sessionId as string)}/abort`,
			);
			if (accepted === true) {
				return success(
					observation(
						effect,
						"abort-accepted",
						effect.sessionId,
						effect.messageId,
						"crossed",
						true,
						{ accepted: true },
					),
				);
			}
		} catch {
			// Lost abort acknowledgements remain indeterminate.
		}
		return success(
			observation(
				effect,
				"indeterminate",
				effect.sessionId,
				effect.messageId,
				"unknown",
				true,
				{ acknowledgement: "lost" },
			),
		);
	}

	async reconcile(
		effect: ForbinProductionEffect,
	): Promise<OpencodeProductionHostResult<OpencodeProductionReconciliation>> {
		if (
			!matches(
				effect,
				"worker.reconcile",
				this.#role,
				effect.sessionId,
				effect.messageId,
			) ||
			effect.writeCapable ||
			!this.#attestationMatches(effect) ||
			!nonEmpty(effect.payload.parentSessionId) ||
			!digest(effect.payload.canonicalHandoffDigest) ||
			!dispatchBindingMatches(effect)
		) {
			return invalid(
				"reconcile.effect-mismatch",
				"Reconciliation requires the exact attested worker and handoff identities.",
			);
		}
		try {
			const sessionPath = `/session/${encodeURIComponent(effect.sessionId as string)}`;
			const monitored =
				effect.payload.workerMonitorPolicy !== undefined &&
				effect.payload.workerMonitorSample !== undefined;
			const [sessionRead, statusRead, messagesRead, exactUserRead] =
				await Promise.all([
					this.#readJson(sessionPath),
					this.#readJson("/session/status"),
					this.#readJson(`${sessionPath}/message`),
					monitored
						? this.#readJson(
								`${sessionPath}/message/${encodeURIComponent(effect.messageId as string)}`,
							)
						: Promise.resolve({
								value: null,
								evidence: null as ForbinProductionWorkerReadEvidence | null,
							}),
				]);
			const reads = lifecycleReads(
				sessionRead.evidence,
				statusRead.evidence,
				messagesRead.evidence,
				exactUserRead.evidence,
				null,
			);
			if (
				[sessionRead, statusRead, messagesRead].some(
					(read) => read.value === null,
				) ||
				(monitored &&
					exactUserRead.value === null &&
					exactUserRead.evidence?.status !== "not-found")
			) {
				return success(this.#pending(effect, "read-transient", reads, null));
			}
			const session = sessionRead.value;
			const statuses = statusRead.value;
			const messages = messagesRead.value;
			if (
				!this.#isExactSession(
					session,
					effect.sessionId as string,
					effect.payload.parentSessionId,
				) ||
				!record(statuses) ||
				!Array.isArray(messages)
			) {
				return invalid(
					"reconcile.response-malformed",
					"Authoritative session, status, and message reads are malformed or reparented.",
				);
			}
			const entries = messages.filter(record);
			if (entries.length !== messages.length) {
				return invalid(
					"reconcile.messages-malformed",
					"Every message must use one exact entry shape.",
				);
			}
			const users = entries.filter(
				(entry) => record(entry.info) && entry.info.id === effect.messageId,
			);
			if (users.length === 0) {
				return success(
					this.#pending(
						effect,
						monitored && exactUserRead.evidence?.status !== "not-found"
							? "read-transient"
							: "admission-pending",
						reads,
						null,
					),
				);
			}
			if (users.length > 1) {
				return invalid(
					"reconcile.message-duplicate",
					"The durable user message identity resolved more than once.",
				);
			}
			const user = users[0];
			if (
				monitored &&
				(exactUserRead.value === null ||
					canonicalForbinProductionRunJson(exactUserRead.value) !==
						canonicalForbinProductionRunJson(user))
			) {
				return success(this.#pending(effect, "read-transient", reads, null));
			}
			const userInfo = user?.info;
			if (
				monitored &&
				record(userInfo) &&
				userInfo.role === "user" &&
				userInfo.sessionID === effect.sessionId &&
				userInfo.agent === this.#role &&
				Array.isArray(user?.parts) &&
				user.parts.length === 0
			) {
				return success(this.#pending(effect, "admitted", reads, null));
			}
			const userEnvelope = exactUserTextJson(user?.parts);
			if (
				!record(userInfo) ||
				userInfo.role !== "user" ||
				userInfo.sessionID !== effect.sessionId ||
				userInfo.agent !== this.#role ||
				userEnvelope === null ||
				!dispatchEnvelopeMatches(userEnvelope, effect)
			) {
				return invalid(
					"reconcile.message-identity-mismatch",
					"The user message must preserve the exact session, role, and canonical handoff.",
				);
			}
			const assistants = entries.filter(
				(entry) =>
					record(entry.info) &&
					entry.info.role === "assistant" &&
					entry.info.parentID === effect.messageId,
			);
			if (assistants.length > 1) {
				return invalid(
					"reconcile.assistant-duplicate",
					"One prompt cannot reconcile to multiple assistant results.",
				);
			}
			const sessionStatus = parseSessionStatus(
				statuses[effect.sessionId as string],
			);
			const assistantEntry = assistants[0];
			if (!assistantEntry)
				return success(
					this.#pending(
						effect,
						sessionStatus === "busy" ? "running" : "admitted",
						reads,
						null,
						sessionStatus,
					),
				);
			const assistant = assistantEntry.info;
			if (
				!record(assistant) ||
				assistant.sessionID !== effect.sessionId ||
				!nonEmpty(assistant.id)
			) {
				return invalid(
					"reconcile.assistant-identity-mismatch",
					"Assistant evidence must bind the exact session and one identity.",
				);
			}
			if (monitored) {
				const exactAssistantRead = await this.#readJson(
					`${sessionPath}/message/${encodeURIComponent(assistant.id)}`,
				);
				reads.exactAssistant = exactAssistantRead.evidence;
				if (
					exactAssistantRead.value === null ||
					canonicalForbinProductionRunJson(exactAssistantRead.value) !==
						canonicalForbinProductionRunJson(assistantEntry)
				) {
					return success(
						this.#pending(effect, "read-transient", reads, assistant.id),
					);
				}
			}
			const hasError = Object.hasOwn(assistant, "error");
			const time = decodeAssistantTime(assistant.time);
			if (time === null) {
				return invalid(
					"reconcile.assistant-time-malformed",
					"Assistant time must use exact non-negative OpenCode timestamps.",
				);
			}
			const hasCompleted = time.completed !== null;
			const hasFinish = typeof assistant.finish === "string";
			if (hasError) {
				const decodedError = decodeAssistantError(assistant.error);
				if (decodedError === null) {
					return invalid(
						"reconcile.assistant-error-malformed",
						"Assistant error must use the exact supported bounded OpenCode contract shape.",
					);
				}
				if (
					hasFinish &&
					!(
						record(assistant.error) &&
						assistant.error.name === "ContextOverflowError" &&
						assistant.finish === "error"
					)
				) {
					return invalid(
						"reconcile.assistant-terminal-contradiction",
						"Assistant error evidence cannot contain an unsupported finish reason.",
					);
				}
				if (!hasCompleted)
					return success(this.#pending(effect, "running", reads, assistant.id));
				return success(
					this.#terminal(
						effect,
						assistant.id,
						decodedError === "aborted" ? "worker-aborted" : "worker-error",
						null,
						reads,
					),
				);
			}
			if (hasCompleted !== hasFinish) {
				return invalid(
					"reconcile.assistant-terminal-malformed",
					"Completion time and finish reason must appear together.",
				);
			}
			if (!hasCompleted)
				return success(this.#pending(effect, "running", reads, assistant.id));
			const rawResult = exactAssistantTextJson(assistantEntry.parts);
			if (rawResult === null) {
				return invalid(
					"worker-result.message-invalid",
					"A completed assistant must contain exactly one canonical structured result.",
				);
			}
			const decoded = decodeOpencodeProductionWorkerResult(rawResult, effect);
			if (!decoded.valid) return decoded;
			return success(
				this.#terminal(
					effect,
					assistant.id,
					"worker-completed",
					decoded.value,
					reads,
				),
			);
		} catch {
			return success(
				this.#pending(
					effect,
					"read-transient",
					lifecycleReads(null, null, null, null, null),
					null,
				),
			);
		}
	}

	async #readJson(path: string): Promise<{
		value: unknown | null;
		evidence: ForbinProductionWorkerReadEvidence;
	}> {
		try {
			const response = await this.#transport.request({
				method: "GET",
				path,
				directory: this.#directory,
				timeoutClass: "evidence",
			});
			const base = {
				httpStatus: boundedHttpStatus(response.status),
				bytes: Buffer.byteLength(response.body),
				bodyDigest: forbinProductionRunDigest(response.body),
			};
			if (response.status === 404)
				return { value: null, evidence: { status: "not-found", ...base } };
			if (response.status < 200 || response.status >= 300)
				return {
					value: null,
					evidence: { status: "unexpected-status", ...base },
				};
			if (!response.contentType.toLowerCase().includes("application/json"))
				return {
					value: null,
					evidence: { status: "unexpected-content-type", ...base },
				};
			try {
				return {
					value: JSON.parse(response.body) as unknown,
					evidence: { status: "ok", ...base },
				};
			} catch {
				return { value: null, evidence: { status: "malformed", ...base } };
			}
		} catch (error) {
			return {
				value: null,
				evidence: {
					status: readFailureStatus(error),
					httpStatus: null,
					bytes: null,
					bodyDigest: null,
				},
			};
		}
	}

	#attestationMatches(effect: ForbinProductionEffect): boolean {
		return (
			this.#compatibilityAttestationDigest !== null &&
			effect.payload.compatibilityAttestationDigest ===
				this.#compatibilityAttestationDigest
		);
	}

	async #workerSessionMatches(
		effect: ForbinProductionEffect,
	): Promise<boolean> {
		try {
			const session = await this.#json(
				"GET",
				`/session/${encodeURIComponent(effect.sessionId as string)}`,
			);
			return this.#isExactSession(
				session,
				effect.sessionId as string,
				effect.payload.parentSessionId,
			);
		} catch {
			return false;
		}
	}

	#isExactSession(
		value: unknown,
		sessionId: string,
		parentSessionId: string | null | undefined,
	): boolean {
		return (
			record(value) &&
			value.id === sessionId &&
			value.directory === this.#directory &&
			(parentSessionId === undefined
				? true
				: parentSessionId === null
					? value.parentID === undefined || value.parentID === null
					: value.parentID === parentSessionId)
		);
	}

	#directChildren(
		value: unknown,
		parentSessionId: string,
	): Map<string, Record<string, unknown>> {
		if (!Array.isArray(value)) throw new Error("children must be an array");
		const children = new Map<string, Record<string, unknown>>();
		for (const child of value) {
			if (
				!record(child) ||
				!nonEmpty(child.id) ||
				child.parentID !== parentSessionId ||
				child.directory !== this.#directory ||
				children.has(child.id)
			) {
				throw new Error("direct-child evidence is malformed");
			}
			children.set(child.id, child);
		}
		return children;
	}

	#pending(
		effect: ForbinProductionEffect,
		classification:
			| "admission-pending"
			| "admitted"
			| "running"
			| "read-transient",
		reads: ForbinProductionWorkerLifecycleEvidence["reads"],
		assistantMessageId: string | null = null,
		sessionStatus: ForbinProductionWorkerLifecycleEvidence["sessionStatus"] = "unknown",
	): OpencodeProductionReconciliation {
		if (
			!effect.payload.workerMonitorPolicy ||
			!effect.payload.workerMonitorSample
		) {
			return this.#legacyIndeterminate(effect, assistantMessageId);
		}
		const lifecycle = reconcileLifecycle(
			effect,
			classification,
			reads,
			assistantMessageId,
			sessionStatus,
		);
		const stopped = [
			"admission-deadline",
			"execution-deadline",
			"sample-budget",
			"ambiguous",
		].includes(lifecycle.classification);
		return {
			observation: observation(
				effect,
				stopped ? "indeterminate" : "worker-pending",
				effect.sessionId,
				effect.messageId,
				"not-reached",
				false,
				{ assistantMessageId, classification },
				undefined,
				lifecycle,
			),
			outcome: "indeterminate",
			assistantMessageId,
			workerResult: null,
		};
	}

	#terminal(
		effect: ForbinProductionEffect,
		assistantMessageId: string,
		outcome: "worker-completed" | "worker-aborted" | "worker-error",
		workerResult: ForbinProductionWorkerResult | null,
		reads: ForbinProductionWorkerLifecycleEvidence["reads"],
	): OpencodeProductionReconciliation {
		const lifecycle =
			effect.payload.workerMonitorPolicy && effect.payload.workerMonitorSample
				? reconcileLifecycle(
						effect,
						outcome === "worker-completed"
							? "terminal-completed"
							: outcome === "worker-aborted"
								? "terminal-aborted"
								: "terminal-error",
						reads,
						assistantMessageId,
					)
				: undefined;
		return {
			observation: observation(
				effect,
				outcome,
				effect.sessionId,
				effect.messageId,
				"not-reached",
				false,
				{
					assistantMessageId,
					workerResultDigest:
						workerResult === null
							? null
							: forbinProductionRunDigest(workerResult),
				},
				workerResult === null
					? undefined
					: forbinProductionRunDigest(workerResult),
				lifecycle,
			),
			outcome,
			assistantMessageId,
			workerResult,
		};
	}

	#legacyIndeterminate(
		effect: ForbinProductionEffect,
		assistantMessageId: string | null,
	): OpencodeProductionReconciliation {
		return {
			observation: observation(
				effect,
				"indeterminate",
				effect.sessionId,
				effect.messageId,
				"not-reached",
				false,
				{ assistantMessageId },
			),
			outcome: "indeterminate",
			assistantMessageId,
			workerResult: null,
		};
	}

	async #json(
		method: "GET" | "POST",
		path: string,
		body?: unknown,
	): Promise<unknown> {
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

export function canonicalOpencodeProductionDispatchEnvelope(
	effect: ForbinProductionEffect,
	canonicalHandoffJson: string,
): string {
	const handoff = decodeCanonicalJson(canonicalHandoffJson);
	if (
		effect.kind !== "worker.dispatch" ||
		handoff === null ||
		forbinProductionRunDigest(handoff) !== effect.payload.canonicalHandoffDigest
	) {
		throw new Error(
			"Dispatch envelope requires the exact canonical handoff-bound effect.",
		);
	}
	return canonicalForbinProductionRunJson({
		version: OPENCODE_PRODUCTION_HOST_VERSION,
		dispatch: {
			effectId: effect.effectId,
			runId: effect.runId,
			generation: effect.generation,
			taskId: effect.taskId,
			role: effect.role,
			purpose: effect.purpose,
			payloadDigest: effect.payloadDigest,
		},
		canonicalHandoff: handoff,
	});
}

export function createOpencodeProductionFetchTransport(
	baseUrl: string,
	options: {
		timeoutMs?: number;
		dispatchTimeoutMs?: number;
		evidenceTimeoutMs?: number;
		headers?: Readonly<Record<string, string>>;
		fetchImplementation?: typeof fetch;
	} = {},
): OpencodeProductionTransport {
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
	const dispatchTimeoutMs = options.dispatchTimeoutMs ?? timeoutMs;
	const evidenceTimeoutMs = options.evidenceTimeoutMs ?? 5_000;
	if (
		[timeoutMs, dispatchTimeoutMs, evidenceTimeoutMs].some(
			(value) => !Number.isInteger(value) || value <= 0,
		)
	) {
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
				signal: AbortSignal.timeout(
					request.timeoutClass === "dispatch"
						? dispatchTimeoutMs
						: request.timeoutClass === "evidence"
							? evidenceTimeoutMs
							: timeoutMs,
				),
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
		throw new Error("opencode.response-too-large");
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
				throw new Error("opencode.response-too-large");
			}
			chunks.push(Buffer.from(value));
		}
	} finally {
		reader.releaseLock();
	}
	return Buffer.concat(chunks, total).toString("utf8");
}

function dispatchFailureCause(
	error: unknown,
): "timeout" | "network-error" | "response-too-large" | "unknown-error" {
	if (error instanceof DOMException && error.name === "TimeoutError") {
		return "timeout";
	}
	if (error instanceof TypeError) return "network-error";
	if (
		error instanceof Error &&
		error.message === "opencode.response-too-large"
	) {
		return "response-too-large";
	}
	return "unknown-error";
}

function lifecycleFailureCause(
	error: unknown,
): Exclude<ForbinProductionWorkerLifecycleEvidence["cause"], null> {
	const cause = dispatchFailureCause(error);
	return cause === "unknown-error" ? "read-unavailable" : cause;
}

function readFailureStatus(
	error: unknown,
): ForbinProductionWorkerReadEvidence["status"] {
	const cause = dispatchFailureCause(error);
	return cause === "unknown-error" ? "malformed" : cause;
}

function boundedHttpStatus(status: number): number | null {
	return Number.isInteger(status) && status >= 100 && status <= 599
		? status
		: null;
}

function parseSessionStatus(
	value: unknown,
): "busy" | "retry" | "idle" | "unknown" {
	return record(value) && ["busy", "retry", "idle"].includes(String(value.type))
		? (value.type as "busy" | "retry" | "idle")
		: value === undefined
			? "idle"
			: "unknown";
}

export function decodeOpencodeProductionWorkerResult(
	value: unknown,
	effect: ForbinProductionEffect,
): OpencodeProductionHostResult<ForbinProductionWorkerResult> {
	const decoded = decodeForbinProductionWorkerResult(value);
	const dispatchBinding = effect.payload.workerDispatchBinding;
	if (
		decoded === null ||
		effect.kind !== "worker.reconcile" ||
		effect.taskId === null ||
		dispatchBinding === null ||
		dispatchBinding.effectId !== effect.payload.targetEffectId ||
		decoded.effectId !== dispatchBinding.effectId ||
		decoded.runId !== effect.runId ||
		decoded.generation !== dispatchBinding.generation ||
		decoded.taskId !== effect.taskId ||
		decoded.role !== effect.role ||
		decoded.purpose !== effect.purpose ||
		decoded.payloadDigest !== dispatchBinding.payloadDigest ||
		!allowedStatus(decoded.purpose, decoded.status) ||
		!workerResultEvidenceMatches(decoded, effect)
	) {
		return invalid(
			"worker-result.contract-invalid",
			"Worker output must use the complete v2 role-specific result contract and completed effect identity.",
		);
	}
	return success(decoded);
}

function observation(
	effect: ForbinProductionEffect,
	outcome: ForbinProductionObservation["outcome"],
	sessionId: string | null,
	messageId: string | null,
	writeBoundary: ForbinProductionObservation["writeBoundary"],
	writesObserved: boolean,
	evidence: unknown,
	resultDigest?: string,
	workerLifecycle?: ForbinProductionWorkerLifecycleEvidence,
): ForbinProductionObservation {
	const evidenceDigest = forbinProductionRunDigest(evidence);
	return {
		version: FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION,
		observationId: [effect.effectId, "observation", outcome].join(":"),
		effectId: effect.effectId,
		runId: effect.runId,
		generation: effect.generation,
		taskId: effect.taskId,
		role: effect.role,
		purpose: effect.purpose,
		kind: effect.kind,
		payloadDigest: effect.payloadDigest,
		outcome,
		resultCode: "none",
		evidenceDigest,
		resultDigest: resultDigest ?? evidenceDigest,
		sessionId,
		messageId,
		nextTaskId: null,
		receiptDigest: effect.payload.receiptDigest,
		writeBoundary,
		writesObserved,
		...(workerLifecycle ? { workerLifecycle } : {}),
	};
}

function dispatchLifecycle(
	effect: ForbinProductionEffect,
	observedAtMs: number,
	classification: "dispatch-acknowledged" | "acknowledgement-lost",
	cause: ForbinProductionWorkerLifecycleEvidence["cause"],
): ForbinProductionWorkerLifecycleEvidence {
	return {
		version: 1,
		dispatchEffectId: effect.effectId,
		source: "dispatch",
		sample: 1,
		observedAtMs,
		classification,
		cause,
		admissionObserved: classification === "dispatch-acknowledged",
		sessionStatus: "unknown",
		assistantMessageId: null,
		terminal: null,
		reads: lifecycleReads(null, null, null, null, null),
	};
}

function reconcileLifecycle(
	effect: ForbinProductionEffect,
	classification: ForbinProductionWorkerLifecycleEvidence["classification"],
	reads: ForbinProductionWorkerLifecycleEvidence["reads"],
	assistantMessageId: string | null,
	sessionStatus: ForbinProductionWorkerLifecycleEvidence["sessionStatus"] = "unknown",
): ForbinProductionWorkerLifecycleEvidence {
	const policy = effect.payload.workerMonitorPolicy;
	const sample = effect.payload.workerMonitorSample;
	if (!policy || !sample)
		throw new Error("Monitored reconciliation policy missing.");
	const observedAtMs = Date.now();
	const terminal = [
		"terminal-completed",
		"terminal-aborted",
		"terminal-error",
	].includes(classification);
	const admitted =
		effect.payload.workerAdmissionObserved === true ||
		[
			"admitted",
			"running",
			"terminal-completed",
			"terminal-aborted",
			"terminal-error",
		].includes(classification);
	const deadlineClassification = terminal
		? classification
		: sample >= policy.maxSamples
			? "sample-budget"
			: !admitted && observedAtMs >= policy.admissionDeadlineMs
				? "admission-deadline"
				: admitted && observedAtMs >= policy.executionDeadlineMs
					? "execution-deadline"
					: classification;
	return {
		version: 1,
		dispatchEffectId: policy.dispatchEffectId,
		source: "reconcile",
		sample,
		observedAtMs,
		classification: deadlineClassification,
		cause: classification === "read-transient" ? "read-unavailable" : null,
		admissionObserved: admitted,
		sessionStatus,
		assistantMessageId,
		terminal:
			classification === "terminal-completed"
				? "completed"
				: classification === "terminal-aborted"
					? "aborted"
					: classification === "terminal-error"
						? "error"
						: null,
		reads,
	};
}

function lifecycleReads(
	session: ForbinProductionWorkerReadEvidence | null,
	status: ForbinProductionWorkerReadEvidence | null,
	messageList: ForbinProductionWorkerReadEvidence | null,
	exactUser: ForbinProductionWorkerReadEvidence | null,
	exactAssistant: ForbinProductionWorkerReadEvidence | null,
): ForbinProductionWorkerLifecycleEvidence["reads"] {
	return { session, status, messageList, exactUser, exactAssistant };
}

function matches(
	effect: ForbinProductionEffect,
	kind: ForbinProductionEffect["kind"],
	role: string,
	sessionId: string | null,
	messageId: string | null,
): boolean {
	return (
		effect.version === FORBIN_PRODUCTION_RUN_PROTOCOL_VERSION &&
		effect.kind === kind &&
		effect.role === role &&
		effect.sessionId === sessionId &&
		effect.messageId === messageId &&
		effect.payloadDigest === forbinProductionRunDigest(effect.payload)
	);
}

function dispatchBindingMatches(effect: ForbinProductionEffect): boolean {
	const binding = effect.payload.workerDispatchBinding;
	return (
		binding !== null &&
		nonEmpty(binding.effectId) &&
		binding.effectId === effect.payload.targetEffectId &&
		Number.isInteger(binding.generation) &&
		binding.generation > 0 &&
		digest(binding.payloadDigest)
	);
}

function allowedStatus(purpose: unknown, status: unknown): boolean {
	const statuses: Record<string, string[]> = {
		"revise-split": ["split-revised", "revision-stopped"],
		"materialize-split": [
			"materialized",
			"materialization-stopped",
			"handoff-assembly-no-write",
			"blocked",
			"failed",
		],
		"execute-task": [
			"done",
			"review-ready",
			"split-proposed",
			"needs-split",
			"partial",
			"blocked",
			"failed",
			"unsafe",
			"application-safety-stop",
			"handoff-assembly-no-write",
		],
		"review-task": ["passed", "must-fix", "blocked", "failed"],
		"remediate-task": [
			"review-ready",
			"blocked",
			"failed",
			"unsafe",
			"handoff-assembly-no-write",
		],
		"document-task": [
			"documentation-completed",
			"blocked",
			"failed",
			"handoff-assembly-no-write",
		],
		"finalize-task": ["done", "blocked", "failed"],
	};
	return (
		typeof purpose === "string" &&
		typeof status === "string" &&
		statuses[purpose]?.includes(status) === true
	);
}

function workerResultEvidenceMatches(
	result: ForbinProductionWorkerResult,
	effect: ForbinProductionEffect,
): boolean {
	const requiresDocumentationEvidence =
		(result.purpose === "execute-task" &&
			(result.status === "review-ready" || result.status === "done")) ||
		(result.purpose === "remediate-task" && result.status === "review-ready");
	if (
		requiresDocumentationEvidence &&
		(!result.documentationEvidence ||
			result.documentationEvidence.generation.taskId !== result.taskId ||
			result.documentationEvidence.generation.implementationEvidenceDigest !==
				result.controlDigest)
	) {
		return false;
	}
	if (!requiresDocumentationEvidence && result.documentationEvidence != null)
		return false;
	if (result.purpose === "document-task") {
		const proposal = effect.payload.documentationEvidence?.proposal;
		const documentation = result.documentationResultEvidence;
		if (result.status === "documentation-completed") {
			if (
				!proposal ||
				!documentation ||
				result.writeBoundary !== "crossed" ||
				!result.writesObserved ||
				documentation.proposalDigest !== forbinProductionRunDigest(proposal) ||
				documentation.generationDigest !== proposal.generation.generationDigest
			) {
				return false;
			}
		} else if (documentation != null) {
			return false;
		}
	} else if (result.documentationResultEvidence != null) {
		return false;
	}
	if (result.purpose === "finalize-task") {
		const envelope = effect.payload.finalizationEvidence;
		const finalization = result.finalizationResultEvidence;
		if (result.status === "done") {
			if (
				!envelope ||
				!finalization ||
				finalization.finalizationIdentity !== envelope.finalizationIdentity ||
				finalization.envelopeDigest !== envelope.envelopeDigest ||
				finalization.taskId !== envelope.taskId ||
				finalization.checkedCriteria.length !== envelope.task.criteria.length ||
				!envelope.task.criteria.every(
					(criterion, index) =>
						finalization.checkedCriteria[index] === criterion.index,
				) ||
				finalization.ownedResourceIds.length !== 0 ||
				finalization.cleanupAbsenceDigest !==
					forbinProductionRunDigest({
						version: 1,
						finalizationIdentity: envelope.finalizationIdentity,
						ownedResourceIds: [],
						status: "absent",
					}) ||
				result.writeBoundary !== "crossed" ||
				!result.writesObserved
			) {
				return false;
			}
		} else if (finalization != null || result.writeBoundary === "unknown") {
			return false;
		}
	} else if (result.finalizationResultEvidence != null) {
		return false;
	}
	if (result.purpose === "revise-split") {
		return (
			result.receiptDigest === null &&
			result.writeBoundary === "not-reached" &&
			!result.writesObserved &&
			result.recoveryEvidence === null &&
			result.splitRevision != null &&
			result.materialization == null
		);
	}
	if (result.purpose === "materialize-split") {
		if (
			!effect.payload.receiptDigest ||
			result.receiptDigest !== effect.payload.receiptDigest
		) {
			return false;
		}
		if (result.status === "handoff-assembly-no-write") {
			const evidence = result.recoveryEvidence;
			return (
				evidence !== null &&
				result.materialization == null &&
				result.writeBoundary === "not-reached" &&
				!result.writesObserved &&
				evidence.writeBoundary === "not-reached" &&
				!evidence.writesObserved &&
				!evidence.authorizationConsumed &&
				evidence.authorizationDigest === effect.payload.authorizationDigest &&
				evidence.inputDigest === effect.payload.inputDigest &&
				evidence.baselineStateDigest === evidence.currentStateDigest
			);
		}
		if (!result.materialization) return false;
		return result.materialization.writeOutcome === "unknown"
			? result.writeBoundary === "unknown"
			: result.materialization.writeOutcome === "none"
				? result.writeBoundary === "not-reached" && !result.writesObserved
				: result.writeBoundary === "crossed" && result.writesObserved;
	}
	if (result.purpose === "remediate-task") {
		if (
			!effect.payload.receiptDigest ||
			result.receiptDigest !== effect.payload.receiptDigest
		) {
			return false;
		}
		if (result.status === "review-ready") {
			const evidence = result.remediationEvidence;
			return (
				evidence != null &&
				evidence.receiptDigest === result.receiptDigest &&
				evidence.implementationEvidenceDigest === result.controlDigest &&
				result.writeBoundary === "crossed" &&
				result.writesObserved
			);
		}
		if (result.remediationEvidence != null) return false;
	} else if (result.receiptDigest !== null) {
		return false;
	}
	if (result.purpose !== "remediate-task" && result.remediationEvidence != null)
		return false;
	if (result.status === "handoff-assembly-no-write") {
		const evidence = result.recoveryEvidence;
		return (
			evidence !== null &&
			result.writeBoundary === "not-reached" &&
			!result.writesObserved &&
			evidence.inputDigest === effect.payload.inputDigest &&
			evidence.authorizationDigest === effect.payload.authorizationDigest &&
			evidence.baselineStateDigest === evidence.currentStateDigest
		);
	}
	if (result.recoveryEvidence !== null || result.writeBoundary === "unknown") {
		return false;
	}
	return result.purpose === "review-task"
		? result.writeBoundary === "not-reached" && !result.writesObserved
		: result.writeBoundary === "crossed" && result.writesObserved;
}

function exactUserTextJson(value: unknown): unknown | null {
	if (!Array.isArray(value) || value.length !== 1 || !record(value[0])) {
		return null;
	}
	const part = value[0];
	if (part.type !== "text" || typeof part.text !== "string") return null;
	return decodeCanonicalJson(part.text);
}

function exactAssistantTextJson(value: unknown): unknown | null {
	if (!Array.isArray(value) || value.some((part) => !record(part))) return null;
	const parts = value as Array<Record<string, unknown>>;
	const supported =
		parts.length === 1
			? parts[0]?.type === "text"
			: parts.length === 3 &&
				parts[0]?.type === "step-start" &&
				parts[1]?.type === "text" &&
				parts[2]?.type === "step-finish";
	if (!supported) return null;
	const part = parts.length === 1 ? parts[0] : parts[1];
	if (!record(part)) return null;
	if (part.type !== "text" || typeof part.text !== "string") return null;
	return decodeCanonicalJson(part.text);
}

function dispatchEnvelopeMatches(
	value: unknown,
	effect: ForbinProductionEffect,
): boolean {
	const binding = effect.payload.workerDispatchBinding;
	if (
		binding === null ||
		!record(value) ||
		!hasExactKeys(value, ["version", "dispatch", "canonicalHandoff"]) ||
		value.version !== OPENCODE_PRODUCTION_HOST_VERSION ||
		!record(value.dispatch) ||
		!hasExactKeys(value.dispatch, [
			"effectId",
			"runId",
			"generation",
			"taskId",
			"role",
			"purpose",
			"payloadDigest",
		])
	) {
		return false;
	}
	return (
		value.dispatch.effectId === binding.effectId &&
		value.dispatch.runId === effect.runId &&
		value.dispatch.generation === binding.generation &&
		value.dispatch.taskId === effect.taskId &&
		value.dispatch.role === effect.role &&
		value.dispatch.purpose === effect.purpose &&
		value.dispatch.payloadDigest === binding.payloadDigest &&
		forbinProductionRunDigest(value.canonicalHandoff) ===
			effect.payload.canonicalHandoffDigest
	);
}

function decodeCanonicalJson(value: string): unknown | null {
	if (!nonEmpty(value)) return null;
	try {
		const decoded = JSON.parse(value) as unknown;
		return canonicalForbinProductionRunJson(decoded) === value ? decoded : null;
	} catch {
		return null;
	}
}

function decodeAssistantError(value: unknown): "aborted" | "error" | null {
	if (
		!record(value) ||
		!hasExactKeys(value, ["name", "data"]) ||
		!record(value.data) ||
		typeof value.name !== "string"
	) {
		return null;
	}
	if (value.name === "MessageAbortedError") {
		return exactStringFields(value.data, ["message"]) ? "aborted" : null;
	}
	if (value.name === "UnknownError") {
		return hasOnlyKeys(value.data, ["message", "ref"]) &&
			typeof value.data.message === "string" &&
			(value.data.ref === undefined || typeof value.data.ref === "string")
			? "error"
			: null;
	}
	if (value.name === "ProviderAuthError") {
		return exactStringFields(value.data, ["providerID", "message"])
			? "error"
			: null;
	}
	if (value.name === "MessageOutputLengthError") {
		return hasExactKeys(value.data, []) ? "error" : null;
	}
	if (value.name === "StructuredOutputError") {
		return hasExactKeys(value.data, ["message", "retries"]) &&
			typeof value.data.message === "string" &&
			nonNegativeInteger(value.data.retries)
			? "error"
			: null;
	}
	if (value.name === "ContextOverflowError") {
		return hasOnlyKeys(value.data, ["message", "responseBody"]) &&
			typeof value.data.message === "string" &&
			(value.data.responseBody === undefined ||
				typeof value.data.responseBody === "string")
			? "error"
			: null;
	}
	if (value.name === "ContentFilterError") {
		return exactStringFields(value.data, ["message"]) ? "error" : null;
	}
	if (value.name !== "APIError") return null;
	const allowed = new Set([
		"message",
		"statusCode",
		"isRetryable",
		"responseHeaders",
		"responseBody",
		"metadata",
	]);
	if (
		Object.keys(value.data).some((key) => !allowed.has(key)) ||
		typeof value.data.message !== "string" ||
		typeof value.data.isRetryable !== "boolean" ||
		(value.data.statusCode !== undefined &&
			!nonNegativeInteger(value.data.statusCode)) ||
		(value.data.responseBody !== undefined &&
			typeof value.data.responseBody !== "string") ||
		(value.data.responseHeaders !== undefined &&
			!stringRecord(value.data.responseHeaders)) ||
		(value.data.metadata !== undefined && !stringRecord(value.data.metadata))
	) {
		return null;
	}
	return "error";
}

function decodeAssistantTime(
	value: unknown,
): { created: number; completed: number | null } | null {
	if (
		!record(value) ||
		!hasOnlyKeys(value, ["created", "completed"]) ||
		!nonNegativeInteger(value.created) ||
		(value.completed !== undefined &&
			(!nonNegativeInteger(value.completed) || value.completed < value.created))
	) {
		return null;
	}
	return { created: value.created, completed: value.completed ?? null };
}

function exactStringFields(
	value: Record<string, unknown>,
	keys: string[],
): boolean {
	return (
		hasExactKeys(value, keys) &&
		keys.every((key) => typeof value[key] === "string")
	);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: string[]): boolean {
	const allowed = new Set(keys);
	return Object.keys(value).every((key) => allowed.has(key));
}

function stringRecord(value: unknown): boolean {
	return (
		record(value) &&
		Object.values(value).every((item) => typeof item === "string")
	);
}

function nonNegativeInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
	const actual = Object.keys(value).sort();
	const expected = [...keys].sort();
	return (
		actual.length === expected.length &&
		actual.every((key, index) => key === expected[index])
	);
}

function digest(value: unknown): value is string {
	return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function record(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmpty(value: unknown): value is string {
	return typeof value === "string" && value.length > 0;
}

function success<T>(value: T): OpencodeProductionHostResult<T> {
	return {
		version: OPENCODE_PRODUCTION_HOST_VERSION,
		valid: true,
		value,
		issues: [],
	};
}

function invalid<T>(
	code: string,
	message: string,
): OpencodeProductionHostResult<T> {
	return {
		version: OPENCODE_PRODUCTION_HOST_VERSION,
		valid: false,
		value: null,
		issues: [{ code, message, disposition: "terminal-stop" }],
	};
}

function blocked<T>(
	code: string,
	message: string,
): OpencodeProductionHostResult<T> {
	return {
		version: OPENCODE_PRODUCTION_HOST_VERSION,
		valid: false,
		value: null,
		issues: [{ code, message, disposition: "blocked" }],
	};
}
