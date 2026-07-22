import { createHash, randomUUID } from "node:crypto";
import {
	lstat,
	mkdir,
	readFile,
	rename,
	rm,
	writeFile,
} from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

export const AGENT_BROWSER_PREFLIGHT_SCHEMA_VERSION = 1;
export const AGENT_BROWSER_VERSION_POLICY = ">=0.1.0 <1.0.0";
export const AGENT_BROWSER_SOCKET_PATH_LIMIT = 104;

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

export type AgentBrowserDiagnosticClassification =
	| "compatible"
	| "incompatible"
	| "blocked"
	| "safety-sensitive";

export type AgentBrowserApprovalClassification =
	| "approved"
	| "blocked-generic"
	| "unsafe-safety-sensitive";

export interface AgentBrowserSandboxInspection {
	/** No diagnostic sandbox state is present. */
	state: "clean";
}

export interface AgentBrowserStaleOwnedSandboxInspection {
	/** State belongs only to an earlier preflight diagnostic and may be removed. */
	state: "stale-owned";
}

export interface AgentBrowserUnknownSandboxInspection {
	/** State is foreign or cannot be attributed safely, so it must not be removed. */
	state: "foreign-or-unknown";
}

export type AgentBrowserSandboxDiagnostic =
	| AgentBrowserSandboxInspection
	| AgentBrowserStaleOwnedSandboxInspection
	| AgentBrowserUnknownSandboxInspection;

export interface AgentBrowserDiagnosticDeps {
	inspectSandbox(): Promise<AgentBrowserSandboxDiagnostic>;
	/** Removes only stale state that the caller has already proven it owns. */
	cleanupStaleOwnedSandbox(): Promise<void>;
}

export interface AgentBrowserDiagnosticFailure {
	code:
		| "agent-browser.sandbox.foreign-or-unknown"
		| "agent-browser.sandbox.inspection-failed"
		| "agent-browser.sandbox.cleanup-failed";
	message: string;
}

export interface AgentBrowserDiagnosticResult {
	preflight: AgentBrowserPreflightResult;
	classification: AgentBrowserDiagnosticClassification;
	approval: AgentBrowserApprovalClassification;
	sandbox: {
		state: AgentBrowserSandboxDiagnostic["state"];
		cleanup: "not-required" | "completed" | "failed" | "not-attempted";
	};
	failures: AgentBrowserDiagnosticFailure[];
}

export interface AgentBrowserRunScopeIdentityInput {
	repositoryPath: string;
	artifactPath: string;
	taskId: string;
	runLabel: string;
}

export interface AgentBrowserRunScopeIdentity {
	run: string;
	session: string;
	namespace: string;
}

export interface AgentBrowserRunScopeReservationInput {
	scopeRoot: string;
	identity: AgentBrowserRunScopeIdentity;
	socketPathLimit?: number;
}

export interface AgentBrowserRunScopeReservation {
	identity: AgentBrowserRunScopeIdentity;
	paths: {
		scope: string;
		socket: string;
		profile: string;
		artifacts: string;
	};
	/** Removes only the exact reservation created by this call. */
	release(): Promise<void>;
}

interface AgentBrowserRunScopeState {
	dev: number;
	ino: number;
}

export class AgentBrowserRunScopeReservationError extends Error {
	constructor(
		readonly code:
			| "agent-browser.run-scope.collision"
			| "agent-browser.run-scope.invalid-identity"
			| "agent-browser.run-scope.socket-path-too-long"
			| "agent-browser.run-scope.ownership-unknown",
		message: string,
	) {
		super(message);
		this.name = "AgentBrowserRunScopeReservationError";
	}
}

/**
 * Derives fixed-width names so repository and artifact path lengths never
 * expand the Unix socket path. The full inputs remain in the hash, making
 * distinct scopes collision-resistant without leaking those paths into names.
 */
export function deriveAgentBrowserRunScopeIdentity(
	input: AgentBrowserRunScopeIdentityInput,
): AgentBrowserRunScopeIdentity {
	for (const [name, value] of Object.entries(input)) {
		if (!value.trim()) {
			throw new AgentBrowserRunScopeReservationError(
				"agent-browser.run-scope.invalid-identity",
				`${name} must be a non-empty string when deriving a run scope.`,
			);
		}
	}

	const fingerprint = createHash("sha256")
		.update(
			JSON.stringify({
				repositoryPath: resolve(input.repositoryPath),
				artifactPath: resolve(input.artifactPath),
				taskId: input.taskId,
				runLabel: input.runLabel,
			}),
		)
		.digest("hex")
		.slice(0, 24);
	return {
		run: `run-${fingerprint}`,
		session: `session-${fingerprint}`,
		namespace: `namespace-${fingerprint}`,
	};
}

/**
 * Atomically reserves one fresh scope directory beneath the caller-approved
 * root. The socket, profile, and artifact locations are all descendants of
 * that directory, so an existing active or preserved scope is never reused.
 */
export async function reserveAgentBrowserRunScope(
	input: AgentBrowserRunScopeReservationInput,
): Promise<AgentBrowserRunScopeReservation> {
	assertRunScopeIdentity(input.identity);
	const scopeRoot = resolve(input.scopeRoot);
	const paths = {
		scope: join(scopeRoot, input.identity.run),
		socket: join(scopeRoot, input.identity.run, "socket"),
		profile: join(scopeRoot, input.identity.run, "profile"),
		artifacts: join(scopeRoot, input.identity.run, "artifacts"),
	};
	for (const path of Object.values(paths)) assertScopedPath(scopeRoot, path);

	const socketPathLimit =
		input.socketPathLimit ?? AGENT_BROWSER_SOCKET_PATH_LIMIT;
	const socketPathBytes = Buffer.byteLength(paths.socket, "utf8");
	if (socketPathBytes > socketPathLimit) {
		throw new AgentBrowserRunScopeReservationError(
			"agent-browser.run-scope.socket-path-too-long",
			`Reserved socket path is ${socketPathBytes} UTF-8 bytes; the configured limit is ${socketPathLimit}. Use a shorter approved scope root.`,
		);
	}

	await mkdir(scopeRoot, { recursive: true });
	try {
		await mkdir(paths.scope);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "EEXIST") {
			throw new AgentBrowserRunScopeReservationError(
				"agent-browser.run-scope.collision",
				`Run scope ${input.identity.run} is already reserved and was left unchanged.`,
			);
		}
		throw error;
	}

	const ownershipToken = randomUUID();
	const ownershipMarkerName = ".ghostbox-run-scope.json";
	const ownershipMarker = join(paths.scope, ownershipMarkerName);
	let ownedScopeState: AgentBrowserRunScopeState | undefined;
	try {
		await writeFile(
			ownershipMarker,
			JSON.stringify({ identity: input.identity, ownershipToken }),
			{ encoding: "utf8", flag: "wx" },
		);
		ownedScopeState = await readOwnedRunScopeState(
			paths.scope,
			ownershipMarker,
			ownershipToken,
		);
		await Promise.all([mkdir(paths.profile), mkdir(paths.artifacts)]);
	} catch (error) {
		if (ownedScopeState) {
			await releaseOwnedRunScope({
				scope: paths.scope,
				markerName: ownershipMarkerName,
				identity: input.identity,
				ownershipToken,
				ownedScopeState,
			});
		}
		throw error;
	}
	if (!ownedScopeState) {
		throw ownershipUnknown(input.identity);
	}
	let releasePromise: Promise<void> | undefined;

	return {
		identity: input.identity,
		paths,
		async release() {
			releasePromise ??= releaseOwnedRunScope({
				scope: paths.scope,
				markerName: ownershipMarkerName,
				identity: input.identity,
				ownershipToken,
				ownedScopeState,
			});
			return releasePromise;
		},
	};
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

/**
 * Classifies diagnostics that must complete before a target application can be
 * started. It deliberately receives already-captured CLI output and scoped
 * sandbox operations: identity derivation, path reservation, browser launch,
 * and application lifecycle management belong to later stages.
 */
export async function runAgentBrowserPreflightDiagnostics(
	input: AgentBrowserPreflightInput,
	deps: AgentBrowserDiagnosticDeps,
): Promise<AgentBrowserDiagnosticResult> {
	const preflight = evaluateAgentBrowserPreflight(input);
	const failures: AgentBrowserDiagnosticFailure[] = [];
	let inspection: AgentBrowserSandboxDiagnostic;
	try {
		inspection = await deps.inspectSandbox();
	} catch {
		failures.push({
			code: "agent-browser.sandbox.inspection-failed",
			message:
				"Preflight could not inspect sandbox state safely. No cleanup was attempted; approval is required before continuing.",
		});
		return diagnosticResult(
			preflight,
			"foreign-or-unknown",
			"not-attempted",
			failures,
			"safety-sensitive",
		);
	}
	let cleanup: AgentBrowserDiagnosticResult["sandbox"]["cleanup"] =
		"not-required";

	if (inspection.state === "foreign-or-unknown") {
		failures.push({
			code: "agent-browser.sandbox.foreign-or-unknown",
			message:
				"Preflight found sandbox state that is foreign or cannot be attributed safely. It was not removed; approval is required before continuing.",
		});
		return diagnosticResult(
			preflight,
			inspection.state,
			"not-attempted",
			failures,
			"safety-sensitive",
		);
	}

	if (inspection.state === "stale-owned") {
		try {
			await deps.cleanupStaleOwnedSandbox();
			cleanup = "completed";
		} catch {
			cleanup = "failed";
			failures.push({
				code: "agent-browser.sandbox.cleanup-failed",
				message:
					"Preflight could not remove its stale owned sandbox state. Clean up only that scoped state before retrying.",
			});
		}
	}

	const classification =
		failures.length > 0
			? "blocked"
			: preflight.compatible
				? "compatible"
				: "incompatible";
	return diagnosticResult(
		preflight,
		inspection.state,
		cleanup,
		failures,
		classification,
	);
}

function diagnosticResult(
	preflight: AgentBrowserPreflightResult,
	state: AgentBrowserSandboxDiagnostic["state"],
	cleanup: AgentBrowserDiagnosticResult["sandbox"]["cleanup"],
	failures: AgentBrowserDiagnosticFailure[],
	classification: AgentBrowserDiagnosticClassification,
): AgentBrowserDiagnosticResult {
	return {
		preflight,
		classification,
		approval:
			classification === "compatible"
				? "approved"
				: classification === "safety-sensitive"
					? "unsafe-safety-sensitive"
					: "blocked-generic",
		sandbox: { state, cleanup },
		failures,
	};
}

function assertRunScopeIdentity(identity: AgentBrowserRunScopeIdentity): void {
	for (const [name, value] of Object.entries(identity)) {
		if (!/^[a-z][a-z0-9-]*$/.test(value)) {
			throw new AgentBrowserRunScopeReservationError(
				"agent-browser.run-scope.invalid-identity",
				`${name} must contain only lowercase letters, digits, and hyphens.`,
			);
		}
	}
}

function assertScopedPath(scopeRoot: string, path: string): void {
	const relativePath = relative(scopeRoot, path);
	if (
		relativePath === "" ||
		relativePath === ".." ||
		relativePath.startsWith(`..${"/"}`)
	) {
		throw new AgentBrowserRunScopeReservationError(
			"agent-browser.run-scope.invalid-identity",
			"Run scope paths must remain inside the approved scope root.",
		);
	}
}

async function readOwnedRunScopeState(
	scope: string,
	marker: string,
	ownershipToken: string,
): Promise<AgentBrowserRunScopeState> {
	try {
		const scopeBefore = await lstat(scope);
		const markerBefore = await lstat(marker);
		if (
			!scopeBefore.isDirectory() ||
			scopeBefore.isSymbolicLink() ||
			!markerBefore.isFile() ||
			markerBefore.isSymbolicLink()
		) {
			throw new Error("reservation state is not an owned directory and marker");
		}
		const markerContents = JSON.parse(await readFile(marker, "utf8")) as {
			ownershipToken?: string;
		};
		const markerAfter = await lstat(marker);
		const scopeAfter = await lstat(scope);
		if (
			markerContents.ownershipToken !== ownershipToken ||
			!sameRunScopeState(scopeBefore, scopeAfter) ||
			!sameRunScopeState(markerBefore, markerAfter)
		) {
			throw new Error("reservation state changed while reading its marker");
		}
		return toRunScopeState(scopeAfter);
	} catch {
		throw new AgentBrowserRunScopeReservationError(
			"agent-browser.run-scope.ownership-unknown",
			"Run scope ownership could not be verified from its exact filesystem state.",
		);
	}
}

async function releaseOwnedRunScope(input: {
	scope: string;
	markerName: string;
	identity: AgentBrowserRunScopeIdentity;
	ownershipToken: string;
	ownedScopeState: AgentBrowserRunScopeState;
}): Promise<void> {
	const releasingScope = join(
		dirname(input.scope),
		`.${input.identity.run}.${input.ownershipToken}.releasing`,
	);
	try {
		const currentScopeState = await readOwnedRunScopeState(
			input.scope,
			join(input.scope, input.markerName),
			input.ownershipToken,
		);
		if (!sameRunScopeState(currentScopeState, input.ownedScopeState)) {
			throw ownershipUnknown(input.identity);
		}
		await rename(input.scope, releasingScope);
		const movedScopeState = await readOwnedRunScopeState(
			releasingScope,
			join(releasingScope, input.markerName),
			input.ownershipToken,
		);
		if (!sameRunScopeState(movedScopeState, input.ownedScopeState)) {
			throw ownershipUnknown(input.identity);
		}
		await rm(releasingScope, { recursive: true, force: false });
	} catch (error) {
		if (error instanceof AgentBrowserRunScopeReservationError) throw error;
		throw ownershipUnknown(input.identity);
	}
}

function toRunScopeState(state: {
	dev: number;
	ino: number;
}): AgentBrowserRunScopeState {
	return { dev: state.dev, ino: state.ino };
}

function sameRunScopeState(
	left: AgentBrowserRunScopeState,
	right: AgentBrowserRunScopeState,
): boolean {
	return left.dev === right.dev && left.ino === right.ino;
}

function ownershipUnknown(
	identity: AgentBrowserRunScopeIdentity,
): AgentBrowserRunScopeReservationError {
	return new AgentBrowserRunScopeReservationError(
		"agent-browser.run-scope.ownership-unknown",
		`Run scope ${identity.run} no longer has this reservation's exact owned filesystem state.`,
	);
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
