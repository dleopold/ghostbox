import {
	mkdir,
	readFile,
	readdir,
	rm,
	rmdir,
	writeFile,
} from "node:fs/promises";
import { dirname } from "node:path";

export async function writeManagedTemplate(
	path: string,
	content: string,
	managedMarker: string,
): Promise<void> {
	let existing: string | null = null;
	try {
		existing = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			throw error;
		}
	}

	if (existing !== null && !isManagedTemplate(existing, managedMarker)) {
		throw new Error(
			`Refusing to overwrite unmanaged file: ${path}. Remove it or add the Ghostbox managed marker if Ghostbox should own it.`,
		);
	}

	if (existing === content) {
		return;
	}

	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, content, "utf8");
}

export async function removeManagedTemplate(
	path: string,
	managedMarker: string,
): Promise<boolean> {
	let existing: string | null = null;
	try {
		existing = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return false;
		}
		throw error;
	}

	if (!isManagedTemplate(existing, managedMarker)) {
		return false;
	}

	await rm(path);
	return true;
}

/**
 * Removes a directory only when it is empty. Used to reclaim the parent
 * directory left behind after a managed skill's `SKILL.md` is retired, without
 * ever touching a directory that still holds user or foreign-managed files.
 * Returns true only when an empty directory was removed.
 */
export async function removeEmptyDirectory(path: string): Promise<boolean> {
	let entries: string[];
	try {
		entries = await readdir(path);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
		throw error;
	}
	if (entries.length > 0) return false;
	await rmdir(path);
	return true;
}

export async function removeExactManagedTemplate(
	path: string,
	expectedContent: string,
	managedMarker: string,
): Promise<boolean> {
	let existing: string;
	try {
		existing = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
		throw error;
	}

	if (!isManagedTemplate(existing, managedMarker)) return false;
	if (existing !== expectedContent) {
		throw new Error(
			`Refusing to remove changed Ghostbox-managed file: ${path}. Restore the managed version or remove the local override manually before retrying migration.`,
		);
	}

	await rm(path);
	return true;
}

export async function removeCurrentManagedTemplates(
	files: ReadonlyArray<readonly [path: string, expectedContent: string]>,
	managedMarker: string,
	force = false,
): Promise<void> {
	if (!force) {
		for (const [path, content] of files) {
			await assertExactManagedTemplate(path, content, managedMarker);
		}
	}

	for (const [path, content] of files) {
		if (force) await removeManagedTemplate(path, managedMarker);
		else await removeExactManagedTemplate(path, content, managedMarker);
	}
}

export async function assertExactManagedTemplate(
	path: string,
	expectedContent: string,
	managedMarker: string,
): Promise<void> {
	let existing: string;
	try {
		existing = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
		throw error;
	}

	if (
		isManagedTemplate(existing, managedMarker) &&
		existing !== expectedContent
	) {
		throw new Error(
			`Refusing to remove changed Ghostbox-managed file: ${path}. Restore the managed version or remove the local override manually before retrying migration.`,
		);
	}
}

export function isManagedTemplate(
	content: string,
	managedMarker: string,
): boolean {
	return (
		isLegacyManagedTemplate(content, managedMarker) ||
		isFrontmatterManagedTemplate(content, managedMarker)
	);
}

function isLegacyManagedTemplate(
	content: string,
	managedMarker: string,
): boolean {
	let activeFence: { delimiter: "`" | "~"; length: number } | undefined;
	for (const line of splitLines(content)) {
		if (activeFence) {
			if (isFenceClosure(line, activeFence)) {
				activeFence = undefined;
			}
			continue;
		}

		const openingFence = line.match(/^ {0,3}(`{3,}|~{3,})/);
		if (openingFence) {
			activeFence = {
				delimiter: openingFence[1][0] as "`" | "~",
				length: openingFence[1].length,
			};
			continue;
		}

		if (line === managedMarker || line === `// ${managedMarker}`) {
			return true;
		}
	}
	return false;
}

function isFrontmatterManagedTemplate(
	content: string,
	managedMarker: string,
): boolean {
	const owner = managedMarker.match(/ghostbox:managed\s+(.+?)\s*-->/)?.[1];
	const lines = splitLines(content);
	if (!owner || lines[0] !== "---") {
		return false;
	}

	const end = lines.findIndex((line, index) => index > 0 && line === "---");
	if (end === -1) {
		return false;
	}

	const frontmatter = lines.slice(1, end);
	const ghostboxLines = frontmatter
		.map((line, index) => ({ line, index }))
		.filter(({ line }) => line === "ghostbox:");
	if (ghostboxLines.length !== 1) {
		return false;
	}

	const ghostboxIndex = ghostboxLines[0].index;
	let childIndent: string | undefined;
	const managedChildren: string[] = [];
	for (const line of frontmatter.slice(ghostboxIndex + 1)) {
		if (line.trim() === "" || line.trimStart().startsWith("#")) {
			continue;
		}

		const indent = line.match(/^\s*/)?.[0] ?? "";
		if (indent === "") {
			break;
		}
		if (!childIndent) {
			childIndent = indent;
		}
		if (indent !== childIndent) {
			continue;
		}

		const managedChild = line.match(
			new RegExp(`^${escapeRegExp(childIndent)}managed:\\s*(.*?)\\s*$`),
		);
		if (managedChild) {
			managedChildren.push(managedChild[1]);
		}
	}

	return (
		managedChildren.length === 1 &&
		new RegExp(
			`^(?:${escapeRegExp(owner)}|"${escapeRegExp(owner)}"|'${escapeRegExp(owner)}')$`,
		).test(managedChildren[0])
	);
}

function splitLines(content: string): string[] {
	return content.split(/\r?\n/);
}

function isFenceClosure(
	line: string,
	fence: { delimiter: "`" | "~"; length: number },
): boolean {
	return new RegExp(
		`^ {0,3}${escapeRegExp(fence.delimiter)}{${fence.length},}[ \\t]*$`,
	).test(line);
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
