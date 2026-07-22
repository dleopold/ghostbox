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

const PRIVATE_DIRECTORY_MODE = 0o700;
const PRIVATE_FILE_MODE = 0o600;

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

export interface AgentBrowserPreflightCommandDeps {
	commandExists(command: string): Promise<boolean>;
	captureCommand(command: string, args: string[]): Promise<string>;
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
	/** The task that owns this otherwise opaque run identity. */
	taskId: string;
}

export interface AgentBrowserRunScopeReservationInput {
	/**
	 * A dedicated root beneath a trusted, stable parent. Ghostbox enforces that
	 * the root is a real 0700 directory owned by the effective UID. Processes
	 * sharing it must be cooperative; hostile same-UID mutation is out of scope.
	 */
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
	/** Confirms the temporary reservation and any isolated releasing path are gone. */
	verifyReleased(): Promise<boolean>;
}

export interface AgentBrowserStaleRunScopeRecoveryInput {
	/** The same dedicated root used by the recorded run scope. */
	scopeRoot: string;
	/** Only this exact identity is eligible for inspection or recovery. */
	identity: AgentBrowserRunScopeIdentity;
	/**
	 * Proves whether the already-validated exact scope is stale. Callers must
	 * treat an uncertain or live scope as active-or-unknown.
	 */
	inspect(
		scope: Readonly<{ scope: string; identity: AgentBrowserRunScopeIdentity }>,
	): Promise<"stale-owned" | "active-or-unknown">;
	/** Removes only the exact scope supplied by this recovery operation. */
	cleanup(
		scope: Readonly<{ scope: string; identity: AgentBrowserRunScopeIdentity }>,
	): Promise<void>;
}

export type AgentBrowserStaleRunScopeRecoveryResult =
	| { status: "absent" }
	| { status: "active-or-unknown" }
	| { status: "recovered" };

interface AgentBrowserRunScopeState {
	dev: bigint;
	ino: bigint;
}

interface AgentBrowserRunScopeMutationLock {
	release(): Promise<void>;
}

export class AgentBrowserRunScopeReservationError extends Error {
	constructor(
		readonly code:
			| "agent-browser.run-scope.collision"
			| "agent-browser.run-scope.cleanup-failed"
			| "agent-browser.run-scope.invalid-identity"
			| "agent-browser.run-scope.unsafe-root"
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
		taskId: input.taskId,
	};
}

/**
 * Atomically reserves one fresh scope directory beneath the caller-approved
 * root. The socket and profile are descendants of the temporary reservation;
 * durable artifacts live under scopeRoot/artifacts/<run>, so an existing active
 * or preserved scope is never reused.
 */
export async function reserveAgentBrowserRunScope(
	input: AgentBrowserRunScopeReservationInput,
): Promise<AgentBrowserRunScopeReservation> {
	assertRunScopeIdentity(input.identity);
	if (!input.scopeRoot.trim()) {
		throw unsafeRoot(
			input.scopeRoot,
			"The run-scope root must be a non-empty dedicated path.",
		);
	}
	const scopeRoot = resolve(input.scopeRoot);
	const paths = {
		scope: join(scopeRoot, input.identity.run),
		socket: join(scopeRoot, input.identity.run, "socket"),
		profile: join(scopeRoot, input.identity.run, "profile"),
		artifacts: join(scopeRoot, "artifacts", input.identity.run),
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

	await ensurePrivateScopeRoot(scopeRoot);
	const mutationLock = await acquireRunScopeMutationLock(
		scopeRoot,
		input.identity,
	);
	try {
		try {
			await mkdir(paths.scope, { mode: PRIVATE_DIRECTORY_MODE });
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
		let markerCreated = false;
		try {
			ownedScopeState = await readOwnedDirectoryState(
				paths.scope,
				input.identity,
			);
			const privateScopeState = await readOwnedPrivateDirectoryState(
				paths.scope,
				input.identity,
			);
			if (!sameRunScopeState(privateScopeState, ownedScopeState)) {
				throw ownershipUnknown(input.identity);
			}
			await writeFile(
				ownershipMarker,
				JSON.stringify({ identity: input.identity, ownershipToken }),
				{ encoding: "utf8", flag: "wx", mode: PRIVATE_FILE_MODE },
			);
			markerCreated = true;
			await readOwnedRunScopeState(
				paths.scope,
				ownershipMarker,
				ownershipToken,
				input.identity,
			);
			await mkdir(paths.profile, { mode: PRIVATE_DIRECTORY_MODE });
			await readOwnedPrivateDirectoryState(paths.profile, input.identity);
			await mkdir(dirname(paths.artifacts), {
				recursive: true,
				mode: PRIVATE_DIRECTORY_MODE,
			});
			await readPrivateScopeRootState(dirname(paths.artifacts));
			await mkdir(paths.artifacts, {
				recursive: true,
				mode: PRIVATE_DIRECTORY_MODE,
			});
			await readOwnedPrivateDirectoryState(paths.artifacts, input.identity);
			const finalScopeState = await readOwnedRunScopeState(
				paths.scope,
				ownershipMarker,
				ownershipToken,
				input.identity,
			);
			if (!sameRunScopeState(finalScopeState, ownedScopeState)) {
				throw ownershipUnknown(input.identity);
			}
		} catch (error) {
			if (!ownedScopeState) throw error;
			try {
				await removeOwnedRunScope({
					scope: paths.scope,
					markerName: ownershipMarkerName,
					identity: input.identity,
					ownershipToken,
					ownedScopeState,
					verifyMarker: markerCreated,
				});
			} catch (cleanupError) {
				throw cleanupFailed(
					input.identity,
					paths.scope,
					"Reservation setup failed and its owned scope could not be cleaned safely.",
					cleanupError,
				);
			}
			throw error;
		}
		if (!ownedScopeState) throw ownershipUnknown(input.identity);
		const reservedScopeState = ownedScopeState;
		const releasingScope = join(
			dirname(paths.scope),
			`.${input.identity.run}.${ownershipToken}.releasing`,
		);
		let releasePromise: Promise<void> | undefined;

		return {
			identity: input.identity,
			paths,
			async release() {
				releasePromise ??= removeOwnedRunScope({
					scope: paths.scope,
					markerName: ownershipMarkerName,
					identity: input.identity,
					ownershipToken,
					ownedScopeState: reservedScopeState,
					verifyMarker: true,
				}).catch((error: unknown) => {
					releasePromise = undefined;
					throw error;
				});
				return releasePromise;
			},
			async verifyReleased() {
				return (
					(await pathIsAbsent(paths.scope)) &&
					(await pathIsAbsent(releasingScope))
				);
			},
		};
	} finally {
		await mutationLock.release();
	}
}

/**
 * Recovers an earlier run only after its exact identity, private ownership
 * marker, and caller-supplied stale-state inspection agree. It cannot inspect
 * or remove sibling scopes, and uncertainty deliberately preserves the scope.
 */
export async function recoverStaleAgentBrowserRunScope(
	input: AgentBrowserStaleRunScopeRecoveryInput,
): Promise<AgentBrowserStaleRunScopeRecoveryResult> {
	assertRunScopeIdentity(input.identity);
	if (!input.scopeRoot.trim()) {
		throw unsafeRoot(
			input.scopeRoot,
			"The stale run-scope root must be a non-empty dedicated path.",
		);
	}
	const scopeRoot = resolve(input.scopeRoot);
	const scope = join(scopeRoot, input.identity.run);
	assertScopedPath(scopeRoot, scope);
	await readPrivateScopeRootState(scopeRoot);
	const mutationLock = await acquireRunScopeMutationLock(
		scopeRoot,
		input.identity,
	);
	try {
		if (await pathIsAbsent(scope)) return { status: "absent" };
		const recordedState = await readRecoverableStaleRunScope(
			scope,
			input.identity,
		);

		const recordedScope = Object.freeze({
			scope,
			identity: Object.freeze({ ...input.identity }),
		});
		if ((await input.inspect(recordedScope)) !== "stale-owned") {
			return { status: "active-or-unknown" };
		}
		const releasingScope = join(
			scopeRoot,
			`.${input.identity.run}.${recordedState.ownershipToken}.releasing`,
		);
		try {
			await readPrivateScopeRootState(scopeRoot);
			if (await pathExists(releasingScope, input.identity)) {
				throw cleanupFailed(
					input.identity,
					releasingScope,
					"The token-bound stale recovery releasing path already exists; the recorded scope was left unchanged.",
				);
			}
			const currentState = await readOwnedRunScopeState(
				scope,
				join(scope, ".ghostbox-run-scope.json"),
				recordedState.ownershipToken,
				input.identity,
			);
			if (!sameRunScopeState(currentState, recordedState.scopeState)) {
				throw ownershipUnknown(input.identity);
			}
			await rename(scope, releasingScope);
			const isolatedState = await readOwnedRunScopeState(
				releasingScope,
				join(releasingScope, ".ghostbox-run-scope.json"),
				recordedState.ownershipToken,
				input.identity,
			);
			if (!sameRunScopeState(isolatedState, recordedState.scopeState)) {
				throw ownershipUnknown(input.identity);
			}
			await input.cleanup(
				Object.freeze({
					scope: releasingScope,
					identity: Object.freeze({ ...input.identity }),
				}),
			);
		} catch (error) {
			if (error instanceof AgentBrowserRunScopeReservationError) throw error;
			throw cleanupFailed(
				input.identity,
				releasingScope,
				"Stale owned scope cleanup failed after exact identity isolation; the releasing path was preserved for a scoped retry.",
				error,
			);
		}
		if (!(await pathIsAbsent(releasingScope))) {
			throw cleanupFailed(
				input.identity,
				releasingScope,
				"Stale owned scope cleanup did not remove the exact isolated scope.",
			);
		}
		return { status: "recovered" };
	} finally {
		await mutationLock.release();
	}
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
 * Captures only the non-interactive agent-browser compatibility inputs. It
 * never launches a browser, target application, or run-scope reservation.
 */
export async function collectAgentBrowserPreflightInput(
	deps: AgentBrowserPreflightCommandDeps,
): Promise<AgentBrowserPreflightInput> {
	if (!(await deps.commandExists("agent-browser"))) {
		return { binaryFound: false };
	}
	const capture = async (args: string): Promise<string | undefined> => {
		try {
			return await deps.captureCommand("agent-browser", [args]);
		} catch {
			return undefined;
		}
	};
	const [versionOutput, helpOutput] = await Promise.all([
		capture("--version"),
		capture("--help"),
	]);
	return { binaryFound: true, versionOutput, helpOutput };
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
	const runMatch = /^run-([a-f0-9]{24})$/.exec(identity?.run);
	const sessionMatch = /^session-([a-f0-9]{24})$/.exec(identity?.session);
	const namespaceMatch = /^namespace-([a-f0-9]{24})$/.exec(identity?.namespace);
	if (
		!runMatch ||
		!sessionMatch ||
		!namespaceMatch ||
		!identity.taskId?.trim() ||
		runMatch[1] !== sessionMatch[1] ||
		runMatch[1] !== namespaceMatch[1]
	) {
		throw new AgentBrowserRunScopeReservationError(
			"agent-browser.run-scope.invalid-identity",
			"Run, session, namespace, and task ID must identify one owned run scope.",
		);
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
	identity: AgentBrowserRunScopeIdentity,
): Promise<AgentBrowserRunScopeState> {
	try {
		const scopeBefore = await readOwnedPrivateDirectoryState(scope, identity);
		const markerBefore = await lstat(marker, { bigint: true });
		if (
			!markerBefore.isFile() ||
			markerBefore.isSymbolicLink() ||
			markerBefore.uid !== effectiveUid() ||
			permissionBits(markerBefore.mode) !== PRIVATE_FILE_MODE
		) {
			throw new Error("reservation state is not an owned directory and marker");
		}
		const markerContents = JSON.parse(await readFile(marker, "utf8")) as {
			identity?: AgentBrowserRunScopeIdentity;
			ownershipToken?: string;
		};
		const markerAfter = await lstat(marker, { bigint: true });
		const scopeAfter = await readOwnedPrivateDirectoryState(scope, identity);
		if (
			markerContents.ownershipToken !== ownershipToken ||
			!sameRunScopeIdentity(markerContents.identity, identity) ||
			!sameRunScopeState(scopeBefore, scopeAfter) ||
			markerBefore.dev !== markerAfter.dev ||
			markerBefore.ino !== markerAfter.ino
		) {
			throw new Error("reservation state changed while reading its marker");
		}
		return scopeAfter;
	} catch {
		throw ownershipUnknown(identity);
	}
}

async function readRecoverableStaleRunScope(
	scope: string,
	identity: AgentBrowserRunScopeIdentity,
): Promise<{ scopeState: AgentBrowserRunScopeState; ownershipToken: string }> {
	try {
		const before = await readOwnedPrivateDirectoryState(scope, identity);
		const marker = join(scope, ".ghostbox-run-scope.json");
		const markerBefore = await lstat(marker, { bigint: true });
		if (
			!markerBefore.isFile() ||
			markerBefore.isSymbolicLink() ||
			markerBefore.uid !== effectiveUid() ||
			permissionBits(markerBefore.mode) !== PRIVATE_FILE_MODE
		) {
			throw new Error("stale recovery marker is not private and owned");
		}
		const contents = JSON.parse(await readFile(marker, "utf8")) as {
			identity?: AgentBrowserRunScopeIdentity;
			ownershipToken?: string;
		};
		const markerAfter = await lstat(marker, { bigint: true });
		const after = await readOwnedPrivateDirectoryState(scope, identity);
		if (
			!sameRunScopeIdentity(contents.identity, identity) ||
			!isOwnershipToken(contents.ownershipToken) ||
			!sameRunScopeState(before, after) ||
			markerBefore.dev !== markerAfter.dev ||
			markerBefore.ino !== markerAfter.ino
		) {
			throw new Error("stale recovery marker changed while being read");
		}
		return { scopeState: after, ownershipToken: contents.ownershipToken };
	} catch {
		throw ownershipUnknown(identity);
	}
}

async function removeOwnedRunScope(input: {
	scope: string;
	markerName: string;
	identity: AgentBrowserRunScopeIdentity;
	ownershipToken: string;
	ownedScopeState: AgentBrowserRunScopeState;
	verifyMarker: boolean;
}): Promise<void> {
	await readPrivateScopeRootState(dirname(input.scope));
	const releasingScope = join(
		dirname(input.scope),
		`.${input.identity.run}.${input.ownershipToken}.releasing`,
	);
	if (await pathExists(releasingScope, input.identity)) {
		await removeIsolatedOwnedRunScope(input, releasingScope);
		return;
	}
	let moved = false;
	try {
		const currentScopeState = input.verifyMarker
			? await readOwnedRunScopeState(
					input.scope,
					join(input.scope, input.markerName),
					input.ownershipToken,
					input.identity,
				)
			: await readOwnedDirectoryState(input.scope, input.identity);
		if (!sameRunScopeState(currentScopeState, input.ownedScopeState)) {
			throw ownershipUnknown(input.identity);
		}
		await rename(input.scope, releasingScope);
		moved = true;
		await removeIsolatedOwnedRunScope(input, releasingScope);
	} catch (error) {
		if (error instanceof AgentBrowserRunScopeReservationError) throw error;
		throw cleanupFailed(
			input.identity,
			moved ? releasingScope : input.scope,
			moved
				? "Owned cleanup failed after isolation; the releasing path was preserved for a scoped retry."
				: "Owned cleanup failed before isolation; the reserved scope was preserved.",
			error,
		);
	}
}

async function removeIsolatedOwnedRunScope(
	input: {
		markerName: string;
		identity: AgentBrowserRunScopeIdentity;
		ownershipToken: string;
		ownedScopeState: AgentBrowserRunScopeState;
		verifyMarker: boolean;
	},
	releasingScope: string,
): Promise<void> {
	let movedScopeState: AgentBrowserRunScopeState;
	try {
		movedScopeState = input.verifyMarker
			? await readOwnedRunScopeState(
					releasingScope,
					join(releasingScope, input.markerName),
					input.ownershipToken,
					input.identity,
				)
			: await readOwnedDirectoryState(releasingScope, input.identity);
	} catch (error) {
		throw cleanupFailed(
			input.identity,
			releasingScope,
			"The existing releasing path does not match this reservation and was left unchanged.",
			error,
		);
	}
	if (!sameRunScopeState(movedScopeState, input.ownedScopeState)) {
		throw cleanupFailed(
			input.identity,
			releasingScope,
			"The existing releasing path has different filesystem identity and was left unchanged.",
		);
	}
	try {
		await rm(releasingScope, { recursive: true, force: false });
	} catch (error) {
		throw cleanupFailed(
			input.identity,
			releasingScope,
			"Owned cleanup failed after isolation; the releasing path was preserved for a scoped retry.",
			error,
		);
	}
}

async function ensurePrivateScopeRoot(scopeRoot: string): Promise<void> {
	try {
		await mkdir(scopeRoot, {
			recursive: true,
			mode: PRIVATE_DIRECTORY_MODE,
		});
	} catch (error) {
		throw unsafeRoot(
			scopeRoot,
			"The run-scope root could not be created as a private directory.",
			error,
		);
	}
	await readPrivateScopeRootState(scopeRoot);
}

/**
 * Serializes cooperative creation and recovery for one run identity. The gate
 * itself is created with mkdir, so only its creator may enter the mutation
 * boundary; a leftover or foreign gate is deliberately left untouched.
 */
async function acquireRunScopeMutationLock(
	scopeRoot: string,
	identity: AgentBrowserRunScopeIdentity,
): Promise<AgentBrowserRunScopeMutationLock> {
	const lockPath = join(scopeRoot, `.${identity.run}.mutation-lock`);
	assertScopedPath(scopeRoot, lockPath);
	let lockState: AgentBrowserRunScopeState | undefined;
	try {
		try {
			await mkdir(lockPath, { mode: PRIVATE_DIRECTORY_MODE });
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "EEXIST") {
				throw new AgentBrowserRunScopeReservationError(
					"agent-browser.run-scope.collision",
					`Run scope ${identity.run} is already in a scoped mutation boundary and was left unchanged.`,
				);
			}
			throw error;
		}
		lockState = await readOwnedDirectoryState(lockPath, identity);
		const privateLockState = await readOwnedPrivateDirectoryState(
			lockPath,
			identity,
		);
		if (!sameRunScopeState(privateLockState, lockState)) {
			throw ownershipUnknown(identity);
		}
	} catch (error) {
		if (lockState) {
			try {
				const currentLockState = await readOwnedDirectoryState(
					lockPath,
					identity,
				);
				if (!sameRunScopeState(currentLockState, lockState)) {
					throw ownershipUnknown(identity);
				}
				await rm(lockPath, { recursive: true, force: false });
			} catch (cleanupError) {
				throw cleanupFailed(
					identity,
					lockPath,
					"Run-scope mutation gate setup failed and its exact gate could not be removed safely.",
					cleanupError,
				);
			}
		}
		throw error;
	}
	if (!lockState) throw ownershipUnknown(identity);
	const ownedLockState = lockState;
	return {
		async release() {
			try {
				const currentLockState = await readOwnedPrivateDirectoryState(
					lockPath,
					identity,
				);
				if (!sameRunScopeState(currentLockState, ownedLockState)) {
					throw ownershipUnknown(identity);
				}
				await rm(lockPath, { recursive: true, force: false });
			} catch (error) {
				if (error instanceof AgentBrowserRunScopeReservationError) throw error;
				throw cleanupFailed(
					identity,
					lockPath,
					"Run-scope mutation gate could not be released safely and was preserved.",
					error,
				);
			}
		},
	};
}

async function readPrivateScopeRootState(
	scopeRoot: string,
): Promise<AgentBrowserRunScopeState> {
	try {
		const state = await lstat(scopeRoot, { bigint: true });
		if (
			!state.isDirectory() ||
			state.isSymbolicLink() ||
			state.uid !== effectiveUid() ||
			permissionBits(state.mode) !== PRIVATE_DIRECTORY_MODE
		) {
			throw new Error("root is not a private owned directory");
		}
		return { dev: state.dev, ino: state.ino };
	} catch (error) {
		if (
			error instanceof AgentBrowserRunScopeReservationError &&
			error.code === "agent-browser.run-scope.unsafe-root"
		) {
			throw error;
		}
		throw unsafeRoot(
			scopeRoot,
			"The run-scope root must be a real 0700 directory owned by the effective UID; Ghostbox will not repair an unsafe existing root.",
			error,
		);
	}
}

async function readOwnedPrivateDirectoryState(
	path: string,
	identity: AgentBrowserRunScopeIdentity,
): Promise<AgentBrowserRunScopeState> {
	const state = await readOwnedDirectoryState(path, identity);
	try {
		const current = await lstat(path, { bigint: true });
		if (
			permissionBits(current.mode) !== PRIVATE_DIRECTORY_MODE ||
			current.dev !== state.dev ||
			current.ino !== state.ino
		) {
			throw new Error("path is not an owned private directory");
		}
		return state;
	} catch {
		throw ownershipUnknown(identity);
	}
}

async function readOwnedDirectoryState(
	path: string,
	identity: AgentBrowserRunScopeIdentity,
): Promise<AgentBrowserRunScopeState> {
	try {
		const state = await lstat(path, { bigint: true });
		if (
			!state.isDirectory() ||
			state.isSymbolicLink() ||
			state.uid !== effectiveUid()
		) {
			throw new Error("path is not an owned directory");
		}
		return { dev: state.dev, ino: state.ino };
	} catch {
		throw ownershipUnknown(identity);
	}
}

async function pathExists(
	path: string,
	identity: AgentBrowserRunScopeIdentity,
): Promise<boolean> {
	try {
		await lstat(path);
		return true;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
		throw cleanupFailed(
			identity,
			path,
			"The releasing path could not be inspected safely.",
			error,
		);
	}
}

async function pathIsAbsent(path: string): Promise<boolean> {
	try {
		await lstat(path);
		return false;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return true;
		throw error;
	}
}

function effectiveUid(): bigint {
	if (typeof process.geteuid !== "function") {
		throw unsafeRoot(
			"<unsupported-platform>",
			"Run-scope reservations require a POSIX effective UID so private-root ownership can be verified.",
		);
	}
	return BigInt(process.geteuid());
}

function permissionBits(mode: bigint): number {
	return Number(mode & 0o777n);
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

function cleanupFailed(
	identity: AgentBrowserRunScopeIdentity,
	path: string,
	message: string,
	_cause?: unknown,
): AgentBrowserRunScopeReservationError {
	return new AgentBrowserRunScopeReservationError(
		"agent-browser.run-scope.cleanup-failed",
		`${message} Run ${identity.run}; path ${path}.`,
	);
}

function unsafeRoot(
	path: string,
	message: string,
	_cause?: unknown,
): AgentBrowserRunScopeReservationError {
	return new AgentBrowserRunScopeReservationError(
		"agent-browser.run-scope.unsafe-root",
		`${message} Root: ${path || "<empty>"}.`,
	);
}

function sameRunScopeIdentity(
	left: AgentBrowserRunScopeIdentity | undefined,
	right: AgentBrowserRunScopeIdentity,
): boolean {
	return (
		left?.run === right.run &&
		left.session === right.session &&
		left.namespace === right.namespace
	);
}

function isOwnershipToken(value: unknown): value is string {
	return (
		typeof value === "string" &&
		/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
			value,
		)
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
