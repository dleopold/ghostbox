export const AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION = 1;
export const AGENT_BROWSER_VERSION_POLICY = ">=0.1.0 <1.0.0";

const REQUIRED_CAPABILITIES = [
	"--session",
	"--namespace",
	"snapshot",
	"console",
	"network",
	"screenshot",
	"trace",
	"close",
] as const;

export type AgentBrowserCapability = (typeof REQUIRED_CAPABILITIES)[number];

export interface AgentBrowserPreflightInput {
	binaryFound: boolean;
	versionOutput?: string;
	helpOutput?: string;
}

export interface AgentBrowserCapabilityResult {
	required: true;
	supported: boolean;
}

export interface AgentBrowserPreflightFailure {
	code:
		| "agent-browser.unavailable"
		| "agent-browser.version.unreadable"
		| "agent-browser.version.incompatible"
		| "agent-browser.help.unavailable"
		| "agent-browser.capability.missing";
	message: string;
	capabilities?: AgentBrowserCapability[];
}

export interface AgentBrowserPreflightResult {
	schemaVersion: typeof AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION;
	tool: {
		name: "agent-browser";
		version: string | null;
		versionPolicy: typeof AGENT_BROWSER_VERSION_POLICY;
	};
	compatible: boolean;
	capabilities: Record<AgentBrowserCapability, AgentBrowserCapabilityResult>;
	failures: AgentBrowserPreflightFailure[];
}

export function evaluateAgentBrowserPreflight(
	input: AgentBrowserPreflightInput,
): AgentBrowserPreflightResult {
	const version = parseVersion(input.versionOutput);
	const capabilities = Object.fromEntries(
		REQUIRED_CAPABILITIES.map((capability) => [
			capability,
			{
				required: true,
				supported: hasCapability(input.helpOutput, capability),
			},
		]),
	) as Record<AgentBrowserCapability, AgentBrowserCapabilityResult>;
	const missingCapabilities = REQUIRED_CAPABILITIES.filter(
		(capability) => !capabilities[capability].supported,
	);
	const failures: AgentBrowserPreflightFailure[] = [];

	if (!input.binaryFound) {
		failures.push({
			code: "agent-browser.unavailable",
			message:
				"agent-browser was not found on PATH. Install a compatible agent-browser CLI and rerun preflight.",
		});
	} else if (!version) {
		failures.push({
			code: "agent-browser.version.unreadable",
			message:
				"agent-browser --version did not report a semantic version. Use a compatible agent-browser CLI.",
		});
	} else if (!isSupportedVersion(version)) {
		failures.push({
			code: "agent-browser.version.incompatible",
			message: `agent-browser ${version} does not satisfy the supported version policy ${AGENT_BROWSER_VERSION_POLICY}.`,
		});
	}

	if (input.binaryFound && !input.helpOutput?.trim()) {
		failures.push({
			code: "agent-browser.help.unavailable",
			message:
				"agent-browser --help produced no capability information. Use a compatible agent-browser CLI.",
		});
	} else if (input.binaryFound && missingCapabilities.length > 0) {
		failures.push({
			code: "agent-browser.capability.missing",
			message: `agent-browser is missing required capabilities: ${missingCapabilities.join(", ")}.`,
			capabilities: missingCapabilities,
		});
	}

	return {
		schemaVersion: AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION,
		tool: {
			name: "agent-browser",
			version,
			versionPolicy: AGENT_BROWSER_VERSION_POLICY,
		},
		compatible: failures.length === 0,
		capabilities,
		failures,
	};
}

function parseVersion(output: string | undefined): string | null {
	if (!output) return null;
	const match = output.match(
		/(?:^|\s)v?(\d+)\.(\d+)\.(\d+)(?:[-+][\w.-]+)?(?:\s|$)/,
	);
	return match ? `${match[1]}.${match[2]}.${match[3]}` : null;
}

function isSupportedVersion(version: string): boolean {
	const [major, minor] = version.split(".").map(Number);
	return major === 0 && minor >= 1;
}

function hasCapability(
	output: string | undefined,
	capability: string,
): boolean {
	if (!output) return false;
	return new RegExp(`(?:^|\\s)${escapeRegExp(capability)}(?:\\s|$)`, "m").test(
		output,
	);
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
