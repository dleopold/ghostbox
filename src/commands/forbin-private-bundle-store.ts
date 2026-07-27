import { createHash, randomBytes } from "node:crypto";
import { constants } from "node:fs";
import { lstat, mkdir, open, rename, rm, writeFile } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { join, resolve, sep } from "node:path";

export const FORBIN_HANDOFF_BUNDLE_ROOT =
	"/tmp/opencode/ghostbox/forbin-handoffs";

const PRIVATE_DIRECTORY_MODE = 0o700;
const PRIVATE_FILE_MODE = 0o600;
const BUNDLE_ID_PATTERN = /^[a-f0-9]{32}$/;

export interface PrivateBundleStoreOptions {
	root?: string;
	bundleId?: string;
	beforeBundleWrite?: () => Promise<void>;
	beforeBundleRead?: () => Promise<void>;
	beforeCleanupRename?: () => Promise<void>;
}

export interface PrivateBundleStoreIssue {
	code: string;
	path: string;
	message: string;
}

export interface PrivateBundleBinding {
	root: string;
	bundleId: string;
	bundleDigest: string;
	fileIdentity: BundleFileIdentity;
	rootIdentity: BundleFileIdentity;
}

export type PrivateBundleLoadResult =
	| {
			valid: true;
			content: string;
			binding: PrivateBundleBinding;
	  }
	| { valid: false; issue: PrivateBundleStoreIssue };

export type PrivateBundleCleanupResult =
	| { valid: true; removed: true }
	| { valid: false; removed: false; issue: PrivateBundleStoreIssue };

export type PrivateBundleAbsenceResult =
	| { valid: true; absent: boolean }
	| { valid: false; absent: false; issue: PrivateBundleStoreIssue };

interface BundleFileIdentity {
	dev: number;
	ino: number;
}

interface OpenedBundleRoot {
	handle: FileHandle;
	identity: BundleFileIdentity;
}

export async function createPrivateBundleBytes(
	contentForBundleId: (bundleId: string) => string,
	options: PrivateBundleStoreOptions = {},
): Promise<{ bundleId: string; bundleDigest: string }> {
	const bundleId = options.bundleId ?? randomBytes(16).toString("hex");
	if (!isPrivateBundleId(bundleId)) {
		throw new Error("bundle ID must be 32 lowercase hexadecimal characters");
	}
	const content = contentForBundleId(bundleId);
	const root = options.root ?? FORBIN_HANDOFF_BUNDLE_ROOT;
	const openedRoot = await openBundleRoot(root, true);
	const path = anchoredBundlePath(openedRoot.handle, bundleId);
	try {
		await options.beforeBundleWrite?.();
		await writeFile(path, content, {
			encoding: "utf8",
			flag: "wx",
			mode: PRIVATE_FILE_MODE,
		});
		if (!(await rootPathMatches(root, openedRoot.identity))) {
			await rm(path);
			throw new Error(
				"bundle root path changed while canonical bytes were written",
			);
		}
	} finally {
		await openedRoot.handle.close();
	}
	return { bundleId, bundleDigest: digestBundleBytes(content) };
}

export async function loadPrivateBundleBytes(
	bundleId: string,
	bundleDigest: string,
	options: PrivateBundleStoreOptions = {},
): Promise<PrivateBundleLoadResult> {
	if (!isPrivateBundleId(bundleId)) {
		return failure(
			"bundle.identity-mismatch",
			"bundle",
			"Bundle ID is not a valid private bundle identity.",
		);
	}
	const root = options.root ?? FORBIN_HANDOFF_BUNDLE_ROOT;
	try {
		const openedRoot = await openBundleRoot(root, false);
		try {
			await options.beforeBundleRead?.();
			if (!(await rootPathMatches(root, openedRoot.identity))) {
				throw new Error("bundle root path changed before canonical read");
			}
			const path = anchoredBundlePath(openedRoot.handle, bundleId);
			const pathState = await lstat(path);
			if (!isPrivateCurrentUserFile(pathState)) {
				return failure(
					"bundle.ownership-invalid",
					"bundle",
					"Bundle must be a private, regular, current-user-owned file.",
				);
			}
			const handle = await open(
				path,
				constants.O_RDONLY | constants.O_NOFOLLOW,
			);
			let content: string;
			let fileIdentity: BundleFileIdentity;
			try {
				const openedState = await handle.stat();
				if (
					!isPrivateCurrentUserFile(openedState) ||
					!sameFileIdentity(openedState, pathState)
				) {
					return failure(
						"bundle.ownership-invalid",
						"bundle",
						"Opened bundle identity must match the private regular file that was checked.",
					);
				}
				content = await handle.readFile({ encoding: "utf8" });
				const afterRead = await handle.stat();
				if (!sameFileIdentity(afterRead, openedState)) {
					return failure(
						"bundle.state-changed-during-read",
						"bundle",
						"Bundle file identity changed while its canonical bytes were read.",
					);
				}
				fileIdentity = { dev: openedState.dev, ino: openedState.ino };
			} finally {
				await handle.close();
			}
			if (digestBundleBytes(content) !== bundleDigest) {
				return failure(
					"bundle.digest-mismatch",
					"receipt.bundleDigest",
					"Receipt digest does not match the exact stored canonical bytes.",
				);
			}
			return {
				valid: true,
				content,
				binding: {
					root,
					bundleId,
					bundleDigest,
					fileIdentity,
					rootIdentity: openedRoot.identity,
				},
			};
		} finally {
			await openedRoot.handle.close();
		}
	} catch (error) {
		return failure(
			"bundle.unavailable",
			"bundle",
			`The canonical bundle is unavailable: ${errorMessage(error)}`,
		);
	}
}

export async function removePrivateBundleBytes(
	binding: PrivateBundleBinding,
	options: PrivateBundleStoreOptions = {},
): Promise<PrivateBundleCleanupResult> {
	try {
		const root = options.root ?? binding.root;
		const openedRoot = await openBundleRoot(root, false);
		try {
			if (!sameFileIdentity(openedRoot.identity, binding.rootIdentity)) {
				throw new Error(
					"bundle root identity changed after receipt evaluation",
				);
			}
			await options.beforeCleanupRename?.();
			if (!(await rootPathMatches(root, openedRoot.identity))) {
				throw new Error("bundle root path changed before cleanup");
			}
			const path = anchoredBundlePath(openedRoot.handle, binding.bundleId);
			const tombstone = anchoredRootPath(
				openedRoot.handle,
				`.${binding.bundleId}.${randomBytes(8).toString("hex")}.cleanup`,
			);
			await rename(path, tombstone);
			const moved = await lstat(tombstone);
			if (!sameFileIdentity(moved, binding.fileIdentity)) {
				try {
					await rename(tombstone, path);
				} catch {
					// Preserve the mismatched file for manual inspection when restoration races.
				}
				return {
					valid: false,
					removed: false,
					issue: {
						code: "bundle.cleanup-identity-mismatch",
						path: "bundle",
						message:
							"Cleanup refused to remove a path that no longer names the verified bundle file.",
					},
				};
			}
			await rm(tombstone);
			return { valid: true, removed: true };
		} finally {
			await openedRoot.handle.close();
		}
	} catch (error) {
		return {
			valid: false,
			removed: false,
			issue: {
				code: "bundle.cleanup-failed",
				path: "bundle",
				message: `The owned bundle could not be removed: ${errorMessage(error)}`,
			},
		};
	}
}

export async function verifyPrivateBundlePathAbsent(
	bundleId: string,
	options: PrivateBundleStoreOptions = {},
): Promise<PrivateBundleAbsenceResult> {
	if (!isPrivateBundleId(bundleId)) {
		return {
			valid: false,
			absent: false,
			issue: {
				code: "bundle.identity-mismatch",
				path: "bundle",
				message: "Bundle ID is not a valid private bundle identity.",
			},
		};
	}
	const root = options.root ?? FORBIN_HANDOFF_BUNDLE_ROOT;
	try {
		const openedRoot = await openBundleRoot(root, false);
		try {
			if (!(await rootPathMatches(root, openedRoot.identity))) {
				throw new Error("bundle root path changed before absence reread");
			}
			try {
				await lstat(anchoredBundlePath(openedRoot.handle, bundleId));
				return { valid: true, absent: false };
			} catch (error) {
				if (isErrno(error, "ENOENT")) return { valid: true, absent: true };
				throw error;
			}
		} finally {
			await openedRoot.handle.close();
		}
	} catch (error) {
		return {
			valid: false,
			absent: false,
			issue: {
				code: "bundle.absence-reread-failed",
				path: "bundle",
				message: `The exact bundle path could not be reread: ${errorMessage(error)}`,
			},
		};
	}
}

export function canonicalBundleJson(value: unknown): string {
	return JSON.stringify(canonicalize(value));
}

export function canonicalBundleDigest(value: unknown): string {
	return digestBundleBytes(canonicalBundleJson(value));
}

export function digestBundleBytes(value: string): string {
	return createHash("sha256").update(value, "utf8").digest("hex");
}

export function isPrivateBundleId(value: string): boolean {
	return BUNDLE_ID_PATTERN.test(value);
}

async function openBundleRoot(
	root: string,
	create: boolean,
): Promise<OpenedBundleRoot> {
	const components = resolve(root).split(sep).filter(Boolean);
	let handle = await open(
		sep,
		constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW,
	);
	try {
		for (const component of components) {
			const childPath = anchoredRootPath(handle, component);
			let pathState: Awaited<ReturnType<typeof lstat>>;
			try {
				pathState = await lstat(childPath);
			} catch (error) {
				if (!create || !isErrno(error, "ENOENT")) throw error;
				await mkdir(childPath, { mode: PRIVATE_DIRECTORY_MODE });
				pathState = await lstat(childPath);
			}
			if (pathState.isSymbolicLink() || !pathState.isDirectory()) {
				throw new Error(
					`bundle root component is not a symlink-free directory: ${component}`,
				);
			}
			const child = await open(
				childPath,
				constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW,
			);
			const openedState = await child.stat();
			if (!sameFileIdentity(pathState, openedState)) {
				await child.close();
				throw new Error(
					`bundle root component changed while opening: ${component}`,
				);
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
			throw new Error(
				"bundle root must be a private, current-user-owned directory",
			);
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

async function rootPathMatches(
	root: string,
	expected: BundleFileIdentity,
): Promise<boolean> {
	try {
		const current = await openBundleRoot(root, false);
		try {
			return sameFileIdentity(current.identity, expected);
		} finally {
			await current.handle.close();
		}
	} catch {
		return false;
	}
}

function anchoredBundlePath(handle: FileHandle, bundleId: string): string {
	return anchoredRootPath(handle, `${bundleId}.json`);
}

function anchoredRootPath(handle: FileHandle, name: string): string {
	if (name === "" || name === "." || name === ".." || name.includes(sep)) {
		throw new Error("anchored bundle path component is invalid");
	}
	return join("/proc/self/fd", String(handle.fd), name);
}

function canonicalize(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(canonicalize);
	if (!isRecord(value)) return value ?? null;
	return Object.fromEntries(
		Object.keys(value)
			.sort()
			.map((key) => [key, canonicalize(value[key])]),
	);
}

function isPrivateCurrentUserFile(value: {
	isSymbolicLink(): boolean;
	isFile(): boolean;
	mode: number;
	uid: number;
}): boolean {
	return (
		!value.isSymbolicLink() &&
		value.isFile() &&
		(value.mode & 0o077) === 0 &&
		(typeof process.getuid !== "function" || value.uid === process.getuid())
	);
}

function sameFileIdentity(
	left: { dev: number; ino: number },
	right: { dev: number; ino: number },
): boolean {
	return left.dev === right.dev && left.ino === right.ino;
}

function isErrno(error: unknown, code: string): boolean {
	return (error as NodeJS.ErrnoException).code === code;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function failure(
	code: string,
	path: string,
	message: string,
): PrivateBundleLoadResult {
	return { valid: false, issue: { code, path, message } };
}
