import { randomBytes } from "node:crypto";
import { constants } from "node:fs";
import type { FileHandle } from "node:fs/promises";
import { lstat, mkdir, open, rename, rm } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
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
