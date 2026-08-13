import { createHash } from "node:crypto";
import { readFile, realpath } from "node:fs/promises";
import { buildForbinDispatchRetentionManifest } from "../src/commands/forbin-dispatch-retention.js";
import type { ForbinDispatchRetentionVerifiedInventory } from "../src/commands/forbin-dispatch-retention.js";

const values = new Map<string, string>();
const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs;
for (let index = 0; index < args.length; index += 2) {
	const flag = args[index];
	const value = args[index + 1];
	if (!flag?.startsWith("--") || !value || value.startsWith("--"))
		throw new Error("Every proposal option requires one explicit value.");
	if (values.has(flag)) throw new Error(`Duplicate option: ${flag}`);
	values.set(flag, value);
}
const required = [
	"--inventory",
	"--campaign-id",
	"--ghostbox-entry",
	"--evidence-root",
] as const;
for (const flag of required) {
	if (!values.has(flag)) throw new Error(`${flag} is required.`);
}
if ([...values.keys()].some((flag) => !required.includes(flag as never)))
	throw new Error("Unknown proposal option.");
for (const flag of [
	"--inventory",
	"--ghostbox-entry",
	"--evidence-root",
] as const) {
	if (!values.get(flag)?.startsWith("/"))
		throw new Error(`${flag} must be absolute.`);
}

const inventory = JSON.parse(
	await readFile(values.get("--inventory") as string, "utf8"),
) as ForbinDispatchRetentionVerifiedInventory;
const manifest = buildForbinDispatchRetentionManifest({
	campaignId: values.get("--campaign-id") as string,
	inventory,
});
const ghostboxEntry = await realpath(values.get("--ghostbox-entry") as string);
const ghostboxEntrySha256 = createHash("sha256")
	.update(await readFile(ghostboxEntry))
	.digest("hex");
process.stdout.write(
	`${JSON.stringify({ version: 1, proposal: { campaignId: manifest.campaignId, manifestDigest: manifest.manifestDigest, evidenceRoot: values.get("--evidence-root"), ghostboxEntry, ghostboxEntrySha256, planDigest: inventory.planDigest, inventoryDigest: inventory.inventoryDigest, release: inventory.releases[0], quotas: manifest.quotas, trialCount: manifest.trials.length }, authorizationRequired: { kind: "forbin-dispatch-retention-live-authorization", exactBindings: ["currentUserInstruction", "approvedAt", "planDigest", "inventoryDigest", "manifestDigest", "ghostboxEntrySha256", "evidenceRoot"] } })}\n`,
);
