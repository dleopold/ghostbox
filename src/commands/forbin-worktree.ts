import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, lstat, readlink, realpath } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";

export const FORBIN_WORKTREE_VERSION = 1;

const MAX_GIT_OUTPUT_BYTES = 8 * 1024 * 1024;
const MAX_TOKEN_BYTES = 512 * 1024;
const MAX_PATHS = 2_000;
const MAX_PATH_BYTES = 4_096;
const DEFAULT_METADATA_PREFIXES = [".backlog/"];
const BUILT_IN_SENSITIVE_PATHS = [".opencode/", "AGENTS.md"];
const GIT_OPERATION_MARKERS = [
	"MERGE_HEAD",
	"CHERRY_PICK_HEAD",
	"REVERT_HEAD",
	"BISECT_LOG",
	"rebase-apply",
	"rebase-merge",
	"sequencer",
] as const;

export type WorktreeAction =
	| "accept"
	| "semantic-reread-required"
	| "preserve-external-drift"
	| "block-sensitive-drift"
	| "worktree-attribution-review";

export interface WorktreeReason {
	code: string;
	path?: string;
	message: string;
}

export interface WorktreeEffect {
	path: string;
	before: string | null;
	after: string | null;
}

export interface WorktreeChanges {
	taskEffects: WorktreeEffect[];
	metadataEffects: WorktreeEffect[];
	preservedExternalEffects: WorktreeEffect[];
	sensitiveEffects: WorktreeEffect[];
	unexplainedEffects: WorktreeEffect[];
}

export interface WorktreeEvaluationResult {
	version: typeof FORBIN_WORKTREE_VERSION;
	valid: boolean;
	action: WorktreeAction | null;
	observedDigest: string | null;
	nextAcceptedStateToken: string | null;
	candidateStateToken: string | null;
	reasons: WorktreeReason[];
	changes: WorktreeChanges;
	limitations: string[];
}

interface WorktreeEvaluationInput {
	version: typeof FORBIN_WORKTREE_VERSION;
	acceptedStateToken?: string;
	taskEffectPaths: string[];
	metadataPrefixes: string[];
	sensitivePaths: string[];
}

interface GitPathState {
	path: string;
	originalPath?: string;
	indexStatus: string;
	worktreeStatus: string;
	submodule: string;
	headMode: string | null;
	indexMode: string | null;
	worktreeMode: string | null;
	headOid: string | null;
	indexOid: string | null;
	worktreeFingerprint: string | null;
}

export interface GitWorktreeSnapshot {
	repositoryId: string;
	objectFormat: string;
	headOid: string | null;
	ref: string | null;
	operations: string[];
	entries: GitPathState[];
}

export interface WorktreeEvaluationDependencies {
	collectSnapshot(cwd: string): Promise<GitWorktreeSnapshot>;
}

type Provenance = "task-owned" | "preserved-external";

interface AcceptedStateTokenPayload {
	version: typeof FORBIN_WORKTREE_VERSION;
	snapshot: GitWorktreeSnapshot;
	provenance: Array<{ path: string; kind: Provenance }>;
}

interface GitResult {
	code: number;
	stdout: Buffer;
	stderr: Buffer;
}

class WorktreePolicyError extends Error {
	constructor(
		readonly code: string,
		message: string,
	) {
		super(message);
	}
}

const LIMITATIONS = [
	"Classification proves observed Git state and policy matches, not which human, worker, or process caused a change.",
	"Path and fingerprint classification cannot prove semantic task relevance or that the sensitive-path set is complete.",
	"Double capture detects changes during evaluation but cannot lock the repository or eliminate a race after the command returns.",
	"No result authorizes commit, reset, stash, cleanup, history rewriting, or destructive repair.",
];

export async function evaluateForbinWorktreeInput(
	input: string,
	cwd = process.cwd(),
	dependencies: WorktreeEvaluationDependencies = {
		collectSnapshot: collectGitWorktreeSnapshot,
	},
): Promise<WorktreeEvaluationResult> {
	return evaluateWorktreeInput(input, cwd, dependencies, false);
}

export async function initializeForbinWorktreeInput(
	input: string,
	cwd = process.cwd(),
	dependencies: WorktreeEvaluationDependencies = {
		collectSnapshot: collectGitWorktreeSnapshot,
	},
): Promise<WorktreeEvaluationResult> {
	return evaluateWorktreeInput(input, cwd, dependencies, true);
}

async function evaluateWorktreeInput(
	input: string,
	cwd: string,
	dependencies: WorktreeEvaluationDependencies,
	initialize: boolean,
): Promise<WorktreeEvaluationResult> {
	let parsed: unknown;
	try {
		parsed = JSON.parse(input);
	} catch {
		return invalidResult([
			reason("input.malformed-json", "Input must be one JSON envelope."),
		]);
	}
	const validation = validateInput(parsed);
	if (Array.isArray(validation)) return invalidResult(validation);
	if (initialize && validation.acceptedStateToken !== undefined)
		return invalidResult([
			reason(
				"token.unexpected",
				"initialize-worktree does not accept an acceptedStateToken.",
			),
		]);
	if (
		!initialize &&
		!validation.acceptedStateToken &&
		(!isRecord(parsed) || parsed.phase !== "startup")
	)
		return invalidResult([
			reason(
				"token.required",
				"evaluate-worktree requires acceptedStateToken.",
			),
		]);

	try {
		const first = await dependencies.collectSnapshot(cwd);
		const second = await dependencies.collectSnapshot(cwd);
		const firstDigest = snapshotDigest(first);
		const secondDigest = snapshotDigest(second);
		if (firstDigest !== secondDigest) {
			return actionResult(
				"worktree-attribution-review",
				secondDigest,
				[
					reason(
						"snapshot.unstable",
						"Repository state changed during the bounded double capture.",
					),
				],
				emptyChanges(),
			);
		}
		return await evaluateSnapshot(validation, second, cwd);
	} catch (error) {
		return invalidResult([
			reason(
				error instanceof WorktreePolicyError ? error.code : "collection.failed",
				error instanceof Error ? error.message : "Git state collection failed.",
			),
		]);
	}
}

export async function collectGitWorktreeSnapshot(
	cwd: string,
): Promise<GitWorktreeSnapshot> {
	const rootResult = await runGit(cwd, ["rev-parse", "--show-toplevel"]);
	const root = rootResult.stdout.toString("utf8").trim();
	if (!root) throw new Error("Git did not return a repository root.");
	const absoluteRoot = await realpath(root);
	const gitDirResult = await runGit(absoluteRoot, [
		"rev-parse",
		"--absolute-git-dir",
	]);
	const absoluteGitDir = await realpath(
		gitDirResult.stdout.toString("utf8").trim(),
	);
	const objectFormat = (
		await runGit(absoluteRoot, ["rev-parse", "--show-object-format=storage"])
	).stdout
		.toString("utf8")
		.trim();
	const repositoryId = sha256(
		canonicalJson({ root: absoluteRoot, gitDir: absoluteGitDir, objectFormat }),
	);

	const headResult = await runGit(
		absoluteRoot,
		["rev-parse", "--verify", "-q", "HEAD"],
		[0, 1, 128],
	);
	const headOid =
		headResult.code === 0 ? headResult.stdout.toString("utf8").trim() : null;
	const refResult = await runGit(
		absoluteRoot,
		["symbolic-ref", "-q", "HEAD"],
		[0, 1],
	);
	const ref =
		refResult.code === 0 ? refResult.stdout.toString("utf8").trim() : null;
	const operations = await collectOperationState(absoluteGitDir);

	const status = await runGit(absoluteRoot, [
		"--no-optional-locks",
		"status",
		"--porcelain=v2",
		"-z",
		"--untracked-files=all",
		"--ignore-submodules=none",
		"--renames",
	]);
	const entries = await parseStatus(status.stdout, absoluteRoot);
	const endpointCount = snapshotEndpointPaths({ entries }).size;
	if (endpointCount > MAX_PATHS) {
		throw new Error(
			`Worktree has ${endpointCount} changed path endpoints, exceeding the ${MAX_PATHS} path limit.`,
		);
	}
	entries.sort((left, right) => compareUtf8(left.path, right.path));
	return {
		repositoryId,
		objectFormat,
		headOid,
		ref,
		operations,
		entries,
	};
}

async function evaluateSnapshot(
	input: WorktreeEvaluationInput,
	current: GitWorktreeSnapshot,
	cwd: string,
): Promise<WorktreeEvaluationResult> {
	const observedDigest = snapshotDigest(current);
	const unsupported = unsupportedStateReasons(current);
	if (unsupported.length > 0) {
		return actionResult(
			"block-sensitive-drift",
			observedDigest,
			unsupported,
			emptyChanges(),
		);
	}

	if (!input.acceptedStateToken) {
		const provenance = new Map<string, Provenance>();
		for (const entry of current.entries) {
			provenance.set(entry.path, "preserved-external");
			if (entry.originalPath)
				provenance.set(entry.originalPath, "preserved-external");
		}
		const token = encodeToken(current, provenance);
		return {
			...actionResult("accept", observedDigest, [], emptyChanges()),
			nextAcceptedStateToken: token,
		};
	}

	const decoded = decodeToken(input.acceptedStateToken);
	if (Array.isArray(decoded)) return invalidResult(decoded);
	if (decoded.snapshot.repositoryId !== current.repositoryId) {
		return invalidResult([
			reason(
				"token.repository-mismatch",
				"Accepted state token belongs to another repository or worktree.",
			),
		]);
	}
	if (decoded.snapshot.objectFormat !== current.objectFormat) {
		return invalidResult([
			reason(
				"token.object-format-mismatch",
				"Accepted state token uses another Git object format.",
			),
		]);
	}

	const changes = classifyChanges(input, decoded, current);
	const reasons: WorktreeReason[] = [];
	const history = await classifyHeadMovement(
		cwd,
		decoded.snapshot,
		current,
		input.metadataPrefixes,
	);
	if (history.kind === "unsupported") {
		reasons.push(...history.reasons);
		return actionResult(
			"worktree-attribution-review",
			observedDigest,
			reasons,
			changes,
		);
	}
	if (changes.unexplainedEffects.length > 0) {
		reasons.push(
			reason(
				"effects.unexplained",
				"Observed effects overlap provenance or do not match declared task effects.",
			),
		);
		return actionResult(
			"worktree-attribution-review",
			observedDigest,
			reasons,
			changes,
		);
	}
	if (changes.sensitiveEffects.length > 0) {
		for (const effect of changes.sensitiveEffects) {
			reasons.push(
				reason(
					"effects.sensitive",
					"Unowned drift touched an execution-sensitive or prior task-owned path.",
					effect.path,
				),
			);
		}
		return actionResult(
			"block-sensitive-drift",
			observedDigest,
			reasons,
			changes,
		);
	}

	const nextProvenance = nextProvenanceMap(decoded, current, changes);
	const candidate = encodeToken(current, nextProvenance);
	if (history.kind === "metadata" || changes.metadataEffects.length > 0) {
		return {
			...actionResult(
				"semantic-reread-required",
				observedDigest,
				[
					reason(
						"metadata.semantic-reread",
						"Backlog metadata changed and must be semantically re-read before adoption.",
					),
				],
				changes,
			),
			candidateStateToken: candidate,
		};
	}
	if (changes.preservedExternalEffects.length > 0) {
		return {
			...actionResult(
				"preserve-external-drift",
				observedDigest,
				[
					reason(
						"effects.external-preserved",
						"Stable disjoint external drift may be preserved without task attribution.",
					),
				],
				changes,
			),
			candidateStateToken: candidate,
		};
	}
	return {
		...actionResult("accept", observedDigest, [], changes),
		nextAcceptedStateToken: candidate,
	};
}

function classifyChanges(
	input: WorktreeEvaluationInput,
	accepted: AcceptedStateTokenPayload,
	current: GitWorktreeSnapshot,
): WorktreeChanges {
	const changes = emptyChanges();
	const before = new Map(
		accepted.snapshot.entries.map((entry) => [
			entry.path,
			entryFingerprint(entry),
		]),
	);
	const after = new Map(
		current.entries.map((entry) => [entry.path, entryFingerprint(entry)]),
	);
	const currentEntries = new Map(
		current.entries.map((entry) => [entry.path, entry]),
	);
	const acceptedEntries = new Map(
		accepted.snapshot.entries.map((entry) => [entry.path, entry]),
	);
	const provenance = new Map(
		accepted.provenance.map((entry) => [entry.path, entry.kind]),
	);
	const declared = new Set(input.taskEffectPaths);
	const renamePaths = new Set<string>();
	for (const entry of current.entries) {
		if (!entry.originalPath) continue;
		if (acceptedEntries.get(entry.path)?.originalPath === entry.originalPath)
			continue;
		if (
			before.get(entry.path) !== undefined &&
			before.get(entry.path) === after.get(entry.path)
		)
			continue;
		renamePaths.add(entry.path);
		renamePaths.add(entry.originalPath);
		const destinationEffect = {
			path: entry.path,
			before: before.get(entry.path) ?? null,
			after: after.get(entry.path) ?? null,
		};
		const sourceEffect = {
			path: entry.originalPath,
			before: before.get(entry.originalPath) ?? null,
			after: sha256(
				canonicalJson({
					renameDestination: entry.path,
					destinationFingerprint: destinationEffect.after,
				}),
			),
		};
		if (
			matchesPath(entry.path, input.metadataPrefixes) &&
			matchesPath(entry.originalPath, input.metadataPrefixes) &&
			!declared.has(entry.path) &&
			!declared.has(entry.originalPath)
		) {
			changes.metadataEffects.push(sourceEffect, destinationEffect);
			continue;
		}
		if (
			declared.has(entry.path) &&
			declared.has(entry.originalPath) &&
			provenance.get(entry.path) !== "preserved-external" &&
			provenance.get(entry.originalPath) !== "preserved-external"
		) {
			changes.taskEffects.push(sourceEffect, destinationEffect);
			continue;
		}
		changes.unexplainedEffects.push(sourceEffect, destinationEffect);
	}
	const allPaths = [...new Set([...before.keys(), ...after.keys()])].sort(
		compareUtf8,
	);
	const crossProvenancePaths = new Set<string>();
	for (const [path, entry] of currentEntries) {
		if (before.has(path) || !entry.worktreeFingerprint) continue;
		for (const [oldPath, oldEntry] of acceptedEntries) {
			const currentOldEntry = currentEntries.get(oldPath);
			if (
				(currentOldEntry && currentOldEntry.worktreeFingerprint !== null) ||
				oldEntry.worktreeFingerprint !== entry.worktreeFingerprint
			)
				continue;
			if (provenance.get(oldPath) !== provenance.get(path)) {
				crossProvenancePaths.add(path);
				crossProvenancePaths.add(oldPath);
			}
		}
	}
	for (const path of allPaths) {
		if (renamePaths.has(path)) continue;
		const previousFingerprint = before.get(path) ?? null;
		const currentFingerprint = after.get(path) ?? null;
		if (previousFingerprint === currentFingerprint) continue;
		const effect = {
			path,
			before: previousFingerprint,
			after: currentFingerprint,
		};
		const entry = currentEntries.get(path);
		const originalPath = entry?.originalPath;
		if (crossProvenancePaths.has(path)) {
			changes.unexplainedEffects.push(effect);
			continue;
		}
		if (
			originalPath &&
			provenance.get(originalPath) !== undefined &&
			provenance.get(originalPath) !== provenance.get(path)
		) {
			changes.unexplainedEffects.push(effect);
			continue;
		}
		if (declared.has(path)) {
			if (provenance.get(path) === "preserved-external")
				changes.unexplainedEffects.push(effect);
			else changes.taskEffects.push(effect);
			continue;
		}
		if (matchesPath(path, input.metadataPrefixes)) {
			changes.metadataEffects.push(effect);
			continue;
		}
		if (
			provenance.get(path) === "task-owned" ||
			matchesPath(path, [...BUILT_IN_SENSITIVE_PATHS, ...input.sensitivePaths])
		) {
			changes.sensitiveEffects.push(effect);
			continue;
		}
		changes.preservedExternalEffects.push(effect);
	}
	for (const path of declared) {
		if (!allPaths.includes(path) && !renamePaths.has(path)) {
			changes.unexplainedEffects.push({ path, before: null, after: null });
		}
	}
	return changes;
}

function nextProvenanceMap(
	accepted: AcceptedStateTokenPayload,
	current: GitWorktreeSnapshot,
	changes: WorktreeChanges,
): Map<string, Provenance> {
	const result = new Map(
		accepted.provenance.map((entry) => [entry.path, entry.kind] as const),
	);
	const currentPaths = snapshotEndpointPaths(current);
	for (const [path, kind] of [...result.entries()]) {
		if (!currentPaths.has(path) && kind === "preserved-external")
			result.delete(path);
	}
	for (const effect of changes.taskEffects)
		result.set(effect.path, "task-owned");
	for (const effect of [
		...changes.metadataEffects,
		...changes.preservedExternalEffects,
	])
		result.set(effect.path, "preserved-external");
	return result;
}

async function classifyHeadMovement(
	cwd: string,
	accepted: GitWorktreeSnapshot,
	current: GitWorktreeSnapshot,
	metadataPrefixes: string[],
): Promise<
	| { kind: "none" }
	| { kind: "metadata" }
	| { kind: "unsupported"; reasons: WorktreeReason[] }
> {
	if (accepted.ref !== current.ref) {
		return {
			kind: "unsupported",
			reasons: [
				reason(
					"head.ref-changed",
					"Symbolic ref or detached HEAD state changed.",
				),
			],
		};
	}
	if (accepted.headOid === current.headOid) return { kind: "none" };
	if (accepted.ref === null || current.ref === null) {
		return {
			kind: "unsupported",
			reasons: [
				reason(
					"head.detached-movement",
					"HEAD moved while detached and cannot be adopted as metadata history.",
				),
			],
		};
	}
	if (!accepted.headOid || !current.headOid) {
		return {
			kind: "unsupported",
			reasons: [
				reason("head.changed", "HEAD changed from or to an unborn state."),
			],
		};
	}
	const ancestor = await runGit(
		cwd,
		["merge-base", "--is-ancestor", accepted.headOid, current.headOid],
		[0, 1],
	);
	if (ancestor.code !== 0) {
		return {
			kind: "unsupported",
			reasons: [
				reason(
					"head.non-fast-forward",
					"HEAD movement is not a linear fast-forward from the accepted state.",
				),
			],
		};
	}
	const commits = (
		await runGit(cwd, [
			"rev-list",
			"--reverse",
			`${accepted.headOid}..${current.headOid}`,
		])
	).stdout
		.toString("utf8")
		.trim()
		.split("\n")
		.filter(Boolean);
	for (const commit of commits) {
		const parents = (
			await runGit(cwd, ["rev-list", "--parents", "-n", "1", commit])
		).stdout
			.toString("utf8")
			.trim()
			.split(/\s+/);
		if (parents.length !== 2) {
			return {
				kind: "unsupported",
				reasons: [
					reason(
						"head.merge-or-root",
						"Intervening HEAD movement contains a merge or unsupported root commit.",
					),
				],
			};
		}
		const paths = parseNulPaths(
			(
				await runGit(cwd, [
					"diff-tree",
					"--no-commit-id",
					"--name-only",
					"-r",
					"-z",
					commit,
				])
			).stdout,
		);
		if (
			paths.length === 0 ||
			paths.some((path) => !matchesPath(path, metadataPrefixes))
		) {
			return {
				kind: "unsupported",
				reasons: [
					reason(
						"head.non-metadata-commit",
						"Intervening HEAD movement is empty or touches a non-Backlog path.",
					),
				],
			};
		}
	}
	return { kind: "metadata" };
}

async function parseStatus(
	output: Buffer,
	root: string,
): Promise<GitPathState[]> {
	const records = splitNul(output);
	const entries: GitPathState[] = [];
	for (let index = 0; index < records.length; index += 1) {
		const record = decodeGitPath(records[index]);
		if (!record) continue;
		if (record.startsWith("1 ")) {
			const fields = splitFixed(record, 8);
			if (fields.length !== 9) throw new Error("Malformed porcelain v2 entry.");
			const [, xy, sub, mH, mI, mW, hH, hI, path] = fields;
			assertSafePath(path);
			entries.push({
				path,
				indexStatus: xy[0],
				worktreeStatus: xy[1],
				submodule: sub,
				headMode: nullIfZero(mH),
				indexMode: nullIfZero(mI),
				worktreeMode: nullIfZero(mW),
				headOid: nullIfZero(hH),
				indexOid: nullIfZero(hI),
				worktreeFingerprint: await fingerprintPath(root, path, sub !== "N..."),
			});
			continue;
		}
		if (record.startsWith("2 ")) {
			const fields = splitFixed(record, 9);
			if (fields.length !== 10)
				throw new Error("Malformed porcelain v2 rename entry.");
			const [, xy, sub, mH, mI, mW, hH, hI, , path] = fields;
			const originalRecord = records[index + 1];
			if (!originalRecord)
				throw new Error("Rename entry is missing its original path.");
			index += 1;
			const originalPath = decodeGitPath(originalRecord);
			assertSafePath(path);
			assertSafePath(originalPath);
			entries.push({
				path,
				originalPath,
				indexStatus: xy[0],
				worktreeStatus: xy[1],
				submodule: sub,
				headMode: nullIfZero(mH),
				indexMode: nullIfZero(mI),
				worktreeMode: nullIfZero(mW),
				headOid: nullIfZero(hH),
				indexOid: nullIfZero(hI),
				worktreeFingerprint: await fingerprintPath(root, path, sub !== "N..."),
			});
			continue;
		}
		if (record.startsWith("u ")) {
			const fields = splitFixed(record, 10);
			if (fields.length !== 11)
				throw new Error("Malformed porcelain v2 conflict entry.");
			const [, xy, sub, , , , mW, , , , path] = fields;
			assertSafePath(path);
			entries.push({
				path,
				indexStatus: xy[0],
				worktreeStatus: xy[1],
				submodule: sub,
				headMode: null,
				indexMode: null,
				worktreeMode: nullIfZero(mW),
				headOid: null,
				indexOid: null,
				worktreeFingerprint: await fingerprintPath(root, path, sub !== "N..."),
			});
			continue;
		}
		if (record.startsWith("? ")) {
			const path = record.slice(2);
			assertSafePath(path);
			entries.push({
				path,
				indexStatus: "?",
				worktreeStatus: "?",
				submodule: "N...",
				headMode: null,
				indexMode: null,
				worktreeMode: null,
				headOid: null,
				indexOid: null,
				worktreeFingerprint: await fingerprintPath(root, path),
			});
			continue;
		}
		throw new Error("Unsupported porcelain v2 status record.");
	}
	return entries;
}

async function fingerprintPath(
	root: string,
	path: string,
	allowSubmoduleDirectory = false,
): Promise<string | null> {
	const absolutePath = resolve(root, path);
	if (relative(root, absolutePath).startsWith(".."))
		throw new Error(`Path escapes repository root: ${path}`);
	let before: Awaited<ReturnType<typeof lstat>>;
	try {
		before = await lstat(absolutePath, { bigint: true });
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
		throw error;
	}
	let kind: string;
	let content: string;
	if (before.isFile()) {
		kind = "file";
		content = await hashFile(absolutePath);
	} else if (before.isSymbolicLink()) {
		kind = "symlink";
		const target = await readlink(absolutePath, { encoding: "buffer" });
		content = sha256(target);
	} else if (before.isDirectory() && allowSubmoduleDirectory) {
		kind = "submodule";
		content = sha256("submodule-directory");
	} else {
		throw new Error(`Unsupported changed path type: ${path}`);
	}
	const after = await lstat(absolutePath, { bigint: true });
	if (
		before.dev !== after.dev ||
		before.ino !== after.ino ||
		before.mode !== after.mode ||
		before.size !== after.size ||
		before.mtimeNs !== after.mtimeNs ||
		before.ctimeNs !== after.ctimeNs
	)
		throw new Error(`Path changed while it was being fingerprinted: ${path}`);
	return sha256(
		canonicalJson({
			kind,
			mode: before.mode.toString(8),
			size: String(before.size),
			content,
		}),
	);
}

async function hashFile(path: string): Promise<string> {
	const hash = createHash("sha256");
	await new Promise<void>((resolveHash, reject) => {
		const stream = createReadStream(path);
		stream.on("data", (chunk) => hash.update(chunk));
		stream.on("error", reject);
		stream.on("end", resolveHash);
	});
	return hash.digest("hex");
}

async function collectOperationState(gitDir: string): Promise<string[]> {
	const active: string[] = [];
	for (const marker of GIT_OPERATION_MARKERS) {
		try {
			await access(join(gitDir, marker));
			active.push(marker);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
		}
	}
	return active;
}

function unsupportedStateReasons(
	snapshot: GitWorktreeSnapshot,
): WorktreeReason[] {
	const reasons: WorktreeReason[] = [];
	if (snapshot.operations.length > 0)
		reasons.push(
			reason(
				"git.operation-in-progress",
				`Git operation state is active: ${snapshot.operations.join(", ")}.`,
			),
		);
	for (const entry of snapshot.entries) {
		if (entry.indexStatus === "U" || entry.worktreeStatus === "U")
			reasons.push(
				reason(
					"git.conflict",
					"Unmerged path cannot be preserved automatically.",
					entry.path,
				),
			);
		if (entry.submodule !== "N...")
			reasons.push(
				reason(
					"git.submodule-dirty",
					"Changed or dirty submodule state is unsupported.",
					entry.path,
				),
			);
	}
	return reasons;
}

function encodeToken(
	snapshot: GitWorktreeSnapshot,
	provenance: Map<string, Provenance>,
): string {
	if (provenance.size > MAX_PATHS)
		throw new WorktreePolicyError(
			"token.path-limit",
			`Accepted state provenance exceeds the ${MAX_PATHS} path limit.`,
		);
	const payload: AcceptedStateTokenPayload = {
		version: FORBIN_WORKTREE_VERSION,
		snapshot,
		provenance: [...provenance.entries()]
			.map(([path, kind]) => ({ path, kind }))
			.sort((left, right) => compareUtf8(left.path, right.path)),
	};
	const encoded = Buffer.from(canonicalJson(payload)).toString("base64url");
	const token = `gbw1.${encoded}.${sha256(encoded)}`;
	if (Buffer.byteLength(token) > MAX_TOKEN_BYTES)
		throw new WorktreePolicyError(
			"token.oversized",
			`Accepted state token exceeds ${MAX_TOKEN_BYTES} bytes.`,
		);
	return token;
}

function decodeToken(
	token: string,
): AcceptedStateTokenPayload | WorktreeReason[] {
	if (Buffer.byteLength(token) > MAX_TOKEN_BYTES)
		return [
			reason("token.oversized", "Accepted state token exceeds the size limit."),
		];
	const [prefix, encoded, checksum, ...rest] = token.split(".");
	if (prefix !== "gbw1" || !encoded || !checksum || rest.length > 0)
		return [
			reason(
				"token.malformed",
				"Accepted state token has an invalid envelope.",
			),
		];
	if (!/^[0-9a-f]{64}$/.test(checksum) || sha256(encoded) !== checksum)
		return [
			reason("token.checksum", "Accepted state token checksum does not match."),
		];
	let parsed: unknown;
	let payloadText: string;
	try {
		const payload = Buffer.from(encoded, "base64url");
		if (payload.toString("base64url") !== encoded)
			return [
				reason("token.payload", "Accepted state token encoding is invalid."),
			];
		payloadText = payload.toString("utf8");
		parsed = JSON.parse(payloadText);
	} catch {
		return [
			reason("token.payload", "Accepted state token payload is invalid."),
		];
	}
	if (!isRecord(parsed) || parsed.version !== FORBIN_WORKTREE_VERSION)
		return [
			reason("token.version", "Accepted state token version is unsupported."),
		];
	if (
		!hasExactKeys(parsed, ["provenance", "snapshot", "version"]) ||
		canonicalJson(parsed) !== payloadText ||
		!isSnapshot(parsed.snapshot) ||
		!Array.isArray(parsed.provenance) ||
		parsed.provenance.length > MAX_PATHS
	)
		return [reason("token.schema", "Accepted state token schema is invalid.")];
	const provenance: Array<{ path: string; kind: Provenance }> = [];
	for (const value of parsed.provenance) {
		if (
			!isRecord(value) ||
			!hasExactKeys(value, ["kind", "path"]) ||
			typeof value.path !== "string" ||
			(value.kind !== "task-owned" && value.kind !== "preserved-external")
		)
			return [reason("token.schema", "Accepted state provenance is invalid.")];
		try {
			assertSafePath(value.path);
		} catch {
			return [
				reason("token.schema", "Accepted state provenance path is invalid."),
			];
		}
		provenance.push({ path: value.path, kind: value.kind });
	}
	if (!isSortedUnique(provenance.map((entry) => entry.path)))
		return [
			reason(
				"token.schema",
				"Accepted state provenance must be sorted and unique.",
			),
		];
	const snapshotPaths = snapshotEndpointPaths(parsed.snapshot);
	const provenanceByPath = new Map(
		provenance.map((entry) => [entry.path, entry.kind] as const),
	);
	if (
		[...snapshotPaths].some((path) => !provenanceByPath.has(path)) ||
		provenance.some(
			(entry) =>
				entry.kind === "preserved-external" && !snapshotPaths.has(entry.path),
		)
	)
		return [
			reason(
				"token.schema",
				"Accepted state provenance is inconsistent with snapshot paths.",
			),
		];
	return {
		version: FORBIN_WORKTREE_VERSION,
		snapshot: parsed.snapshot,
		provenance,
	};
}

function validateInput(
	input: unknown,
): WorktreeEvaluationInput | WorktreeReason[] {
	const errors: WorktreeReason[] = [];
	if (!isRecord(input))
		return [reason("input.invalid", "Input must be an object.")];
	if (input.version !== FORBIN_WORKTREE_VERSION)
		errors.push(
			reason("input.version", `version must be ${FORBIN_WORKTREE_VERSION}.`),
		);
	const taskEffectPaths = validatePathArray(
		input.taskEffectPaths,
		"taskEffectPaths",
		errors,
	);
	const metadataPrefixes = validatePathArray(
		input.metadataPrefixes ?? DEFAULT_METADATA_PREFIXES,
		"metadataPrefixes",
		errors,
		true,
	);
	if (
		metadataPrefixes.length !== DEFAULT_METADATA_PREFIXES.length ||
		metadataPrefixes.some(
			(path, index) => path !== DEFAULT_METADATA_PREFIXES[index],
		)
	)
		errors.push(
			reason(
				"input.metadata-prefixes",
				"metadataPrefixes must be exactly the canonical .backlog/ prefix in v1.",
			),
		);
	const sensitivePaths = validatePathArray(
		input.sensitivePaths ?? [],
		"sensitivePaths",
		errors,
		true,
	);
	if (
		input.acceptedStateToken !== undefined &&
		typeof input.acceptedStateToken !== "string"
	)
		errors.push(reason("input.token", "acceptedStateToken must be a string."));
	if (errors.length > 0) return errors;
	return {
		version: FORBIN_WORKTREE_VERSION,
		acceptedStateToken: input.acceptedStateToken as string | undefined,
		taskEffectPaths,
		metadataPrefixes,
		sensitivePaths,
	};
}

function validatePathArray(
	value: unknown,
	field: string,
	errors: WorktreeReason[],
	allowPrefixes = false,
): string[] {
	if (!Array.isArray(value)) {
		errors.push(
			reason(
				"input.paths",
				`${field} must be an array of repository-relative paths.`,
			),
		);
		return [];
	}
	const paths: string[] = [];
	for (const path of value) {
		if (typeof path !== "string") {
			errors.push(
				reason("input.paths", `${field} contains a non-string path.`),
			);
			continue;
		}
		try {
			assertSafePath(path, allowPrefixes);
			paths.push(path);
		} catch (error) {
			errors.push(
				reason(
					"input.paths",
					error instanceof Error
						? error.message
						: `${field} contains an invalid path.`,
				),
			);
		}
	}
	if (new Set(paths).size !== paths.length)
		errors.push(reason("input.paths", `${field} must not contain duplicates.`));
	if (paths.length > MAX_PATHS)
		errors.push(
			reason("input.paths", `${field} exceeds the ${MAX_PATHS} path limit.`),
		);
	return paths.sort(compareUtf8);
}

function assertSafePath(path: string, allowPrefix = false): void {
	if (
		path.length === 0 ||
		Buffer.byteLength(path) > MAX_PATH_BYTES ||
		path.includes("\0") ||
		isAbsolute(path) ||
		path === ".." ||
		path.startsWith("../") ||
		path.includes("/../") ||
		path.startsWith("./") ||
		(!allowPrefix && path.endsWith("/"))
	)
		throw new Error(`Invalid repository-relative path: ${path}`);
}

function isSnapshot(value: unknown): value is GitWorktreeSnapshot {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"entries",
			"headOid",
			"objectFormat",
			"operations",
			"ref",
			"repositoryId",
		]) ||
		!isSha256(value.repositoryId) ||
		(value.objectFormat !== "sha1" && value.objectFormat !== "sha256") ||
		!isGitOid(value.headOid, value.objectFormat) ||
		(value.ref !== null &&
			(typeof value.ref !== "string" || !value.ref.startsWith("refs/"))) ||
		!Array.isArray(value.operations) ||
		value.operations.length > GIT_OPERATION_MARKERS.length ||
		!value.operations.every(
			(item) =>
				typeof item === "string" &&
				GIT_OPERATION_MARKERS.includes(
					item as (typeof GIT_OPERATION_MARKERS)[number],
				),
		) ||
		new Set(value.operations).size !== value.operations.length ||
		!Array.isArray(value.entries) ||
		value.entries.length > MAX_PATHS ||
		!value.entries.every((entry) =>
			isGitPathState(entry, value.objectFormat as "sha1" | "sha256"),
		)
	)
		return false;
	const paths = value.entries.map((entry) => entry.path);
	if (
		!isSortedUnique(paths) ||
		snapshotEndpointPaths({ entries: value.entries }).size > MAX_PATHS
	)
		return false;
	try {
		for (const entry of value.entries) {
			assertSafePath(entry.path);
			if (entry.originalPath) assertSafePath(entry.originalPath);
		}
	} catch {
		return false;
	}
	return true;
}

function isGitPathState(
	value: unknown,
	objectFormat: "sha1" | "sha256",
): value is GitPathState {
	if (!isRecord(value)) return false;
	const requiredKeys = [
		"headMode",
		"headOid",
		"indexMode",
		"indexOid",
		"indexStatus",
		"path",
		"submodule",
		"worktreeFingerprint",
		"worktreeMode",
		"worktreeStatus",
	];
	const allowedKeys = new Set([...requiredKeys, "originalPath"]);
	if (
		requiredKeys.some((key) => !(key in value)) ||
		Object.keys(value).some((key) => !allowedKeys.has(key))
	)
		return false;
	return (
		typeof value.path === "string" &&
		(value.originalPath === undefined ||
			(typeof value.originalPath === "string" &&
				value.originalPath !== value.path)) &&
		typeof value.indexStatus === "string" &&
		/^[.MADRCUT?!]$/.test(value.indexStatus) &&
		typeof value.worktreeStatus === "string" &&
		/^[.MADRCUT?!]$/.test(value.worktreeStatus) &&
		typeof value.submodule === "string" &&
		/^(N\.\.\.|S[CM.][M.][U.])$/.test(value.submodule) &&
		isGitMode(value.headMode) &&
		isGitMode(value.indexMode) &&
		isGitMode(value.worktreeMode) &&
		isGitOid(value.headOid, objectFormat) &&
		isGitOid(value.indexOid, objectFormat) &&
		(value.worktreeFingerprint === null || isSha256(value.worktreeFingerprint))
	);
}

function isGitMode(value: unknown): value is string | null {
	return (
		value === null || (typeof value === "string" && /^[0-7]{6}$/.test(value))
	);
}

function isGitOid(
	value: unknown,
	objectFormat: "sha1" | "sha256",
): value is string | null {
	if (value === null) return true;
	if (typeof value !== "string") return false;
	return new RegExp(
		objectFormat === "sha1" ? "^[0-9a-f]{40}$" : "^[0-9a-f]{64}$",
	).test(value);
}

function isSha256(value: unknown): value is string {
	return typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
	const actual = Object.keys(value).sort(compareUtf8);
	const expected = [...keys].sort(compareUtf8);
	return (
		actual.length === expected.length &&
		actual.every((key, index) => key === expected[index])
	);
}

function isSortedUnique(values: string[]): boolean {
	return values.every(
		(value, index) => index === 0 || compareUtf8(values[index - 1], value) < 0,
	);
}

function snapshotEndpointPaths(
	snapshot: Pick<GitWorktreeSnapshot, "entries">,
): Set<string> {
	const paths = new Set<string>();
	for (const entry of snapshot.entries) {
		paths.add(entry.path);
		if (entry.originalPath) paths.add(entry.originalPath);
	}
	return paths;
}

function actionResult(
	action: WorktreeAction,
	observedDigest: string,
	reasons: WorktreeReason[],
	changes: WorktreeChanges,
): WorktreeEvaluationResult {
	return {
		version: FORBIN_WORKTREE_VERSION,
		valid: true,
		action,
		observedDigest,
		nextAcceptedStateToken: null,
		candidateStateToken: null,
		reasons,
		changes,
		limitations: LIMITATIONS,
	};
}

function invalidResult(reasons: WorktreeReason[]): WorktreeEvaluationResult {
	return {
		version: FORBIN_WORKTREE_VERSION,
		valid: false,
		action: null,
		observedDigest: null,
		nextAcceptedStateToken: null,
		candidateStateToken: null,
		reasons,
		changes: emptyChanges(),
		limitations: LIMITATIONS,
	};
}

function emptyChanges(): WorktreeChanges {
	return {
		taskEffects: [],
		metadataEffects: [],
		preservedExternalEffects: [],
		sensitiveEffects: [],
		unexplainedEffects: [],
	};
}

function reason(code: string, message: string, path?: string): WorktreeReason {
	return path ? { code, path, message } : { code, message };
}

function entryFingerprint(entry: GitPathState): string {
	return sha256(canonicalJson(entry));
}

function snapshotDigest(snapshot: GitWorktreeSnapshot): string {
	return sha256(canonicalJson(snapshot));
}

function matchesPath(path: string, patterns: string[]): boolean {
	return patterns.some((pattern) =>
		pattern.endsWith("/") ? path.startsWith(pattern) : path === pattern,
	);
}

function canonicalJson(value: unknown): string {
	return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(sortValue);
	if (isRecord(value))
		return Object.fromEntries(
			Object.entries(value)
				.filter(([, child]) => child !== undefined)
				.sort(([left], [right]) => compareUtf8(left, right))
				.map(([key, child]) => [key, sortValue(child)]),
		);
	return value;
}

function sha256(value: string | Buffer): string {
	return createHash("sha256").update(value).digest("hex");
}

function compareUtf8(left: string, right: string): number {
	return Buffer.compare(Buffer.from(left, "utf8"), Buffer.from(right, "utf8"));
}

function splitNul(value: Buffer): Buffer[] {
	const records: Buffer[] = [];
	let start = 0;
	for (let index = 0; index < value.length; index += 1) {
		if (value[index] !== 0) continue;
		if (index > start) records.push(value.subarray(start, index));
		start = index + 1;
	}
	if (start < value.length) records.push(value.subarray(start));
	return records;
}

function parseNulPaths(value: Buffer): string[] {
	return splitNul(value).map((record) => {
		const path = decodeGitPath(record);
		assertSafePath(path);
		return path;
	});
}

function decodeGitPath(value: Buffer): string {
	const decoded = value.toString("utf8");
	if (!Buffer.from(decoded, "utf8").equals(value))
		throw new Error(
			"Git path is not valid UTF-8 and cannot be represented safely.",
		);
	return decoded;
}

function splitFixed(value: string, spaceCount: number): string[] {
	const fields: string[] = [];
	let start = 0;
	for (let count = 0; count < spaceCount; count += 1) {
		const index = value.indexOf(" ", start);
		if (index < 0) return fields;
		fields.push(value.slice(start, index));
		start = index + 1;
	}
	fields.push(value.slice(start));
	return fields;
}

function nullIfZero(value: string): string | null {
	return /^0+$/.test(value) ? null : value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function runGit(
	cwd: string,
	args: string[],
	allowedCodes = [0],
): Promise<GitResult> {
	return await new Promise<GitResult>((resolveResult, reject) => {
		const child = spawn("git", args, {
			cwd,
			env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
			stdio: ["ignore", "pipe", "pipe"],
			shell: false,
		});
		const stdout: Buffer[] = [];
		const stderr: Buffer[] = [];
		let size = 0;
		let overflow = false;
		const collect = (chunks: Buffer[], chunk: Buffer) => {
			size += chunk.length;
			if (size > MAX_GIT_OUTPUT_BYTES) {
				overflow = true;
				child.kill();
				return;
			}
			chunks.push(chunk);
		};
		child.stdout.on("data", (chunk: Buffer) => collect(stdout, chunk));
		child.stderr.on("data", (chunk: Buffer) => collect(stderr, chunk));
		child.on("error", reject);
		child.on("close", (code) => {
			if (overflow) {
				reject(new Error("Git output exceeded the bounded capture limit."));
				return;
			}
			const resolvedCode = code ?? -1;
			if (!allowedCodes.includes(resolvedCode)) {
				reject(
					new Error(
						`git ${args.join(" ")} failed with exit code ${resolvedCode}: ${Buffer.concat(stderr).toString("utf8").trim()}`,
					),
				);
				return;
			}
			resolveResult({
				code: resolvedCode,
				stdout: Buffer.concat(stdout),
				stderr: Buffer.concat(stderr),
			});
		});
	});
}
