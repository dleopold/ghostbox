import { createHash } from "node:crypto";
import { realpath } from "node:fs/promises";
import { runForbinDispatchCampaignLiveTrial } from "../src/commands/forbin-dispatch-campaign-runner.js";
import {
	buildForbinDispatchCampaignManifest,
	evaluateForbinDispatchCampaign,
	initializeForbinDispatchCampaignStore,
	replayForbinDispatchCampaignStore,
} from "../src/commands/forbin-dispatch-campaign.js";

const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs;
const command = args.shift();
if (!command || !["init-smoke", "run-trial", "evaluate"].includes(command)) {
	throw new Error("Command must be init-smoke, run-trial, or evaluate.");
}

const values = new Map<string, string>();
for (let index = 0; index < args.length; index += 2) {
	const flag = args[index];
	const value = args[index + 1];
	if (!flag?.startsWith("--") || !value || value.startsWith("--")) {
		throw new Error("Every campaign option requires one explicit value.");
	}
	if (values.has(flag)) throw new Error(`Duplicate option: ${flag}`);
	values.set(flag, value);
}
const allowed =
	command === "init-smoke"
		? ["--evidence-root", "--opencode-bin"]
		: command === "run-trial"
			? ["--evidence-root", "--opencode-bin", "--ghostbox-entry", "--trial-id"]
			: ["--evidence-root"];
for (const flag of values.keys()) {
	if (!allowed.includes(flag)) throw new Error(`Unknown option: ${flag}`);
}
for (const flag of allowed) {
	if (!values.has(flag)) throw new Error(`${flag} is required.`);
}

const root = values.get("--evidence-root") as string;
if (!root.startsWith("/")) throw new Error("--evidence-root must be absolute.");

if (command === "init-smoke") {
	const binary = await realpath(values.get("--opencode-bin") as string);
	const bytes = await import("node:fs/promises").then(({ readFile }) =>
		readFile(binary),
	);
	const version = await new Promise<string>((complete, reject) => {
		import("node:child_process").then(({ execFile }) => {
			execFile(binary, ["--version"], { timeout: 15_000 }, (error, stdout) => {
				if (error) reject(error);
				else complete(stdout.trim());
			});
		});
	});
	const manifest = buildForbinDispatchCampaignManifest({
		campaignId: `smoke-${version.replaceAll(".", "-")}`,
		evidenceClass: "smoke",
		releases: [
			{
				version,
				binarySha256: createHash("sha256").update(bytes).digest("hex"),
			},
		],
		quotas: {
			normal: 1,
			"connection-loss-before-observed-admission": 1,
			"connection-loss-after-admission-before-response": 1,
			"delayed-response": 1,
			"response-reset": 1,
			"controller-restart-during-reconciliation": 1,
		},
	});
	const result = await initializeForbinDispatchCampaignStore(root, manifest);
	process.stdout.write(`${JSON.stringify(result)}\n`);
	if (!result.valid) process.exitCode = 1;
} else if (command === "run-trial") {
	const result = await runForbinDispatchCampaignLiveTrial({
		evidenceRoot: root,
		opencodeBin: values.get("--opencode-bin") as string,
		ghostboxEntry: values.get("--ghostbox-entry") as string,
		trialId: values.get("--trial-id") as string,
	});
	process.stdout.write(`${JSON.stringify(result)}\n`);
} else {
	const replay = await replayForbinDispatchCampaignStore(root);
	const result = replay.valid
		? evaluateForbinDispatchCampaign(replay.value)
		: replay;
	process.stdout.write(`${JSON.stringify(result)}\n`);
	if (!result.valid) process.exitCode = 1;
}
