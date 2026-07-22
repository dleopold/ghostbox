import {
	type OwnedApplicationProcess,
	hasOwnedApplicationExited,
	stopOwnedApplication,
} from "./agent-browser-application.js";
import type { AgentBrowserRunScopeReservation } from "./agent-browser-preflight.js";

const SCOPED_ARGUMENT_NAMES = new Set([
	"--session",
	"--namespace",
	"--socket",
	"--profile",
	"--artifact-dir",
]);
const SUBCOMMAND_TOKEN = /^[a-z][a-z0-9-]*$/;

/** A browser subcommand plus arguments that are not run-scope identities. */
export interface AgentBrowserOperation {
	command: string;
	args?: readonly string[];
	approval: AgentBrowserOperationApproval;
}

/** Receives the complete, reservation-derived argument vector for one operation. */
export interface ScopedAgentBrowserOperationAdapter<Result> {
	run(args: readonly string[]): Promise<Result>;
}

export interface OwnedApplicationScope {
	run: string;
	session: string;
	namespace: string;
	socketPath: string;
	profileDirectory: string;
	artifactDirectory: string;
}

export interface ExplicitCurrentAgentBrowserApproval {
	/** Persisted defaults and prior runs are intentionally not representable. */
	source: "explicit-current-user";
	taskId: string;
	runId: string;
	interactionBoundaries: readonly string[];
	safetySensitiveWorkarounds: readonly string[];
}

export interface AgentBrowserApprovalRequest {
	taskId: string;
	runId: string;
	interactionBoundary: string;
	safetySensitiveWorkaround?: string;
	approval?: ExplicitCurrentAgentBrowserApproval;
}

/** The current approval details required before an adapter can be dispatched. */
export interface AgentBrowserOperationApproval {
	interactionBoundary: string;
	safetySensitiveWorkaround?: string;
	approval?: ExplicitCurrentAgentBrowserApproval;
}

export type AgentBrowserApprovalDecision =
	| { classification: "approved" }
	| { classification: "blocked-generic"; reason: string }
	| { classification: "unsafe-safety-sensitive"; reason: string };

export interface OwnedApplicationResource {
	ownership: "owned";
	process: OwnedApplicationProcess;
	/** Immutable, reservation-derived scope recorded with the owned process. */
	scope: Readonly<OwnedApplicationScope>;
}

export interface ReusableApplicationResource {
	ownership: "reusable";
	baseUrl: string;
}

export type ApplicationResource =
	| OwnedApplicationResource
	| ReusableApplicationResource;

export interface OwnedBrowserResource {
	ownership: "owned-browser";
}

/** The exact scoped adapter used to close one owned browser session. */
export interface OwnedBrowserOperationAdapter
	extends ScopedAgentBrowserOperationAdapter<OwnedBrowserCloseResult> {}

export interface OwnedBrowserCloseResult {
	sessionClosed: boolean;
	/** The exact reservation-bound daemon was terminated by this close operation. */
	daemonClosed: boolean;
}

export interface OwnedPortResource {
	port: number;
}

export interface OwnedApplicationCleanupAdapter {
	terminate(process: OwnedApplicationProcess): Promise<void>;
	hasExited(process: OwnedApplicationProcess): Promise<boolean> | boolean;
	isPortClosed(port: number): Promise<boolean> | boolean;
}

export type OwnedResourceTerminalOutcome =
	| "success"
	| "browser-failure"
	| "application-failure"
	| "readiness-timeout"
	| "command-timeout"
	| "interruption"
	| "cancellation";

export interface OwnedResourceCleanupInput {
	reservation: AgentBrowserRunScopeReservation;
	browser?: OwnedBrowserResource;
	/** Required before the owned browser adapter may be dispatched for cleanup. */
	browserOperationApproval?: AgentBrowserOperationApproval;
	application?: ApplicationResource;
	ports?: readonly OwnedPortResource[];
	applicationCleanup?: OwnedApplicationCleanupAdapter;
}

export interface OwnedResourceCleanupFailure {
	resource: "browser" | "application" | "port" | "ownership-state";
	operation: string;
	message: string;
}

export interface OwnedResourceCleanupReport {
	browserClosed: boolean | null;
	browserSessionClosed: boolean | null;
	browserDaemonClosed: boolean | null;
	applicationExited: boolean | null;
	closedPorts: readonly number[];
	ownershipStateRemoved: boolean;
	failures: readonly OwnedResourceCleanupFailure[];
}

export interface OwnedResourceLifecycleInput<Result> {
	terminalOutcome: OwnedResourceTerminalOutcome;
	cleanup: OwnedResourceCleanupInput;
	run(): Promise<Result>;
}

const ownedApplicationProvenance = new WeakMap<
	OwnedApplicationResource,
	AgentBrowserRunScopeReservation
>();
const ownedApplicationProcessProvenance = new WeakMap<
	OwnedApplicationProcess,
	AgentBrowserRunScopeReservation
>();
const ownedBrowserProvenance = new WeakMap<
	OwnedBrowserResource,
	AgentBrowserRunScopeReservation
>();
const ownedBrowserAdapters = new WeakMap<
	OwnedBrowserResource,
	OwnedBrowserOperationAdapter
>();
const ownedPortProvenance = new WeakMap<
	OwnedPortResource,
	AgentBrowserRunScopeReservation
>();

/**
 * Runs one operation with all scope identities derived from the exact
 * reservation. Callers can supply only the command and non-scoped arguments;
 * supplying any session, namespace, socket, profile, or artifact argument is
 * rejected rather than allowed to bypass the reservation.
 */
export async function runScopedAgentBrowserOperation<Result>(
	reservation: AgentBrowserRunScopeReservation,
	operation: AgentBrowserOperation,
	adapter: ScopedAgentBrowserOperationAdapter<Result>,
): Promise<Result> {
	assertSubcommandToken(operation.command);
	const unscopedArgs = operation.args ?? [];
	assertNoScopedArguments(unscopedArgs);
	const approval = evaluateAgentBrowserApproval({
		taskId: reservation.identity.taskId,
		runId: reservation.identity.run,
		...operation.approval,
	});
	if (approval.classification !== "approved") {
		throw new Error(`Agent-browser operation blocked: ${approval.reason}`);
	}
	return adapter.run(
		Object.freeze([
			operation.command,
			"--session",
			reservation.identity.session,
			"--namespace",
			reservation.identity.namespace,
			"--socket",
			reservation.paths.socket,
			"--profile",
			reservation.paths.profile,
			"--artifact-dir",
			reservation.paths.artifacts,
			...unscopedArgs,
		]),
	);
}

/**
 * Allows browser interaction only from an explicit approval supplied for this
 * task and run. There is no default or prior-run fallback in this contract.
 */
export function evaluateAgentBrowserApproval(
	request: AgentBrowserApprovalRequest,
): AgentBrowserApprovalDecision {
	if (!request.interactionBoundary.trim()) {
		throw new Error("Agent-browser interaction boundary must be non-empty.");
	}
	if (!request.taskId.trim() || !request.runId.trim()) {
		throw new Error(
			"Agent-browser approval task and run IDs must be non-empty.",
		);
	}
	const approval = request.approval;
	if (
		!approval ||
		approval.source !== "explicit-current-user" ||
		approval.taskId !== request.taskId ||
		approval.runId !== request.runId
	) {
		return {
			classification: request.safetySensitiveWorkaround
				? "unsafe-safety-sensitive"
				: "blocked-generic",
			reason: "This task and run have no explicit current user approval.",
		};
	}
	if (!approval.interactionBoundaries.includes(request.interactionBoundary)) {
		return {
			classification: "blocked-generic",
			reason:
				"The requested interaction is outside the explicit current approval boundary.",
		};
	}
	if (
		request.safetySensitiveWorkaround &&
		!approval.safetySensitiveWorkarounds.includes(
			request.safetySensitiveWorkaround,
		)
	) {
		return {
			classification: "unsafe-safety-sensitive",
			reason:
				"The requested safety-sensitive workaround lacks explicit current user approval.",
		};
	}
	return { classification: "approved" };
}

/** Records that this run started and therefore owns the application process. */
export function ownedApplicationResource(
	reservation: AgentBrowserRunScopeReservation,
	process: OwnedApplicationProcess,
): OwnedApplicationResource {
	const previousReservation = ownedApplicationProcessProvenance.get(process);
	if (previousReservation && previousReservation !== reservation) {
		throw new Error(
			"Owned application process is already bound to a different reservation.",
		);
	}
	ownedApplicationProcessProvenance.set(process, reservation);
	const resource: OwnedApplicationResource = Object.freeze({
		ownership: "owned",
		process,
		scope: Object.freeze(scopeForReservation(reservation)),
	});
	ownedApplicationProvenance.set(resource, reservation);
	return resource;
}

/**
 * Returns true only for a record this module created for this exact
 * reservation. Cleanup callers must use this guard before terminating an
 * owned process, so a structurally similar or cross-run record is ineligible.
 */
export function canCleanOwnedApplicationResource(
	resource: ApplicationResource,
	reservation: AgentBrowserRunScopeReservation,
): resource is OwnedApplicationResource {
	return (
		resource.ownership === "owned" &&
		ownedApplicationProvenance.get(resource) === reservation
	);
}

/**
 * Records a declared reusable application without attaching a process or any
 * lifecycle capability. Reusable applications are never stopped by this run.
 */
export function reusableApplicationResource(
	baseUrl: string,
): ReusableApplicationResource {
	if (!baseUrl.trim()) {
		throw new Error("Reusable application base URL must be non-empty.");
	}
	return { ownership: "reusable", baseUrl };
}

/** Records a browser session created by this reservation for scoped cleanup. */
export function ownedBrowserResource(
	reservation: AgentBrowserRunScopeReservation,
	adapter: OwnedBrowserOperationAdapter,
): OwnedBrowserResource {
	const owned = Object.freeze({
		ownership: "owned-browser" as const,
	});
	ownedBrowserProvenance.set(owned, reservation);
	ownedBrowserAdapters.set(owned, adapter);
	return owned;
}

/** Records a port belonging to this exact reservation for scoped verification. */
export function ownedPortResource(
	reservation: AgentBrowserRunScopeReservation,
	port: number,
): OwnedPortResource {
	if (!Number.isInteger(port) || port < 1 || port > 65535) {
		throw new Error(
			"Owned resource port must be an integer between 1 and 65535.",
		);
	}
	const owned = Object.freeze({ port });
	ownedPortProvenance.set(owned, reservation);
	return owned;
}

/**
 * Cleans only resources carrying exact reservation provenance. Every cleanup
 * step is attempted even after an earlier failure, then each owned resource is
 * verified closed before the reservation marker and temporary state are
 * released. No ambient browser, port, or process discovery is performed.
 */
export async function cleanupOwnedResources(
	input: OwnedResourceCleanupInput,
): Promise<OwnedResourceCleanupReport> {
	const failures: OwnedResourceCleanupFailure[] = [];
	let browserClosed: boolean | null = input.browser ? false : null;
	let browserSessionClosed: boolean | null = input.browser ? false : null;
	let browserDaemonClosed: boolean | null = input.browser ? false : null;
	let applicationExited: boolean | null = null;
	const closedPorts: number[] = [];

	if (input.browser) {
		if (!canCleanOwnedBrowserResource(input.browser, input.reservation)) {
			failures.push(
				failure(
					"browser",
					"provenance",
					"Browser is not owned by this reservation.",
				),
			);
		} else {
			const adapter = ownedBrowserAdapters.get(input.browser);
			if (!adapter) {
				failures.push(
					failure(
						"browser",
						"provenance",
						"Browser has no owned operation adapter.",
					),
				);
			} else {
				let closeResult: OwnedBrowserCloseResult | undefined;
				await attempt(failures, "browser", "close-session", async () => {
					closeResult = await runScopedAgentBrowserOperation(
						input.reservation,
						{
							command: "close",
							approval: input.browserOperationApproval ?? {
								interactionBoundary: "",
							},
						},
						adapter,
					);
				});
				browserSessionClosed = await verify(
					failures,
					"browser",
					"verify-session-closed",
					() => closeResult?.sessionClosed,
				);
				browserDaemonClosed = await verify(
					failures,
					"browser",
					"verify-daemon-closed",
					() => closeResult?.daemonClosed,
				);
				browserClosed = browserSessionClosed && browserDaemonClosed;
			}
		}
	}

	const application = input.application;
	const applicationCleanup = input.applicationCleanup ?? {
		terminate: stopOwnedApplication,
		hasExited: hasOwnedApplicationExited,
		async isPortClosed() {
			return false;
		},
	};
	if (application?.ownership === "owned") {
		if (!canCleanOwnedApplicationResource(application, input.reservation)) {
			failures.push(
				failure(
					"application",
					"provenance",
					"Application is not owned by this reservation.",
				),
			);
		} else {
			await attempt(failures, "application", "terminate", () =>
				applicationCleanup.terminate(application.process),
			);
			applicationExited = await verify(
				failures,
				"application",
				"verify-exited",
				() => applicationCleanup.hasExited(application.process),
			);
		}
	}

	for (const port of input.ports ?? []) {
		if (!canCleanOwnedPortResource(port, input.reservation)) {
			failures.push(
				failure(
					"port",
					"provenance",
					`Port ${port.port} is not owned by this reservation.`,
				),
			);
			continue;
		}
		if (!input.applicationCleanup) {
			failures.push(
				failure(
					"port",
					"cleanup-adapter",
					`Port ${port.port} cannot be verified without a scoped adapter.`,
				),
			);
			continue;
		}
		const closed = await verify(failures, "port", "verify-closed", () =>
			applicationCleanup.isPortClosed(port.port),
		);
		if (closed) closedPorts.push(port.port);
	}

	await attempt(failures, "ownership-state", "release", () =>
		input.reservation.release(),
	);
	const ownershipStateRemoved = await verify(
		failures,
		"ownership-state",
		"verify-released",
		() => input.reservation.verifyReleased(),
	);
	return Object.freeze({
		browserClosed,
		browserSessionClosed,
		browserDaemonClosed,
		applicationExited,
		closedPorts: Object.freeze(closedPorts),
		ownershipStateRemoved,
		failures: Object.freeze(failures),
	});
}

/** Runs one terminal lifecycle stage and always attempts its scoped cleanup. */
export async function runOwnedResourceLifecycle<Result>(
	input: OwnedResourceLifecycleInput<Result>,
): Promise<Result> {
	let cleanupPromise: Promise<OwnedResourceCleanupReport> | undefined;
	const cleanup = () => {
		if (!cleanupPromise) cleanupPromise = cleanupOwnedResources(input.cleanup);
		return cleanupPromise;
	};
	const signalHandlers = new Map<NodeJS.Signals, () => void>();
	let signalCleanup: Promise<void> | undefined;
	for (const signal of ["SIGINT", "SIGTERM"] as const) {
		const handler = () => {
			signalCleanup ??= cleanup()
				.then(
					() => undefined,
					() => undefined,
				)
				.finally(() => {
					removeSignalHandlers(signalHandlers);
					setImmediate(() => process.kill(process.pid, signal));
				});
		};
		signalHandlers.set(signal, handler);
		process.on(signal, handler);
	}

	let outcome: { value: Result } | { error: unknown };
	try {
		outcome = { value: await input.run() };
	} catch (error) {
		outcome = { error };
	} finally {
		// Keep handlers installed through cleanup so a second host signal cannot
		// bypass the already-running bounded cleanup.
	}
	const report = await cleanup();
	if (!signalCleanup) removeSignalHandlers(signalHandlers);
	if (report.failures.length > 0) {
		const cleanupError = new OwnedResourceCleanupError(
			input.terminalOutcome,
			report,
		);
		if ("error" in outcome) {
			throw new AggregateError(
				[outcome.error, cleanupError],
				`Owned resource cleanup also failed after ${input.terminalOutcome}.`,
			);
		}
		throw cleanupError;
	}
	if ("error" in outcome) throw outcome.error;
	return outcome.value;
}

export class OwnedResourceCleanupError extends Error {
	constructor(
		readonly terminalOutcome: OwnedResourceTerminalOutcome,
		readonly report: OwnedResourceCleanupReport,
	) {
		super(`Scoped cleanup failed after ${terminalOutcome}.`);
		this.name = "OwnedResourceCleanupError";
	}
}

function scopeForReservation(
	reservation: AgentBrowserRunScopeReservation,
): OwnedApplicationScope {
	return {
		run: reservation.identity.run,
		session: reservation.identity.session,
		namespace: reservation.identity.namespace,
		socketPath: reservation.paths.socket,
		profileDirectory: reservation.paths.profile,
		artifactDirectory: reservation.paths.artifacts,
	};
}

function assertNoScopedArguments(args: readonly string[]): void {
	for (const argument of args) {
		const argumentName = argument.split("=", 1)[0];
		if (SCOPED_ARGUMENT_NAMES.has(argumentName)) {
			throw new Error(
				`Agent-browser operation arguments must not supply reserved scope option ${argumentName}.`,
			);
		}
	}
}

function assertSubcommandToken(command: string): void {
	if (!SUBCOMMAND_TOKEN.test(command)) {
		throw new Error(
			"Agent-browser operation command must be a lowercase subcommand token.",
		);
	}
}

function canCleanOwnedBrowserResource(
	resource: OwnedBrowserResource,
	reservation: AgentBrowserRunScopeReservation,
): boolean {
	return ownedBrowserProvenance.get(resource) === reservation;
}

function canCleanOwnedPortResource(
	resource: OwnedPortResource,
	reservation: AgentBrowserRunScopeReservation,
): boolean {
	return ownedPortProvenance.get(resource) === reservation;
}

async function attempt(
	failures: OwnedResourceCleanupFailure[],
	resource: OwnedResourceCleanupFailure["resource"],
	operation: string,
	run: () => Promise<void> | undefined,
): Promise<void> {
	try {
		await run();
	} catch (error) {
		failures.push(failure(resource, operation, errorMessage(error)));
	}
}

async function verify(
	failures: OwnedResourceCleanupFailure[],
	resource: OwnedResourceCleanupFailure["resource"],
	operation: string,
	run: () => Promise<boolean | undefined> | boolean | undefined,
): Promise<boolean> {
	try {
		if (await run()) return true;
		failures.push(
			failure(resource, operation, "Scoped resource remained open."),
		);
	} catch (error) {
		failures.push(failure(resource, operation, errorMessage(error)));
	}
	return false;
}

function removeSignalHandlers(
	handlers: ReadonlyMap<NodeJS.Signals, () => void>,
): void {
	for (const [signal, handler] of handlers) {
		process.removeListener(signal, handler);
	}
}

function failure(
	resource: OwnedResourceCleanupFailure["resource"],
	operation: string,
	message: string,
): OwnedResourceCleanupFailure {
	return { resource, operation, message };
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
