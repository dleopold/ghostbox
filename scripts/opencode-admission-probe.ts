import { runOpencodeAdmissionProbe } from "../src/commands/opencode-admission-probe.js";

function valueAfter(args: string[], name: string) {
	const index = args.indexOf(name);
	if (index === -1) return undefined;
	const value = args[index + 1];
	if (!value || value.startsWith("--")) {
		throw new Error(`${name} requires a value.`);
	}
	return value;
}

const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs;
const flagsWithValues = new Set([
	"--opencode-bin",
	"--provider-delay-ms",
	"--request-timeout-ms",
	"--proxy-timeout-ms",
	"--mode",
	"--scenarios",
]);
const booleanFlags = new Set(["--keep-temporary-root"]);
for (let index = 0; index < args.length; index++) {
	const argument = args[index] as string;
	if (booleanFlags.has(argument)) continue;
	if (!flagsWithValues.has(argument))
		throw new Error(`Unknown option: ${argument}`);
	index++;
}
const scenarios = valueAfter(args, "--scenarios");
const mode = valueAfter(args, "--mode") ?? "scenarios";
if (!["setup", "lifecycle", "scenarios"].includes(mode)) {
	throw new Error("--mode must be setup, lifecycle, or scenarios.");
}
const result = await runOpencodeAdmissionProbe({
	opencodeBin: valueAfter(args, "--opencode-bin") ?? "opencode",
	providerDelayMs: Number(valueAfter(args, "--provider-delay-ms") ?? "11000"),
	requestTimeoutMs: Number(valueAfter(args, "--request-timeout-ms") ?? "10000"),
	proxyTimeoutMs: Number(valueAfter(args, "--proxy-timeout-ms") ?? "30000"),
	keepTemporaryRoot: args.includes("--keep-temporary-root"),
	mode: mode as "setup" | "lifecycle" | "scenarios",
	scenarioNames: scenarios?.split(",").filter((value) => value !== ""),
});

process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
