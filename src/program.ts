import { intro, log, note, outro, spinner } from "@clack/prompts";
import { Command, Option } from "commander";
import {
	collectAgentBrowserPreflightInput,
	evaluateAgentBrowserPreflight,
} from "./commands/agent-browser-preflight.js";
import { validateAgentBrowserResultInput } from "./commands/agent-browser-result.js";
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
import {
	addReference,
	formatReferences,
	listReferences,
	removeReference,
} from "./commands/reference.js";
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
		.option("--agent", "print nothing when ready and bounded actions otherwise")
		.option(
			"--config-dir <path>",
			"OpenCode global configuration directory used for profile inspection",
		);
	start.action(async () => {
		try {
			const options = start.opts<{
				json?: boolean;
				verbose?: boolean;
				agent?: boolean;
				configDir?: string;
			}>();
			const result = await inspectStartReadiness({
				cwd: process.cwd(),
				getGitRoot,
				commandExists,
				configDir: options.configDir,
			});
			const output = options.json
				? JSON.stringify(result)
				: formatStartResult(result, {
						verbose: options.verbose,
						agent: options.agent,
					});
			if (output) console.log(output);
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
		.addOption(
			new Option(
				"--no-backlog-auto-commit",
				"disable Backlog.md autoCommit for a fresh Backlog project; existing projects preserve their current setting",
			),
		)
		.addOption(
			new Option(
				"--backlog-auto-commit",
				"retired compatibility alias for the fresh-project default",
			).hideHelp(),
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
			"install or remove the managed Ghostbox workflow and Context7 in OpenCode global configuration",
		);

	for (const operation of ["install", "remove"] as const) {
		const operationCommand = globalProfile
			.command(operation)
			.description(
				`${operation} only Ghostbox-managed global workflow configuration and artifacts`,
			)
			.option(
				"--config-dir <path>",
				"OpenCode global configuration directory (defaults to absolute $XDG_CONFIG_HOME/opencode, or ~/.config/opencode when unset or empty)",
			);
		if (operation === "install")
			operationCommand.option(
				"--retire-loop-state <action>",
				"acknowledge preserved active legacy loop state: abandon or reconstruct",
			);
		operationCommand.action(
			async (options: {
				configDir?: string;
				retireLoopState?: "abandon" | "reconstruct";
			}) => {
				try {
					if (
						options.retireLoopState !== undefined &&
						options.retireLoopState !== "abandon" &&
						options.retireLoopState !== "reconstruct"
					)
						throw new Error(
							"--retire-loop-state must be either abandon or reconstruct.",
						);
					const configDir = options.configDir ?? defaultGlobalProfileDir();
					const result =
						operation === "install"
							? await installGlobalProfile(configDir, {
									projectDir: process.cwd(),
									retireLoopState: options.retireLoopState,
								})
							: await removeGlobalProfile(configDir);
					log.success(result.message);
				} catch (error) {
					log.error(error instanceof Error ? error.message : String(error));
					process.exitCode = 1;
				}
			},
		);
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

	const reference = program
		.command("reference")
		.description(
			"configure OpenCode access to related repositories from this project",
		);

	reference
		.command("add")
		.description("allow reads and ask before edits in a related Git repository")
		.argument("<alias>", "short reference name, such as api")
		.argument("<repository>", "path to the related Git repository")
		.option(
			"--description <text>",
			"description shown to agents (defaults to an associated-repository description)",
		)
		.action(
			async (
				alias: string,
				repository: string,
				options: { description?: string },
			) => {
				try {
					const result = await addReference(
						process.cwd(),
						alias,
						repository,
						options.description,
					);
					log.success(result.message);
				} catch (error) {
					log.error(error instanceof Error ? error.message : String(error));
					process.exitCode = 1;
				}
			},
		);

	reference
		.command("list")
		.description("list related repositories configured for this project")
		.action(async () => {
			try {
				console.log(formatReferences(await listReferences(process.cwd())));
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	reference
		.command("remove")
		.description(
			"remove a related repository reference and its generated rules",
		)
		.argument("<alias>", "reference name to remove")
		.action(async (alias: string) => {
			try {
				const result = await removeReference(process.cwd(), alias);
				log.success(result.message);
			} catch (error) {
				log.error(error instanceof Error ? error.message : String(error));
				process.exitCode = 1;
			}
		});

	return program;
}

export async function runCli(argv: string[]) {
	await createProgram().parseAsync(argv);
}
