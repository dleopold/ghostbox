import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface OpencodeModelDiscoveryResult {
	models: string[];
	message: string;
}

export type OpencodeModelsRunner = () => Promise<{ stdout: string }>;

export async function discoverOpencodeModelOptions(
	runOpencodeModels: OpencodeModelsRunner = defaultOpencodeModelsRunner,
): Promise<OpencodeModelDiscoveryResult> {
	try {
		const { stdout } = await runOpencodeModels();
		const models = parseOpencodeModelsOutput(stdout);
		if (models.length === 0) {
			return {
				models,
				message:
					"No opencode models were discovered; using local model values. Press c in the picker for custom entry.",
			};
		}
		return {
			models,
			message: `Loaded ${models.length} model option${models.length === 1 ? "" : "s"} from opencode.`,
		};
	} catch (error) {
		return {
			models: [],
			message: `Could not load opencode models (${error instanceof Error ? error.message : String(error)}); using local model values. Press c in the picker for custom entry.`,
		};
	}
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

async function defaultOpencodeModelsRunner(): Promise<{ stdout: string }> {
	const { stdout } = await execFileAsync("opencode", ["models"], {
		maxBuffer: 1024 * 1024 * 5,
	});
	return { stdout };
}

function stripAnsi(value: string): string {
	const escapeCharacter = String.fromCharCode(27);
	return value.replace(
		new RegExp(`${escapeCharacter}(?:[@-Z\\\\-_]|\\[[0-?]*[ -/]*[@-~])`, "g"),
		"",
	);
}
