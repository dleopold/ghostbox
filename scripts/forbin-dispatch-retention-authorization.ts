import { createHash } from "node:crypto";
import { readFile, realpath, writeFile } from "node:fs/promises";
import {
	type ForbinDispatchRetentionAcquisitionPlan,
	type ForbinDispatchRetentionAuthorization,
	type ForbinDispatchRetentionVerifiedInventory,
	buildForbinDispatchRetentionManifest,
	validateForbinDispatchRetentionAuthorization,
} from "../src/commands/forbin-dispatch-retention.js";

const values = new Map<string, string>();
const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs;
for (let index = 0; index < args.length; index += 2) {
	const flag = args[index];
	const value = args[index + 1];
	if (!flag?.startsWith("--") || !value || value.startsWith("--"))
		throw new Error("Every authorization option requires one explicit value.");
	if (values.has(flag)) throw new Error(`Duplicate option: ${flag}`);
	values.set(flag, value);
}
const required = [
	"--plan",
	"--inventory",
	"--campaign-id",
	"--ghostbox-entry",
	"--evidence-root",
	"--current-user-instruction",
	"--approved-at",
	"--output",
] as const;
for (const flag of required) {
	if (!values.has(flag)) throw new Error(`${flag} is required.`);
}
if ([...values.keys()].some((flag) => !required.includes(flag as never)))
	throw new Error("Unknown authorization option.");
for (const flag of [
	"--plan",
	"--inventory",
	"--ghostbox-entry",
	"--evidence-root",
	"--output",
] as const) {
	if (!values.get(flag)?.startsWith("/"))
		throw new Error(`${flag} must be absolute.`);
}

const plan = JSON.parse(
	await readFile(values.get("--plan") as string, "utf8"),
) as ForbinDispatchRetentionAcquisitionPlan;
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
const authorization: ForbinDispatchRetentionAuthorization = {
	version: 1,
	kind: "forbin-dispatch-retention-live-authorization",
	currentUserInstruction: values.get("--current-user-instruction") as string,
	approvedAt: values.get("--approved-at") as string,
	planDigest: plan.planDigest,
	inventoryDigest: inventory.inventoryDigest,
	manifestDigest: manifest.manifestDigest,
	ghostboxEntrySha256,
	evidenceRoot: values.get("--evidence-root") as string,
};
const issues = await validateForbinDispatchRetentionAuthorization({
	authorization,
	plan,
	inventory,
	manifest,
	ghostboxEntry,
	evidenceRoot: authorization.evidenceRoot,
});
if (issues.length > 0) throw new Error(issues.join("\n"));
await writeFile(
	values.get("--output") as string,
	`${JSON.stringify(authorization, null, 2)}\n`,
	{ flag: "wx", mode: 0o600 },
);
process.stdout.write(
	`${JSON.stringify({ version: 1, status: "authorized", authorization })}\n`,
);
