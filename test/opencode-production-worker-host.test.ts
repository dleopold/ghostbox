import { createServer } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import {
	type ForbinProductionEffect,
	type ForbinProductionEffectPayload,
	type ForbinProductionWorkerResult,
	canonicalForbinProductionRunJson,
	forbinProductionPayloadDigest,
	forbinProductionRunDigest,
} from "../src/commands/forbin-production-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "../src/commands/opencode-production-compatibility.js";
import {
	OPENCODE_PRODUCTION_REQUIRED_CAPABILITIES,
	type OpencodeProductionRequest,
	type OpencodeProductionResponse,
	type OpencodeProductionTransport,
	OpencodeProductionWorkerHost,
	createOpencodeProductionFetchTransport,
} from "../src/commands/opencode-production-worker-host.js";

const servers: Array<ReturnType<typeof createServer>> = [];

afterEach(async () => {
	await Promise.all(
		servers.splice(0).map(
			(server) =>
				new Promise<void>((resolve, reject) => {
					server.close((error) => (error ? reject(error) : resolve()));
				}),
		),
	);
});

class ScriptedTransport implements OpencodeProductionTransport {
	readonly requests: OpencodeProductionRequest[] = [];
	constructor(readonly steps: Array<OpencodeProductionResponse | Error>) {}
	async request(
		request: OpencodeProductionRequest,
	): Promise<OpencodeProductionResponse> {
		this.requests.push(request);
		const step = this.steps.shift();
		if (!step || step instanceof Error) {
			throw step ?? new Error("unexpected request");
		}
		return step;
	}
}

function json(body: unknown): OpencodeProductionResponse {
	return {
		status: 200,
		contentType: "application/json",
		body: JSON.stringify(body),
	};
}

function noContent(): OpencodeProductionResponse {
	return { status: 204, contentType: "", body: "" };
}

const HANDOFF = {
	version: 2,
	taskId: "TASK-88.6",
	role: "gb-task-runner",
	request: "bounded production-v2 work",
};
const HANDOFF_JSON = canonicalForbinProductionRunJson(HANDOFF);
const HANDOFF_DIGEST = forbinProductionRunDigest(HANDOFF);

function effect(
	kind: ForbinProductionEffect["kind"],
	overrides: Partial<
		Pick<
			ForbinProductionEffect,
			"sessionId" | "messageId" | "role" | "purpose" | "taskId"
		>
	> & { payload?: Partial<ForbinProductionEffectPayload> } = {},
): ForbinProductionEffect {
	const payload: ForbinProductionEffectPayload = {
		materialGenerationDigest: "a".repeat(64),
		inputDigest: "b".repeat(64),
		authorizationDigest: "c".repeat(64),
		targetEffectId: null,
		receiptDigest: null,
		compatibilityAttestationDigest: null,
		parentSessionId: null,
		canonicalHandoffDigest: null,
		workerDispatchBinding: null,
		...overrides.payload,
	};
	return {
		version: 2,
		effectId: `run-1:g1:${kind}`,
		runId: "run-1",
		generation: 1,
		sequence: 2,
		taskId: overrides.taskId === undefined ? "TASK-88.6" : overrides.taskId,
		role: overrides.role ?? "gb-task-runner",
		purpose: overrides.purpose ?? "execute-task",
		kind,
		sessionId: overrides.sessionId ?? null,
		messageId: overrides.messageId ?? null,
		payload,
		payloadDigest: forbinProductionPayloadDigest(payload),
		writeCapable: [
			"worker.create-session",
			"worker.dispatch",
			"worker.abort",
		].includes(kind),
	};
}

function context(
	steps: Array<OpencodeProductionResponse | Error>,
	role = "gb-task-runner",
) {
	const transport = new ScriptedTransport(steps);
	return {
		transport,
		worker: new OpencodeProductionWorkerHost({
			transport,
			directory: "/repo",
			role,
		}),
	};
}

const compatibleSteps = (version = "1.18.18") => [
	json({ healthy: true, version }),
	json([{ name: "gb-task-runner", mode: "subagent" }]),
];

async function preflight(
	worker: OpencodeProductionWorkerHost,
	role = "gb-task-runner",
): Promise<string> {
	const result = await worker.checkCompatibility(
		effect("host.check-compatibility", { role }),
	);
	if (!result.valid) throw new Error(JSON.stringify(result));
	return result.value.resultDigest;
}

function workerEffect(
	kind:
		| "worker.create-session"
		| "worker.dispatch"
		| "worker.reconcile"
		| "worker.abort",
	attestationDigest: string,
	options: {
		parentSessionId?: string;
		sessionId?: string | null;
		messageId?: string | null;
		canonicalHandoffDigest?: string | null;
		purpose?: ForbinProductionEffect["purpose"];
		role?: string;
		dispatchEffect?: ForbinProductionEffect;
		payload?: Partial<ForbinProductionEffectPayload>;
	} = {},
): ForbinProductionEffect {
	const parentSessionId = options.parentSessionId ?? "parent-1";
	const sessionId =
		options.sessionId ?? (kind === "worker.create-session" ? null : "child-1");
	const messageId =
		options.messageId ??
		(kind === "worker.create-session" ? null : "message-1");
	const dispatchEffect =
		options.dispatchEffect ??
		(kind === "worker.reconcile" || kind === "worker.abort"
			? effect("worker.dispatch", {
					sessionId,
					messageId,
					purpose: options.purpose,
					role: options.role,
					payload: {
						compatibilityAttestationDigest: attestationDigest,
						parentSessionId,
						canonicalHandoffDigest: HANDOFF_DIGEST,
					},
				})
			: null);
	return effect(kind, {
		sessionId,
		messageId,
		purpose: options.purpose,
		role: options.role,
		payload: {
			compatibilityAttestationDigest: attestationDigest,
			parentSessionId,
			canonicalHandoffDigest:
				options.canonicalHandoffDigest === undefined
					? kind === "worker.create-session"
						? null
						: HANDOFF_DIGEST
					: options.canonicalHandoffDigest,
			targetEffectId: dispatchEffect?.effectId ?? null,
			workerDispatchBinding:
				dispatchEffect === null
					? null
					: {
							effectId: dispatchEffect.effectId,
							generation: dispatchEffect.generation,
							payloadDigest: dispatchEffect.payloadDigest,
						},
			...options.payload,
		},
	});
}

function session(id: string, parentID?: string) {
	return parentID === undefined
		? { id, directory: "/repo" }
		: { id, directory: "/repo", parentID };
}

function userMessage(effect: ForbinProductionEffect) {
	const binding = effect.payload.workerDispatchBinding;
	const envelope = {
		version: 2,
		dispatch: {
			effectId: binding?.effectId ?? effect.effectId,
			runId: effect.runId,
			generation: binding?.generation ?? effect.generation,
			taskId: effect.taskId,
			role: effect.role,
			purpose: effect.purpose,
			payloadDigest: binding?.payloadDigest ?? effect.payloadDigest,
		},
		canonicalHandoff: HANDOFF,
	};
	return {
		info: {
			id: "message-1",
			sessionID: "child-1",
			role: "user",
			agent: effect.role,
		},
		parts: [{ type: "text", text: canonicalForbinProductionRunJson(envelope) }],
	};
}

function monitoredEffect(
	effect: ForbinProductionEffect,
	startedAtMs = Date.now(),
	overrides: Partial<
		NonNullable<ForbinProductionEffectPayload["workerMonitorPolicy"]>
	> = {},
): ForbinProductionEffect {
	const dispatchEffectId = effect.payload.workerDispatchBinding?.effectId;
	if (!dispatchEffectId) throw new Error("dispatch binding required");
	const payload: ForbinProductionEffectPayload = {
		...effect.payload,
		workerMonitorPolicy: {
			version: 1,
			dispatchEffectId,
			startedAtMs,
			admissionDeadlineMs: startedAtMs + 30_000,
			executionDeadlineMs: startedAtMs + 60_000,
			pollIntervalMs: 1,
			maxSamples: 4,
			resubmissionAllowed: false,
			...overrides,
		},
		workerMonitorSample: 1,
		workerAdmissionObserved: false,
	};
	return {
		...effect,
		payload,
		payloadDigest: forbinProductionPayloadDigest(payload),
	};
}

function resultFor(
	reconcile: ForbinProductionEffect,
	overrides: Partial<ForbinProductionWorkerResult> = {},
): ForbinProductionWorkerResult {
	const origin = reconcile.payload.workerDispatchBinding;
	const purpose = reconcile.purpose as ForbinProductionWorkerResult["purpose"];
	const status = overrides.status ?? "review-ready";
	const controlDigest = overrides.controlDigest ?? "d".repeat(64);
	return {
		version: 2,
		resultId: "result-1",
		effectId: origin?.effectId ?? reconcile.effectId,
		runId: reconcile.runId,
		generation: origin?.generation ?? reconcile.generation,
		taskId: reconcile.taskId as string,
		role: reconcile.role,
		purpose,
		payloadDigest: origin?.payloadDigest ?? reconcile.payloadDigest,
		status,
		controlDigest,
		progressDigest: "e".repeat(64),
		receiptDigest: null,
		writeBoundary: "crossed",
		writesObserved: true,
		recoveryEvidence: null,
		documentationEvidence:
			(purpose === "execute-task" &&
				(status === "review-ready" || status === "done")) ||
			(purpose === "remediate-task" && status === "review-ready")
				? noDriftDocumentation(reconcile.taskId as string, controlDigest)
				: null,
		...overrides,
	};
}

function noDriftDocumentation(
	taskId: string,
	implementationEvidenceDigest: string,
) {
	const dependencies: Array<{
		taskId: string;
		status: string;
		fingerprint: string;
	}> = [];
	const durableContextBaselines = [
		{
			identity: "doc-3",
			path: ".backlog/docs/doc-3.md",
			baselineDigest: "8".repeat(64),
		},
	];
	const withoutDigest = {
		version: 1 as const,
		taskId,
		taskFingerprint: "a".repeat(64),
		dependencies,
		dependencySnapshotDigest: forbinProductionRunDigest(dependencies),
		headCommit: "b".repeat(40),
		repositoryObservationDigest: "c".repeat(64),
		changedPaths: [],
		changedPathBaselines: [],
		implementationEvidenceDigest,
		focusedVerificationDigest: "f".repeat(64),
		durableContextDigest: forbinProductionRunDigest(durableContextBaselines),
		durableContextBaselines,
		outputBaselines: [],
	};
	return {
		version: 1 as const,
		impact: "no-durable-drift" as const,
		generation: {
			...withoutDigest,
			generationDigest: forbinProductionRunDigest(withoutDigest),
		},
		proposal: null,
	};
}

function durableDocumentation(
	taskId: string,
	implementationEvidenceDigest: string,
) {
	const output = {
		identity: "doc-3",
		path: ".backlog/docs/doc-3.md",
		baselineDigest: "8".repeat(64),
	};
	const withoutDigest = {
		version: 1 as const,
		taskId,
		taskFingerprint: "a".repeat(64),
		dependencies: [],
		dependencySnapshotDigest: forbinProductionRunDigest([]),
		headCommit: "b".repeat(40),
		repositoryObservationDigest: "c".repeat(64),
		changedPaths: [],
		changedPathBaselines: [],
		implementationEvidenceDigest,
		focusedVerificationDigest: "f".repeat(64),
		durableContextDigest: forbinProductionRunDigest([output]),
		durableContextBaselines: [output],
		outputBaselines: [output],
	};
	const generation = {
		...withoutDigest,
		generationDigest: forbinProductionRunDigest(withoutDigest),
	};
	return {
		version: 1 as const,
		impact: "durable-drift" as const,
		generation,
		proposal: {
			version: 1 as const,
			taskId,
			generation,
			classifications: ["durable-doc-drift" as const],
			impact: "durable-drift" as const,
			evidence: {
				durableContextDigest: generation.durableContextDigest,
				focusedVerificationDigest: generation.focusedVerificationDigest,
			},
			requestedOutputs: [output],
			taskDependencySnapshot: [],
		},
	};
}

function documentationResult(
	proposal: NonNullable<ReturnType<typeof durableDocumentation>["proposal"]>,
) {
	return {
		version: 1 as const,
		proposalDigest: forbinProductionRunDigest(proposal),
		generationDigest: proposal.generation.generationDigest,
		sessionId: "child-1",
		messageId: "message-1",
		classification: "review-preserving" as const,
		outputs: proposal.requestedOutputs.map((output) => ({
			...output,
			resultDigest: "9".repeat(64),
			outcome: "updated" as const,
		})),
		changedPaths: [".backlog/docs/doc-3.md"],
		verificationDigest: "e".repeat(64),
	};
}

function finalizationAuthority(taskId = "TASK-88.11.2") {
	const dependencies: Array<{
		taskId: string;
		status: string;
		fingerprint: string;
	}> = [];
	const task = {
		taskId,
		status: "In Progress",
		parentTaskId: null,
		dependencyTaskIds: [] as string[],
		subtaskIds: [] as string[],
		modifiedPaths: ["owned.ts"],
		generatedChildProvenance: null,
		criteria: [{ index: 1, text: "complete", checked: false }],
		fingerprint: "1".repeat(64),
	};
	const withoutDigest = {
		version: 1 as const,
		runId: "run-1",
		generation: 1,
		taskId,
		finalizationIdentity: `run-1:g1:${taskId}:finalization`,
		repositoryIdentityDigest: "2".repeat(64),
		task,
		dependencies,
		dependencySnapshotDigest: forbinProductionRunDigest(dependencies),
		relationships: [],
		relationshipSnapshotDigest: forbinProductionRunDigest([]),
		review: {
			kind: "review-bypass" as const,
			reviewMode: "off" as const,
			basis: "policy-off" as const,
			evidenceDigest: "3".repeat(64),
		},
		verification: {
			implementationEvidenceDigest: "4".repeat(64),
			focusedVerificationDigest: "5".repeat(64),
		},
		documentation: {
			status: "no-drift-verified" as const,
			evidenceDigest: "6".repeat(64),
			acknowledgementDigest: "7".repeat(64),
		},
		repository: {
			headCommit: "8".repeat(40),
			observationDigest: "9".repeat(64),
			changedPaths: [] as string[],
			changedPathBaselines: [] as Array<{ path: string; digest: string }>,
		},
	};
	return {
		...withoutDigest,
		envelopeDigest: forbinProductionRunDigest(withoutDigest),
	};
}

function assistantMessage(result: unknown, info: Record<string, unknown> = {}) {
	return {
		info: {
			id: "assistant-1",
			sessionID: "child-1",
			role: "assistant",
			parentID: "message-1",
			time: { created: 1, completed: 10 },
			finish: "stop",
			...info,
		},
		parts: [
			{ type: "step-start" },
			{ type: "text", text: canonicalForbinProductionRunJson(result) },
			{ type: "step-finish", reason: "stop" },
		],
	};
}

describe("production-v2 OpenCode worker host", () => {
	it("durably attests exact compatibility and rejects absent or stale attestation before child I/O", async () => {
		const { worker, transport } = context(compatibleSteps());
		const attestationDigest = await preflight(worker);
		expect(attestationDigest).toMatch(/^[a-f0-9]{64}$/);
		await expect(
			worker.createDirectChild(
				workerEffect("worker.create-session", "f".repeat(64)),
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "session.effect-mismatch" }],
		});
		expect(transport.requests).toHaveLength(2);

		await expect(
			context(compatibleSteps("1.18.18")).worker.refreshCompatibility(null),
		).resolves.toMatchObject({
			valid: true,
			value: {
				attestation: {
					serverVersion: "1.18.18",
					compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
					compatibilityPolicyDigest:
						OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
				},
			},
		});
		const unsupported = context([
			json({ healthy: true, version: "1.19.0" }),
			json([{ name: "gb-task-runner", mode: "subagent" }]),
		]);
		await expect(
			unsupported.worker.checkCompatibility(effect("host.check-compatibility")),
		).resolves.toMatchObject({
			valid: false,
			issues: [
				{ code: "host.compatibility-unsupported", disposition: "blocked" },
			],
		});
		expect(unsupported.transport.requests).toHaveLength(2);
	});

	it("re-establishes exact read-only compatibility in a fresh controller process", async () => {
		const original = context(compatibleSteps());
		const attestationDigest = await preflight(original.worker);
		const resumed = context([
			...compatibleSteps(),
			...compatibleSteps(),
			...compatibleSteps(),
		]);
		await expect(
			resumed.worker.refreshCompatibility(attestationDigest),
		).resolves.toMatchObject({
			valid: true,
			value: { digest: attestationDigest },
		});
		await expect(
			resumed.worker.refreshCompatibility("f".repeat(64)),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "host.compatibility-stale", disposition: "blocked" }],
		});
		const priorBoundedPolicy = {
			version: 1,
			kind: "bounded-opencode-release-contract",
			minimumInclusive: "1.18.5",
			maximumExclusive: "1.19.0",
			canonicalVersionFormat: "major.minor.patch",
			semverCompatibilityAssumed: false,
			rangeMembershipSufficient: false,
		};
		const priorBoundedPolicyDigest = forbinProductionRunDigest({
			version: 2,
			serverVersion: "1.18.18",
			compatibilityPolicy: priorBoundedPolicy,
			compatibilityPolicyDigest: forbinProductionRunDigest(priorBoundedPolicy),
			capabilities: [...OPENCODE_PRODUCTION_REQUIRED_CAPABILITIES],
			directory: "/repo",
			role: "gb-task-runner",
			roleMode: "subagent",
		});
		await expect(
			resumed.worker.refreshCompatibility(priorBoundedPolicyDigest),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "host.compatibility-stale", disposition: "blocked" }],
		});
		expect(resumed.transport.requests).toHaveLength(6);
	});

	it.each(["1.18.18"])(
		"proves one fresh direct child on OpenCode %s from exact before/after parent evidence",
		async (version) => {
			const { worker, transport } = context([
				...compatibleSteps(version),
				json(session("parent-1")),
				json([session("existing", "parent-1")]),
				json(session("child-1", "parent-1")),
				json(session("parent-1")),
				json([session("existing", "parent-1"), session("child-1", "parent-1")]),
			]);
			const attestation = await preflight(worker);
			const create = workerEffect("worker.create-session", attestation);
			await expect(worker.createDirectChild(create)).resolves.toMatchObject({
				valid: true,
				value: {
					outcome: "session-created",
					sessionId: "child-1",
					writeBoundary: "crossed",
					writesObserved: true,
				},
			});
			expect(
				transport.requests.slice(2).map(({ method, path }) => [method, path]),
			).toEqual([
				["GET", "/session/parent-1"],
				["GET", "/session/parent-1/children"],
				["POST", "/session"],
				["GET", "/session/parent-1"],
				["GET", "/session/parent-1/children"],
			]);
			await expect(worker.createDirectChild(create)).resolves.toMatchObject({
				valid: false,
				issues: [{ code: "session.create-already-attempted" }],
			});
			expect(transport.requests).toHaveLength(7);
		},
	);

	it("fails closed on child-set races and never repeats an indeterminate create", async () => {
		const raced = context([
			...compatibleSteps(),
			json(session("parent-1")),
			json([]),
			json(session("child-1", "parent-1")),
			json(session("parent-1")),
			json([session("child-1", "parent-1"), session("child-race", "parent-1")]),
		]);
		const racedAttestation = await preflight(raced.worker);
		await expect(
			raced.worker.createDirectChild(
				workerEffect("worker.create-session", racedAttestation),
			),
		).resolves.toMatchObject({ valid: true, value: { outcome: "mismatch" } });

		const lost = context([
			...compatibleSteps(),
			json(session("parent-1")),
			json([]),
			new Error("lost create acknowledgement"),
		]);
		const lostAttestation = await preflight(lost.worker);
		const create = workerEffect("worker.create-session", lostAttestation);
		await expect(lost.worker.createDirectChild(create)).resolves.toMatchObject({
			valid: true,
			value: { outcome: "indeterminate", writeBoundary: "unknown" },
		});
		await expect(lost.worker.createDirectChild(create)).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "session.create-already-attempted" }],
		});
		expect(lost.transport.requests).toHaveLength(5);
	});

	it("binds exact canonical handoff bytes and sends each message at most once", async () => {
		const { worker, transport } = context([
			...compatibleSteps(),
			json(session("child-1", "parent-1")),
			noContent(),
		]);
		const attestation = await preflight(worker);
		const dispatch = workerEffect("worker.dispatch", attestation);
		await expect(
			worker.dispatch(dispatch, `${HANDOFF_JSON}\n`),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "dispatch.effect-mismatch" }],
		});
		expect(transport.requests).toHaveLength(2);
		await expect(
			worker.dispatch(dispatch, HANDOFF_JSON),
		).resolves.toMatchObject({
			valid: true,
			value: { outcome: "dispatch-accepted", writeBoundary: "crossed" },
		});
		expect(transport.requests[3]).toMatchObject({
			method: "POST",
			body: {
				messageID: "message-1",
				agent: "gb-task-runner",
				parts: [{ type: "text", text: userMessage(dispatch).parts[0]?.text }],
			},
		});
		await expect(
			worker.dispatch(dispatch, HANDOFF_JSON),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "dispatch.already-attempted" }],
		});
		expect(transport.requests).toHaveLength(4);
	});

	it("preserves lost dispatch and abort acknowledgements as indeterminate without repeats", async () => {
		const dispatched = context([
			...compatibleSteps(),
			json(session("child-1", "parent-1")),
			new TypeError("lost dispatch"),
		]);
		const dispatchAttestation = await preflight(dispatched.worker);
		const dispatch = workerEffect("worker.dispatch", dispatchAttestation);
		await expect(
			dispatched.worker.dispatch(dispatch, HANDOFF_JSON),
		).resolves.toMatchObject({
			valid: true,
			value: {
				outcome: "indeterminate",
				writeBoundary: "unknown",
				evidenceDigest: forbinProductionRunDigest({
					acknowledgement: "lost",
					cause: "network-error",
				}),
			},
		});
		await expect(
			dispatched.worker.dispatch(dispatch, HANDOFF_JSON),
		).resolves.toMatchObject({ valid: false });
		expect(dispatched.transport.requests).toHaveLength(4);

		const aborted = context([
			...compatibleSteps(),
			json(session("child-1", "parent-1")),
			new Error("lost abort"),
		]);
		const abortAttestation = await preflight(aborted.worker);
		const abort = workerEffect("worker.abort", abortAttestation);
		await expect(aborted.worker.abort(abort)).resolves.toMatchObject({
			valid: true,
			value: { outcome: "indeterminate", writeBoundary: "unknown" },
		});
		await expect(aborted.worker.abort(abort)).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "abort.already-attempted" }],
		});
		expect(aborted.transport.requests).toHaveLength(4);
	});

	it.each([
		{
			name: "timeout",
			response: new DOMException("timed out", "TimeoutError"),
			evidence: { acknowledgement: "lost", cause: "timeout" },
		},
		{
			name: "oversized response",
			response: new Error("opencode.response-too-large"),
			evidence: { acknowledgement: "lost", cause: "response-too-large" },
		},
		{
			name: "unexpected status",
			response: { status: 503, contentType: "application/json", body: "{}" },
			evidence: {
				acknowledgement: "lost",
				cause: "unexpected-status",
				httpStatus: 503,
			},
		},
		{
			name: "unexpected body",
			response: { status: 204, contentType: "", body: "unexpected" },
			evidence: { acknowledgement: "lost", cause: "unexpected-body" },
		},
	])(
		"records sanitized $name dispatch evidence",
		async ({ response, evidence }) => {
			const { worker } = context([
				...compatibleSteps(),
				json(session("child-1", "parent-1")),
				response,
			]);
			const attestation = await preflight(worker);
			const dispatch = workerEffect("worker.dispatch", attestation);

			await expect(
				worker.dispatch(dispatch, HANDOFF_JSON),
			).resolves.toMatchObject({
				valid: true,
				value: {
					outcome: "indeterminate",
					writeBoundary: "unknown",
					writesObserved: true,
					evidenceDigest: forbinProductionRunDigest(evidence),
				},
			});
			await expect(
				worker.dispatch(dispatch, HANDOFF_JSON),
			).resolves.toMatchObject({
				valid: false,
				issues: [{ code: "dispatch.already-attempted" }],
			});
		},
	);

	it("rejects stale or reparented lifecycle evidence before non-idempotent transport", async () => {
		const { worker, transport } = context([
			...compatibleSteps(),
			json(session("child-1", "old-parent")),
		]);
		const attestation = await preflight(worker);
		await expect(
			worker.dispatch(
				workerEffect("worker.dispatch", attestation, {
					parentSessionId: "new-parent",
				}),
				HANDOFF_JSON,
			),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "dispatch.session-mismatch" }],
		});
		expect(transport.requests).toHaveLength(3);
	});

	it("does not infer completion from idle status or missing assistant evidence", async () => {
		const { worker, transport } = context(compatibleSteps());
		const attestation = await preflight(worker);
		const reconcile = workerEffect("worker.reconcile", attestation);
		transport.steps.push(
			json(session("child-1", "parent-1")),
			json({ "child-1": { type: "idle" } }),
			json([userMessage(reconcile)]),
		);
		const first = await worker.reconcile(reconcile);
		expect(first).toMatchObject({
			valid: true,
			value: {
				outcome: "indeterminate",
				assistantMessageId: null,
				workerResult: null,
				observation: { writeBoundary: "not-reached", writesObserved: false },
			},
		});
		expect(transport.requests.slice(2).map(({ path }) => path)).toEqual([
			"/session/child-1",
			"/session/status",
			"/session/child-1/message",
		]);
	});

	it("uses exact message reads for monitored evidence and keeps bounded body metadata only", async () => {
		const { worker, transport } = context(compatibleSteps());
		const attestation = await preflight(worker);
		const reconcile = monitoredEffect(
			workerEffect("worker.reconcile", attestation),
		);
		const user = userMessage(reconcile);
		transport.steps.push(
			json(session("child-1", "parent-1")),
			json({ "child-1": { type: "busy" } }),
			json([user]),
			json(user),
		);

		const first = await worker.reconcile(reconcile);
		expect(first).toMatchObject({
			valid: true,
			value: {
				observation: {
					outcome: "worker-pending",
					workerLifecycle: {
						classification: "running",
						admissionObserved: true,
						reads: {
							exactUser: { status: "ok", bytes: expect.any(Number) },
						},
					},
				},
			},
		});
		expect(transport.requests.slice(2).map(({ path }) => path)).toContain(
			"/session/child-1/message/message-1",
		);
		expect(JSON.stringify(first)).not.toContain(user.parts[0]?.text);
	});

	it("retains durable admission across transient reads and preserves terminal precedence at the sample boundary", async () => {
		const admittedAt = Date.now() - 40_000;
		const transientContext = context(compatibleSteps());
		const attestation = await preflight(transientContext.worker);
		const transientBase = monitoredEffect(
			workerEffect("worker.reconcile", attestation),
			admittedAt,
			{
				admissionDeadlineMs: admittedAt + 30_000,
				executionDeadlineMs: admittedAt + 60_000,
			},
		);
		const transientPayload = {
			...transientBase.payload,
			workerAdmissionObserved: true,
		};
		const transient = {
			...transientBase,
			payload: transientPayload,
			payloadDigest: forbinProductionPayloadDigest(transientPayload),
		};
		transientContext.transport.steps.push(
			new TypeError("temporary session read failure"),
			new TypeError("temporary status read failure"),
			new TypeError("temporary list read failure"),
			new TypeError("temporary exact read failure"),
		);
		await expect(
			transientContext.worker.reconcile(transient),
		).resolves.toMatchObject({
			valid: true,
			value: {
				observation: {
					outcome: "worker-pending",
					workerLifecycle: {
						classification: "read-transient",
						admissionObserved: true,
					},
				},
			},
		});

		const terminalContext = context(compatibleSteps());
		const terminalAttestation = await preflight(terminalContext.worker);
		const terminal = monitoredEffect(
			workerEffect("worker.reconcile", terminalAttestation),
			Date.now() - 70_000,
			{
				admissionDeadlineMs: Date.now() - 60_000,
				executionDeadlineMs: Date.now() - 1,
				maxSamples: 1,
			},
		);
		const user = userMessage(terminal);
		const result = resultFor(terminal);
		const assistant = assistantMessage(result);
		terminalContext.transport.steps.push(
			json(session("child-1", "parent-1")),
			json({}),
			json([user, assistant]),
			json(user),
			json(assistant),
		);
		await expect(
			terminalContext.worker.reconcile(terminal),
		).resolves.toMatchObject({
			valid: true,
			value: {
				outcome: "worker-completed",
				observation: {
					workerLifecycle: {
						classification: "terminal-completed",
						terminal: "completed",
					},
				},
			},
		});
		expect(
			terminalContext.transport.requests.slice(2).map(({ path }) => path),
		).toContain("/session/child-1/message/assistant-1");
	});

	it("treats matching monitored empty user parts as staged admission before terminal reconciliation", async () => {
		const staged = context(compatibleSteps());
		const attestation = await preflight(staged.worker);
		const reconcile = monitoredEffect(
			workerEffect("worker.reconcile", attestation),
		);
		const user = userMessage(reconcile);
		const stagedUser = { ...user, parts: [] };
		staged.transport.steps.push(
			json(session("child-1", "parent-1")),
			json({}),
			json([stagedUser]),
			json(stagedUser),
		);
		await expect(staged.worker.reconcile(reconcile)).resolves.toMatchObject({
			valid: true,
			value: {
				observation: {
					outcome: "worker-pending",
					workerLifecycle: {
						classification: "admitted",
						admissionObserved: true,
					},
				},
			},
		});

		const completed = context(compatibleSteps());
		const completedAttestation = await preflight(completed.worker);
		const completedEffect = monitoredEffect(
			workerEffect("worker.reconcile", completedAttestation),
		);
		const completedUser = userMessage(completedEffect);
		const result = resultFor(completedEffect);
		const assistant = assistantMessage(result);
		completed.transport.steps.push(
			json(session("child-1", "parent-1")),
			json({}),
			json([completedUser, assistant]),
			json(completedUser),
			json(assistant),
		);
		await expect(
			completed.worker.reconcile(completedEffect),
		).resolves.toMatchObject({
			valid: true,
			value: { outcome: "worker-completed", workerResult: result },
		});
	});

	it("treats an exact-assistant mismatch as transient evidence rather than terminal", async () => {
		const ctx = context(compatibleSteps());
		const attestation = await preflight(ctx.worker);
		const reconcile = monitoredEffect(
			workerEffect("worker.reconcile", attestation),
		);
		const user = userMessage(reconcile);
		const assistant = assistantMessage(resultFor(reconcile));
		ctx.transport.steps.push(
			json(session("child-1", "parent-1")),
			json({}),
			json([user, assistant]),
			json(user),
			json({ ...assistant, parts: [] }),
		);
		await expect(ctx.worker.reconcile(reconcile)).resolves.toMatchObject({
			valid: true,
			value: {
				observation: {
					outcome: "worker-pending",
					workerLifecycle: { classification: "read-transient" },
				},
			},
		});
	});

	it("rejects malformed or repeated structural assistant parts while keeping user envelopes exact", async () => {
		async function reconcileWithParts(parts: unknown[]) {
			const ctx = context(compatibleSteps());
			const attestation = await preflight(ctx.worker);
			const reconcile = workerEffect("worker.reconcile", attestation);
			const user = userMessage(reconcile);
			const assistant = { ...assistantMessage(resultFor(reconcile)), parts };
			ctx.transport.steps.push(
				json(session("child-1", "parent-1")),
				json({}),
				json([user, assistant]),
			);
			return ctx.worker.reconcile(reconcile);
		}

		for (const parts of [
			[
				{ type: "step-start" },
				{ type: "step-start" },
				{ type: "text", text: "{}" },
				{ type: "step-finish", reason: "stop" },
			],
			[
				{ type: "step-finish", reason: "stop" },
				{ type: "text", text: "{}" },
				{ type: "step-start" },
			],
			[{ type: "step-start" }, { type: "text", text: "{}" }],
		]) {
			await expect(reconcileWithParts(parts)).resolves.toMatchObject({
				valid: false,
				issues: [{ code: "worker-result.message-invalid" }],
			});
		}
	});

	it("extracts exactly one authoritative complete role-specific worker result", async () => {
		const completed = context(compatibleSteps());
		const completedAttestation = await preflight(completed.worker);
		const completedEffect = workerEffect(
			"worker.reconcile",
			completedAttestation,
		);
		const completedResult = resultFor(completedEffect);
		completed.transport.steps.push(
			json(session("child-1", "parent-1")),
			json({ "child-1": { type: "idle" } }),
			json([userMessage(completedEffect), assistantMessage(completedResult)]),
		);
		await expect(
			completed.worker.reconcile(completedEffect),
		).resolves.toMatchObject({
			valid: true,
			value: {
				outcome: "worker-completed",
				assistantMessageId: "assistant-1",
				workerResult: { resultId: "result-1", status: "review-ready" },
			},
		});
	});

	it("accepts an original dispatch-bound result during resumed-generation reconciliation", async () => {
		const ctx = context(compatibleSteps());
		const attestation = await preflight(ctx.worker);
		const dispatch = workerEffect("worker.dispatch", attestation);
		const baseReconcile = workerEffect("worker.reconcile", attestation, {
			dispatchEffect: dispatch,
		});
		const reconcile: ForbinProductionEffect = {
			...baseReconcile,
			effectId: "run-1:g2:worker.reconcile",
			generation: 2,
		};
		const result = resultFor(reconcile);
		expect(result).toMatchObject({
			effectId: dispatch.effectId,
			generation: dispatch.generation,
			payloadDigest: dispatch.payloadDigest,
		});
		ctx.transport.steps.push(
			json(session("child-1", "parent-1")),
			json({ "child-1": { type: "idle" } }),
			json([userMessage(reconcile), assistantMessage(result)]),
		);
		await expect(ctx.worker.reconcile(reconcile)).resolves.toMatchObject({
			valid: true,
			value: {
				outcome: "worker-completed",
				workerResult: {
					effectId: dispatch.effectId,
					generation: dispatch.generation,
				},
			},
		});
	});

	it("rejects duplicate, malformed, or purpose-invalid completed results", async () => {
		async function reconcileWith(
			messages: (effect: ForbinProductionEffect) => unknown[],
		) {
			const ctx = context(compatibleSteps());
			const attestation = await preflight(ctx.worker);
			const reconcile = workerEffect("worker.reconcile", attestation);
			ctx.transport.steps.push(
				json(session("child-1", "parent-1")),
				json({ "child-1": { type: "busy" } }),
				json(messages(reconcile)),
			);
			return ctx.worker.reconcile(reconcile);
		}

		await expect(
			reconcileWith((reconcile) => [
				userMessage(reconcile),
				assistantMessage(resultFor(reconcile)),
				assistantMessage(resultFor(reconcile), { id: "assistant-2" }),
			]),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "reconcile.assistant-duplicate" }],
		});

		await expect(
			reconcileWith((reconcile) => [
				userMessage(reconcile),
				assistantMessage(resultFor(reconcile, { controlDigest: "short" })),
			]),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.contract-invalid" }],
		});

		await expect(
			reconcileWith((reconcile) => [
				userMessage(reconcile),
				assistantMessage(resultFor(reconcile, { status: "passed" })),
			]),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.contract-invalid" }],
		});
	});

	it("requires exact receipt-bound meaning evidence for successful remediation", async () => {
		async function reconcileRemediation(
			mutate?: (result: ForbinProductionWorkerResult) => void,
		) {
			const ctx = context(
				[
					json({ healthy: true, version: "1.18.18" }),
					json([{ name: "gb-builder", mode: "subagent" }]),
				],
				"gb-builder",
			);
			const attestation = await preflight(ctx.worker, "gb-builder");
			const receiptDigest = "f".repeat(64);
			const dispatch = workerEffect("worker.dispatch", attestation, {
				purpose: "remediate-task",
				role: "gb-builder",
				payload: { receiptDigest },
			});
			const reconcile = workerEffect("worker.reconcile", attestation, {
				purpose: "remediate-task",
				role: "gb-builder",
				dispatchEffect: dispatch,
				payload: { receiptDigest },
			});
			const result = resultFor(reconcile, {
				receiptDigest,
				remediationEvidence: {
					version: 1,
					receiptDigest,
					classification: "meaning-changing",
					baselineReviewRequestDigest: "1".repeat(64),
					baselineRepositoryDigest: "2".repeat(64),
					implementationEvidenceDigest: "d".repeat(64),
					changedPaths: ["owned.ts"],
					verificationDigest: "3".repeat(64),
				},
			});
			mutate?.(result);
			ctx.transport.steps.push(
				json(session("child-1", "parent-1")),
				json({ "child-1": { type: "idle" } }),
				json([userMessage(reconcile), assistantMessage(result)]),
			);
			return ctx.worker.reconcile(reconcile);
		}

		const accepted = await reconcileRemediation();
		if (!accepted.valid) throw new Error(JSON.stringify(accepted));
		expect(accepted).toMatchObject({
			valid: true,
			value: {
				workerResult: {
					remediationEvidence: { classification: "meaning-changing" },
				},
			},
		});
		await expect(
			reconcileRemediation((result) => {
				result.remediationEvidence = undefined;
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.contract-invalid" }],
		});
		await expect(
			reconcileRemediation((result) => {
				if (!result.remediationEvidence) throw new Error("evidence required");
				(
					result.remediationEvidence as { classification: string }
				).classification = "ambiguous";
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.contract-invalid" }],
		});
	});

	it.each([
		["unknown", false],
		["crossed", false],
	] as const)(
		"rejects a documentation-completed result with %s write evidence",
		async (writeBoundary, writesObserved) => {
			const ctx = context(
				[
					json({ healthy: true, version: "1.18.18" }),
					json([{ name: "scribe", mode: "subagent" }]),
				],
				"scribe",
			);
			const attestation = await preflight(ctx.worker, "scribe");
			const evidence = durableDocumentation("TASK-88.6", "d".repeat(64));
			const dispatch = workerEffect("worker.dispatch", attestation, {
				purpose: "document-task",
				role: "scribe",
				payload: {
					documentationEvidence: evidence,
					documentationEvidenceDigest: forbinProductionRunDigest(evidence),
					documentationPhase: null,
				},
			});
			const reconcile = workerEffect("worker.reconcile", attestation, {
				purpose: "document-task",
				role: "scribe",
				dispatchEffect: dispatch,
				payload: {
					documentationEvidence: evidence,
					documentationEvidenceDigest: forbinProductionRunDigest(evidence),
					documentationPhase: null,
				},
			});
			const proposal = evidence.proposal;
			if (!proposal) throw new Error("documentation proposal required");
			const result = resultFor(reconcile, {
				status: "documentation-completed",
				writeBoundary,
				writesObserved,
				documentationResultEvidence: documentationResult(proposal),
			});
			ctx.transport.steps.push(
				json(session("child-1", "parent-1")),
				json({ "child-1": { type: "idle" } }),
				json([userMessage(reconcile), assistantMessage(result)]),
			);

			await expect(ctx.worker.reconcile(reconcile)).resolves.toMatchObject({
				valid: false,
				issues: [{ code: "worker-result.contract-invalid" }],
			});
		},
	);

	it("accepts only exact criterion- and cleanup-bound finalization results", async () => {
		async function reconcileFinalization(
			mutate?: (result: ForbinProductionWorkerResult) => void,
		) {
			const ctx = context(compatibleSteps());
			const attestation = await preflight(ctx.worker);
			const authority = finalizationAuthority();
			const payload = {
				finalizationEvidence: authority,
				finalizationEvidenceDigest: forbinProductionRunDigest(authority),
				finalizationPhase: null,
			};
			const dispatch = workerEffect("worker.dispatch", attestation, {
				purpose: "finalize-task",
				role: "gb-task-runner",
				payload,
			});
			const reconcile = workerEffect("worker.reconcile", attestation, {
				purpose: "finalize-task",
				role: "gb-task-runner",
				dispatchEffect: dispatch,
				payload,
			});
			const result = resultFor(reconcile, {
				status: "done",
				finalizationResultEvidence: {
					version: 1,
					finalizationIdentity: authority.finalizationIdentity,
					envelopeDigest: authority.envelopeDigest,
					checkedCriteria: [1],
					finalSummaryDigest: "a".repeat(64),
					taskId: authority.taskId,
					status: "Done",
					ownedResourceIds: [],
					cleanupAbsenceDigest: forbinProductionRunDigest({
						version: 1,
						finalizationIdentity: authority.finalizationIdentity,
						ownedResourceIds: [],
						status: "absent",
					}),
				},
			});
			mutate?.(result);
			ctx.transport.steps.push(
				json(session("child-1", "parent-1")),
				json({ "child-1": { type: "idle" } }),
				json([userMessage(reconcile), assistantMessage(result)]),
			);
			return ctx.worker.reconcile(reconcile);
		}

		await expect(reconcileFinalization()).resolves.toMatchObject({
			valid: true,
		});
		await expect(
			reconcileFinalization((result) => {
				if (!result.finalizationResultEvidence)
					throw new Error("evidence required");
				result.finalizationResultEvidence.checkedCriteria = [2];
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "worker-result.contract-invalid" }],
		});
	});

	it("decodes exact abort errors and rejects malformed or contradictory terminal evidence", async () => {
		async function reconcileError(info: Record<string, unknown>) {
			const ctx = context(compatibleSteps());
			const attestation = await preflight(ctx.worker);
			const reconcile = workerEffect("worker.reconcile", attestation);
			ctx.transport.steps.push(
				json(session("child-1", "parent-1")),
				json({ "child-1": { type: "idle" } }),
				json([
					userMessage(reconcile),
					{
						info: {
							id: "assistant-1",
							sessionID: "child-1",
							role: "assistant",
							parentID: "message-1",
							time: { created: 1, completed: 10 },
							...info,
						},
						parts: [],
					},
				]),
			);
			return ctx.worker.reconcile(reconcile);
		}

		await expect(
			reconcileError({
				error: { name: "MessageAbortedError", data: { message: "aborted" } },
			}),
		).resolves.toMatchObject({
			valid: true,
			value: { outcome: "worker-aborted", workerResult: null },
		});
		for (const error of [
			{ name: "UnknownError", data: { message: "unknown", ref: "ref-1" } },
			{
				name: "ProviderAuthError",
				data: { providerID: "provider", message: "auth" },
			},
			{ name: "MessageOutputLengthError", data: {} },
			{
				name: "StructuredOutputError",
				data: { message: "structured", retries: 0 },
			},
			{
				name: "ContextOverflowError",
				data: { message: "overflow", responseBody: "body" },
			},
			{ name: "ContentFilterError", data: { message: "filtered" } },
			{
				name: "APIError",
				data: {
					message: "api",
					statusCode: 503,
					isRetryable: true,
					responseHeaders: { retry: "1" },
					responseBody: "body",
					metadata: { code: "upstream" },
				},
			},
		]) {
			await expect(reconcileError({ error })).resolves.toMatchObject({
				valid: true,
				value: { outcome: "worker-error", workerResult: null },
			});
		}
		await expect(
			reconcileError({
				error: {
					name: "ContextOverflowError",
					data: { message: "overflow" },
				},
				finish: "error",
			}),
		).resolves.toMatchObject({
			valid: true,
			value: { outcome: "worker-error" },
		});
		await expect(
			reconcileError({
				error: { name: "UnknownError", data: { message: "pending" } },
				time: { created: 1 },
			}),
		).resolves.toMatchObject({
			valid: true,
			value: { outcome: "indeterminate", workerResult: null },
		});
		await expect(reconcileError({ error: "aborted" })).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "reconcile.assistant-error-malformed" }],
		});
		await expect(
			reconcileError({
				error: {
					name: "APIError",
					data: {
						message: "api",
						isRetryable: true,
						metadata: { code: 503 },
					},
				},
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "reconcile.assistant-error-malformed" }],
		});
		await expect(
			reconcileError({
				error: { name: "UnknownError", data: { message: "error" } },
				time: { created: 1, completed: 10 },
				finish: "stop",
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "reconcile.assistant-terminal-contradiction" }],
		});
	});

	it("lets authoritative completion or abort evidence win the cancellation race", async () => {
		for (const expected of ["worker-completed", "worker-aborted"] as const) {
			const ctx = context(compatibleSteps());
			const attestation = await preflight(ctx.worker);
			const abort = workerEffect("worker.abort", attestation);
			const reconcile = workerEffect("worker.reconcile", attestation);
			const assistant =
				expected === "worker-completed"
					? assistantMessage(resultFor(reconcile))
					: {
							info: {
								id: "assistant-1",
								sessionID: "child-1",
								role: "assistant",
								parentID: "message-1",
								time: { created: 1, completed: 10 },
								error: {
									name: "MessageAbortedError",
									data: { message: "aborted" },
								},
							},
							parts: [],
						};
			ctx.transport.steps.push(
				json(session("child-1", "parent-1")),
				json(true),
				json(session("child-1", "parent-1")),
				json({ "child-1": { type: "idle" } }),
				json([userMessage(reconcile), assistant]),
			);
			await expect(ctx.worker.abort(abort)).resolves.toMatchObject({
				valid: true,
				value: { outcome: "abort-accepted" },
			});
			await expect(ctx.worker.abort(abort)).resolves.toMatchObject({
				valid: false,
				issues: [{ code: "abort.already-attempted" }],
			});
			await expect(ctx.worker.reconcile(reconcile)).resolves.toMatchObject({
				valid: true,
				value: { outcome: expected },
			});
			expect(ctx.transport.requests).toHaveLength(7);
			expect(
				ctx.transport.requests.filter(
					({ method, path }) =>
						method === "POST" && path === "/session/child-1/abort",
				),
			).toHaveLength(1);
		}
	});

	it("runs the complete non-model lifecycle against a disposable HTTP host", async () => {
		let childCreated = false;
		let promptText = "";
		let terminalResult: ForbinProductionWorkerResult | null = null;
		let reconcileEffect: ForbinProductionEffect | null = null;
		const httpSession = (id: string, parentID?: string) => ({
			id,
			directory: "/repo with spaces",
			...(parentID === undefined ? {} : { parentID }),
		});
		const seen: Array<{
			method: string;
			path: string;
			directory: string | null;
		}> = [];
		const server = createServer(async (request, response) => {
			const url = new URL(request.url ?? "/", "http://127.0.0.1");
			const method = request.method ?? "GET";
			seen.push({
				method,
				path: url.pathname,
				directory: url.searchParams.get("directory"),
			});
			let body = "";
			for await (const chunk of request) body += chunk;
			const send = (value: unknown, status = 200) => {
				response.writeHead(status, { "content-type": "application/json" });
				response.end(status === 204 ? undefined : JSON.stringify(value));
			};
			if (method === "GET" && url.pathname === "/global/health") {
				send({ healthy: true, version: "1.18.18" });
			} else if (method === "GET" && url.pathname === "/agent") {
				send([{ name: "gb-task-runner", mode: "subagent" }]);
			} else if (method === "GET" && url.pathname === "/session/parent-1") {
				send({ ...httpSession("parent-1"), parentID: "outer-session" });
			} else if (
				method === "GET" &&
				url.pathname === "/session/parent-1/children"
			) {
				send(childCreated ? [httpSession("child-1", "parent-1")] : []);
			} else if (method === "POST" && url.pathname === "/session") {
				childCreated = true;
				send(httpSession("child-1", "parent-1"));
			} else if (method === "GET" && url.pathname === "/session/child-1") {
				send(httpSession("child-1", "parent-1"));
			} else if (
				method === "POST" &&
				url.pathname === "/session/child-1/prompt_async"
			) {
				const decoded = JSON.parse(body) as { parts: Array<{ text: string }> };
				promptText = decoded.parts[0]?.text ?? "";
				send(null, 204);
			} else if (method === "GET" && url.pathname === "/session/status") {
				send({ "child-1": { type: "idle" } });
			} else if (
				method === "GET" &&
				url.pathname === "/session/child-1/message" &&
				terminalResult !== null
			) {
				send([
					{
						...userMessage(reconcileEffect as ForbinProductionEffect),
						parts: [{ type: "text", text: promptText }],
					},
					assistantMessage(terminalResult),
				]);
			} else {
				send({ error: "unexpected request" }, 404);
			}
		});
		servers.push(server);
		await new Promise<void>((resolve) =>
			server.listen(0, "127.0.0.1", resolve),
		);
		const address = server.address();
		if (!address || typeof address === "string")
			throw new Error("missing port");
		const worker = new OpencodeProductionWorkerHost({
			transport: createOpencodeProductionFetchTransport(
				`http://127.0.0.1:${address.port}`,
			),
			directory: "/repo with spaces",
			role: "gb-task-runner",
		});

		const attestation = await preflight(worker);
		await expect(
			worker.createDirectChild(
				workerEffect("worker.create-session", attestation),
			),
		).resolves.toMatchObject({
			valid: true,
			value: { outcome: "session-created" },
		});
		const dispatch = workerEffect("worker.dispatch", attestation);
		await expect(
			worker.dispatch(dispatch, HANDOFF_JSON),
		).resolves.toMatchObject({
			valid: true,
			value: { outcome: "dispatch-accepted" },
		});
		const reconcile = workerEffect("worker.reconcile", attestation, {
			dispatchEffect: dispatch,
		});
		reconcileEffect = reconcile;
		terminalResult = resultFor(reconcile);
		await expect(worker.reconcile(reconcile)).resolves.toMatchObject({
			valid: true,
			value: { outcome: "worker-completed", workerResult: terminalResult },
		});
		expect(seen).toHaveLength(12);
		expect(
			seen.every(({ directory }) => directory === "/repo with spaces"),
		).toBe(true);
		expect(
			seen.filter(
				({ method, path }) =>
					method === "POST" &&
					["/session", "/session/child-1/prompt_async"].includes(path),
			),
		).toHaveLength(2);
	});
});
