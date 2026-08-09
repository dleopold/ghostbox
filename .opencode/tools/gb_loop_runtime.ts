// <!-- ghostbox:managed tools -->
import { tool } from "@opencode-ai/plugin";

const SERVER_URL_ENV = "GB_OPENCODE_SERVER_URL";

export function resolveRuntimeContext(
	sessionID: string | undefined,
	serverBaseUrl: string | undefined,
) {
	const currentSessionID = sessionID?.trim();
	if (!currentSessionID) {
		throw new Error("OpenCode did not provide the active session ID.");
	}

	const configuredUrl = serverBaseUrl?.trim();
	if (!configuredUrl) {
		throw new Error(
			`${SERVER_URL_ENV} is required for production-v2 loop execution.`,
		);
	}

	let url: URL;
	try {
		url = new URL(configuredUrl);
	} catch {
		throw new Error(
			`${SERVER_URL_ENV} must be a valid credential-free HTTP(S) URL.`,
		);
	}
	if (
		!["http:", "https:"].includes(url.protocol) ||
		url.username !== "" ||
		url.password !== "" ||
		url.search !== "" ||
		url.hash !== ""
	) {
		throw new Error(
			`${SERVER_URL_ENV} must be a valid credential-free HTTP(S) URL without query parameters or fragments.`,
		);
	}

	return {
		version: 1 as const,
		serverBaseUrl: configuredUrl,
		parentSessionId: currentSessionID,
	};
}

export default tool({
	description:
		"Return the trusted active OpenCode session identity and configured credential-free production-v2 server URL.",
	args: {},
	async execute(_args, context) {
		return JSON.stringify(
			resolveRuntimeContext(
				context.sessionID,
				process.env[SERVER_URL_ENV],
			),
		);
	},
});
