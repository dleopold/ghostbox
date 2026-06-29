import { mkdir, readFile, writeFile } from "node:fs/promises";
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

	if (existing !== null && !existing.includes(managedMarker)) {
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
