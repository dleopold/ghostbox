import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface OpencodeModelDiscoveryResult {
	models: string[];
	variantsByModel: Record<string, string[]> | null;
	message: string;
}

export type OpencodeModelsRunner = (
	args?: readonly string[],
) => Promise<{ stdout: string }>;

export async function discoverOpencodeModelOptions(
	runOpencodeModels: OpencodeModelsRunner = defaultOpencodeModelsRunner,
): Promise<OpencodeModelDiscoveryResult> {
	try {
		let stdout: string;
		try {
			({ stdout } = await runOpencodeModels(["models", "--verbose"]));
		} catch {
			({ stdout } = await runOpencodeModels(["models"]));
		}
		const metadata = parseOpencodeModelMetadataOutput(stdout);
		const models = metadata
			? Object.keys(metadata).sort()
			: parseOpencodeModelsOutput(stdout);
		if (models.length === 0) {
			return {
				models,
				variantsByModel: metadata,
				message:
					"No OpenCode model metadata was discovered; using local model values. Variant compatibility cannot be verified.",
			};
		}
		return {
			models,
			variantsByModel: metadata,
			message: metadata
				? `Loaded variant metadata for ${models.length} model${models.length === 1 ? "" : "s"} from OpenCode.`
				: `Loaded ${models.length} model option${models.length === 1 ? "" : "s"} from OpenCode; variant compatibility is unavailable.`,
		};
	} catch (error) {
		return {
			models: [],
			variantsByModel: null,
			message: `Could not load opencode models (${error instanceof Error ? error.message : String(error)}); using local model values. Press Tab in the picker for custom entry.`,
		};
	}
}

/** Returns null when OpenCode did not provide parseable verbose metadata. */
export function parseOpencodeModelMetadataOutput(
	output: string,
): Record<string, string[]> | null {
	const metadata: Record<string, string[]> = {};
	const lines = output.split(/\r?\n/);
	let found = false;
	for (let index = 0; index < lines.length; index += 1) {
		const model = stripAnsi(lines[index]).trim();
		if (!/^[^/\s]+\/.+\S$/.test(model) || /\s/.test(model)) continue;
		const json = readJsonObject(lines, index + 1);
		if (!json) return null;
		try {
			const parsed: unknown = JSON.parse(json.value);
			if (!isPlainObject(parsed) || !isPlainObject(parsed.variants)) {
				return null;
			}
			metadata[model] = Object.keys(parsed.variants).sort();
			found = true;
			index = json.end;
		} catch {
			// A changed OpenCode display format is unavailable metadata, not an error.
			return null;
		}
	}
	return found ? metadata : null;
}

export function parseOpencodeModelsOutput(output: string): string[] {
	const models = output
		.split(/\r?\n/)
		.map((line) => stripAnsi(line).trim())
		.map((line) => line.match(/(?:^|\s)([^\s/]+\/[^\s]+)(?:\s|$)/)?.[1])
		.filter((model): model is string => model !== undefined)
		.filter((model) => /^[^/\s]+\/.+\S$/.test(model) && !/\s/.test(model));
	return [...new Set(models)].sort();
}

async function defaultOpencodeModelsRunner(
	args: readonly string[] = ["models", "--verbose"],
): Promise<{ stdout: string }> {
	const { stdout } = await execFileAsync("opencode", [...args], {
		maxBuffer: 1024 * 1024 * 5,
	});
	return { stdout };
}

function readJsonObject(
	lines: string[],
	start: number,
): { value: string; end: number } | null {
	let value = "";
	let depth = 0;
	let quoted = false;
	let escaped = false;
	for (let index = start; index < lines.length; index += 1) {
		const line = lines[index];
		if (depth === 0 && line.trim() === "") continue;
		for (const char of `${line}\n`) {
			value += char;
			if (quoted) {
				if (escaped) escaped = false;
				else if (char === "\\") escaped = true;
				else if (char === '"') quoted = false;
			} else if (char === '"') quoted = true;
			else if (char === "{") depth += 1;
			else if (char === "}") {
				depth -= 1;
				if (depth === 0) return { value, end: index };
			}
		}
		if (value.trim() !== "" && depth === 0) return null;
	}
	return null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stripAnsi(value: string): string {
	const escapeCharacter = String.fromCharCode(27);
	return value.replace(
		new RegExp(`${escapeCharacter}(?:[@-Z\\\\-_]|\\[[0-?]*[ -/]*[@-~])`, "g"),
		"",
	);
}
