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

const MAX_VERBOSE_DISCOVERY_ATTEMPTS = 2;

export async function discoverOpencodeModelOptions(
	runOpencodeModels: OpencodeModelsRunner = defaultOpencodeModelsRunner,
): Promise<OpencodeModelDiscoveryResult> {
	let lastVerboseResult: OpencodeModelDiscoveryResult | null = null;
	for (
		let attempt = 0;
		attempt < MAX_VERBOSE_DISCOVERY_ATTEMPTS;
		attempt += 1
	) {
		try {
			const { stdout } = await runOpencodeModels(["models", "--verbose"]);
			const metadata = parseOpencodeModelMetadataOutput(stdout);
			const models = mergeModels(
				parseOpencodeModelsOutput(stdout),
				metadata ? Object.keys(metadata) : [],
			);
			lastVerboseResult = discoveryResult(models, metadata);
			if (metadata !== null && Object.keys(metadata).length === models.length) {
				return lastVerboseResult;
			}
		} catch {
			// A transient verbose failure can recover during this bounded discovery.
		}
	}
	if (lastVerboseResult) return lastVerboseResult;
	try {
		const { stdout } = await runOpencodeModels(["models"]);
		return discoveryResult(parseOpencodeModelsOutput(stdout), null);
	} catch (error) {
		return {
			models: [],
			variantsByModel: null,
			message: `Could not load opencode models (${error instanceof Error ? error.message : String(error)}); using local model values. Press Tab in the picker for custom entry.`,
		};
	}
}

function discoveryResult(
	models: string[],
	metadata: Record<string, string[]> | null,
): OpencodeModelDiscoveryResult {
	if (models.length === 0) {
		return {
			models,
			variantsByModel: metadata,
			message:
				"No OpenCode model metadata was discovered; using local model values. Variant compatibility cannot be verified.",
		};
	}
	if (metadata === null) {
		return {
			models,
			variantsByModel: null,
			message: `Loaded ${models.length} model option${models.length === 1 ? "" : "s"} from OpenCode; variant compatibility is unavailable.`,
		};
	}
	const verified = Object.keys(metadata).length;
	return {
		models,
		variantsByModel: metadata,
		message:
			verified === models.length
				? `Loaded variant metadata for ${models.length} model${models.length === 1 ? "" : "s"} from OpenCode.`
				: `Loaded variant metadata for ${verified} of ${models.length} models from OpenCode; remaining model compatibility is unverified.`,
	};
}

function mergeModels(...modelLists: string[][]): string[] {
	return [...new Set(modelLists.flat())].sort();
}

/** Returns null when OpenCode did not provide any parseable verbose metadata. */
export function parseOpencodeModelMetadataOutput(
	output: string,
): Record<string, string[]> | null {
	const metadata: Record<string, string[]> = {};
	const lines = output.split(/\r?\n/);
	for (let index = 0; index < lines.length; index += 1) {
		const model = stripAnsi(lines[index]).trim();
		if (!/^[^/\s]+\/.+\S$/.test(model) || /\s/.test(model)) continue;
		const json = readJsonObject(lines, index + 1);
		if (!json) continue;
		try {
			const parsed: unknown = JSON.parse(json.value);
			if (!isPlainObject(parsed) || !isPlainObject(parsed.variants)) {
				continue;
			}
			metadata[model] = Object.keys(parsed.variants).sort();
			index = json.end;
		} catch {
			// A changed entry format leaves that model unverified, not the whole catalog.
		}
	}
	return Object.keys(metadata).length > 0 ? metadata : null;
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
