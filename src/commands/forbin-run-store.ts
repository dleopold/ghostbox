import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { constants } from "node:fs";
import type { FileHandle } from "node:fs/promises";
import {
	lstat,
	mkdir,
	open,
	readdir,
	realpath,
	rename,
	rm,
	stat,
} from "node:fs/promises";
import { type Server, createServer } from "node:net";
import { join, resolve, sep } from "node:path";
import {
	type ForbinProductionRunEvent,
	type ForbinProductionRunRelationship,
	type ForbinProductionRunState,
	canonicalForbinProductionRunJson,
	forbinProductionEventDigest,
	forbinProductionRunDigest,
	replayForbinProductionRun,
} from "./forbin-production-run-protocol.js";
import {
	type ForbinRunEffect,
	type ForbinRunEvent,
	canonicalForbinRunJson,
	forbinRunDigest,
	replayForbinRun,
} from "./forbin-run-protocol.js";

export const FORBIN_RUN_STORE_VERSION = 1;
export const FORBIN_RUN_STORE_ROOT = "/tmp/opencode/ghostbox/forbin-runs";
export const FORBIN_RUN_STORE_LIMITATIONS = [
	"The prototype is Linux-specific because symlink-resistant path anchoring uses /proc/self/fd.",
	"A stale lease is never stolen automatically; owner-approved recovery and fencing remain later runtime work.",
	"Private ownership, identity checks, and digests defend accidental corruption and races, not a malicious process running as the same user.",
	"One canonical journal document proves replay and atomic replacement but is not yet a production retention or compaction policy.",
] as const;

const PRIVATE_DIRECTORY_MODE = 0o700;
const PRIVATE_FILE_MODE = 0o600;
const RUN_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const TOKEN_PATTERN = /^[a-f0-9]{32}$/;

export interface ForbinRunDocument {
	version: typeof FORBIN_RUN_STORE_VERSION;
	kind: "forbin-run-journal";
	runId: string;
	revision: number;
	events: ForbinRunEvent[];
	stateDigest: string;
	nextEffectsDigest: string;
}

export interface ForbinRunLease {
	version: typeof FORBIN_RUN_STORE_VERSION;
	kind: "forbin-run-lease";
	runId: string;
	token: string;
	root: string;
	leaseDigest: string;
}

export interface ForbinRunStoreIssue {
	code: string;
	message: string;
	disposition: "blocked" | "terminal" | "indeterminate";
}

export type ForbinRunStoreResult<T> =
	| {
			version: typeof FORBIN_RUN_STORE_VERSION;
			valid: true;
			value: T;
			issues: [];
	  }
	| {
			version: typeof FORBIN_RUN_STORE_VERSION;
			valid: false;
			value: null;
			issues: ForbinRunStoreIssue[];
	  };

export interface ForbinRunInspection {
	document: ForbinRunDocument;
	stateDigest: string;
	nextEffects: ForbinRunEffect[];
	lease: "held" | "absent";
	outstandingEffect: boolean;
	outstandingWriteCapableEffect: boolean;
	recoveryDisposition:
		| "inspectable"
		| "blocked-lease-held"
		| "blocked-outstanding-effect"
		| "blocked-outstanding-write-capable-effect";
}

export interface ForbinRunStoreOptions {
	root?: string;
	leaseToken?: string;
	beforeStateRename?: () => Promise<void>;
	afterStateRename?: () => Promise<void>;
}

interface FileIdentity {
	dev: number;
	ino: number;
}

interface OpenedRoot {
	handle: FileHandle;
	identity: FileIdentity;
}

interface LoadedDocument {
	document: ForbinRunDocument;
	identity: FileIdentity;
}

export function buildForbinRunDocument(
	events: unknown,
	revision: number,
): ForbinRunStoreResult<ForbinRunDocument> {
	if (!Number.isInteger(revision) || revision <= 0) {
		return failure(
			"document.revision-invalid",
			"Run document revision must be a positive integer.",
			"terminal",
		);
	}
	const replay = replayForbinRun(events);
	if (!replay.valid) {
		return failure(
			"document.journal-invalid",
			"Run document events must pass exact deterministic replay.",
			"terminal",
		);
	}
	return success({
		version: FORBIN_RUN_STORE_VERSION,
		kind: "forbin-run-journal",
		runId: replay.state.runId,
		revision,
		events: structuredClone(events) as ForbinRunEvent[],
		stateDigest: replay.stateDigest,
		nextEffectsDigest: forbinRunDigest(replay.nextEffects),
	});
}

export async function acquireForbinRunLease(
	runId: string,
	options: ForbinRunStoreOptions = {},
): Promise<ForbinRunStoreResult<ForbinRunLease>> {
	if (!RUN_ID_PATTERN.test(runId)) {
		return failure(
			"lease.run-id-invalid",
			"Run ID must be a safe bounded filename identity.",
			"terminal",
		);
	}
	const token = options.leaseToken ?? randomBytes(16).toString("hex");
	if (!TOKEN_PATTERN.test(token)) {
		return failure(
			"lease.token-invalid",
			"Lease token must be 32 lowercase hexadecimal characters.",
			"terminal",
		);
	}
	const root = options.root ?? FORBIN_RUN_STORE_ROOT;
	let opened: OpenedRoot | null = null;
	try {
		opened = await openRunRoot(root, true);
		const content = canonicalForbinRunJson({
			version: FORBIN_RUN_STORE_VERSION,
			kind: "forbin-run-lease",
			runId,
			token,
		});
		const path = anchoredPath(opened.handle, leaseName(runId));
		const handle = await open(
			path,
			constants.O_WRONLY |
				constants.O_CREAT |
				constants.O_EXCL |
				constants.O_NOFOLLOW,
			PRIVATE_FILE_MODE,
		);
		try {
			await handle.writeFile(content, "utf8");
			await handle.sync();
		} finally {
			await handle.close();
		}
		if (!(await rootPathMatches(root, opened.identity))) {
			throw new Error("run root changed while lease was created");
		}
		await opened.handle.sync();
		return success({
			version: FORBIN_RUN_STORE_VERSION,
			kind: "forbin-run-lease",
			runId,
			token,
			root,
			leaseDigest: forbinRunDigest(JSON.parse(content)),
		});
	} catch (error) {
		if (isErrno(error, "EEXIST")) {
			return failure(
				"lease.already-held",
				"Another controller already owns this run; stale leases are never stolen automatically.",
				"blocked",
			);
		}
		return failure(
			"lease.acquire-failed",
			"The private exclusive run lease could not be acquired.",
			"terminal",
		);
	} finally {
		await opened?.handle.close();
	}
}

export async function commitForbinRunDocument(
	lease: ForbinRunLease,
	events: unknown,
	expectedRevision: number,
	options: ForbinRunStoreOptions = {},
): Promise<ForbinRunStoreResult<ForbinRunDocument>> {
	if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
		return failure(
			"commit.expected-revision-invalid",
			"Expected revision must be a non-negative integer.",
			"terminal",
		);
	}
	if (
		options.root !== undefined &&
		resolve(options.root) !== resolve(lease.root)
	) {
		return failure(
			"commit.lease-root-mismatch",
			"A lease receipt may operate only on its exact bound run-store root.",
			"terminal",
		);
	}
	const documentResult = buildForbinRunDocument(events, expectedRevision + 1);
	if (!documentResult.valid) return documentResult;
	const document = documentResult.value;
	if (document.runId !== lease.runId) {
		return failure(
			"commit.run-identity-mismatch",
			"Lease and journal must identify the same run.",
			"terminal",
		);
	}
	const root = options.root ?? lease.root;
	let opened: OpenedRoot | null = null;
	let temporaryName: string | null = null;
	try {
		opened = await openRunRoot(root, false);
		const leaseCheck = await verifyLease(opened, lease);
		if (!leaseCheck.valid) return leaseCheck;
		const current = await loadDocument(opened, lease.runId);
		if ("issue" in current) return failure(...current.issue);
		if (
			(current.value === null && expectedRevision !== 0) ||
			(current.value !== null &&
				current.value.document.revision !== expectedRevision)
		) {
			return failure(
				"commit.revision-conflict",
				"Stored run revision does not match the caller's exact expected revision.",
				"blocked",
			);
		}
		if (
			current.value !== null &&
			(document.events.length <= current.value.document.events.length ||
				!current.value.document.events.every(
					(event, index) =>
						canonicalForbinRunJson(event) ===
						canonicalForbinRunJson(document.events[index]),
				))
		) {
			return failure(
				"commit.history-fork",
				"Every revision must append to the exact immutable stored event prefix.",
				"terminal",
			);
		}
		const content = canonicalForbinRunJson(document);
		temporaryName = `.${lease.runId}.${lease.token}.tmp`;
		const temporaryPath = anchoredPath(opened.handle, temporaryName);
		const temporary = await open(
			temporaryPath,
			constants.O_WRONLY |
				constants.O_CREAT |
				constants.O_EXCL |
				constants.O_NOFOLLOW,
			PRIVATE_FILE_MODE,
		);
		try {
			await temporary.writeFile(content, "utf8");
			await temporary.sync();
		} finally {
			await temporary.close();
		}
		await options.beforeStateRename?.();
		if (!(await rootPathMatches(root, opened.identity))) {
			throw new Error("run root changed before atomic commit");
		}
		if (!(await statePathStillMatches(opened, lease.runId, current.value))) {
			return failure(
				"commit.state-raced",
				"Run state path changed after revision validation.",
				"terminal",
			);
		}
		await rename(
			temporaryPath,
			anchoredPath(opened.handle, stateName(lease.runId)),
		);
		temporaryName = null;
		await opened.handle.sync();
		await options.afterStateRename?.();
		return success(document);
	} catch {
		return failure(
			"commit.outcome-indeterminate",
			"Atomic commit did not complete with an acknowledged outcome; inspect the stored revision before any retry.",
			"indeterminate",
		);
	} finally {
		if (temporaryName && opened) {
			await rm(anchoredPath(opened.handle, temporaryName), {
				force: true,
			}).catch(() => undefined);
		}
		await opened?.handle.close();
	}
}

export async function inspectForbinRun(
	runId: string,
	options: ForbinRunStoreOptions = {},
): Promise<ForbinRunStoreResult<ForbinRunInspection>> {
	if (!RUN_ID_PATTERN.test(runId)) {
		return failure(
			"inspection.run-id-invalid",
			"Run ID must be a safe bounded filename identity.",
			"terminal",
		);
	}
	const root = options.root ?? FORBIN_RUN_STORE_ROOT;
	let opened: OpenedRoot | null = null;
	try {
		opened = await openRunRoot(root, false);
		const loaded = await loadDocument(opened, runId);
		if ("issue" in loaded) return failure(...loaded.issue);
		if (!loaded.value) {
			return failure(
				"inspection.run-missing",
				"No durable run document exists for this identity.",
				"blocked",
			);
		}
		const replay = replayForbinRun(loaded.value.document.events);
		if (!replay.valid) {
			return failure(
				"inspection.replay-invalid",
				"Stored run journal does not replay successfully.",
				"terminal",
			);
		}
		if (
			replay.stateDigest !== loaded.value.document.stateDigest ||
			forbinRunDigest(replay.nextEffects) !==
				loaded.value.document.nextEffectsDigest
		) {
			return failure(
				"inspection.derived-state-mismatch",
				"Stored state or next-effect digest differs from fresh deterministic replay.",
				"terminal",
			);
		}
		const leaseHeld = await pathExists(opened.handle, leaseName(runId));
		const outstandingEntry = replay.state.outstandingEffectId
			? replay.state.effects.find(
					(entry) =>
						entry.effect.effectId === replay.state.outstandingEffectId &&
						entry.status === "planned",
				)
			: undefined;
		const outstandingEffect = outstandingEntry !== undefined;
		const outstandingWriteCapableEffect =
			outstandingEntry?.effect.writeCapable === true;
		return success({
			document: loaded.value.document,
			stateDigest: replay.stateDigest,
			nextEffects: replay.nextEffects,
			lease: leaseHeld ? "held" : "absent",
			outstandingEffect,
			outstandingWriteCapableEffect,
			recoveryDisposition: leaseHeld
				? "blocked-lease-held"
				: outstandingWriteCapableEffect
					? "blocked-outstanding-write-capable-effect"
					: outstandingEffect
						? "blocked-outstanding-effect"
						: "inspectable",
		});
	} catch {
		return failure(
			"inspection.unavailable",
			"The private run store could not be inspected safely.",
			"terminal",
		);
	} finally {
		await opened?.handle.close();
	}
}

export async function releaseForbinRunLease(
	lease: ForbinRunLease,
	options: ForbinRunStoreOptions = {},
): Promise<ForbinRunStoreResult<{ released: true }>> {
	if (
		options.root !== undefined &&
		resolve(options.root) !== resolve(lease.root)
	) {
		return failure(
			"lease.root-mismatch",
			"A lease receipt may be released only from its exact bound run-store root.",
			"terminal",
		);
	}
	const root = options.root ?? lease.root;
	let opened: OpenedRoot | null = null;
	try {
		opened = await openRunRoot(root, false);
		const verified = await verifyLease(opened, lease);
		if (!verified.valid) return verified;
		const path = anchoredPath(opened.handle, leaseName(lease.runId));
		const before = await lstat(path);
		const tombstoneName = `.${lease.runId}.${lease.token}.lease-release`;
		const tombstone = anchoredPath(opened.handle, tombstoneName);
		await rename(path, tombstone);
		const moved = await lstat(tombstone);
		if (!sameIdentity(before, moved)) {
			return failure(
				"lease.release-identity-mismatch",
				"Lease identity changed during release.",
				"terminal",
			);
		}
		await rm(tombstone);
		await opened.handle.sync();
		return success({ released: true });
	} catch {
		return failure(
			"lease.release-failed",
			"The exact owned lease could not be released safely.",
			"terminal",
		);
	} finally {
		await opened?.handle.close();
	}
}

async function verifyLease(
	root: OpenedRoot,
	lease: ForbinRunLease,
): Promise<ForbinRunStoreResult<{ verified: true }>> {
	if (
		lease.version !== FORBIN_RUN_STORE_VERSION ||
		lease.kind !== "forbin-run-lease" ||
		!RUN_ID_PATTERN.test(lease.runId) ||
		!TOKEN_PATTERN.test(lease.token)
	) {
		return failure(
			"lease.receipt-invalid",
			"Lease receipt must use the complete version-1 shape.",
			"terminal",
		);
	}
	try {
		const content = await readPrivateFile(root.handle, leaseName(lease.runId));
		const parsed = JSON.parse(content) as unknown;
		if (
			!isRecord(parsed) ||
			!hasExactKeys(parsed, ["version", "kind", "runId", "token"]) ||
			parsed.version !== FORBIN_RUN_STORE_VERSION ||
			parsed.kind !== "forbin-run-lease" ||
			parsed.runId !== lease.runId ||
			parsed.token !== lease.token ||
			canonicalForbinRunJson(parsed) !== content ||
			forbinRunDigest(parsed) !== lease.leaseDigest
		) {
			return failure(
				"lease.identity-mismatch",
				"Stored lease bytes do not match the exact lease receipt.",
				"terminal",
			);
		}
		return success({ verified: true });
	} catch {
		return failure(
			"lease.unavailable",
			"The exact private lease is unavailable or unsafe.",
			"terminal",
		);
	}
}

async function loadDocument(
	root: OpenedRoot,
	runId: string,
): Promise<
	| { value: LoadedDocument | null }
	| {
			issue: [string, string, ForbinRunStoreIssue["disposition"]];
			value?: never;
	  }
> {
	const name = stateName(runId);
	try {
		const path = anchoredPath(root.handle, name);
		const before = await lstat(path);
		if (!isPrivateCurrentUserFile(before)) {
			return {
				issue: [
					"document.ownership-invalid",
					"Run document must be a private current-user regular file.",
					"terminal",
				],
			};
		}
		const content = await readPrivateFile(root.handle, name);
		let parsed: unknown;
		try {
			parsed = JSON.parse(content);
		} catch {
			return {
				issue: [
					"document.malformed",
					"Run document is not valid canonical JSON.",
					"terminal",
				],
			};
		}
		const document = parseDocument(parsed);
		if (!document || canonicalForbinRunJson(document) !== content) {
			return {
				issue: [
					"document.schema-invalid",
					"Run document must use the exact canonical version-1 schema.",
					"terminal",
				],
			};
		}
		if (document.runId !== runId) {
			return {
				issue: [
					"document.run-identity-mismatch",
					"Stored run document identity does not match its path.",
					"terminal",
				],
			};
		}
		return {
			value: {
				document,
				identity: { dev: before.dev, ino: before.ino },
			},
		};
	} catch (error) {
		if (isErrno(error, "ENOENT")) return { value: null };
		return {
			issue: [
				"document.unavailable",
				"Run document could not be read safely.",
				"terminal",
			],
		};
	}
}

function parseDocument(value: unknown): ForbinRunDocument | null {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"kind",
			"runId",
			"revision",
			"events",
			"stateDigest",
			"nextEffectsDigest",
		]) ||
		value.version !== FORBIN_RUN_STORE_VERSION ||
		value.kind !== "forbin-run-journal" ||
		typeof value.runId !== "string" ||
		!RUN_ID_PATTERN.test(value.runId) ||
		typeof value.revision !== "number" ||
		!Number.isInteger(value.revision) ||
		value.revision <= 0 ||
		!Array.isArray(value.events) ||
		typeof value.stateDigest !== "string" ||
		typeof value.nextEffectsDigest !== "string"
	) {
		return null;
	}
	return value as unknown as ForbinRunDocument;
}

async function statePathStillMatches(
	root: OpenedRoot,
	runId: string,
	loaded: LoadedDocument | null,
): Promise<boolean> {
	try {
		const current = await lstat(anchoredPath(root.handle, stateName(runId)));
		return loaded !== null && sameIdentity(current, loaded.identity);
	} catch (error) {
		return loaded === null && isErrno(error, "ENOENT");
	}
}

async function readPrivateFile(
	root: FileHandle,
	name: string,
): Promise<string> {
	const path = anchoredPath(root, name);
	const before = await lstat(path);
	if (!isPrivateCurrentUserFile(before)) {
		throw new Error("private file ownership check failed");
	}
	const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
	try {
		const opened = await handle.stat();
		if (!isPrivateCurrentUserFile(opened) || !sameIdentity(before, opened)) {
			throw new Error("private file identity changed while opening");
		}
		const content = await handle.readFile("utf8");
		const after = await handle.stat();
		if (!sameIdentity(opened, after)) {
			throw new Error("private file identity changed while reading");
		}
		return content;
	} finally {
		await handle.close();
	}
}

async function openRunRoot(root: string, create: boolean): Promise<OpenedRoot> {
	const components = resolve(root).split(sep).filter(Boolean);
	let handle = await open(
		sep,
		constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW,
	);
	try {
		for (const component of components) {
			const childPath = anchoredPath(handle, component);
			let pathState: Awaited<ReturnType<typeof lstat>>;
			try {
				pathState = await lstat(childPath);
			} catch (error) {
				if (!create || !isErrno(error, "ENOENT")) throw error;
				await mkdir(childPath, { mode: PRIVATE_DIRECTORY_MODE });
				pathState = await lstat(childPath);
			}
			if (pathState.isSymbolicLink() || !pathState.isDirectory()) {
				throw new Error("run root component is not a symlink-free directory");
			}
			const child = await open(
				childPath,
				constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW,
			);
			const openedState = await child.stat();
			if (!sameIdentity(pathState, openedState)) {
				await child.close();
				throw new Error("run root component changed while opening");
			}
			await handle.close();
			handle = child;
		}
		const state = await handle.stat();
		if (
			!state.isDirectory() ||
			(state.mode & 0o077) !== 0 ||
			(typeof process.getuid === "function" && state.uid !== process.getuid())
		) {
			throw new Error("run root must be a private current-user directory");
		}
		return {
			handle,
			identity: { dev: state.dev, ino: state.ino },
		};
	} catch (error) {
		await handle.close();
		throw error;
	}
}

async function rootPathMatches(root: string, identity: FileIdentity) {
	try {
		const current = await openRunRoot(root, false);
		try {
			return sameIdentity(current.identity, identity);
		} finally {
			await current.handle.close();
		}
	} catch {
		return false;
	}
}

async function pathExists(root: FileHandle, name: string): Promise<boolean> {
	try {
		await lstat(anchoredPath(root, name));
		return true;
	} catch (error) {
		if (isErrno(error, "ENOENT")) return false;
		throw error;
	}
}

function anchoredPath(root: FileHandle, name: string) {
	if (name === "" || name === "." || name === ".." || name.includes(sep)) {
		throw new Error("anchored run-store path component is invalid");
	}
	return join("/proc/self/fd", String(root.fd), name);
}

function stateName(runId: string) {
	return `${runId}.json`;
}

function leaseName(runId: string) {
	return `${runId}.lease`;
}

function isPrivateCurrentUserFile(value: {
	isSymbolicLink(): boolean;
	isFile(): boolean;
	mode: number;
	uid: number;
}) {
	return (
		!value.isSymbolicLink() &&
		value.isFile() &&
		(value.mode & 0o077) === 0 &&
		(typeof process.getuid !== "function" || value.uid === process.getuid())
	);
}

function sameIdentity(
	left: { dev: number; ino: number },
	right: { dev: number; ino: number },
) {
	return left.dev === right.dev && left.ino === right.ino;
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]) {
	const actual = Object.keys(value).sort();
	const expected = [...keys].sort();
	return (
		actual.length === expected.length &&
		actual.every((key, index) => key === expected[index])
	);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isErrno(error: unknown, code: string): boolean {
	return (error as NodeJS.ErrnoException).code === code;
}

function success<T>(value: T): ForbinRunStoreResult<T> {
	return {
		version: FORBIN_RUN_STORE_VERSION,
		valid: true,
		value,
		issues: [],
	};
}

function failure<T>(
	code: string,
	message: string,
	disposition: ForbinRunStoreIssue["disposition"],
): ForbinRunStoreResult<T> {
	return {
		version: FORBIN_RUN_STORE_VERSION,
		valid: false,
		value: null,
		issues: [{ code, message, disposition }],
	};
}

/**
 * Production-v2 storage is deliberately additive. The version-1 exports above
 * remain frozen prototype evidence and are never interpreted as this format.
 */
export const FORBIN_PRODUCTION_LEDGER_VERSION = 1;
export const FORBIN_PRODUCTION_LEDGER_RELATIVE_ROOT = ".gb/forbin";
export const FORBIN_PRODUCTION_LEDGER_ASSUMPTIONS = [
	"A move or rename must preserve the worktree and Git common-directory filesystem identities.",
	"A reboot may resume only when the filesystem preserves device and inode identities; otherwise inspection blocks.",
	"The store rejects concurrent appends inside one process; repository-wide live-process exclusion is owned by TASK-88.5.",
	"A copied tree, restored tree with new filesystem identities, or new clone cannot resume an old journal.",
] as const;

export const FORBIN_PRODUCTION_OWNERSHIP_ASSUMPTIONS = [
	"Live ownership requires Linux abstract Unix-domain sockets and Node.js 20.8 or newer.",
	"The kernel releases ownership when the foreground process exits, crashes, or closes its only listening handle.",
	"The abstract endpoint is derived from the linked-worktree repository identity and never creates a filesystem marker.",
	"Ownership is cooperative process exclusion, not authentication against another process running as the same user.",
] as const;

const PRODUCTION_JOURNAL_SUFFIX = ".journal";
const activeProductionAppends = new Set<string>();
const productionOwnershipServer = Symbol("forbin-production-ownership-server");
const activeProductionOwnership = new WeakSet<Server>();

export interface ForbinProductionLedgerIssue {
	code: string;
	message: string;
	disposition: "blocked" | "terminal" | "indeterminate";
}

export type ForbinProductionLedgerResult<T> =
	| {
			version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
			valid: true;
			value: T;
			issues: [];
	  }
	| {
			version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
			valid: false;
			value: null;
			issues: ForbinProductionLedgerIssue[];
	  };

export interface ForbinProductionLedgerReceipt {
	version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
	kind: "forbin-production-ledger-receipt";
	runId: string;
	repositoryIdentityDigest: string;
	journalDevice: number;
	journalInode: number;
	byteLength: number;
	recordCount: number;
	tailRecordDigest: string;
	journalDigest: string;
}

export interface ForbinProductionLedgerInspection {
	runId: string;
	repositoryIdentityDigest: string;
	events: ForbinProductionRunEvent[];
	replay: Extract<
		ReturnType<typeof replayForbinProductionRun>,
		{ valid: true }
	>;
	receipt: ForbinProductionLedgerReceipt;
}

export interface ForbinProductionLedgerOptions {
	beforeAppend?: () => Promise<void>;
	afterWriteBeforeSync?: () => Promise<void>;
	afterSync?: () => Promise<void>;
}

export interface ForbinProductionRepositoryIdentity {
	version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
	kind: "forbin-production-repository-identity";
	repositoryRoot: string;
	repositoryIdentityDigest: string;
}

export interface ForbinProductionRepositoryOwnership {
	version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
	kind: "forbin-production-repository-ownership";
	repositoryRoot: string;
	repositoryIdentityDigest: string;
	endpoint: string;
	isActive(): boolean;
	release(): Promise<void>;
}

interface InternalForbinProductionRepositoryOwnership
	extends ForbinProductionRepositoryOwnership {
	[productionOwnershipServer]: Server;
}

export interface ForbinProductionOwnershipOptions {
	signal?: AbortSignal;
}

export interface ForbinProductionOutstandingEffectSummary {
	effectId: string;
	taskId: string | null;
	kind: string;
	writeCapable: boolean;
	status: string;
	sessionId: string | null;
	messageId: string | null;
}

export interface ForbinProductionRunSummary {
	runId: string;
	integrity: "valid" | "corrupt";
	issues: ForbinProductionLedgerIssue[];
	repositoryIdentityDigest: string | null;
	requestedTaskIds: string[];
	modes:
		| import("./forbin-production-run-protocol.js").ForbinProductionRunModes
		| null;
	phase: {
		stage: string;
		gate: string;
		cursor: string;
		awaiting: string | null;
	} | null;
	disposition: {
		kind: "terminal" | "paused" | "active" | "unresolved";
		outcome: string | null;
		reconciled: boolean;
	} | null;
	outstandingEffects: ForbinProductionOutstandingEffectSummary[];
	overlapBlockers: string[];
	worker: {
		sessionId: string | null;
		messageId: string | null;
		status: string;
		lifecycle?: ForbinProductionRunState["worker"]["lifecycle"];
	} | null;
	parentSessionId: string | null;
	recoveryEvidence: Array<{
		recoveryId: string;
		transition: string;
		disposition: string;
		inputDigest: string;
		attempt: number;
		limit: number | null;
	}>;
	runRelationships: ForbinProductionRunRelationship[];
	receipt: ForbinProductionLedgerReceipt | null;
}

export interface ForbinProductionRunInventory {
	version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
	kind: "forbin-production-run-inventory";
	repositoryIdentityDigest: string;
	runs: ForbinProductionRunSummary[];
	unexpectedEntries: string[];
	inventoryDigest: string;
}

export interface ForbinProductionRunValidation {
	version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
	kind: "forbin-production-run-validation";
	repositoryIdentityDigest: string;
	status: "valid" | "invalid";
	runs: Array<{
		runId: string;
		integrity: "valid" | "corrupt";
		issueCodes: string[];
	}>;
	unexpectedEntries: string[];
	inventoryDigest: string;
	validationDigest: string;
}

export interface ForbinProductionCleanupCandidate {
	runId: string;
	eligible: boolean;
	reasons: string[];
	referencedByRunIds: string[];
	supersededByRunIds: string[];
	receipt: ForbinProductionLedgerReceipt | null;
}

export interface ForbinProductionCleanupPreview {
	version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
	kind: "forbin-production-cleanup-preview";
	repositoryIdentityDigest: string;
	inventoryDigest: string;
	referenceGraphDigest: string;
	candidate: ForbinProductionCleanupCandidate;
	previewDigest: string;
}

export interface ForbinProductionCleanupResult {
	version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
	kind: "forbin-production-cleanup-result";
	deletedRunId: string;
	consumedJournalDigest: string;
	previewDigest: string;
}

/** @deprecated Use the cleanup names; retained for source compatibility. */
export type ForbinProductionDeletionCandidate =
	ForbinProductionCleanupCandidate;
/** @deprecated Use the cleanup names; retained for source compatibility. */
export type ForbinProductionDeletionPreview = ForbinProductionCleanupPreview;
/** @deprecated Use the cleanup names; retained for source compatibility. */
export type ForbinProductionDeletionResult = ForbinProductionCleanupResult;

interface ForbinProductionLedgerRecordBody {
	version: typeof FORBIN_PRODUCTION_LEDGER_VERSION;
	kind: "forbin-production-ledger-record";
	runId: string;
	sequence: number;
	repositoryIdentityDigest: string;
	previousRecordDigest: string | null;
	eventDigest: string;
	event: ForbinProductionRunEvent;
}

interface ForbinProductionLedgerRecord
	extends ForbinProductionLedgerRecordBody {
	recordDigest: string;
}

interface OpenedProductionLedgerRoot {
	rootPath: string;
	boundRootPath: string;
	identity: FileIdentity;
	handle: FileHandle;
	repositoryIdentityDigest: string;
}

class ProductionLedgerError extends Error {
	constructor(
		readonly code: string,
		message: string,
		readonly disposition: ForbinProductionLedgerIssue["disposition"] = "terminal",
	) {
		super(message);
	}
}

export async function prepareForbinProductionLedger(
	repositoryRoot: string,
): Promise<ForbinProductionLedgerResult<ForbinProductionRepositoryIdentity>> {
	let opened: OpenedProductionLedgerRoot | null = null;
	try {
		opened = await openProductionLedgerRoot(repositoryRoot, true);
		return productionSuccess({
			version: FORBIN_PRODUCTION_LEDGER_VERSION,
			kind: "forbin-production-repository-identity",
			repositoryRoot: resolve(repositoryRoot),
			repositoryIdentityDigest: opened.repositoryIdentityDigest,
		});
	} catch (error) {
		return productionFailureFrom(error, "root.prepare-failed");
	} finally {
		await opened?.handle.close();
	}
}

export async function acquireForbinProductionRepositoryOwnership(
	repositoryRoot: string,
	options: ForbinProductionOwnershipOptions = {},
): Promise<ForbinProductionLedgerResult<ForbinProductionRepositoryOwnership>> {
	if (process.platform !== "linux") {
		return productionFailure(
			"ownership.platform-unsupported",
			"Live process ownership requires Linux abstract Unix-domain sockets.",
			"blocked",
		);
	}
	const [major, minor] = process.versions.node.split(".").map(Number);
	if (!major || major < 20 || (major === 20 && (minor ?? 0) < 8)) {
		return productionFailure(
			"ownership.runtime-unsupported",
			"Live process ownership requires Node.js 20.8 or newer.",
			"blocked",
		);
	}
	if (options.signal?.aborted) {
		return productionFailure(
			"ownership.cancelled",
			"The launching invocation was already cancelled.",
			"blocked",
		);
	}

	let opened: OpenedProductionLedgerRoot | null = null;
	let server: Server | null = null;
	try {
		opened = await openProductionLedgerRoot(repositoryRoot, true);
		const repositoryRootPath = resolve(repositoryRoot);
		const repositoryIdentityDigest = opened.repositoryIdentityDigest;
		const endpointName = `ghostbox-forbin-${repositoryIdentityDigest}`;
		if (Buffer.byteLength(endpointName) > 107) {
			throw new ProductionLedgerError(
				"ownership.endpoint-too-long",
				"The derived abstract Unix-domain socket endpoint exceeds the Linux limit.",
			);
		}
		const endpoint = `\0${endpointName}`;
		server = createServer((socket) => socket.destroy());
		await new Promise<void>((complete, reject) => {
			const onError = (error: Error) => {
				server?.off("listening", onListening);
				reject(error);
			};
			const onListening = () => {
				server?.off("error", onError);
				complete();
			};
			server?.once("error", onError);
			server?.once("listening", onListening);
			server?.listen(endpoint);
		});

		const ownedServer = server;
		activeProductionOwnership.add(ownedServer);
		let released = false;
		let abortListener: (() => void) | null = null;
		const release = async () => {
			if (released) return;
			released = true;
			activeProductionOwnership.delete(ownedServer);
			if (abortListener) {
				options.signal?.removeEventListener("abort", abortListener);
			}
			if (!ownedServer.listening) return;
			await new Promise<void>((complete) => {
				ownedServer.close(() => complete());
			});
		};
		ownedServer.once("close", () => {
			released = true;
			activeProductionOwnership.delete(ownedServer);
			if (abortListener) {
				options.signal?.removeEventListener("abort", abortListener);
			}
		});
		ownedServer.on("error", () => {
			activeProductionOwnership.delete(ownedServer);
			ownedServer.close();
		});
		abortListener = () => {
			void release();
		};
		options.signal?.addEventListener("abort", abortListener, { once: true });

		const ownership: InternalForbinProductionRepositoryOwnership = {
			version: FORBIN_PRODUCTION_LEDGER_VERSION,
			kind: "forbin-production-repository-ownership",
			repositoryRoot: repositoryRootPath,
			repositoryIdentityDigest,
			endpoint: `@${endpointName}`,
			isActive: () => !released && activeProductionOwnership.has(ownedServer),
			release,
			[productionOwnershipServer]: ownedServer,
		};
		return productionSuccess(ownership);
	} catch (error) {
		if (server?.listening) server.close();
		if (isErrno(error, "EADDRINUSE")) {
			return productionFailure(
				"ownership.already-held",
				"Another live foreground controller owns this repository identity.",
				"blocked",
			);
		}
		return productionFailureFrom(error, "ownership.acquire-failed");
	} finally {
		await opened?.handle.close();
	}
}

export async function listForbinProductionRuns(
	repositoryRoot: string,
): Promise<ForbinProductionLedgerResult<ForbinProductionRunInventory>> {
	let opened: OpenedProductionLedgerRoot | null = null;
	try {
		opened = await openProductionLedgerRoot(repositoryRoot, false);
		const entries = await readdir(opened.rootPath, { withFileTypes: true });
		const runIds: string[] = [];
		const unexpectedEntries: string[] = [];
		for (const entry of entries) {
			if (
				entry.isFile() &&
				entry.name.endsWith(PRODUCTION_JOURNAL_SUFFIX) &&
				RUN_ID_PATTERN.test(
					entry.name.slice(0, -PRODUCTION_JOURNAL_SUFFIX.length),
				)
			) {
				runIds.push(entry.name.slice(0, -PRODUCTION_JOURNAL_SUFFIX.length));
			} else {
				unexpectedEntries.push(entry.name);
			}
		}
		runIds.sort();
		unexpectedEntries.sort();
		const runs: ForbinProductionRunSummary[] = [];
		for (const runId of runIds) {
			try {
				runs.push(
					summarizeProductionRun(await loadProductionJournal(opened, runId)),
				);
			} catch (error) {
				runs.push({
					runId,
					integrity: "corrupt",
					issues: [productionIssueFrom(error, "inspection.unavailable")],
					repositoryIdentityDigest: null,
					requestedTaskIds: [],
					modes: null,
					phase: null,
					disposition: null,
					outstandingEffects: [],
					overlapBlockers: [],
					worker: null,
					parentSessionId: null,
					recoveryEvidence: [],
					runRelationships: [],
					receipt: null,
				});
			}
		}
		const body = {
			version:
				FORBIN_PRODUCTION_LEDGER_VERSION as typeof FORBIN_PRODUCTION_LEDGER_VERSION,
			kind: "forbin-production-run-inventory" as const,
			repositoryIdentityDigest: opened.repositoryIdentityDigest,
			runs,
			unexpectedEntries,
		};
		return productionSuccess({
			...body,
			inventoryDigest: forbinProductionRunDigest(body),
		});
	} catch (error) {
		return productionFailureFrom(error, "inventory.unavailable");
	} finally {
		await opened?.handle.close();
	}
}

export async function showForbinProductionRun(
	repositoryRoot: string,
	runId: string,
): Promise<ForbinProductionLedgerResult<ForbinProductionRunSummary>> {
	if (!RUN_ID_PATTERN.test(runId)) {
		return productionFailure(
			"inspection.run-id-invalid",
			"Run ID must be a safe bounded filename identity.",
			"terminal",
		);
	}
	const inventory = await listForbinProductionRuns(repositoryRoot);
	if (!inventory.valid) return inventory;
	const run = inventory.value.runs.find(
		(candidate) => candidate.runId === runId,
	);
	return run
		? productionSuccess(run)
		: productionFailure(
				"journal.missing",
				"No durable production journal exists for this run.",
				"blocked",
			);
}

export async function validateForbinProductionRuns(
	repositoryRoot: string,
): Promise<ForbinProductionLedgerResult<ForbinProductionRunValidation>> {
	const inventory = await listForbinProductionRuns(repositoryRoot);
	if (!inventory.valid) return inventory;
	const relationshipIssues = productionRelationshipIssues(inventory.value);
	const body = {
		version:
			FORBIN_PRODUCTION_LEDGER_VERSION as typeof FORBIN_PRODUCTION_LEDGER_VERSION,
		kind: "forbin-production-run-validation" as const,
		repositoryIdentityDigest: inventory.value.repositoryIdentityDigest,
		status:
			inventory.value.unexpectedEntries.length === 0 &&
			inventory.value.runs.every((run) => run.integrity === "valid") &&
			relationshipIssues.size === 0
				? ("valid" as const)
				: ("invalid" as const),
		runs: inventory.value.runs.map((run) => ({
			runId: run.runId,
			integrity: run.integrity,
			issueCodes: [
				...run.issues.map((issue) => issue.code),
				...(relationshipIssues.get(run.runId) ?? []),
			].sort(),
		})),
		unexpectedEntries: [...inventory.value.unexpectedEntries],
		inventoryDigest: inventory.value.inventoryDigest,
	};
	return productionSuccess({
		...body,
		validationDigest: forbinProductionRunDigest(body),
	});
}

export async function previewForbinProductionRunCleanup(
	repositoryRoot: string,
	runId: string,
): Promise<ForbinProductionLedgerResult<ForbinProductionCleanupPreview>> {
	if (!RUN_ID_PATTERN.test(runId)) {
		return productionFailure(
			"cleanup.selection-invalid",
			"Cleanup preview requires one exact safe run ID.",
			"terminal",
		);
	}
	const inventory = await listForbinProductionRuns(repositoryRoot);
	if (!inventory.valid) return inventory;
	const run = inventory.value.runs.find((value) => value.runId === runId);
	const reasons: string[] = [];
	const referencedByRunIds: string[] = [];
	const supersededByRunIds: string[] = [];
	if (inventory.value.unexpectedEntries.length > 0)
		reasons.push("repository-unexpected-entries");
	if (
		inventory.value.runs.some((candidate) => candidate.integrity === "corrupt")
	)
		reasons.push("reference-proof-incomplete");
	if (productionRelationshipIssues(inventory.value).size > 0)
		reasons.push("reference-proof-incomplete");
	if (!run) reasons.push("journal-missing");
	if (run?.integrity === "corrupt") reasons.push("journal-corrupt");
	if (run?.disposition?.kind !== "terminal") reasons.push("run-non-terminal");
	if (run?.disposition?.reconciled !== true) reasons.push("run-unreconciled");
	if ((run?.outstandingEffects.length ?? 0) > 0)
		reasons.push("outstanding-effects");
	if ((run?.overlapBlockers.length ?? 0) > 0) reasons.push("overlap-blocked");
	for (const source of inventory.value.runs) {
		for (const relationship of source.runRelationships) {
			if (relationship.runId !== runId) continue;
			if (relationship.journalDigest !== run?.receipt?.journalDigest) {
				reasons.push("relationship-target-mismatch");
				continue;
			}
			if (
				relationship.relation === "supersedes" &&
				source.disposition?.kind === "terminal" &&
				source.disposition.outcome === "done" &&
				source.disposition.reconciled
			) {
				supersededByRunIds.push(source.runId);
			} else {
				referencedByRunIds.push(source.runId);
			}
		}
	}
	referencedByRunIds.sort();
	supersededByRunIds.sort();
	if (referencedByRunIds.length > 0) reasons.push("run-referenced");
	if (
		run?.disposition?.outcome === "blocked" &&
		supersededByRunIds.length === 0
	)
		reasons.push("blocked-run-not-superseded");
	const candidate = {
		runId,
		eligible: reasons.length === 0,
		reasons: [...new Set(reasons)].sort(),
		referencedByRunIds,
		supersededByRunIds,
		receipt: run?.receipt ?? null,
	};
	const referenceGraph = inventory.value.runs.map((source) => ({
		runId: source.runId,
		integrity: source.integrity,
		runRelationships: source.runRelationships,
	}));
	const body = {
		version:
			FORBIN_PRODUCTION_LEDGER_VERSION as typeof FORBIN_PRODUCTION_LEDGER_VERSION,
		kind: "forbin-production-cleanup-preview" as const,
		repositoryIdentityDigest: inventory.value.repositoryIdentityDigest,
		inventoryDigest: inventory.value.inventoryDigest,
		referenceGraphDigest: forbinProductionRunDigest(referenceGraph),
		candidate,
	};
	return productionSuccess({
		...body,
		previewDigest: forbinProductionRunDigest(body),
	});
}

function productionRelationshipIssues(
	inventory: ForbinProductionRunInventory,
): Map<string, string[]> {
	const issues = new Map<string, string[]>();
	const add = (runId: string, code: string) => {
		const current = issues.get(runId) ?? [];
		if (!current.includes(code)) current.push(code);
		issues.set(runId, current);
	};
	for (const source of inventory.runs) {
		if (source.integrity !== "valid") continue;
		for (const relationship of source.runRelationships) {
			const target = inventory.runs.find(
				(candidate) => candidate.runId === relationship.runId,
			);
			if (!target) {
				const preservedSuccessfulSupersession =
					relationship.relation === "supersedes" &&
					source.disposition?.kind === "terminal" &&
					source.disposition.outcome === "done" &&
					source.disposition.reconciled;
				if (!preservedSuccessfulSupersession)
					add(source.runId, "relationship.target-missing");
				continue;
			}
			if (
				target.integrity !== "valid" ||
				target.receipt?.journalDigest !== relationship.journalDigest
			)
				add(source.runId, "relationship.target-mismatch");
		}
	}
	return issues;
}

/** @deprecated Use previewForbinProductionRunCleanup. */
export async function previewForbinProductionRunDeletion(
	repositoryRoot: string,
	runIds: string[],
): Promise<ForbinProductionLedgerResult<ForbinProductionCleanupPreview>> {
	if (runIds.length !== 1)
		return productionFailure(
			"cleanup.selection-invalid",
			"Stable cleanup accepts exactly one run per fresh preview.",
			"terminal",
		);
	return previewForbinProductionRunCleanup(repositoryRoot, runIds[0] as string);
}

export async function cleanupForbinProductionRun(
	repositoryRoot: string,
	input: unknown,
): Promise<ForbinProductionLedgerResult<ForbinProductionCleanupResult>> {
	if (!isProductionCleanupPreview(input)) {
		return productionFailure(
			"cleanup.preview-malformed",
			"Cleanup requires one exact versioned preview value.",
			"terminal",
		);
	}
	const preview = input;
	const { previewDigest, ...previewBody } = preview;
	if (
		previewDigest !== forbinProductionRunDigest(previewBody) ||
		!preview.candidate.eligible
	) {
		return productionFailure(
			"cleanup.preview-ineligible",
			"Cleanup requires an exact eligible preview.",
			"blocked",
		);
	}
	const ownership =
		await acquireForbinProductionRepositoryOwnership(repositoryRoot);
	if (!ownership.valid) return ownership;
	try {
		const current = await previewForbinProductionRunCleanup(
			repositoryRoot,
			preview.candidate.runId,
		);
		if (
			!current.valid ||
			canonicalForbinProductionRunJson(current.value) !==
				canonicalForbinProductionRunJson(preview)
		) {
			return productionFailure(
				"cleanup.preview-stale",
				"The exact preview no longer matches current journal evidence.",
				"blocked",
			);
		}
		let opened: OpenedProductionLedgerRoot | null = null;
		try {
			opened = await openProductionLedgerRoot(repositoryRoot, false);
			const candidate = current.value.candidate;
			if (!ownership.value.isActive()) {
				throw new ProductionLedgerError(
					"cleanup.ownership-lost",
					"Repository ownership was lost before deletion completed.",
					"indeterminate",
				);
			}
			const inspection = await loadProductionJournal(opened, candidate.runId);
			if (
				candidate.receipt === null ||
				!sameProductionReceipt(candidate.receipt, inspection.receipt)
			) {
				throw new ProductionLedgerError(
					"cleanup.journal-raced",
					"A deletion candidate changed after its exact preview.",
					"blocked",
				);
			}
			await rm(productionJournalPath(opened.rootPath, candidate.runId));
			await opened.handle.sync();
			try {
				await stat(productionJournalPath(opened.rootPath, candidate.runId));
				throw new ProductionLedgerError(
					"cleanup.absence-unproven",
					"The journal remained present after cleanup.",
					"indeterminate",
				);
			} catch (error) {
				if (!isErrno(error, "ENOENT")) throw error;
			}
			return productionSuccess({
				version: FORBIN_PRODUCTION_LEDGER_VERSION,
				kind: "forbin-production-cleanup-result",
				deletedRunId: candidate.runId,
				consumedJournalDigest: candidate.receipt.journalDigest,
				previewDigest: current.value.previewDigest,
			});
		} finally {
			await opened?.handle.close();
		}
	} catch (error) {
		return productionFailureFrom(error, "cleanup.failed");
	} finally {
		await ownership.value.release();
	}
}

/** @deprecated Use cleanupForbinProductionRun. */
export async function deleteForbinProductionRuns(
	repositoryRoot: string,
	input: unknown,
): Promise<ForbinProductionLedgerResult<ForbinProductionCleanupResult>> {
	return cleanupForbinProductionRun(repositoryRoot, input);
}

function isProductionCleanupPreview(
	value: unknown,
): value is ForbinProductionCleanupPreview {
	if (
		!isRecord(value) ||
		!hasExactKeys(value, [
			"version",
			"kind",
			"repositoryIdentityDigest",
			"inventoryDigest",
			"referenceGraphDigest",
			"candidate",
			"previewDigest",
		]) ||
		value.version !== FORBIN_PRODUCTION_LEDGER_VERSION ||
		value.kind !== "forbin-production-cleanup-preview" ||
		typeof value.repositoryIdentityDigest !== "string" ||
		typeof value.inventoryDigest !== "string" ||
		typeof value.referenceGraphDigest !== "string" ||
		typeof value.previewDigest !== "string" ||
		!isRecord(value.candidate)
	) {
		return false;
	}
	const candidate = value.candidate;
	return (
		hasExactKeys(candidate, [
			"runId",
			"eligible",
			"reasons",
			"referencedByRunIds",
			"supersededByRunIds",
			"receipt",
		]) &&
		typeof candidate.runId === "string" &&
		RUN_ID_PATTERN.test(candidate.runId) &&
		typeof candidate.eligible === "boolean" &&
		Array.isArray(candidate.reasons) &&
		candidate.reasons.every((reason) => typeof reason === "string") &&
		Array.isArray(candidate.referencedByRunIds) &&
		candidate.referencedByRunIds.every(
			(runId) => typeof runId === "string" && RUN_ID_PATTERN.test(runId),
		) &&
		Array.isArray(candidate.supersededByRunIds) &&
		candidate.supersededByRunIds.every(
			(runId) => typeof runId === "string" && RUN_ID_PATTERN.test(runId),
		) &&
		(candidate.receipt === null || isRecord(candidate.receipt))
	);
}

export async function inspectForbinProductionRun(
	repositoryRoot: string,
	runId: string,
): Promise<ForbinProductionLedgerResult<ForbinProductionLedgerInspection>> {
	if (!RUN_ID_PATTERN.test(runId)) {
		return productionFailure(
			"inspection.run-id-invalid",
			"Run ID must be a safe bounded filename identity.",
			"terminal",
		);
	}
	let opened: OpenedProductionLedgerRoot | null = null;
	try {
		opened = await openProductionLedgerRoot(repositoryRoot, false);
		return productionSuccess(await loadProductionJournal(opened, runId));
	} catch (error) {
		return productionFailureFrom(error, "inspection.unavailable");
	} finally {
		await opened?.handle.close();
	}
}

export async function appendForbinProductionRunEvent(
	repositoryRoot: string,
	event: ForbinProductionRunEvent,
	expected: ForbinProductionLedgerReceipt | null,
	ownership: ForbinProductionRepositoryOwnership,
	options: ForbinProductionLedgerOptions = {},
): Promise<ForbinProductionLedgerResult<ForbinProductionLedgerInspection>> {
	if (!RUN_ID_PATTERN.test(event.runId)) {
		return productionFailure(
			"append.run-id-invalid",
			"Run ID must be a safe bounded filename identity.",
			"terminal",
		);
	}
	if (!validProductionOwnership(repositoryRoot, ownership)) {
		return productionFailure(
			"append.ownership-required",
			"A live repository ownership handle is required for every production append.",
			"blocked",
		);
	}
	const appendKey = `${resolve(repositoryRoot)}\0${event.runId}`;
	if (activeProductionAppends.has(appendKey)) {
		return productionFailure(
			"append.concurrent",
			"Another append is already active for this run at the store boundary.",
			"blocked",
		);
	}
	activeProductionAppends.add(appendKey);
	let opened: OpenedProductionLedgerRoot | null = null;
	try {
		opened = await openProductionLedgerRoot(repositoryRoot, true);
		const current = await loadProductionJournalIfPresent(opened, event.runId);
		if (current === null) {
			if (expected !== null) {
				throw new ProductionLedgerError(
					"append.history-missing",
					"The expected journal is missing; history is never recreated as clean state.",
					"blocked",
				);
			}
			if (event.sequence !== 1 || event.type !== "run.started") {
				throw new ProductionLedgerError(
					"append.initial-event-invalid",
					"A new production journal must begin with its exact run.started event.",
				);
			}
		} else {
			if (
				expected === null ||
				!sameProductionReceipt(expected, current.receipt)
			) {
				throw new ProductionLedgerError(
					"append.prefix-conflict",
					"Append requires an exact fresh read-only journal receipt.",
					"blocked",
				);
			}
		}

		const events = [...(current?.events ?? []), structuredClone(event)];
		const replay = replayForbinProductionRun(events);
		if (!replay.valid) {
			throw new ProductionLedgerError(
				"append.replay-invalid",
				"The appended event must extend the exact deterministic production history.",
			);
		}
		if (
			events[0]?.type !== "run.started" ||
			events[0].payload.repositoryIdentityDigest !==
				opened.repositoryIdentityDigest
		) {
			throw new ProductionLedgerError(
				"append.repository-identity-mismatch",
				"The run identity does not belong to this exact working tree.",
				"blocked",
			);
		}

		const body: ForbinProductionLedgerRecordBody = {
			version: FORBIN_PRODUCTION_LEDGER_VERSION,
			kind: "forbin-production-ledger-record",
			runId: event.runId,
			sequence: event.sequence,
			repositoryIdentityDigest: opened.repositoryIdentityDigest,
			previousRecordDigest: current?.receipt.tailRecordDigest ?? null,
			eventDigest: forbinProductionEventDigest(event),
			event: structuredClone(event),
		};
		const record: ForbinProductionLedgerRecord = {
			...body,
			recordDigest: forbinProductionRunDigest(body),
		};
		const line = `${canonicalForbinProductionRunJson(record)}\n`;
		const path = productionJournalPath(opened.rootPath, event.runId);
		await options.beforeAppend?.();
		if (!validProductionOwnership(repositoryRoot, ownership)) {
			throw new ProductionLedgerError(
				"append.ownership-lost",
				"Repository ownership was lost before the append write boundary.",
				"blocked",
			);
		}
		if (!(await rootPathMatches(opened.boundRootPath, opened.identity))) {
			throw new ProductionLedgerError(
				"append.root-raced",
				"The private ledger root changed after validation.",
			);
		}
		const handle = await open(
			path,
			current === null
				? constants.O_WRONLY |
						constants.O_CREAT |
						constants.O_EXCL |
						constants.O_NOFOLLOW
				: constants.O_WRONLY | constants.O_APPEND | constants.O_NOFOLLOW,
			PRIVATE_FILE_MODE,
		);
		try {
			const state = await handle.stat();
			if (!isPrivateCurrentUserFile(state)) {
				throw new ProductionLedgerError(
					"append.journal-unsafe",
					"Run journal must remain a private current-user regular file.",
				);
			}
			if (
				current !== null &&
				(state.dev !== current.receipt.journalDevice ||
					state.ino !== current.receipt.journalInode ||
					state.size !== current.receipt.byteLength)
			) {
				throw new ProductionLedgerError(
					"append.journal-raced",
					"Journal identity or exact append offset changed after inspection.",
					"blocked",
				);
			}
			const written = await handle.write(line, null, "utf8");
			if (written.bytesWritten !== Buffer.byteLength(line)) {
				throw new ProductionLedgerError(
					"append.torn-write",
					"The canonical record write was incomplete; inspection is required.",
					"indeterminate",
				);
			}
			await options.afterWriteBeforeSync?.();
			await handle.sync();
			await options.afterSync?.();
		} finally {
			await handle.close();
		}
		await opened.handle.sync();
		if (!(await rootPathMatches(opened.boundRootPath, opened.identity))) {
			throw new ProductionLedgerError(
				"append.root-raced",
				"The private ledger root changed while the record was committed.",
				"indeterminate",
			);
		}
		return productionSuccess(await loadProductionJournal(opened, event.runId));
	} catch (error) {
		return productionFailureFrom(error, "append.outcome-indeterminate");
	} finally {
		await opened?.handle.close();
		activeProductionAppends.delete(appendKey);
	}
}

export async function appendForbinProductionRecoveryDisposition(
	repositoryRoot: string,
	event: ForbinProductionRunEvent,
	inspection: ForbinProductionLedgerReceipt,
	ownership: ForbinProductionRepositoryOwnership,
	options: ForbinProductionLedgerOptions = {},
): Promise<ForbinProductionLedgerResult<ForbinProductionLedgerInspection>> {
	if (event.type !== "recovery.disposition-recorded") {
		return productionFailure(
			"recovery.event-invalid",
			"Manual recovery may append only a typed recovery disposition.",
			"terminal",
		);
	}
	return appendForbinProductionRunEvent(
		repositoryRoot,
		event,
		inspection,
		ownership,
		options,
	);
}

async function openProductionLedgerRoot(
	repositoryRoot: string,
	create: boolean,
): Promise<OpenedProductionLedgerRoot> {
	const requested = resolve(repositoryRoot);
	let physicalRoot: string;
	try {
		physicalRoot = await realpath(requested);
	} catch {
		throw new ProductionLedgerError(
			"root.repository-unavailable",
			"Repository root is unavailable.",
		);
	}
	if (physicalRoot !== requested) {
		throw new ProductionLedgerError(
			"root.repository-symlinked",
			"Repository root must be addressed by its exact physical path.",
		);
	}
	const gitRoot = await runGit(physicalRoot, ["rev-parse", "--show-toplevel"]);
	if (gitRoot.code !== 0 || resolve(gitRoot.stdout.trim()) !== physicalRoot) {
		throw new ProductionLedgerError(
			"root.not-git-root",
			"Production journals may exist only under the exact Git worktree root.",
		);
	}
	const gbPath = join(physicalRoot, ".gb");
	const ledgerPath = join(physicalRoot, ".gb", "forbin");
	await validateProductionDirectoryIfPresent(gbPath, false);
	await validateProductionDirectoryIfPresent(ledgerPath, false);
	const tracked = await runGit(physicalRoot, [
		"ls-files",
		"--",
		FORBIN_PRODUCTION_LEDGER_RELATIVE_ROOT,
	]);
	if (tracked.code !== 0 || tracked.stdout.trim() !== "") {
		throw new ProductionLedgerError(
			"root.tracked-path-conflict",
			"The private .gb/forbin subtree must contain no tracked paths.",
		);
	}
	const ignored = await runGit(physicalRoot, [
		"check-ignore",
		"--quiet",
		"--no-index",
		"--",
		`${FORBIN_PRODUCTION_LEDGER_RELATIVE_ROOT}/.ghostbox-ignore-check`,
	]);
	if (ignored.code !== 0) {
		throw new ProductionLedgerError(
			"root.not-ignored",
			"The exact .gb/forbin subtree must be ignored before runtime state is created.",
			"blocked",
		);
	}

	let anchored: OpenedRoot;
	try {
		anchored = await openRunRoot(ledgerPath, create);
	} catch (error) {
		if (isErrno(error, "ENOENT")) {
			throw new ProductionLedgerError(
				"root.missing",
				"The private production ledger root does not exist.",
				"blocked",
			);
		}
		throw error;
	}
	const handle = anchored.handle;
	try {
		const state = await handle.stat();
		if (!isPrivateCurrentUserDirectory(state)) {
			throw new ProductionLedgerError(
				"root.ledger-ownership-invalid",
				"The .gb/forbin root must be a private current-user directory.",
			);
		}
		const repositoryIdentityDigest =
			await productionRepositoryIdentity(physicalRoot);
		return {
			rootPath: join("/proc/self/fd", String(handle.fd)),
			boundRootPath: ledgerPath,
			identity: anchored.identity,
			handle,
			repositoryIdentityDigest,
		};
	} catch (error) {
		await handle.close();
		throw error;
	}
}

async function validateProductionDirectoryIfPresent(
	path: string,
	privateDirectory: boolean,
) {
	try {
		const state = await lstat(path);
		if (
			state.isSymbolicLink() ||
			!state.isDirectory() ||
			(typeof process.getuid === "function" &&
				state.uid !== process.getuid()) ||
			(privateDirectory && (state.mode & 0o077) !== 0)
		) {
			throw new ProductionLedgerError(
				"root.path-collision",
				"The private ledger path collides with an unsafe, non-owned, or non-private entry.",
			);
		}
	} catch (error) {
		if (isErrno(error, "ENOENT")) return;
		throw error;
	}
}

async function productionRepositoryIdentity(repositoryRoot: string) {
	const common = await runGit(repositoryRoot, [
		"rev-parse",
		"--git-common-dir",
	]);
	if (common.code !== 0 || common.stdout.trim() === "") {
		throw new ProductionLedgerError(
			"root.git-identity-unavailable",
			"Git common-directory identity is unavailable.",
		);
	}
	const commonPath = await realpath(
		resolve(repositoryRoot, common.stdout.trim()),
	);
	const [worktree, git] = await Promise.all([
		stat(repositoryRoot),
		stat(commonPath),
	]);
	return forbinProductionRunDigest({
		kind: "forbin-production-repository-identity",
		worktreeDevice: worktree.dev,
		worktreeInode: worktree.ino,
		gitCommonDevice: git.dev,
		gitCommonInode: git.ino,
	});
}

async function loadProductionJournalIfPresent(
	root: OpenedProductionLedgerRoot,
	runId: string,
): Promise<ForbinProductionLedgerInspection | null> {
	try {
		return await loadProductionJournal(root, runId);
	} catch (error) {
		if (
			error instanceof ProductionLedgerError &&
			error.code === "journal.missing"
		) {
			return null;
		}
		throw error;
	}
}

async function loadProductionJournal(
	root: OpenedProductionLedgerRoot,
	runId: string,
): Promise<ForbinProductionLedgerInspection> {
	const path = productionJournalPath(root.rootPath, runId);
	let before: Awaited<ReturnType<typeof lstat>>;
	try {
		before = await lstat(path);
	} catch (error) {
		if (isErrno(error, "ENOENT")) {
			throw new ProductionLedgerError(
				"journal.missing",
				"No durable production journal exists for this run.",
				"blocked",
			);
		}
		throw error;
	}
	if (!isPrivateCurrentUserFile(before)) {
		throw new ProductionLedgerError(
			"journal.ownership-invalid",
			"Run journal must be a private current-user regular file.",
		);
	}
	const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
	try {
		const opened = await handle.stat();
		if (!isPrivateCurrentUserFile(opened) || !sameIdentity(before, opened)) {
			throw new ProductionLedgerError(
				"journal.identity-raced",
				"Run journal identity changed while it was opened.",
			);
		}
		const content = await handle.readFile("utf8");
		const after = await handle.stat();
		if (!sameIdentity(opened, after) || opened.size !== after.size) {
			throw new ProductionLedgerError(
				"journal.read-raced",
				"Run journal changed during read-only inspection.",
				"blocked",
			);
		}
		const records = parseProductionJournal(content, runId);
		const events = records.map((record) => record.event);
		const replay = replayForbinProductionRun(events);
		if (!replay.valid) {
			throw new ProductionLedgerError(
				"journal.replay-invalid",
				"Stored production history fails deterministic protocol replay.",
			);
		}
		if (
			records.some(
				(record) =>
					record.repositoryIdentityDigest !== root.repositoryIdentityDigest,
			) ||
			events[0]?.type !== "run.started" ||
			events[0].payload.repositoryIdentityDigest !==
				root.repositoryIdentityDigest
		) {
			throw new ProductionLedgerError(
				"journal.repository-identity-mismatch",
				"Journal belongs to a different working tree or clone.",
				"blocked",
			);
		}
		const tail = records.at(-1);
		if (!tail) throw new Error("production journal unexpectedly empty");
		return {
			runId,
			repositoryIdentityDigest: root.repositoryIdentityDigest,
			events,
			replay,
			receipt: {
				version: FORBIN_PRODUCTION_LEDGER_VERSION,
				kind: "forbin-production-ledger-receipt",
				runId,
				repositoryIdentityDigest: root.repositoryIdentityDigest,
				journalDevice: opened.dev,
				journalInode: opened.ino,
				byteLength: opened.size,
				recordCount: records.length,
				tailRecordDigest: tail.recordDigest,
				journalDigest: forbinProductionRunDigest(records),
			},
		};
	} finally {
		await handle.close();
	}
}

function parseProductionJournal(
	content: string,
	runId: string,
): ForbinProductionLedgerRecord[] {
	if (content === "" || !content.endsWith("\n")) {
		throw new ProductionLedgerError(
			"journal.torn-tail",
			"Journal is empty or has a torn/truncated final record.",
		);
	}
	const records: ForbinProductionLedgerRecord[] = [];
	for (const [index, line] of content.slice(0, -1).split("\n").entries()) {
		let value: unknown;
		try {
			value = JSON.parse(line);
		} catch {
			throw new ProductionLedgerError(
				"journal.malformed-record",
				`Journal record ${index + 1} is not JSON.`,
			);
		}
		if (
			!isRecord(value) ||
			value.version !== FORBIN_PRODUCTION_LEDGER_VERSION
		) {
			throw new ProductionLedgerError(
				"journal.version-unsupported",
				`Journal record ${index + 1} uses an unsupported ledger version.`,
			);
		}
		if (!isProductionLedgerRecord(value)) {
			throw new ProductionLedgerError(
				"journal.schema-invalid",
				`Journal record ${index + 1} does not use the exact production schema.`,
			);
		}
		if (canonicalForbinProductionRunJson(value) !== line) {
			throw new ProductionLedgerError(
				"journal.noncanonical",
				`Journal record ${index + 1} is not canonical.`,
			);
		}
		const { recordDigest, ...body } = value;
		if (
			value.runId !== runId ||
			value.sequence !== index + 1 ||
			value.event.sequence !== index + 1 ||
			value.event.runId !== runId ||
			value.previousRecordDigest !== (records.at(-1)?.recordDigest ?? null) ||
			value.eventDigest !== forbinProductionEventDigest(value.event) ||
			recordDigest !== forbinProductionRunDigest(body)
		) {
			throw new ProductionLedgerError(
				"journal.chain-invalid",
				`Journal record ${index + 1} is reordered, forked, or corrupt.`,
			);
		}
		records.push(value);
	}
	return records;
}

function isProductionLedgerRecord(
	value: Record<string, unknown>,
): value is Record<string, unknown> & ForbinProductionLedgerRecord {
	if (
		!hasExactKeys(value, [
			"version",
			"kind",
			"runId",
			"sequence",
			"repositoryIdentityDigest",
			"previousRecordDigest",
			"eventDigest",
			"event",
			"recordDigest",
		]) ||
		value.kind !== "forbin-production-ledger-record" ||
		typeof value.runId !== "string" ||
		!RUN_ID_PATTERN.test(value.runId) ||
		typeof value.sequence !== "number" ||
		!Number.isInteger(value.sequence) ||
		value.sequence <= 0 ||
		typeof value.repositoryIdentityDigest !== "string" ||
		(value.previousRecordDigest !== null &&
			typeof value.previousRecordDigest !== "string") ||
		typeof value.eventDigest !== "string" ||
		typeof value.recordDigest !== "string" ||
		!isRecord(value.event)
	) {
		return false;
	}
	return true;
}

function sameProductionReceipt(
	left: ForbinProductionLedgerReceipt,
	right: ForbinProductionLedgerReceipt,
) {
	return (
		canonicalForbinProductionRunJson(left) ===
		canonicalForbinProductionRunJson(right)
	);
}

function validProductionOwnership(
	repositoryRoot: string,
	ownership: ForbinProductionRepositoryOwnership,
): ownership is InternalForbinProductionRepositoryOwnership {
	const candidate = ownership as InternalForbinProductionRepositoryOwnership;
	return (
		candidate.kind === "forbin-production-repository-ownership" &&
		candidate.repositoryRoot === resolve(repositoryRoot) &&
		typeof candidate.isActive === "function" &&
		candidate.isActive() &&
		candidate[productionOwnershipServer] !== undefined &&
		activeProductionOwnership.has(candidate[productionOwnershipServer])
	);
}

function summarizeProductionRun(
	inspection: ForbinProductionLedgerInspection,
): ForbinProductionRunSummary {
	const state = inspection.replay.state;
	const outstandingEffects = state.effects
		.filter((entry) => ["intent-recorded", "unresolved"].includes(entry.status))
		.map((entry) => ({
			effectId: entry.effect.effectId,
			taskId: entry.effect.taskId,
			kind: entry.effect.kind,
			writeCapable: entry.effect.writeCapable,
			status: entry.status,
			sessionId: entry.effect.sessionId,
			messageId: entry.effect.messageId,
		}));
	const overlapBlockers = state.effects
		.filter(
			(entry) =>
				entry.effect.kind === "history.check-overlap" &&
				(entry.status === "unresolved" ||
					entry.observation?.resultCode === "history-overlap"),
		)
		.map((entry) => entry.effect.effectId);
	const disposition = state.terminal
		? {
				kind: "terminal" as const,
				outcome: state.terminal.outcome,
				reconciled: state.terminal.reconciled,
			}
		: state.gate === "unresolved"
			? {
					kind: "unresolved" as const,
					outcome: null,
					reconciled: false,
				}
			: state.gate === "owner-paused" || state.gate === "recovery-paused"
				? {
						kind: "paused" as const,
						outcome: null,
						reconciled: false,
					}
				: {
						kind: "active" as const,
						outcome: null,
						reconciled: false,
					};
	return {
		runId: inspection.runId,
		integrity: "valid",
		issues: [],
		repositoryIdentityDigest: inspection.repositoryIdentityDigest,
		requestedTaskIds: [...state.requestedTaskIds],
		modes: structuredClone(state.modes),
		phase: {
			stage: state.stage,
			gate: state.gate,
			cursor: state.cursor,
			awaiting: state.awaiting,
		},
		disposition,
		outstandingEffects,
		overlapBlockers,
		worker: structuredClone(state.worker),
		parentSessionId: state.parentSessionId,
		recoveryEvidence: inspection.events.flatMap((event) =>
			event.type === "recovery.disposition-recorded"
				? [
						{
							recoveryId: event.recovery.recoveryId,
							transition: event.recovery.transition,
							disposition: event.recovery.disposition,
							inputDigest: event.recovery.inputDigest,
							attempt: event.recovery.attempt,
							limit: event.recovery.limit,
						},
					]
				: [],
		),
		runRelationships:
			inspection.events[0]?.type === "run.started"
				? structuredClone(inspection.events[0].payload.runRelationships ?? [])
				: [],
		receipt: structuredClone(inspection.receipt),
	};
}

function productionJournalPath(root: string, runId: string) {
	return join(root, `${runId}${PRODUCTION_JOURNAL_SUFFIX}`);
}

function isPrivateCurrentUserDirectory(value: {
	isSymbolicLink(): boolean;
	isDirectory(): boolean;
	mode: number;
	uid: number;
}) {
	return (
		!value.isSymbolicLink() &&
		value.isDirectory() &&
		(value.mode & 0o077) === 0 &&
		(typeof process.getuid !== "function" || value.uid === process.getuid())
	);
}

async function runGit(cwd: string, args: string[]) {
	return new Promise<{ code: number | null; stdout: string }>((complete) => {
		const child = spawn("git", args, {
			cwd,
			stdio: ["ignore", "pipe", "ignore"],
		});
		let stdout = "";
		child.stdout.on("data", (chunk) => {
			stdout += String(chunk);
		});
		child.on("error", () => complete({ code: null, stdout }));
		child.on("close", (code) => complete({ code, stdout }));
	});
}

function productionSuccess<T>(value: T): ForbinProductionLedgerResult<T> {
	return {
		version: FORBIN_PRODUCTION_LEDGER_VERSION,
		valid: true,
		value,
		issues: [],
	};
}

function productionFailure<T>(
	code: string,
	message: string,
	disposition: ForbinProductionLedgerIssue["disposition"],
): ForbinProductionLedgerResult<T> {
	return {
		version: FORBIN_PRODUCTION_LEDGER_VERSION,
		valid: false,
		value: null,
		issues: [{ code, message, disposition }],
	};
}

function productionFailureFrom<T>(
	error: unknown,
	fallbackCode: string,
): ForbinProductionLedgerResult<T> {
	if (error instanceof ProductionLedgerError) {
		return productionFailure(error.code, error.message, error.disposition);
	}
	return productionFailure(
		fallbackCode,
		"The production ledger operation did not complete with a safe acknowledged outcome; inspect before retrying.",
		"indeterminate",
	);
}

function productionIssueFrom(
	error: unknown,
	fallbackCode: string,
): ForbinProductionLedgerIssue {
	if (error instanceof ProductionLedgerError) {
		return {
			code: error.code,
			message: error.message,
			disposition: error.disposition,
		};
	}
	return {
		code: fallbackCode,
		message:
			"The production ledger operation did not complete with a safe acknowledged outcome; inspect before retrying.",
		disposition: "indeterminate",
	};
}
