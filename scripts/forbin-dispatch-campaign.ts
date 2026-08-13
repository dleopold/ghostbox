import { createHash } from "node:crypto";
import { readFile, realpath } from "node:fs/promises";
import { readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import {
	runForbinDispatchCampaignLiveTrial,
	runForbinDispatchRetentionLiveTrial,
} from "../src/commands/forbin-dispatch-campaign-runner.js";
import {
	attestForbinDispatchCampaignCleanup,
	buildForbinDispatchCampaignManifest,
	evaluateForbinDispatchCampaign,
	initializeForbinDispatchCampaignStore,
	openForbinDispatchCampaignWriter,
	replayForbinDispatchCampaignStore,
} from "../src/commands/forbin-dispatch-campaign.js";
import {
	type ForbinDispatchRetentionAcquisitionPlan,
	type ForbinDispatchRetentionAuthorization,
	type ForbinDispatchRetentionVerifiedInventory,
	buildForbinDispatchRetentionManifest,
	validateForbinDispatchRetentionAuthorization,
} from "../src/commands/forbin-dispatch-retention.js";

const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs;
const command = args.shift();
if (
	!command ||
	![
		"init-smoke",
		"run-trial",
		"init-retention",
		"run-retention-trial",
		"run-retention",
		"evaluate",
	].includes(command)
) {
	throw new Error(
		"Command must be init-smoke, run-trial, init-retention, run-retention-trial, run-retention, or evaluate.",
	);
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
			: command === "init-retention"
				? [
						"--evidence-root",
						"--ghostbox-entry",
						"--campaign-id",
						"--plan",
						"--inventory",
						"--authorization",
					]
				: command === "run-retention-trial" || command === "run-retention"
					? [
							"--evidence-root",
							"--ghostbox-entry",
							"--plan",
							"--inventory",
							"--authorization",
							...(command === "run-retention-trial"
								? ["--opencode-bin", "--trial-id"]
								: []),
						]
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
	const bytes = await readFile(binary);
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
} else if (command === "init-retention") {
	const [plan, inventory, authorization] = await retentionRecords(values);
	const manifest = buildForbinDispatchRetentionManifest({
		campaignId: values.get("--campaign-id") as string,
		inventory,
	});
	const authorizationIssues =
		await validateForbinDispatchRetentionAuthorization({
			authorization,
			plan,
			inventory,
			manifest,
			ghostboxEntry: values.get("--ghostbox-entry") as string,
			evidenceRoot: root,
		});
	if (authorizationIssues.length > 0)
		throw new Error(authorizationIssues.join("\n"));
	const result = await initializeForbinDispatchCampaignStore(root, manifest, {
		plan,
		inventory,
		authorization,
	});
	process.stdout.write(`${JSON.stringify(result)}\n`);
	if (!result.valid) process.exitCode = 1;
} else if (command === "run-retention-trial") {
	const [plan, inventory, authorization] = await retentionRecords(values);
	const result = await runForbinDispatchRetentionLiveTrial({
		evidenceRoot: root,
		opencodeBin: values.get("--opencode-bin") as string,
		ghostboxEntry: values.get("--ghostbox-entry") as string,
		trialId: values.get("--trial-id") as string,
		plan,
		inventory,
		authorization,
	});
	process.stdout.write(`${JSON.stringify(result)}\n`);
} else if (command === "run-retention") {
	const [plan, inventory, authorization] = await retentionRecords(values);
	const replay = await replayForbinDispatchCampaignStore(root);
	if (!replay.valid) throw new Error(JSON.stringify(replay.issues));
	const initialEvaluation = evaluateForbinDispatchCampaign(replay.value);
	const cleanupAttestationOnly =
		initialEvaluation.status === "invalid" &&
		initialEvaluation.totals.completed === initialEvaluation.totals.scheduled &&
		initialEvaluation.issues.length === 1 &&
		initialEvaluation.issues[0]?.code === "gate.campaign-cleanup-unattested";
	if (
		!cleanupAttestationOnly &&
		(initialEvaluation.recommendation === "retire" || !initialEvaluation.valid)
	)
		throw new Error("Existing retention evidence requires an immediate stop.");
	const writerResult = await openForbinDispatchCampaignWriter(root);
	if (!writerResult.valid) throw new Error(JSON.stringify(writerResult.issues));
	const writer = writerResult.value;
	const reservedIds = new Set(
		writer.events.flatMap((event) =>
			event.type === "trial.reserved" ? [event.trialId] : [],
		),
	);
	for (const trial of writer.manifest.trials) {
		if (reservedIds.has(trial.trialId)) continue;
		const release = inventory.releases.find(
			(candidate) => candidate.version === trial.releaseVersion,
		);
		if (!release) throw new Error("Manifest release is absent from inventory.");
		await runForbinDispatchRetentionLiveTrial({
			evidenceRoot: root,
			opencodeBin: release.binaryPath,
			ghostboxEntry: values.get("--ghostbox-entry") as string,
			trialId: trial.trialId,
			plan,
			inventory,
			authorization,
			writer,
		});
		process.stdout.write(
			`${JSON.stringify({ version: 1, status: "trial-completed", trialId: trial.trialId })}\n`,
		);
	}
	const ownedPathPrefixes = [
		"ghostbox-dispatch-campaign-",
		"ghostbox-pinned-opencode-",
	] as const;
	const residualPaths = (await readdir(tmpdir())).filter((name) =>
		ownedPathPrefixes.some((prefix) => name.startsWith(prefix)),
	);
	const cleanupAttested = await attestForbinDispatchCampaignCleanup(
		root,
		{
			completedTrialIds: writer.events.flatMap((event) =>
				event.type === "trial.completed" ? [event.trialId] : [],
			),
			ownedPathPrefixes: [...ownedPathPrefixes],
			residualPaths,
			observedAt: new Date().toISOString(),
		},
		writer.receipt,
	);
	if (!cleanupAttested.valid)
		throw new Error(JSON.stringify(cleanupAttested.issues));
	const finalReplay = await replayForbinDispatchCampaignStore(root);
	const result = finalReplay.valid
		? evaluateForbinDispatchCampaign(finalReplay.value)
		: finalReplay;
	process.stdout.write(`${JSON.stringify(result)}\n`);
	if (!result.valid) process.exitCode = 1;
} else {
	const replay = await replayForbinDispatchCampaignStore(root);
	const result = replay.valid
		? evaluateForbinDispatchCampaign(replay.value)
		: replay;
	process.stdout.write(`${JSON.stringify(result)}\n`);
	if (!result.valid) process.exitCode = 1;
}

async function retentionRecords(values: Map<string, string>) {
	return Promise.all([
		readJson<ForbinDispatchRetentionAcquisitionPlan>(
			values.get("--plan") as string,
		),
		readJson<ForbinDispatchRetentionVerifiedInventory>(
			values.get("--inventory") as string,
		),
		readJson<ForbinDispatchRetentionAuthorization>(
			values.get("--authorization") as string,
		),
	]);
}

async function readJson<T>(path: string): Promise<T> {
	if (!path.startsWith("/"))
		throw new Error("Retention record paths must be absolute.");
	return JSON.parse(await readFile(path, "utf8")) as T;
}
