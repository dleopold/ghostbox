import { createServer } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import {
	type ForbinRunEffect,
	forbinRunEffectPayloadDigest,
} from "../src/commands/forbin-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "../src/commands/opencode-production-compatibility.js";
import {
	type OpencodeHttpRequest,
	type OpencodeHttpResponse,
	type OpencodeReconciliationEvidence,
	type OpencodeTransport,
	OpencodeWorkerHost,
	type OpencodeWorkerSession,
	bindOpencodeCompatibilityObservation,
	bindOpencodeReconciliationObservation,
	bindOpencodeSessionObservation,
	createOpencodeFetchTransport,
} from "../src/commands/opencode-worker-host.js";

class ScriptedTransport implements OpencodeTransport {
	readonly requests: OpencodeHttpRequest[] = [];
	readonly #steps: Array<OpencodeHttpResponse | Error>;

	constructor(steps: Array<OpencodeHttpResponse | Error>) {
		this.#steps = [...steps];
	}

	async request(request: OpencodeHttpRequest): Promise<OpencodeHttpResponse> {
		this.requests.push(request);
		const step = this.#steps.shift();
		if (!step) throw new Error("unexpected request");
		if (step instanceof Error) throw step;
		return step;
	}
}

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

function json(body: unknown, status = 200): OpencodeHttpResponse {
	return {
		status,
		contentType: "application/json; charset=utf-8",
		body: JSON.stringify(body),
	};
}

function noContent(): OpencodeHttpResponse {
	return { status: 204, contentType: "", body: "" };
}

function host(transport: OpencodeTransport) {
	return new OpencodeWorkerHost({
		transport,
		directory: "/repo",
		role: "gb-task-runner",
	});
}

function effect(
	kind: ForbinRunEffect["kind"],
	binding: {
		directory: string;
		role: string;
		sessionId: string | null;
		messageId: string | null;
	} = emptyBinding,
): ForbinRunEffect {
	const value: ForbinRunEffect = {
		version: 1,
		effectId: `run-1:g1:e2:${kind}`,
		runId: "run-1",
		generation: 1,
		sequence: 2,
		kind,
		taskId: "TASK-88.1",
		sessionId: binding.sessionId,
		messageId: binding.messageId,
		payloadDigest: "",
		writeCapable: kind === "dispatch-worker",
	};
	value.payloadDigest = forbinRunEffectPayloadDigest({
		runId: value.runId,
		generation: value.generation,
		kind: value.kind,
		taskId: value.taskId,
		repository: binding.directory,
		workerRole: binding.role,
		sessionId: binding.sessionId,
		messageId: binding.messageId,
	});
	return value;
}

const emptyBinding = {
	directory: "/repo",
	role: "gb-task-runner",
	sessionId: null,
	messageId: null,
} as const;

function userMessage() {
	return {
		info: {
			id: "message-1",
			sessionID: "session-1",
			role: "user",
			agent: "gb-task-runner",
		},
		parts: [],
	};
}

describe("OpenCode worker host proof", () => {
	it("gates launch on the exact release contract and one role-scoped worker", async () => {
		const transport = new ScriptedTransport([
			json({ healthy: true, version: "1.18.18" }),
			json([{ name: "gb-task-runner", mode: "subagent" }]),
		]);

		await expect(host(transport).checkCompatibility()).resolves.toMatchObject({
			valid: true,
			value: {
				serverVersion: "1.18.18",
				compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
				compatibilityPolicyDigest:
					OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
				role: "gb-task-runner",
				roleMode: "subagent",
				directory: "/repo",
			},
		});
		expect(transport.requests).toEqual([
			{ method: "GET", path: "/global/health", directory: "/repo" },
			{ method: "GET", path: "/agent", directory: "/repo" },
		]);
	});

	it("accepts only 1.18.18 and blocks unsupported versions and roles", async () => {
		const supported = new ScriptedTransport([
			json({ healthy: true, version: "1.18.18" }),
			json([{ name: "gb-task-runner", mode: "subagent" }]),
		]);
		await expect(host(supported).checkCompatibility()).resolves.toMatchObject({
			valid: true,
			value: { serverVersion: "1.18.18" },
		});
		const unsupported = new ScriptedTransport([
			json({ healthy: true, version: "1.18.17" }),
			json([{ name: "gb-task-runner", mode: "subagent" }]),
		]);
		await expect(host(unsupported).checkCompatibility()).resolves.toMatchObject(
			{
				valid: false,
				issues: [{ code: "host.version-unsupported", disposition: "blocked" }],
			},
		);

		const duplicate = new ScriptedTransport([
			json({ healthy: true, version: "1.18.18" }),
			json([
				{ name: "gb-task-runner", mode: "subagent" },
				{ name: "gb-task-runner", mode: "all" },
			]),
		]);
		await expect(host(duplicate).checkCompatibility()).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "host.role-unavailable" }],
		});

		const primary = new ScriptedTransport([
			json({ healthy: true, version: "1.18.18" }),
			json([{ name: "gb-task-runner", mode: "primary" }]),
		]);
		await expect(host(primary).checkCompatibility()).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "host.role-mode-unsupported" }],
		});
	});

	it("creates one fresh parentless session bound to the exact directory", async () => {
		const transport = new ScriptedTransport([
			json({ id: "session-1", directory: "/repo", title: "ghostbox:run-1" }),
		]);

		await expect(host(transport).createFreshSession("run-1")).resolves.toEqual({
			version: 1,
			valid: true,
			value: {
				sessionId: "session-1",
				directory: "/repo",
				role: "gb-task-runner",
				fresh: true,
			},
			issues: [],
		});
		expect(transport.requests).toEqual([
			{
				method: "POST",
				path: "/session",
				directory: "/repo",
				body: { title: "ghostbox:run-1" },
			},
		]);
	});

	it("submits the pre-persisted message identity exactly once", async () => {
		const transport = new ScriptedTransport([noContent()]);
		const result = await host(transport).dispatch({
			sessionId: "session-1",
			messageId: "message-1",
			prompt: "Return one typed result.",
		});

		expect(result).toMatchObject({
			valid: true,
			value: {
				status: "dispatch-accepted",
				messageId: "message-1",
				writeBoundary: "unknown",
				automaticRedispatchAllowed: false,
			},
		});
		expect(transport.requests).toEqual([
			{
				method: "POST",
				path: "/session/session-1/prompt_async",
				directory: "/repo",
				body: {
					messageID: "message-1",
					agent: "gb-task-runner",
					parts: [{ type: "text", text: "Return one typed result." }],
				},
			},
		]);
	});

	it("retains an indeterminate dispatch after a lost response without retrying", async () => {
		const transport = new ScriptedTransport([new Error("response lost")]);
		await expect(
			host(transport).dispatch({
				sessionId: "session-1",
				messageId: "message-1",
				prompt: "Return one typed result.",
			}),
		).resolves.toMatchObject({
			valid: true,
			value: {
				status: "dispatch-indeterminate",
				automaticRedispatchAllowed: false,
			},
		});
		expect(transport.requests).toHaveLength(1);
	});

	it("requires terminal assistant evidence rather than idle status alone", async () => {
		const idleOnly = new ScriptedTransport([
			json({ id: "session-1", directory: "/repo" }),
			json({ "session-1": { type: "idle" } }),
			json([userMessage()]),
		]);
		await expect(
			host(idleOnly).reconcile({
				sessionId: "session-1",
				messageId: "message-1",
			}),
		).resolves.toMatchObject({
			valid: true,
			value: {
				status: "dispatch-indeterminate",
				sessionStatus: "idle",
				terminalEvidence: false,
				automaticRedispatchAllowed: false,
			},
		});

		const complete = new ScriptedTransport([
			json({ id: "session-1", directory: "/repo" }),
			json({ "session-1": { type: "idle" } }),
			json([
				userMessage(),
				{
					info: {
						id: "assistant-1",
						sessionID: "session-1",
						role: "assistant",
						parentID: "message-1",
						time: { created: 1, completed: 2 },
						finish: "stop",
					},
					parts: [],
				},
			]),
		]);
		await expect(
			host(complete).reconcile({
				sessionId: "session-1",
				messageId: "message-1",
			}),
		).resolves.toMatchObject({
			valid: true,
			value: {
				status: "worker-completed",
				assistantMessageId: "assistant-1",
				terminalEvidence: true,
			},
		});
	});

	it("distinguishes observed abort from an accepted abort request", async () => {
		const abort = new ScriptedTransport([json(true)]);
		await expect(
			host(abort).requestAbort({
				sessionId: "session-1",
				messageId: "message-1",
			}),
		).resolves.toMatchObject({
			valid: true,
			value: {
				status: "abort-accepted",
				terminationConfirmed: false,
				automaticRepeatAllowed: false,
			},
		});

		const reconciled = new ScriptedTransport([
			json({ id: "session-1", directory: "/repo" }),
			json({ "session-1": { type: "idle" } }),
			json([
				userMessage(),
				{
					info: {
						id: "assistant-1",
						sessionID: "session-1",
						role: "assistant",
						parentID: "message-1",
						time: { created: 1, completed: 2 },
						error: {
							name: "MessageAbortedError",
							data: { message: "aborted" },
						},
					},
					parts: [],
				},
			]),
		]);
		await expect(
			host(reconciled).reconcile({
				sessionId: "session-1",
				messageId: "message-1",
			}),
		).resolves.toMatchObject({
			valid: true,
			value: { status: "worker-aborted", terminalEvidence: true },
		});
	});

	it("fails closed when a completed assistant carries malformed error evidence", async () => {
		const transport = new ScriptedTransport([
			json({ id: "session-1", directory: "/repo" }),
			json({ "session-1": { type: "idle" } }),
			json([
				userMessage(),
				{
					info: {
						id: "assistant-1",
						sessionID: "session-1",
						role: "assistant",
						parentID: "message-1",
						time: { created: 1, completed: 2 },
						finish: "stop",
						error: { name: "MessageAbortedError", data: null },
					},
					parts: [],
				},
			]),
		]);

		await expect(
			host(transport).reconcile({
				sessionId: "session-1",
				messageId: "message-1",
			}),
		).resolves.toMatchObject({
			valid: false,
			issues: [{ code: "reconcile.assistant-error-malformed" }],
		});
	});

	it("uses the documented directory query and exact 204 contract over fetch", async () => {
		let seenUrl = "";
		let seenBody = "";
		const server = createServer((request, response) => {
			seenUrl = request.url ?? "";
			request.setEncoding("utf8");
			request.on("data", (chunk) => {
				seenBody += chunk;
			});
			request.on("end", () => {
				response.writeHead(204);
				response.end();
			});
		});
		servers.push(server);
		await new Promise<void>((resolve) =>
			server.listen(0, "127.0.0.1", resolve),
		);
		const address = server.address();
		if (!address || typeof address === "string")
			throw new Error("missing port");
		const transport = createOpencodeFetchTransport(
			`http://127.0.0.1:${address.port}`,
		);

		await expect(
			transport.request({
				method: "POST",
				path: "/session/session-1/prompt_async",
				directory: "/repo with spaces",
				body: { messageID: "message-1" },
			}),
		).resolves.toMatchObject({ status: 204, body: "" });
		expect(seenUrl).toBe(
			"/session/session-1/prompt_async?directory=%2Frepo+with+spaces",
		);
		expect(JSON.parse(seenBody)).toEqual({ messageID: "message-1" });
	});

	it("rejects oversized chunked responses before buffering the complete body", async () => {
		const server = createServer((_request, response) => {
			response.writeHead(200, { "content-type": "application/json" });
			response.write(Buffer.alloc(700_000, "a"));
			response.end(Buffer.alloc(700_000, "b"));
		});
		servers.push(server);
		await new Promise<void>((resolve) =>
			server.listen(0, "127.0.0.1", resolve),
		);
		const address = server.address();
		if (!address || typeof address === "string")
			throw new Error("missing port");
		const transport = createOpencodeFetchTransport(
			`http://127.0.0.1:${address.port}`,
		);

		await expect(
			transport.request({
				method: "GET",
				path: "/oversized",
				directory: "/repo",
			}),
		).rejects.toThrow("response exceeded the configured size limit");
	});

	it("rejects host evidence that contradicts the durable binding", () => {
		expect(
			bindOpencodeCompatibilityObservation(
				effect("check-host-compatibility"),
				{
					serverVersion: "1.18.18",
					compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
					compatibilityPolicyDigest:
						OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
					role: "other-role",
					roleMode: "subagent",
					directory: "/repo",
					capabilities: [
						"session.create",
						"session.get",
						"session.status",
						"session.messages",
						"session.promptAsync",
						"session.abort",
					],
				},
				emptyBinding,
				"observation-1",
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "observation.binding-mismatch" }],
		});

		const notFresh = {
			sessionId: "session-1",
			directory: "/repo",
			role: "gb-task-runner",
			fresh: false,
		} as unknown as OpencodeWorkerSession;
		expect(
			bindOpencodeSessionObservation(
				effect("create-worker-session"),
				notFresh,
				emptyBinding,
				"observation-2",
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "observation.binding-mismatch" }],
		});

		const falseTerminal: OpencodeReconciliationEvidence = {
			status: "worker-completed",
			sessionId: "session-1",
			messageId: "message-1",
			assistantMessageId: "assistant-1",
			sessionStatus: "idle",
			terminalEvidence: false,
			automaticRedispatchAllowed: false,
		};
		expect(
			bindOpencodeReconciliationObservation(
				effect("reconcile-worker", {
					...emptyBinding,
					sessionId: "session-1",
					messageId: "message-1",
				}),
				falseTerminal,
				{
					...emptyBinding,
					sessionId: "session-1",
					messageId: "message-1",
				},
				"observation-3",
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "observation.binding-mismatch" }],
		});

		const alternateBinding = {
			directory: "/other-repo",
			role: "other-role",
			sessionId: null,
			messageId: null,
		} as const;
		expect(
			bindOpencodeCompatibilityObservation(
				effect("check-host-compatibility"),
				{
					serverVersion: "1.18.18",
					compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
					compatibilityPolicyDigest:
						OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
					role: "other-role",
					roleMode: "subagent",
					directory: "/other-repo",
					capabilities: [
						"session.create",
						"session.get",
						"session.status",
						"session.messages",
						"session.promptAsync",
						"session.abort",
					],
				},
				alternateBinding,
				"observation-4",
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "observation.binding-mismatch" }],
		});

		expect(
			bindOpencodeCompatibilityObservation(
				effect("check-host-compatibility"),
				{
					serverVersion: "1.19.0",
					compatibilityPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
					compatibilityPolicyDigest:
						OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
					role: "gb-task-runner",
					roleMode: "subagent",
					directory: "/repo",
					capabilities: [
						"session.create",
						"session.get",
						"session.status",
						"session.messages",
						"session.promptAsync",
						"session.abort",
					],
				},
				emptyBinding,
				"observation-5",
			),
		).toMatchObject({
			valid: false,
			issues: [{ code: "observation.binding-mismatch" }],
		});
	});
});
