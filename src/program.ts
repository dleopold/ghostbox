import { intro, log, note, outro, spinner } from "@clack/prompts";
import { Command } from "commander";
import {
	collectAgentBrowserPreflightInput,
	evaluateAgentBrowserPreflight,
} from "./commands/agent-browser-preflight.js";
import { validateAgentBrowserResultInput } from "./commands/agent-browser-result.js";
import { validateForbinManifestInput } from "./commands/forbin-manifest.js";
import {
	cleanupForbinMaterializationBundleReceiptInput,
	evaluateForbinMaterializationBundleReceiptInput,
	prepareForbinMaterializationBundleInput,
} from "./commands/forbin-materialization-bundle.js";
import { evaluateForbinProductionControllerShadow } from "./commands/forbin-production-controller.js";
import {
	executeForbinProductionInput,
	isForbinProductionExecutionSuccess,
} from "./commands/forbin-production-execution.js";
import {
	cleanupForbinRemediationBundleReceiptInput,
	evaluateForbinRemediationBundleReceiptInput,
	prepareForbinRemediationBundleInput,
} from "./commands/forbin-remediation-bundle.js";
import { evaluateForbinRemediationInput } from "./commands/forbin-remediation.js";
import { validateForbinResumeInput } from "./commands/forbin-resume.js";
import {
	cleanupForbinProductionRun,
	listForbinProductionRuns,
	previewForbinProductionRunCleanup,
	showForbinProductionRun,
	validateForbinProductionRuns,
} from "./commands/forbin-run-store.js";
import {
	evaluateForbinShadowIntegration,
	isForbinShadowIntegrationSuccess,
} from "./commands/forbin-shadow-integration.js";
import { evaluateForbinSplitLifecycleInput } from "./commands/forbin-split-lifecycle.js";
import {
	defaultGlobalProfileDir,
	diagnoseGlobalProfilePrecedence,
	installGlobalProfile,
	removeGlobalProfile,
} from "./commands/global-profile.js";
import { type InitOptions, initCommand } from "./commands/init.js";
import { discoverOpencodeModelOptions } from "./commands/model-discovery.js";
import {
	formatModelSessionEvidence,
	modelSessionEvidenceInput,
	observeModelSessionEvidence,
} from "./commands/model-session-evidence.js";
import { runModelTui } from "./commands/model-tui.js";
import {
	formatModelRows,
	listModelTableRows,
	setAgentModel,
	setAgentModelVariant,
	setDefaultModel,
	setSmallModel,
	unsetAgentModel,
	unsetAgentVariant,
} from "./commands/model.js";
import { formatStartResult, inspectStartReadiness } from "./commands/start.js";
import { captureCommand, commandExists, runCommand } from "./lib/exec.js";
import { getGitRoot } from "./lib/git.js";

export function createProgram() {
	const program = new Command();

	program
		.name("gb")
		.description("Ghostbox project bootstrap CLI")
		.version("0.1.0")
		.showHelpAfterError()
		.showSuggestionAfterError();

	const start = program
		.command("start")
		.description("check Ghostbox readiness without changing repository state")
		.option("--json", "print the versioned readiness result as JSON")
		.option("--verbose", "print bounded readiness diagnostics")
		.option(
			"--config-dir <path>",
			"OpenCode global configuration directory used for profile inspection",
		);
	start.action(async () => {
		try {
			const options = start.opts<{
				json?: boolean;
				verbose?: boolean;
				configDir?: string;
			}>();
			const result = await inspectStartReadiness({
				cwd: process.cwd(),
				getGitRoot,
				commandExists,
				configDir: options.configDir,
			});
			console.log(
				options.json
					? JSON.stringify(result)
					: formatStartResult(result, { verbose: options.verbose }),
			);
			if (!result.ready) process.exitCode = 1;
		} catch (error) {
			console.error(error instanceof Error ? error.message : String(error));
			process.exitCode = 1;
		}
	});

	program
		.command("init")
		.description("initialize workflow helpers in the current repository")
		.argument(
			"[targets...]",
			"init targets: codegraph, backlog, tools, frontend, icculus, forbin, scribe",
		)
		.option(
			"--force",
			"bypass the Git-root guard and retire matching Ghostbox-managed local artifacts even when their contents changed",
		)
		.option(
			"--backlog-auto-commit",
			"opt in to Backlog.md autoCommit by running `backlog config set autoCommit true` after init; by default Ghostbox preserves the existing setting",
		)
		.action(async (targets: string[], options: InitOptions) => {
			intro("ghostbox init");
			try {
				await initCommand({
					targets,
					options,
					cwd: process.cwd(),
					commandExists,
					runCommand,
					getGitRoot,
					ui: { log, note, outro, spinner },
				});
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				log.error(message);
				process.exitCode = 1;
			}
		});

	const model = program
		.command("model")
		.description(
			"inspect configured OpenCode model policy and change repository overrides",
		)
		.option(
			"--server-url <url>",
			"explicit credential-free OpenCode server URL for read-only session evidence",
		)
		.option(
			"--session <id>",
			"explicit OpenCode session ID for read-only model evidence",
		)
		.action(async () => {
			try {
				await runModelTui(
					process.cwd(),
					model.opts<{ serverUrl?: string; session?: string }>(),
				);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	const modelList = model
		.command("list")
		.description(
			"list configured OpenCode models and optional explicit session evidence",
		)
		.option(
			"--server-url <url>",
			"explicit credential-free OpenCode server URL for read-only session evidence",
		)
		.option(
			"--session <id>",
			"explicit OpenCode session ID for read-only model evidence",
		);
	modelList.action(async () => {
		try {
			const options = modelList.optsWithGlobals() as {
				serverUrl?: string;
				session?: string;
			};
			const [rows, sessionEvidence] = await Promise.all([
				listModelTableRows(process.cwd()),
				observeModelSessionEvidence(
					modelSessionEvidenceInput(options.serverUrl, options.session),
				),
			]);
			console.log(
				`${formatModelRows(rows)}\n${formatModelSessionEvidence(sessionEvidence)}`,
			);
		} catch (error) {
			log.error(error instanceof Error ? error.message : String(error));
			process.exitCode = 1;
		}
	});

	const globalProfile = program
		.command("global-profile")
		.description(
			"install or remove managed Ghostbox workflow artifacts in OpenCode global configuration",
		);

	for (const operation of ["install", "remove"] as const) {
		globalProfile
			.command(operation)
			.description(
				`${operation} only Ghostbox-managed global workflow artifacts`,
			)
			.option(
				"--config-dir <path>",
				"OpenCode global configuration directory (defaults to absolute $XDG_CONFIG_HOME/opencode, or ~/.config/opencode when unset or empty)",
			)
			.action(async (options: { configDir?: string }) => {
				try {
					const configDir = options.configDir ?? defaultGlobalProfileDir();
					const result =
						operation === "install"
							? await installGlobalProfile(configDir)
							: await removeGlobalProfile(configDir);
					log.success(result.message);
				} catch (error) {
					log.error(error instanceof Error ? error.message : String(error));
					process.exitCode = 1;
				}
			});
	}

	globalProfile
		.command("diagnose")
		.description(
			"report documented global-versus-project configuration precedence",
		)
		.option(
			"--config-dir <path>",
			"OpenCode global configuration directory (defaults to absolute $XDG_CONFIG_HOME/opencode, or ~/.config/opencode when unset or empty)",
		)
		.option(
			"--project-dir <path>",
			"repository root containing opencode.json; .opencode contains workflow artifacts (defaults to the current directory)",
		)
		.action(async (options: { configDir?: string; projectDir?: string }) => {
			try {
				const result = await diagnoseGlobalProfilePrecedence(
					options.configDir ?? defaultGlobalProfileDir(),
					options.projectDir ?? process.cwd(),
				);
				log.info(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("set")
		.description("set the model for a configured opencode agent")
		.argument("<agent>", "agent name")
		.argument("<provider/model>", "model reference such as openai/gpt-5.5")
		.action(async (agent: string, modelRef: string) => {
			try {
				const result = await setAgentModel(process.cwd(), agent, modelRef);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("unset")
		.description("remove repository model and reasoning overrides for an agent")
		.argument("<agent>", "agent name")
		.action(async (agent: string) => {
			try {
				const result = await unsetAgentModel(process.cwd(), agent);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("set-variant")
		.description("set an agent's model and an exact model-supported variant")
		.argument("<agent>", "agent name")
		.argument("<provider/model>", "exact model reference")
		.argument("<variant>", "opaque variant name supported by that model")
		.action(async (agent: string, modelRef: string, variant: string) => {
			try {
				const discovered = await discoverOpencodeModelOptions();
				const result = await setAgentModelVariant(
					process.cwd(),
					agent,
					modelRef,
					variant,
					discovered.variantsByModel,
				);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("clear-variant")
		.description("remove only an agent's repository variant override")
		.argument("<agent>", "agent name")
		.action(async (agent: string) => {
			try {
				const result = await unsetAgentVariant(process.cwd(), agent);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("set-default")
		.description("set the repository default opencode model")
		.argument("<provider/model>", "model reference such as openai/gpt-5.5")
		.action(async (modelRef: string) => {
			try {
				const result = await setDefaultModel(process.cwd(), modelRef);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	model
		.command("set-small")
		.description("set the repository small opencode model")
		.argument("<provider/model>", "model reference such as openai/gpt-5.5")
		.action(async (modelRef: string) => {
			try {
				const result = await setSmallModel(process.cwd(), modelRef);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	const uiCheck = program
		.command("ui-check")
		.description("run explicit direct UI-check support commands");

	uiCheck
		.command("preflight")
		.description(
			"emit the deterministic non-interactive agent-browser compatibility result",
		)
		.action(async () => {
			const input = await collectAgentBrowserPreflightInput({
				commandExists,
				captureCommand: (command, args) =>
					captureCommand(command, args, { cwd: process.cwd() }),
			});
			const result = evaluateAgentBrowserPreflight(input);
			console.log(JSON.stringify(result));
			if (!result.compatible) process.exitCode = 1;
		});

	uiCheck
		.command("validate-result")
		.description("validate a versioned direct UI-check result JSON envelope")
		.option(
			"--input <json>",
			"single JSON envelope; no files, stdin, or repository state are read",
		)
		.action((options: { input?: string }) => {
			const validation = validateAgentBrowserResultInput(options.input ?? "");
			console.log(JSON.stringify(validation));
			if (!validation.valid) process.exitCode = 1;
		});

	const loop = program
		.command("loop")
		.description("run deterministic Forbin loop support commands");

	loop
		.command("validate-manifest")
		.description("validate a versioned Forbin split manifest JSON envelope")
		.option(
			"--input <json>",
			"single JSON envelope; no files, stdin, or repository state are read",
		)
		.action((options: { input?: string }) => {
			const validation = validateForbinManifestInput(options.input ?? "");
			console.log(JSON.stringify(validation));
			if (!validation.valid) process.exitCode = 1;
		});

	loop
		.command("evaluate-split-lifecycle")
		.description(
			"evaluate versioned Forbin split recovery and materialization preflight evidence",
		)
		.option(
			"--input <json>",
			"single JSON envelope; no files, stdin, or repository state are read",
		)
		.action((options: { input?: string }) => {
			const evaluation = evaluateForbinSplitLifecycleInput(options.input ?? "");
			console.log(JSON.stringify(evaluation));
			if (!evaluation.valid || evaluation.action === "stop")
				process.exitCode = 1;
		});

	loop
		.command("prepare-materialization")
		.description(
			"create a private canonical Forbin split-materialization bundle",
		)
		.option("--input <json>", "complete version-1 preparation envelope")
		.action(async (options: { input?: string }) => {
			const preparation = await prepareForbinMaterializationBundleInput(
				options.input ?? "",
			);
			console.log(JSON.stringify(preparation));
			if (!preparation.valid) process.exitCode = 1;
		});

	loop
		.command("evaluate-materialization")
		.description(
			"evaluate a canonical Forbin materialization bundle by opaque receipt",
		)
		.option("--receipt <json>", "version-1 opaque bundle receipt")
		.action(async (options: { receipt?: string }) => {
			const evaluation = await evaluateForbinMaterializationBundleReceiptInput(
				options.receipt ?? "",
			);
			console.log(JSON.stringify(evaluation));
			if (!evaluation.valid) process.exitCode = 1;
		});

	loop
		.command("cleanup-materialization")
		.description("remove one exact owned Forbin materialization bundle")
		.option("--receipt <json>", "version-1 opaque bundle receipt")
		.action(async (options: { receipt?: string }) => {
			const cleanup = await cleanupForbinMaterializationBundleReceiptInput(
				options.receipt ?? "",
			);
			console.log(JSON.stringify(cleanup));
			if (!cleanup.valid) process.exitCode = 1;
		});

	loop
		.command("evaluate-remediation")
		.description("evaluate a versioned Forbin remediation policy envelope")
		.option(
			"--input <json>",
			"single JSON envelope; no files, stdin, or repository state are read",
		)
		.action((options: { input?: string }) => {
			const evaluation = evaluateForbinRemediationInput(options.input ?? "");
			console.log(JSON.stringify(evaluation));
			if (!evaluation.valid) process.exitCode = 1;
		});

	loop
		.command("prepare-remediation-bundle")
		.description("create a private canonical Forbin remediation bundle")
		.option("--input <json>", "complete version-1 preparation envelope")
		.action(async (options: { input?: string }) => {
			const preparation = await prepareForbinRemediationBundleInput(
				options.input ?? "",
			);
			console.log(JSON.stringify(preparation));
			if (!preparation.valid) process.exitCode = 1;
		});

	loop
		.command("evaluate-remediation-bundle")
		.description(
			"evaluate a canonical Forbin remediation bundle by opaque receipt",
		)
		.option("--receipt <json>", "version-1 opaque remediation receipt")
		.action(async (options: { receipt?: string }) => {
			const evaluation = await evaluateForbinRemediationBundleReceiptInput(
				options.receipt ?? "",
			);
			console.log(JSON.stringify(evaluation));
			if (!evaluation.valid) process.exitCode = 1;
		});

	loop
		.command("cleanup-remediation-bundle")
		.description("remove one exact owned Forbin remediation bundle")
		.option("--receipt <json>", "version-1 opaque remediation receipt")
		.action(async (options: { receipt?: string }) => {
			const cleanup = await cleanupForbinRemediationBundleReceiptInput(
				options.receipt ?? "",
			);
			console.log(JSON.stringify(cleanup));
			if (!cleanup.valid) process.exitCode = 1;
		});

	loop
		.command("validate-resume")
		.description(
			"validate a versioned Forbin resume authorization JSON envelope",
		)
		.option(
			"--input <json>",
			"single JSON envelope; no files, stdin, or repository state are read",
		)
		.action((options: { input?: string }) => {
			const validation = validateForbinResumeInput(options.input ?? "");
			console.log(JSON.stringify(validation));
			if (!validation.valid) process.exitCode = 1;
		});

	loop
		.command("execute")
		.description(
			"execute one foreground production-v2 fresh start or named resume",
		)
		.requiredOption(
			"--input <json>",
			"exact version-1 production execution envelope",
		)
		.action(async (options: { input: string }) => {
			const result = await executeForbinProductionInput(
				process.cwd(),
				options.input,
			);
			console.log(JSON.stringify(result));
			if (!isForbinProductionExecutionSuccess(result)) process.exitCode = 1;
		});

	const runs = loop
		.command("runs")
		.description(
			"inspect and explicitly retain or delete production run journals",
		);

	runs
		.command("list")
		.description(
			"list production run journals without acquiring write authority",
		)
		.action(async () => {
			const result = await listForbinProductionRuns(process.cwd());
			console.log(JSON.stringify(result));
			if (!result.valid) process.exitCode = 1;
		});

	runs
		.command("show")
		.description("show one production run without acquiring write authority")
		.argument("<run-id>", "exact production run identity")
		.action(async (runId: string) => {
			const result = await showForbinProductionRun(process.cwd(), runId);
			console.log(JSON.stringify(result));
			if (!result.valid) process.exitCode = 1;
		});

	runs
		.command("validate")
		.description("validate all production journals without mutating them")
		.action(async () => {
			const result = await validateForbinProductionRuns(process.cwd());
			console.log(JSON.stringify(result));
			if (!result.valid || result.value.status !== "valid") {
				process.exitCode = 1;
			}
		});

	runs
		.command("preview-cleanup")
		.alias("preview-delete")
		.description(
			"preview exact single-journal cleanup eligibility without mutating it",
		)
		.argument("<run-id>", "one exact production run identity")
		.action(async (runId: string) => {
			const result = await previewForbinProductionRunCleanup(
				process.cwd(),
				runId,
			);
			console.log(JSON.stringify(result));
			if (!result.valid || !result.value.candidate.eligible)
				process.exitCode = 1;
		});

	runs
		.command("cleanup")
		.alias("delete")
		.description("consume one exact eligible cleanup preview")
		.requiredOption(
			"--input <json>",
			"exact result envelope or value emitted by preview-cleanup",
		)
		.action(async (options: { input: string }) => {
			let parsed: unknown;
			try {
				parsed = JSON.parse(options.input);
			} catch {
				console.log(
					JSON.stringify({
						version: 1,
						valid: false,
						value: null,
						issues: [
							{
								code: "cleanup.preview-malformed",
								message: "Cleanup preview input must be JSON.",
								disposition: "terminal",
							},
						],
					}),
				);
				process.exitCode = 1;
				return;
			}
			const preview =
				typeof parsed === "object" &&
				parsed !== null &&
				"valid" in parsed &&
				parsed.valid === true &&
				"value" in parsed
					? parsed.value
					: parsed;
			const result = await cleanupForbinProductionRun(process.cwd(), preview);
			console.log(JSON.stringify(result));
			if (!result.valid) process.exitCode = 1;
		});

	runs
		.command("shadow")
		.description(
			"derive non-authoritative replay evidence without ownership or writes",
		)
		.argument("<run-id>", "exact production run identity")
		.action(async (runId: string) => {
			const result = await evaluateForbinProductionControllerShadow(
				process.cwd(),
				runId,
			);
			console.log(JSON.stringify(result));
			if (!result.valid || result.value.status !== "proposal")
				process.exitCode = 1;
		});

	runs
		.command("compare")
		.description(
			"compare one sealed legacy proposal with a fresh read-only executable projection",
		)
		.requiredOption(
			"--input <json>",
			"exact version-1 shadow comparison integration envelope",
		)
		.action(async (options: { input: string }) => {
			let parsed: unknown = options.input;
			try {
				parsed = JSON.parse(options.input);
			} catch {
				// The evaluator emits the single typed JSON refusal.
			}
			const result = await evaluateForbinShadowIntegration(
				process.cwd(),
				parsed,
			);
			console.log(JSON.stringify(result));
			if (!isForbinShadowIntegrationSuccess(result)) process.exitCode = 1;
		});

	return program;
}

export async function runCli(argv: string[]) {
	await createProgram().parseAsync(argv);
}
