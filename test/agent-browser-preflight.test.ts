import { describe, expect, it } from "vitest";
import {
	AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION,
	AGENT_BROWSER_VERSION_POLICY,
	evaluateAgentBrowserPreflight,
} from "../src/commands/agent-browser-preflight.js";

const compatibleHelp = `
  --session <name>
  --namespace <name>
  snapshot
  console
  network
  screenshot
  trace
  close
`;

describe("agent-browser compatibility preflight", () => {
	it("returns a deterministic versioned compatible result", () => {
		const input = {
			binaryFound: true,
			versionOutput: "agent-browser v0.1.4\n",
			helpOutput: compatibleHelp,
		};

		expect(evaluateAgentBrowserPreflight(input)).toEqual(
			evaluateAgentBrowserPreflight(input),
		);
		expect(evaluateAgentBrowserPreflight(input)).toEqual({
			schemaVersion: AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION,
			tool: {
				name: "agent-browser",
				version: "0.1.4",
				versionPolicy: AGENT_BROWSER_VERSION_POLICY,
			},
			compatible: true,
			capabilities: {
				"--session": { required: true, supported: true },
				"--namespace": { required: true, supported: true },
				snapshot: { required: true, supported: true },
				console: { required: true, supported: true },
				network: { required: true, supported: true },
				screenshot: { required: true, supported: true },
				trace: { required: true, supported: true },
				close: { required: true, supported: true },
			},
			failures: [],
		});
	});

	it("rejects unavailable and unsupported CLIs with actionable failures", () => {
		expect(evaluateAgentBrowserPreflight({ binaryFound: false })).toMatchObject(
			{
				compatible: false,
				tool: { version: null },
				failures: [{ code: "agent-browser.unavailable" }],
			},
		);
		expect(
			evaluateAgentBrowserPreflight({
				binaryFound: true,
				versionOutput: "agent-browser 1.0.0",
				helpOutput: compatibleHelp,
			}),
		).toMatchObject({
			compatible: false,
			failures: [{ code: "agent-browser.version.incompatible" }],
		});
	});

	it("reports every required capability missing from help output", () => {
		const result = evaluateAgentBrowserPreflight({
			binaryFound: true,
			versionOutput: "0.1.0",
			helpOutput: "--session snapshot close",
		});

		expect(result.compatible).toBe(false);
		expect(result.capabilities.network).toEqual({
			required: true,
			supported: false,
		});
		expect(result.failures).toContainEqual({
			code: "agent-browser.capability.missing",
			message:
				"agent-browser is missing required capabilities: --namespace, console, network, screenshot, trace.",
			capabilities: [
				"--namespace",
				"console",
				"network",
				"screenshot",
				"trace",
			],
		});
	});
});
