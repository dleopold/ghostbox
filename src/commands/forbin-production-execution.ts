import type {
	ForbinProductionControllerInput,
	ForbinProductionControllerResult,
	ForbinProductionEffectContext,
} from "./forbin-production-controller.js";
import { ForbinProductionController } from "./forbin-production-controller.js";
import type {
	ForbinProductionEffect,
	ForbinProductionOwnerDecision,
	ForbinProductionRunModes,
	ForbinProductionRunRelationship,
} from "./forbin-production-run-protocol.js";
import { forbinProductionRunDigest } from "./forbin-production-run-protocol.js";
import {
	OpencodeProductionWorkerHost,
	createOpencodeProductionFetchTransport,
} from "./opencode-production-worker-host.js";

export const FORBIN_PRODUCTION_EXECUTION_VERSION = 1;

const DIGEST = /^[a-f0-9]{64}$/;
const IDENTITY = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

export interface ForbinProductionExecutionInput {
	version: typeof FORBIN_PRODUCTION_EXECUTION_VERSION;
	serverBaseUrl: string;
	authorization: {
		currentUserInstruction: string;
		approvedAt: string;
	};
	request: ForbinProductionExecutionRequest;
	ownerDecision: ForbinProductionOwnerDecision | null;
}

export type ForbinProductionExecutionRequest =
	| Omit<
			Extract<ForbinProductionControllerInput, { kind: "fresh" }>,
			"authorizationDigest" | "materialGenerationDigest"
	  >
	| Omit<
			Extract<ForbinProductionControllerInput, { kind: "named-resume" }>,
			"authorizationDigest" | "materialGenerationDigest"
	  >;

export type ForbinProductionExecutionResult =
	| {
			version: typeof FORBIN_PRODUCTION_EXECUTION_VERSION;
			valid: true;
			route: "production-v2";
			requestKind: ForbinProductionControllerInput["kind"];
			result: ForbinProductionControllerResult;
			issues: [];
	  }
	| {
			version: typeof FORBIN_PRODUCTION_EXECUTION_VERSION;
			valid: false;
			route: "production-v2";
			requestKind: null;
			result: null;
			issues: Array<{ code: string; message: string }>;
	  };

export interface ForbinProductionExecutionDependencies {
	runController?: (
		input: ForbinProductionControllerInput,
		execution: ForbinProductionExecutionInput,
		repositoryRoot: string,
	) => Promise<ForbinProductionControllerResult>;
}

export async function executeForbinProductionInput(
	repositoryRoot: string,
	rawInput: string,
	dependencies: ForbinProductionExecutionDependencies = {},
): Promise<ForbinProductionExecutionResult> {
	const input = parseExecutionInput(rawInput);
	if (!input)
		return refusal(
			"execution.input-malformed",
			"Input must be one exact version-1 production execution envelope.",
		);
	try {
		const controllerInput = bindControllerInput(input);
		const result = dependencies.runController
			? await dependencies.runController(controllerInput, input, repositoryRoot)
			: await runProductionController(input, controllerInput, repositoryRoot);
		return {
			version: FORBIN_PRODUCTION_EXECUTION_VERSION,
			valid: true,
			route: "production-v2",
			requestKind: input.request.kind,
			result,
			issues: [],
		};
	} catch (error) {
		return refusal(
			"execution.unavailable",
			error instanceof Error
				? error.message
				: "Production execution was unavailable.",
		);
	}
}

export function isForbinProductionExecutionSuccess(
	result: ForbinProductionExecutionResult,
): boolean {
	return (
		result.valid &&
		["done", "owner-paused", "recovery-paused"].includes(result.result.status)
	);
}

async function runProductionController(
	input: ForbinProductionExecutionInput,
	controllerInput: ForbinProductionControllerInput,
	repositoryRoot: string,
): Promise<ForbinProductionControllerResult> {
	const transport = createOpencodeProductionFetchTransport(input.serverBaseUrl);
	let ownerDecision = input.ownerDecision;
	const controller = new ForbinProductionController({
		repositoryRoot,
		createHost: (role) =>
			new OpencodeProductionWorkerHost({
				transport,
				directory: repositoryRoot,
				role,
			}),
		buildCanonicalHandoff: buildProductionTaskHandoff,
		nextOwnerDecision: async () => {
			const decision = ownerDecision;
			ownerDecision = null;
			return decision;
		},
	});
	return controller.run(controllerInput);
}

function bindControllerInput(
	input: ForbinProductionExecutionInput,
): ForbinProductionControllerInput {
	const authorizationDigest = forbinProductionRunDigest(input.authorization);
	const materialGenerationDigest = forbinProductionRunDigest({
		version: FORBIN_PRODUCTION_EXECUTION_VERSION,
		authorizationDigest,
		request: input.request,
	});
	return {
		...input.request,
		authorizationDigest,
		materialGenerationDigest,
	} as ForbinProductionControllerInput;
}

function buildProductionTaskHandoff(
	effect: ForbinProductionEffect,
	context: ForbinProductionEffectContext,
): unknown {
	const task = context.backlog?.tasks.find(
		(candidate) => candidate.taskId === effect.taskId,
	);
	if (!task || !context.backlog || !context.graph || !context.worktree) {
		throw new Error("Canonical task handoff evidence is incomplete.");
	}
	const dependencies = task.dependencyTaskIds.map((taskId) => {
		const dependency = context.backlog?.tasks.find(
			(candidate) => candidate.taskId === taskId,
		);
		if (!dependency)
			throw new Error(`Dependency evidence is missing for ${taskId}.`);
		return dependency;
	});
	return {
		version: 1,
		role: effect.purpose,
		identity: {
			runId: effect.runId,
			generation: effect.generation,
			effectId: effect.effectId,
			taskId: effect.taskId,
		},
		task,
		dependencies,
		queue: {
			requestedTaskIds: context.state.requestedTaskIds,
			modes: context.state.modes,
			readyTaskIds: context.graph.readyTaskIds,
		},
		repository: {
			root: context.repositoryRoot,
			headCommit: context.worktree.headCommit,
			branch: context.worktree.branch,
			changedPaths: context.worktree.changedPaths,
			evidenceDigest: context.worktree.evidenceDigest,
		},
		authority: {
			authorizationDigest: context.state.authorization.digest,
			materialGenerationDigest:
				context.state.externalDigests.materialGeneration,
			backlogEvidenceDigest: context.backlog.evidenceDigest,
		},
		directCommands: [
			"backlog instructions overview",
			"backlog instructions task-execution",
			"backlog task view",
			"backlog task edit",
		],
		constraints: {
			singleTask: true,
			controllerOwnsQueue: true,
			promptFallback: false,
			directUiCheck: "task-or-current-user-explicit-only",
		},
	};
}

function parseExecutionInput(
	rawInput: string,
): ForbinProductionExecutionInput | null {
	let value: unknown;
	try {
		value = JSON.parse(rawInput);
	} catch {
		return null;
	}
	if (
		!record(value) ||
		!exactKeys(value, [
			"version",
			"serverBaseUrl",
			"authorization",
			"request",
			"ownerDecision",
		]) ||
		value.version !== FORBIN_PRODUCTION_EXECUTION_VERSION ||
		!credentialFreeHttpUrl(value.serverBaseUrl) ||
		!authorization(value.authorization) ||
		!controllerInput(value.request) ||
		!supersessionAuthorized(value.authorization, value.request) ||
		!(value.ownerDecision === null || ownerDecision(value.ownerDecision))
	) {
		return null;
	}
	return value as unknown as ForbinProductionExecutionInput;
}

function controllerInput(
	value: unknown,
): value is ForbinProductionExecutionRequest {
	if (!record(value)) return false;
	const common = identity(value.runId) && identity(value.parentSessionId);
	if (!common) return false;
	if (value.kind === "named-resume") {
		return exactKeys(value, ["kind", "runId", "parentSessionId"]);
	}
	return (
		value.kind === "fresh" &&
		exactKeys(value, [
			"kind",
			"runId",
			"requestedTaskIds",
			"modes",
			"parentSessionId",
			...(value.runRelationships === undefined ? [] : ["runRelationships"]),
		]) &&
		Array.isArray(value.requestedTaskIds) &&
		value.requestedTaskIds.length > 0 &&
		new Set(value.requestedTaskIds).size === value.requestedTaskIds.length &&
		value.requestedTaskIds.every(identity) &&
		modes(value.modes) &&
		(value.runRelationships === undefined ||
			supersedesRelationships(value.runRelationships, value.runId as string))
	);
}

function supersedesRelationships(
	value: unknown,
	sourceRunId: string,
): value is ForbinProductionRunRelationship[] {
	if (!Array.isArray(value) || value.length !== 1) return false;
	const runIds = new Set<string>();
	for (const relationship of value) {
		if (
			!record(relationship) ||
			!exactKeys(relationship, ["runId", "journalDigest", "relation"]) ||
			!identity(relationship.runId) ||
			relationship.runId === sourceRunId ||
			runIds.has(relationship.runId) ||
			!digest(relationship.journalDigest) ||
			relationship.relation !== "supersedes"
		) {
			return false;
		}
		runIds.add(relationship.runId);
	}
	return true;
}

function supersessionAuthorized(
	authorizationValue: unknown,
	requestValue: unknown,
): boolean {
	if (!record(requestValue) || requestValue.kind !== "fresh") return true;
	if (requestValue.runRelationships === undefined) return true;
	if (
		!record(authorizationValue) ||
		typeof authorizationValue.currentUserInstruction !== "string" ||
		!Array.isArray(requestValue.runRelationships) ||
		requestValue.runRelationships.length !== 1
	) {
		return false;
	}
	const relationship = requestValue.runRelationships[0];
	return (
		record(relationship) &&
		typeof relationship.runId === "string" &&
		typeof relationship.journalDigest === "string" &&
		new RegExp(
			`(?:^|\\s)${escapeRegExp(`supersede ${relationship.runId} at journal digest ${relationship.journalDigest}`)}(?=$|\\s|[.,;:!?])`,
		).test(authorizationValue.currentUserInstruction)
	);
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function authorization(
	value: unknown,
): value is ForbinProductionExecutionInput["authorization"] {
	return (
		record(value) &&
		exactKeys(value, ["currentUserInstruction", "approvedAt"]) &&
		typeof value.currentUserInstruction === "string" &&
		value.currentUserInstruction.trim().length > 0 &&
		typeof value.approvedAt === "string" &&
		!Number.isNaN(Date.parse(value.approvedAt))
	);
}

function modes(value: unknown): value is ForbinProductionRunModes {
	return (
		record(value) &&
		exactKeys(value, ["reviewMode", "splitMode", "repairMode"]) &&
		["auto", "ask", "off"].includes(String(value.reviewMode)) &&
		["bounded", "ask", "off"].includes(String(value.splitMode)) &&
		["bounded", "ask", "off"].includes(String(value.repairMode))
	);
}

function ownerDecision(value: unknown): value is ForbinProductionOwnerDecision {
	if (!record(value)) return false;
	const split = value.subject === "split-approval";
	return (
		exactKeys(value, [
			"version",
			"decisionId",
			"subject",
			"decision",
			"authorizationDigest",
			"materialGenerationDigest",
			"targetEffectId",
			"splitAuthorizationKind",
		]) &&
		value.version === 2 &&
		identity(value.decisionId) &&
		[
			"pause-run",
			"abort-worker",
			"split-approval",
			"review-approval",
			"remediation-approval",
		].includes(String(value.subject)) &&
		["approve", "decline", "defer", "pause"].includes(String(value.decision)) &&
		digest(value.authorizationDigest) &&
		digest(value.materialGenerationDigest) &&
		(value.targetEffectId === null || identity(value.targetEffectId)) &&
		(split
			? ["approved-and-run", "approved-create-and-stop", null].includes(
					value.splitAuthorizationKind as never,
				)
			: value.splitAuthorizationKind === null)
	);
}

function credentialFreeHttpUrl(value: unknown): value is string {
	if (typeof value !== "string") return false;
	try {
		const url = new URL(value);
		return (
			(url.protocol === "http:" || url.protocol === "https:") &&
			url.username === "" &&
			url.password === "" &&
			url.search === "" &&
			url.hash === ""
		);
	} catch {
		return false;
	}
}

function refusal(
	code: string,
	message: string,
): ForbinProductionExecutionResult {
	return {
		version: FORBIN_PRODUCTION_EXECUTION_VERSION,
		valid: false,
		route: "production-v2",
		requestKind: null,
		result: null,
		issues: [{ code, message }],
	};
}

function record(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, keys: string[]): boolean {
	const actual = Object.keys(value).sort();
	return (
		actual.length === keys.length &&
		actual.every((key, index) => key === [...keys].sort()[index])
	);
}

function digest(value: unknown): value is string {
	return typeof value === "string" && DIGEST.test(value);
}

function identity(value: unknown): value is string {
	return typeof value === "string" && IDENTITY.test(value);
}
