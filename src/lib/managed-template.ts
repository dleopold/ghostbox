import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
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

function isManagedTemplate(content: string, managedMarker: string): boolean {
	return (
		content.includes(managedMarker) ||
		isFrontmatterManagedTemplate(content, managedMarker)
	);
}

function isFrontmatterManagedTemplate(
	content: string,
	managedMarker: string,
): boolean {
	const owner = managedMarker.match(/ghostbox:managed\s+(.+?)\s*-->/)?.[1];
	if (!owner || !content.startsWith("---\n")) {
		return false;
	}

	const end = content.indexOf("\n---", 4);
	if (end === -1) {
		return false;
	}

	const frontmatter = content.slice(4, end);
	return new RegExp(
		`(?:^|\\n)ghostbox:\\n(?:[^\\n]*\\n)*?\\s+managed:\\s*["']?${escapeRegExp(owner)}["']?\\s*(?:\\n|$)`,
	).test(frontmatter);
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
