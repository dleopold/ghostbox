import { describe, expect, it, vi } from "vitest";
import {
	formatModelSessionEvidence,
	modelSessionEvidenceInput,
	observeModelSessionEvidence,
} from "../src/commands/model-session-evidence.js";

function jsonResponse(value: unknown, status = 200): Response {
	return new Response(JSON.stringify(value), {
		status,
		headers: { "content-type": "application/json" },
	});
}

describe("model session evidence", () => {
	it("requires explicit paired server and session inputs", () => {
		expect(modelSessionEvidenceInput()).toBeUndefined();
		expect(() => modelSessionEvidenceInput("http://127.0.0.1:4096")).toThrow(
			"requires both --server-url and --session",
		);
		expect(() => modelSessionEvidenceInput(undefined, "session-1")).toThrow(
			"requires both --server-url and --session",
		);
	});

	it("reports exact observed model and variant from a supported session", async () => {
		const fetcher = vi
			.fn()
			.mockResolvedValueOnce(
				jsonResponse({ healthy: true, version: "1.18.18" }),
			)
			.mockResolvedValueOnce(
				jsonResponse({
					id: "session/a",
					model: {
						id: "gpt-5.6-sol",
						providerID: "openai",
						variant: "high",
					},
				}),
			);

		const evidence = await observeModelSessionEvidence(
			{
				serverUrl: "http://127.0.0.1:4096/base",
				sessionId: "session/a",
			},
			fetcher,
		);

		expect(evidence).toEqual({
			status: "observed",
			serverVersion: "1.18.18",
			sessionId: "session/a",
			providerId: "openai",
			modelId: "gpt-5.6-sol",
			variant: "high",
		});
		expect(fetcher).toHaveBeenNthCalledWith(
			1,
			new URL("http://127.0.0.1:4096/base/global/health"),
			expect.objectContaining({ method: "GET", redirect: "manual" }),
		);
		expect(fetcher).toHaveBeenNthCalledWith(
			2,
			new URL("http://127.0.0.1:4096/base/session/session%2Fa"),
			expect.objectContaining({ method: "GET", redirect: "manual" }),
		);
		expect(formatModelSessionEvidence(evidence)).toContain(
			"openai/gpt-5.6-sol; variant high",
		);
	});

	it("reports absent variant honestly without deriving configured metadata", async () => {
		const fetcher = vi
			.fn()
			.mockResolvedValueOnce(
				jsonResponse({ healthy: true, version: "1.18.18" }),
			)
			.mockResolvedValueOnce(
				jsonResponse({
					id: "session-1",
					model: { id: "claude", providerID: "anthropic" },
				}),
			);
		const evidence = await observeModelSessionEvidence(
			{ serverUrl: "https://opencode.example", sessionId: "session-1" },
			fetcher,
		);

		expect(evidence).toMatchObject({ status: "observed", variant: null });
		expect(formatModelSessionEvidence(evidence)).toContain(
			"variant unavailable",
		);
	});

	it("accepts healthy OpenCode versions without a loop-specific patch pin", async () => {
		const fetcher = vi
			.fn()
			.mockResolvedValueOnce(
				jsonResponse({ healthy: true, version: "1.18.17" }),
			)
			.mockResolvedValueOnce(
				jsonResponse({
					id: "session-1",
					model: { id: "model", providerID: "provider" },
				}),
			);
		await expect(
			observeModelSessionEvidence(
				{ serverUrl: "http://localhost:4096", sessionId: "session-1" },
				fetcher,
			),
		).resolves.toMatchObject({ status: "observed", serverVersion: "1.18.17" });
	});

	it("fails closed for malformed health evidence", async () => {
		const health = { healthy: "yes", version: "1.18.18" };
		const fetcher = vi.fn().mockResolvedValue(jsonResponse(health));
		const evidence = await observeModelSessionEvidence(
			{ serverUrl: "http://localhost:4096", sessionId: "session-1" },
			fetcher,
		);

		expect(evidence.status).toBe("unavailable");
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it.each([
		["identity mismatch", { id: "other", model: { id: "m", providerID: "p" } }],
		["missing model", { id: "session-1" }],
		[
			"malformed model",
			{ id: "session-1", model: { id: "", providerID: "p" } },
		],
		[
			"malformed variant",
			{ id: "session-1", model: { id: "m", providerID: "p", variant: 2 } },
		],
	])("treats %s session evidence as unavailable", async (_label, session) => {
		const fetcher = vi
			.fn()
			.mockResolvedValueOnce(
				jsonResponse({ healthy: true, version: "1.18.18" }),
			)
			.mockResolvedValueOnce(jsonResponse(session));
		const evidence = await observeModelSessionEvidence(
			{ serverUrl: "http://localhost:4096", sessionId: "session-1" },
			fetcher,
		);

		expect(evidence.status).toBe("unavailable");
	});

	it("returns unavailable evidence for network, HTTP, JSON, and URL failures", async () => {
		const cases = [
			vi.fn().mockRejectedValue(new Error("connection refused")),
			vi.fn().mockResolvedValue(jsonResponse({}, 401)),
			vi.fn().mockResolvedValue(new Response("not-json")),
		];
		for (const fetcher of cases) {
			const evidence = await observeModelSessionEvidence(
				{ serverUrl: "http://localhost:4096", sessionId: "session-1" },
				fetcher,
			);
			expect(evidence.status).toBe("unavailable");
		}
		await expect(
			observeModelSessionEvidence({
				serverUrl: "file:///tmp/opencode",
				sessionId: "session-1",
			}),
		).resolves.toMatchObject({ status: "unavailable" });
		await expect(
			observeModelSessionEvidence({
				serverUrl: "https://user:secret@example.test",
				sessionId: "session-1",
			}),
		).resolves.toMatchObject({ status: "unavailable" });
	});

	it("does no I/O when session evidence is not requested", async () => {
		const fetcher = vi.fn();
		await expect(
			observeModelSessionEvidence(undefined, fetcher),
		).resolves.toEqual({ status: "not-requested" });
		expect(fetcher).not.toHaveBeenCalled();
	});
});
