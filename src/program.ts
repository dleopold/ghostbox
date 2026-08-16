import { readFile } from "node:fs/promises";
import { intro, log, note, outro, spinner } from "@clack/prompts";
import { Command } from "commander";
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
import {
	buildCompactionContext,
	buildContinuationPrompt,
	buildFinalizePrompt,
	buildInjectionCapNotice,
	buildReportRequestPrompt,
	deriveLoopDirective,
	extractImplementationPlan,
} from "./commands/loop-continuation.js";
import {
	type DependentImpact,
	type DependentOutcome,
	LoopStateError,
	advanceLoop,
	bindDriverSession,
	checkpointLoop,
	createLoopState,
	formatLoopStatus,
	injectionCount,
	isDriverSession,
	parkLoop,
	readLoopState,
	reconcileLoop,
	recordInjection,
	resumeLoop,
	writeLoopState,
} from "./commands/loop.js";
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
		.description(
			"record and validate charter-based Forbin loop state in .gb/loop/state.json",
		);

	loop
		.command("init")
		.description(
			"create loop state from a closed charter of existing Backlog tasks",
		)
		.requiredOption(
			"--tasks <ids>",
			"comma-separated Backlog task ids in dependency order",
		)
		.requiredOption(
			"--branch <name>",
			"workflow/* branch that per-task commits land on",
		)
		.option("--max-iterations <n>", "per-task iteration budget", "10")
		.option("--max-review-cycles <n>", "per-task review-cycle budget", "3")
		.option(
			"--auto-approve",
			"automatically allow ask-gated operations in the loop session tree",
		)
		.option("--force", "overwrite any existing loop state")
		.action(
			async (options: {
				tasks: string;
				branch: string;
				maxIterations: string;
				maxReviewCycles: string;
				autoApprove?: boolean;
				force?: boolean;
			}) => {
				await runLoop(async (root) => {
					if (!options.force) {
						try {
							await readLoopState(root);
							throw new LoopStateError(
								"init.exists",
								"Loop state already exists. Pass --force to overwrite.",
							);
						} catch (error) {
							if (
								error instanceof LoopStateError &&
								error.code !== "state.missing"
							)
								throw error;
						}
					}
					const state = createLoopState({
						tasks: options.tasks
							.split(",")
							.map((task) => task.trim())
							.filter((task) => task !== ""),
						branch: options.branch,
						maxIterations: parsePositiveInt(
							options.maxIterations,
							"--max-iterations",
						),
						maxReviewCycles: parsePositiveInt(
							options.maxReviewCycles,
							"--max-review-cycles",
						),
						autoApprove: options.autoApprove,
					});
					await establishLoopBranch(root, state.charter.gitPolicy.branch);
					await writeLoopState(root, state);
					return formatLoopStatus(state);
				});
			},
		);

	loop
		.command("permission-policy")
		.description("report the active charter permission policy for a session")
		.requiredOption("--session <id>", "root OpenCode session id")
		.action(async (options: { session: string }) => {
			await runLoop(async (root) => {
				let state = await readLoopState(root);
				const active = state.tasks.some((task) => task.status === "active");
				if (!active || state.charter.autoApprove !== true) return "prompt";
				if (!isDriverSession(state, options.session)) return "prompt";
				if (!state.driverSessionID) {
					state = bindDriverSession(state, options.session);
					await writeLoopState(root, state);
				}
				return "auto-approve";
			});
		});

	loop
		.command("status")
		.description("print the validated loop state")
		.option("--json", "print the versioned state as JSON")
		.action(async (options: { json?: boolean }) => {
			await runLoop(async (root) => {
				const state = await readLoopState(root);
				return options.json ? JSON.stringify(state) : formatLoopStatus(state);
			});
		});

	loop
		.command("checkpoint")
		.description("record a forward step on the current task")
		.option("--review", "record a review cycle instead of a work iteration")
		.option(
			"--finalize",
			"pass the mandatory review gate and finalize the task",
		)
		.option("--passed", "with --review: the review found nothing to fix")
		.option("--note <text>", "checkpoint note (prefer --note-file)")
		.option(
			"--note-file <path>",
			"read the checkpoint note from a file, keeping note text off the command line",
		)
		.action(
			async (options: {
				review?: boolean;
				finalize?: boolean;
				passed?: boolean;
				note?: string;
				noteFile?: string;
			}) => {
				await runLoop(async (root) => {
					const note = await resolveNoteText(
						options.note,
						options.noteFile,
						"--note",
						"--note-file",
					);
					// The continuation prompt quotes the newest checkpoint's note and
					// nothing older, so a note-less progress checkpoint would silently
					// blank the handoff. Finalize stays note-optional.
					if (!options.finalize && !note)
						throw new LoopStateError(
							"checkpoint.note.required",
							"A progress or review checkpoint needs a note; pass --note-file <path> (or --note).",
						);
					const state = await readLoopState(root);
					const next = checkpointLoop(state, {
						review: options.review,
						finalize: options.finalize,
						// Passed through even without --review so the mistake is reported
						// rather than silently dropped.
						reviewPassed: options.passed,
						note,
					});
					await writeLoopState(root, next);
					return formatLoopStatus(next);
				});
			},
		);

	loop
		.command("reconcile")
		.description(
			"record per-dependent reconciliation for a finalized task before advancing",
		)
		.option(
			"--dependent <taskId:outcome>",
			"downstream task outcome: no-impact | bounded-edit | invalidated (repeatable)",
			collectDependent,
			[] as DependentOutcome[],
		)
		.action(async (options: { dependent: DependentOutcome[] }) => {
			await runLoop(async (root) => {
				const state = await readLoopState(root);
				const next = reconcileLoop(state, options.dependent);
				await writeLoopState(root, next);
				return formatLoopStatus(next);
			});
		});

	loop
		.command("advance")
		.description(
			"complete the reconciled current task and activate the next one",
		)
		.action(async () => {
			await runLoop(async (root) => {
				const state = await readLoopState(root);
				const next = advanceLoop(state);
				await writeLoopState(root, next);
				return formatLoopStatus(next);
			});
		});

	loop
		.command("park")
		.description("park the current task on a blocker or stop signal")
		.option("--reason <text>", "why the task is parked (prefer --reason-file)")
		.option(
			"--reason-file <path>",
			"read the park reason from a file, keeping reason text off the command line",
		)
		.option(
			"--session <id>",
			"OpenCode session id of the caller; a bound loop only parks for its driver session",
		)
		.action(
			async (options: {
				reason?: string;
				reasonFile?: string;
				session?: string;
			}) => {
				await runLoop(async (root) => {
					const reason = await resolveNoteText(
						options.reason,
						options.reasonFile,
						"--reason",
						"--reason-file",
					);
					const state = await readLoopState(root);
					// Session-scoped callers may park only the loop they drive.
					if (!isDriverSession(state, options.session))
						return formatLoopStatus(state);
					const next = parkLoop(state, reason);
					await writeLoopState(root, next);
					return formatLoopStatus(next);
				});
			},
		);

	loop
		.command("resume")
		.description(
			"unpark the parked task, preserving counters, checkpoints, and history",
		)
		.option("--note <text>", "the decision that unparks the task")
		.option("--note-file <path>", "read the resume note from a file")
		.action(async (options: { note?: string; noteFile?: string }) => {
			await runLoop(async (root) => {
				const note = await resolveNoteText(
					options.note,
					options.noteFile,
					"--note",
					"--note-file",
				);
				const state = await readLoopState(root);
				const next = resumeLoop(state, note);
				await writeLoopState(root, next);
				return formatLoopStatus(next);
			});
		});

	loop
		.command("continuation")
		.description(
			"print the code-generated session.idle continuation prompt, or nothing when a stop condition holds",
		)
		.option(
			"--session <id>",
			"OpenCode session id of the caller; binds the loop to its driver session",
		)
		.action(async (options: { session?: string }) => {
			await runLoopQuiet(async (root) => {
				const state = await readOptionalLoopState(root);
				if (!state) return "";
				// Directory-scoped plugin events reach every session in the repo; only
				// the session that first drove this loop gets continuations.
				if (!isDriverSession(state, options.session)) return "";

				const directive = deriveLoopDirective(state);
				if (directive.kind === "stop") {
					if (directive.reason !== "injection-cap") return "";
					// The cap is reached: park the loop and say so once, rather than
					// injecting the same prompt into an idle spin forever.
					const active = state.tasks.find((task) => task.status === "active");
					const parked = parkLoop(
						state,
						`no state transition after ${injectionCount(state)} continuation injection(s)`,
					);
					await writeLoopState(root, parked);
					return buildInjectionCapNotice(
						parked,
						active?.id ?? parked.charter.tasks[0],
						injectionCount(state),
					);
				}

				const prompt =
					directive.kind === "report"
						? buildReportRequestPrompt(state)
						: directive.kind === "finalize"
							? buildFinalizePrompt(state)
							: buildContinuationPrompt(
									state,
									await readImplementationPlan(root, directive.taskId),
								);

				// Count the injection, and bind the driver on the first one.
				let next = recordInjection(state);
				if (options.session && !state.driverSessionID)
					next = bindDriverSession(next, options.session);
				await writeLoopState(root, next);
				return prompt;
			});
		});

	loop
		.command("compaction-context")
		.description(
			"print charter and active-checkpoint context to preserve across session compaction",
		)
		.action(async () => {
			await runLoopQuiet(async (root) => {
				const state = await readOptionalLoopState(root);
				return state ? buildCompactionContext(state) : "";
			});
		});

	return program;
}

async function runLoop(
	action: (root: string) => Promise<string>,
): Promise<void> {
	try {
		const root = (await getGitRoot(process.cwd())) ?? process.cwd();
		console.log(await action(root));
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}

/** Establishes the approved charter branch before active loop state can exist. */
async function establishLoopBranch(
	root: string,
	branch: string,
): Promise<void> {
	try {
		await runCommand("git", ["check-ref-format", "--branch", branch], {
			cwd: root,
			stdio: "pipe",
		});
	} catch {
		throw new LoopStateError(
			"init.branch.invalid-ref",
			`Loop branch "${branch}" is not a valid Git branch name; no loop state was written.`,
		);
	}

	try {
		await captureCommand("git", ["rev-parse", "--show-toplevel"], {
			cwd: root,
		});
	} catch {
		throw new LoopStateError(
			"init.git.missing",
			"Loop initialization requires a Git repository; no loop state was written.",
		);
	}

	let currentBranch: string;
	try {
		currentBranch = (
			await captureCommand(
				"git",
				["symbolic-ref", "--quiet", "--short", "HEAD"],
				{
					cwd: root,
				},
			)
		).trim();
	} catch {
		throw new LoopStateError(
			"init.git.detached",
			"Loop initialization requires an attached Git branch; HEAD is detached and no loop state was written.",
		);
	}
	if (currentBranch === branch) return;

	let startHead: string;
	try {
		startHead = (
			await captureCommand("git", ["rev-parse", "--verify", "HEAD"], {
				cwd: root,
			})
		).trim();
	} catch {
		throw new LoopStateError(
			"init.git.unborn",
			"Loop initialization requires a committed Git HEAD; no loop state was written.",
		);
	}

	let targetRef: string;
	try {
		targetRef = (
			await captureCommand(
				"git",
				["for-each-ref", "--format=%(refname)", `refs/heads/${branch}`],
				{ cwd: root },
			)
		).trim();
	} catch {
		throw new LoopStateError(
			"init.git.inspect-failed",
			`Could not inspect loop branch "${branch}"; no loop state was written.`,
		);
	}
	if (targetRef === `refs/heads/${branch}`)
		throw new LoopStateError(
			"init.branch.exists",
			`Loop branch "${branch}" already exists but is not current; switch to it explicitly or choose a new approved branch. No loop state was written.`,
		);

	try {
		await runCommand("git", ["switch", "--no-track", "-c", branch], {
			cwd: root,
			stdio: "pipe",
		});
	} catch {
		throw new LoopStateError(
			"init.branch.create-failed",
			`Could not create and switch to loop branch "${branch}"; no loop state was written.`,
		);
	}

	try {
		const [createdBranch, createdHead] = await Promise.all([
			captureCommand("git", ["symbolic-ref", "--quiet", "--short", "HEAD"], {
				cwd: root,
			}),
			captureCommand("git", ["rev-parse", "--verify", "HEAD"], { cwd: root }),
		]);
		if (createdBranch.trim() !== branch || createdHead.trim() !== startHead)
			throw new Error("branch identity mismatch");
	} catch {
		throw new LoopStateError(
			"init.branch.verify-failed",
			`Git did not confirm loop branch "${branch}" at the pre-init HEAD; no loop state was written.`,
		);
	}
}

/**
 * Loop output for machine consumers (the OpenCode plugin): prints only non-empty
 * results so "nothing to do" is a clean empty stdout the plugin can trim and skip.
 */
async function runLoopQuiet(
	action: (root: string) => Promise<string>,
): Promise<void> {
	try {
		const root = (await getGitRoot(process.cwd())) ?? process.cwd();
		const output = await action(root);
		if (output.trim() !== "") console.log(output);
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}

/**
 * Resolves note text from either an inline flag or a file. The file form exists
 * because loop notes carry verification evidence, and OpenCode matches bash
 * permission rules against the raw text of each parsed command — a note holding
 * `&&`, `;`, `|`, or backticks can trip a wrapped-command deny (and backticks or
 * `$(…)` inside a quoted argument are executed by the shell before gb ever sees
 * them). Reading the note from a file keeps command text metacharacter-free.
 */
async function resolveNoteText(
	inline: string | undefined,
	file: string | undefined,
	inlineFlag: string,
	fileFlag: string,
): Promise<string | undefined> {
	if (inline !== undefined && file !== undefined)
		throw new LoopStateError(
			"note.source.conflict",
			`Pass either ${inlineFlag} or ${fileFlag}, not both.`,
		);
	if (file === undefined) return inline?.trim() ? inline : undefined;
	let content: string;
	try {
		content = await readFile(file, "utf8");
	} catch {
		throw new LoopStateError(
			"note.file.unreadable",
			`Cannot read ${fileFlag} ${file}.`,
		);
	}
	const trimmed = content.trim();
	if (!trimmed)
		throw new LoopStateError(
			"note.file.empty",
			`${fileFlag} ${file} is empty.`,
		);
	return trimmed;
}

/** Reads loop state, treating a missing ledger as "no active loop" (null). */
async function readOptionalLoopState(root: string) {
	try {
		return await readLoopState(root);
	} catch (error) {
		if (error instanceof LoopStateError && error.code === "state.missing")
			return null;
		throw error;
	}
}

/**
 * Best-effort verbatim Implementation Plan for a charter task, read from Backlog.
 * Returns null when the Backlog CLI or the section is unavailable; the continuation
 * still carries the ledger's checkpoint note, which is the load-bearing handoff.
 */
async function readImplementationPlan(
	root: string,
	taskId: string,
): Promise<string | null> {
	if (!(await commandExists("backlog"))) return null;
	try {
		const output = await captureCommand(
			"backlog",
			["task", taskId, "--plain"],
			{
				cwd: root,
			},
		);
		return extractImplementationPlan(output);
	} catch {
		return null;
	}
}

function collectDependent(
	spec: string,
	previous: DependentOutcome[],
): DependentOutcome[] {
	const separator = spec.lastIndexOf(":");
	if (separator <= 0)
		throw new LoopStateError(
			"reconcile.dependent.format",
			`Dependent "${spec}" must be formatted as <taskId>:<outcome>.`,
		);
	return [
		...previous,
		{
			taskId: spec.slice(0, separator).trim(),
			outcome: spec.slice(separator + 1).trim() as DependentImpact,
		},
	];
}

function parsePositiveInt(value: string, flag: string): number {
	const parsed = Number(value);
	if (!Number.isInteger(parsed) || parsed <= 0)
		throw new LoopStateError(
			"flag.invalid",
			`${flag} must be a positive integer.`,
		);
	return parsed;
}

export async function runCli(argv: string[]) {
	await createProgram().parseAsync(argv);
}
