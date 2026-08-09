import { describe, expect, it } from "vitest";
import { resolveRuntimeContext } from "../.opencode/tools/gb_loop_runtime.js";

describe("managed production-v2 runtime context tool", () => {
	it.each(["http://127.0.0.1:8080", "https://opencode.example.test"])(
		"returns the active session and credential-free server URL for %s",
		(url) => {
			expect(resolveRuntimeContext(" ses_current ", ` ${url} `)).toEqual({
				version: 1,
				serverBaseUrl: url,
				parentSessionId: "ses_current",
			});
		},
	);

	it.each([undefined, "", "   "])(
		"rejects a missing active session ID",
		(sessionID) => {
			expect(() =>
				resolveRuntimeContext(sessionID, "http://127.0.0.1:8080"),
			).toThrow("active session ID");
		},
	);

	it.each([
		undefined,
		"",
		"not-a-url",
		"ftp://127.0.0.1:8080",
		"http://user:secret@127.0.0.1:8080",
		"http://127.0.0.1:8080?token=secret",
		"http://127.0.0.1:8080#session",
	])("rejects unsafe or missing server URL %s", (url) => {
		expect(() => resolveRuntimeContext("ses_current", url)).toThrow(
			"GB_OPENCODE_SERVER_URL",
		);
	});
});
