import { isSupportedOpencodeProductionVersion } from "./opencode-production-compatibility.js";

const SESSION_EVIDENCE_TIMEOUT_MS = 3_000;

export interface ModelSessionEvidenceInput {
	serverUrl: string;
	sessionId: string;
}

export type ModelSessionEvidence =
	| { status: "not-requested" }
	| { status: "unavailable"; message: string }
	| {
			status: "observed";
			serverVersion: string;
			sessionId: string;
			providerId: string;
			modelId: string;
			variant: string | null;
	  };

export type ModelSessionEvidenceFetcher = (
	input: string | URL,
	init?: RequestInit,
) => Promise<Response>;

export function modelSessionEvidenceInput(
	serverUrl?: string,
	sessionId?: string,
): ModelSessionEvidenceInput | undefined {
	const hasServerUrl = serverUrl !== undefined;
	const hasSessionId = sessionId !== undefined;
	if (hasServerUrl !== hasSessionId) {
		throw new Error(
			"Session evidence requires both --server-url and --session; neither value is discovered automatically.",
		);
	}
	if (!hasServerUrl || !hasSessionId) return undefined;
	const normalizedServerUrl = serverUrl.trim();
	const normalizedSessionId = sessionId.trim();
	if (!normalizedServerUrl || !normalizedSessionId) {
		throw new Error("--server-url and --session must be non-empty values.");
	}
	return {
		serverUrl: normalizedServerUrl,
		sessionId: normalizedSessionId,
	};
}

export async function observeModelSessionEvidence(
	input: ModelSessionEvidenceInput | undefined,
	fetcher: ModelSessionEvidenceFetcher = fetch,
): Promise<ModelSessionEvidence> {
	if (!input) return { status: "not-requested" };
	let baseUrl: URL;
	try {
		baseUrl = parseServerUrl(input.serverUrl);
	} catch (error) {
		return unavailable(error);
	}
	try {
		const health = await fetchJson(new URL("global/health", baseUrl), fetcher);
		if (
			!isRecord(health) ||
			health.healthy !== true ||
			!isSupportedOpencodeProductionVersion(health.version)
		) {
			return unavailable(
				"OpenCode health did not prove a supported canonical >=1.18.5 <1.19.0 server.",
			);
		}
		const session = await fetchJson(
			new URL(`session/${encodeURIComponent(input.sessionId)}`, baseUrl),
			fetcher,
		);
		if (!isRecord(session) || session.id !== input.sessionId) {
			return unavailable(
				"The session response identity did not match the request.",
			);
		}
		if (!isRecord(session.model)) {
			return unavailable(
				"The session did not expose an observed model selection.",
			);
		}
		const modelId = nonEmptyString(session.model.id);
		const providerId = nonEmptyString(session.model.providerID);
		const variant =
			session.model.variant === undefined
				? null
				: nonEmptyString(session.model.variant);
		if (
			modelId === null ||
			providerId === null ||
			(session.model.variant !== undefined && variant === null)
		) {
			return unavailable("The session model evidence was malformed.");
		}
		return {
			status: "observed",
			serverVersion: health.version,
			sessionId: input.sessionId,
			providerId,
			modelId,
			variant,
		};
	} catch (error) {
		return unavailable(error);
	}
}

export function formatModelSessionEvidence(
	evidence: ModelSessionEvidence,
): string {
	if (evidence.status === "not-requested") {
		return "Session evidence: not requested; configured sources are not runtime attestation.";
	}
	if (evidence.status === "unavailable") {
		return `Session evidence unavailable: ${evidence.message} Configured policy remains separate.`;
	}
	return `Observed session ${evidence.sessionId}: ${evidence.providerId}/${evidence.modelId}; variant ${evidence.variant ?? "unavailable"} (OpenCode ${evidence.serverVersion}).`;
}

function parseServerUrl(value: string): URL {
	const url = new URL(value);
	if (url.protocol !== "http:" && url.protocol !== "https:") {
		throw new Error("The explicit OpenCode server URL must use HTTP or HTTPS.");
	}
	if (url.username || url.password) {
		throw new Error(
			"The explicit OpenCode server URL must not contain credentials.",
		);
	}
	if (url.search || url.hash) {
		throw new Error(
			"The explicit OpenCode server URL must not contain a query or fragment.",
		);
	}
	url.pathname = `${url.pathname.replace(/\/+$/, "")}/`;
	return url;
}

async function fetchJson(
	url: URL,
	fetcher: ModelSessionEvidenceFetcher,
): Promise<unknown> {
	const response = await fetcher(url, {
		method: "GET",
		redirect: "manual",
		signal: AbortSignal.timeout(SESSION_EVIDENCE_TIMEOUT_MS),
		headers: { accept: "application/json" },
	});
	if (!response.ok) {
		throw new Error(
			`OpenCode returned HTTP ${response.status} for ${url.pathname}.`,
		);
	}
	return response.json();
}

function unavailable(error: unknown): ModelSessionEvidence {
	return {
		status: "unavailable",
		message: error instanceof Error ? error.message : String(error),
	};
}

function nonEmptyString(value: unknown): string | null {
	return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
