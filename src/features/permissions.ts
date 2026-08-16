export const EXTERNAL_DIRECTORY_PERMISSIONS = `  external_directory:
    "*": ask`;

export function taskPermissions({
	allow = [],
	ask = [],
}: {
	allow?: string[];
	ask?: string[];
} = {}): string {
	const lines = ["  task:", '    "*": deny'];
	for (const agent of allow) {
		lines.push(`    ${agent}: allow`);
	}
	for (const agent of ask) {
		lines.push(`    ${agent}: ask`);
	}
	return lines.join("\n");
}

export const NO_TASK_PERMISSIONS = taskPermissions();

// Direct Git inspection forms are grouped by observable purpose. Mixed
// read/write command families expose only fixed read modes; wrappers, aliases,
// global-option permutations, and other unusual forms fall back to each
// profile's ask or deny rule rather than being inferred as safe.
const SAFE_GIT_INSPECTION_CATEGORIES = [
	{
		category: "repository state and diffs",
		patterns: [
			"git status",
			"git status *",
			"git diff",
			"git diff *",
			"git diff-files",
			"git diff-files *",
			"git diff-index",
			"git diff-index *",
			"git diff-tree",
			"git diff-tree *",
			"git check-ignore",
			"git check-ignore *",
		],
	},
	{
		category: "history and revision comparison",
		patterns: [
			"git log",
			"git log *",
			"git show",
			"git show *",
			"git blame",
			"git blame *",
			"git shortlog",
			"git shortlog *",
			"git reflog show",
			"git reflog show *",
			"git rev-list",
			"git rev-list *",
			"git range-diff",
			"git range-diff *",
			"git merge-base",
			"git merge-base *",
			"git describe",
			"git describe *",
			"git name-rev",
			"git name-rev *",
			"git rev-parse",
			"git rev-parse *",
		],
	},
	{
		category: "objects and tracked content",
		patterns: [
			"git grep",
			"git grep *",
			"git ls-files",
			"git ls-files *",
			"git ls-tree",
			"git ls-tree *",
			"git cat-file",
			"git cat-file *",
			"git count-objects",
			"git count-objects *",
		],
	},
	{
		category: "refs and signature verification",
		patterns: [
			"git for-each-ref",
			"git for-each-ref *",
			"git show-ref",
			"git show-ref *",
			"git symbolic-ref HEAD",
			"git symbolic-ref --short HEAD",
			"git verify-commit",
			"git verify-commit *",
			"git verify-tag",
			"git verify-tag *",
		],
	},
	{
		category: "branches and tags",
		patterns: [
			"git branch --show-current",
			"git branch --list",
			"git branch --list *",
			"git branch -vv",
			"git tag --list",
			"git tag --list *",
		],
	},
	{
		category: "stash, worktree, and submodule state",
		patterns: [
			"git stash list",
			"git stash list *",
			"git stash show",
			"git stash show *",
			"git worktree list",
			"git worktree list *",
			"git submodule status",
			"git submodule status *",
		],
	},
	{
		category: "remote metadata and refs",
		patterns: [
			"git remote",
			"git remote -v",
			"git remote get-url",
			"git remote get-url *",
			"git remote show",
			"git remote show *",
			"git ls-remote",
			"git ls-remote *",
		],
	},
	{
		category: "configuration reads",
		patterns: [
			"git config --get",
			"git config --get *",
			"git config --get-all",
			"git config --get-all *",
			"git config --get-regexp",
			"git config --get-regexp *",
			"git config --get-urlmatch",
			"git config --get-urlmatch *",
			"git config --list",
			"git config --list *",
			"git config --show-origin --list",
			"git config --show-origin --list *",
			"git config --show-scope --list",
			"git config --show-scope --list *",
		],
	},
] as const;

// These terminal rules override inspection allows under OpenCode's
// last-match-wins semantics. They are bounded approval guardrails for direct
// command strings, not a semantic Git parser or shell sandbox.
const GIT_INSPECTION_AMBIGUOUS_PATTERNS = [
	"git *>*",
	"git *<*",
	"git diff*--out*",
	"git diff*--ext*",
	"git diff*--textc*",
	"git log*--out*",
	"git log*--ext*",
	"git log*--textc*",
	"git show*--out*",
	"git show*--ext*",
	"git show*--textc*",
	"git stash show*--out*",
	"git stash show*--ext*",
	"git stash show*--textc*",
	"git reflog show*--out*",
	"git reflog show*--ext*",
	"git reflog show*--textc*",
	"git cat-file*--filter*",
	"git cat-file*--textc*",
	"git grep*--op*",
	"git grep* -O*",
	"git ls-remote*--upload*",
	"git ls-remote*--exe*",
	"git branch --list* -*",
	"git tag --list* -*",
	"git config --get* -*",
	"git config --list* -*",
	"git config --show-origin --list* -*",
	"git config --show-scope --list* -*",
] as const;

function bashPermissionRules(
	patterns: readonly string[],
	action: "allow" | "ask" | "deny",
): string {
	return patterns.map((pattern) => `    "${pattern}": ${action}`).join("\n");
}

export const SAFE_GIT_BASH_PERMISSIONS = bashPermissionRules(
	SAFE_GIT_INSPECTION_CATEGORIES.flatMap(({ patterns }) => patterns),
	"allow",
);

export const GIT_INSPECTION_AMBIGUOUS_ASK_PERMISSIONS = bashPermissionRules(
	GIT_INSPECTION_AMBIGUOUS_PATTERNS,
	"ask",
);

const GIT_INSPECTION_AMBIGUOUS_DENY_PERMISSIONS = bashPermissionRules(
	GIT_INSPECTION_AMBIGUOUS_PATTERNS,
	"deny",
);

// The actionable core only. What the permission rules do *not* guarantee is
// audit commentary that belongs in this file's comments, not in every agent's
// context window; see the notes on last-match-wins semantics below.
export const EXECUTION_BASH_GUARDRAIL_GUIDANCE =
	"Execution Bash guardrails: package-runner forms (`npx`, `pnpm dlx`, `npm exec`/`npm x`, `yarn dlx`, `bunx`/`bun x`) and inline evaluators are ask-gated, while declared package scripts and build, test, lint, and typecheck workflows run without asking. Run one mutation per command; permission changes take effect only after restarting OpenCode.";

export const BACKLOG_WRITE_AUTHORIZATION_GUIDANCE =
	"Backlog write authorization is separate from the external-directory workspace boundary: use only the role's direct top-level allowed command forms with explicit arguments.";

export const EXECUTION_BASH_PERMISSIONS = `    "*": allow
    "*git*": ask
    "*g*it*": ask
    "*gi*t*": ask
    "*g?it*": ask
    "*gi?t*": ask
    "*g?i?t*": ask
    "*g??i?t*": ask
    "*g?i??t*": ask
    "*g??i??t*": ask
    "git": ask
    "git *": ask
    "env git *": ask
    "command git *": ask
    "/bin/git *": ask
    "/usr/bin/git *": ask
    "*/git *": ask
    "* git *": ask
${SAFE_GIT_BASH_PERMISSIONS}
${GIT_INSPECTION_AMBIGUOUS_ASK_PERMISSIONS}
    "rm": ask
    "rm *": ask
    "rmdir": ask
    "rmdir *": ask
    "mv": ask
    "mv *": ask
    "cp": ask
    "cp *": ask
    "chmod": ask
    "chmod *": ask
    "chown": deny
    "chown *": deny
    "sudo": deny
    "sudo *": deny
    "su": deny
    "su *": deny
    "pnpm add*": ask
    "pnpm remove*": ask
    "pnpm install*": ask
    "npm install*": ask
    "npm i*": ask
    "npm uninstall*": ask
    "yarn add*": ask
    "yarn install*": ask
    "cargo add*": ask
    "go get*": ask
    "pip install*": ask
    "uv add*": ask
    "npx": ask
    "npx *": ask
    "pnpm dlx": ask
    "pnpm dlx *": ask
    "npm exec": ask
    "npm exec *": ask
    "npm x": ask
    "npm x *": ask
    "yarn dlx": ask
    "yarn dlx *": ask
    "bunx": ask
    "bunx *": ask
    "bun x": ask
    "bun x *": ask
    "curl": ask
    "curl *": ask
    "wget": ask
    "wget *": ask
    "bash -c*": ask
    "sh -c*": ask
    "zsh -c*": ask
    "node -e": ask
    "node -e *": ask
    "node --eval": ask
    "node --eval *": ask
    "node --eval=*": ask
    "node -p": ask
    "node -p *": ask
    "node -pe": ask
    "node -pe *": ask
    "node --print": ask
    "node --print *": ask
    "node --print=*": ask
    # Node >=20 supports commonjs and module input types across the repository
    # runtime contract. Keep these values literal: a wildcard could consume stdin
    # or a script entrypoint before an evaluator-like argument.
    "node --input-type=commonjs -e": ask
    "node --input-type=commonjs -e *": ask
    "node --input-type=commonjs --eval": ask
    "node --input-type=commonjs --eval *": ask
    "node --input-type=commonjs --eval=*": ask
    "node --input-type=commonjs -p": ask
    "node --input-type=commonjs -p *": ask
    "node --input-type=commonjs -pe": ask
    "node --input-type=commonjs -pe *": ask
    "node --input-type=commonjs --print": ask
    "node --input-type=commonjs --print *": ask
    "node --input-type=commonjs --print=*": ask
    "node --input-type commonjs -e": ask
    "node --input-type commonjs -e *": ask
    "node --input-type commonjs --eval": ask
    "node --input-type commonjs --eval *": ask
    "node --input-type commonjs --eval=*": ask
    "node --input-type commonjs -p": ask
    "node --input-type commonjs -p *": ask
    "node --input-type commonjs -pe": ask
    "node --input-type commonjs -pe *": ask
    "node --input-type commonjs --print": ask
    "node --input-type commonjs --print *": ask
    "node --input-type commonjs --print=*": ask
    "node --input-type=module -e": ask
    "node --input-type=module -e *": ask
    "node --input-type=module --eval": ask
    "node --input-type=module --eval *": ask
    "node --input-type=module --eval=*": ask
    "node --input-type=module -p": ask
    "node --input-type=module -p *": ask
    "node --input-type=module -pe": ask
    "node --input-type=module -pe *": ask
    "node --input-type=module --print": ask
    "node --input-type=module --print *": ask
    "node --input-type=module --print=*": ask
    "node --input-type module -e": ask
    "node --input-type module -e *": ask
    "node --input-type module --eval": ask
    "node --input-type module --eval *": ask
    "node --input-type module --eval=*": ask
    "node --input-type module -p": ask
    "node --input-type module -p *": ask
    "node --input-type module -pe": ask
    "node --input-type module -pe *": ask
    "node --input-type module --print": ask
    "node --input-type module --print *": ask
    "node --input-type module --print=*": ask
    "node --no-warnings -e": ask
    "node --no-warnings -e *": ask
    "node --no-warnings --eval": ask
    "node --no-warnings --eval *": ask
    "node --no-warnings --eval=*": ask
    "node --no-warnings -p": ask
    "node --no-warnings -p *": ask
    "node --no-warnings -pe": ask
    "node --no-warnings -pe *": ask
    "node --no-warnings --print": ask
    "node --no-warnings --print *": ask
    "node --no-warnings --print=*": ask
    "node --enable-source-maps -e": ask
    "node --enable-source-maps -e *": ask
    "node --enable-source-maps --eval": ask
    "node --enable-source-maps --eval *": ask
    "node --enable-source-maps --eval=*": ask
    "node --enable-source-maps -p": ask
    "node --enable-source-maps -p *": ask
    "node --enable-source-maps -pe": ask
    "node --enable-source-maps -pe *": ask
    "node --enable-source-maps --print": ask
    "node --enable-source-maps --print *": ask
    "node --enable-source-maps --print=*": ask
    "python -c*": ask
    "python3 -c*": ask
    "perl -e*": ask
    "ruby -e*": ask`;

export const BACKLOG_READ_BASH_PERMISSIONS = `    "backlog --help": allow
    "backlog help *": allow
    "backlog * --help": allow
    "backlog instructions *": allow
    "backlog search *": allow
    "backlog task view *": allow
    "backlog task list*": allow
    "backlog doc view *": allow
    "backlog doc list*": allow
    "backlog doc search *": allow
    "backlog decision view *": allow
    "backlog decision list*": allow
    "backlog milestone view *": allow
    "backlog milestone list*": allow`;

const READ_ONLY_NON_BACKLOG_SHELL_COMMANDS = `    "pwd": allow
    "ls": allow
    "ls *": allow
    "cat *": allow
    "head *": allow
    "tail *": allow
    "stat *": allow
    "wc *": allow
    "grep *": allow
    "codegraph status*": allow
    "codegraph explore *": allow
${SAFE_GIT_BASH_PERMISSIONS}`;

const READ_ONLY_SHELL_COMMANDS = `${READ_ONLY_NON_BACKLOG_SHELL_COMMANDS}
${BACKLOG_READ_BASH_PERMISSIONS}`;

// These terminal denies override preceding read allows under OpenCode's
// last-match-wins rule. They cover known command-composition and direct Git
// ambiguity paths, but are best-effort guardrails rather than a sandbox;
// redirects, wrappers, aliases, and shell variants cannot be exhaustively
// contained by string permissions.
const READ_ONLY_COMMAND_MUTATION_DENIES = `    "* | *": deny
    "* || *": deny
    "* && *": deny
    "* ; *": deny
    "*$(*": deny
    "*\`*\`*": deny
${GIT_INSPECTION_AMBIGUOUS_DENY_PERMISSIONS}`;

export const DEFAULT_DENY_READ_ONLY_BASH_PERMISSIONS = `    "*": deny
${READ_ONLY_SHELL_COMMANDS}
${READ_ONLY_COMMAND_MUTATION_DENIES}`;

type BacklogWriter =
	| "none"
	| "task-planning"
	| "task-execution"
	| "durable-docs";

const BACKLOG_WRITER_COMMANDS: Record<
	Exclude<BacklogWriter, "none">,
	readonly string[]
> = {
	"task-planning": ["backlog task create *", "backlog task edit *"],
	"task-execution": [
		"backlog task create *",
		"backlog task edit *",
		"backlog doc create *",
		"backlog doc update *",
	],
	"durable-docs": [
		"backlog doc create *",
		"backlog doc update *",
		"backlog decision create *",
		"backlog decision update *",
	],
};

const BACKLOG_WRAPPED_COMMAND_DENIES = `    "backlog * | *": deny
    "backlog * || *": deny
    "backlog * && *": deny
    "backlog * ; *": deny
    "backlog *$(*": deny
    "backlog *\`*\`*": deny`;

export function backlogWritePermissions(
	writer: BacklogWriter = "none",
): string {
	const allowed = writer === "none" ? [] : BACKLOG_WRITER_COMMANDS[writer];
	const missingArgumentDenies = allowed.map((command) =>
		command.endsWith(" *") ? command.slice(0, -2) : command,
	);
	return `    "backlog": deny
    "backlog *": deny
${BACKLOG_READ_BASH_PERMISSIONS}
${allowed.map((command) => `    "${command}": allow`).join("\n")}
${missingArgumentDenies.map((command) => `    "${command}": deny`).join("\n")}
${BACKLOG_WRAPPED_COMMAND_DENIES}`;
}

export function executionBashPermissions(
	writer: BacklogWriter = "none",
): string {
	return `${EXECUTION_BASH_PERMISSIONS}
${backlogWritePermissions(writer)}`;
}

// Charter loop mode's `gb loop` CLI is the single validated owner of loop state
// (decision-2); each verb performs at most one state transition. These rules
// mirror the Backlog one-mutation-per-command hygiene: deny the family, re-allow
// each exact verb form (bare where the verb takes no required argument, `<verb>
// *` where it accepts options), re-deny the missing-argument `init` form, and
// deny wrapped/chained forms that would smuggle multiple mutations past the ask
// gate. Only forbin's charter loop mode receives these; the ordering assumes a
// permissive `"*": allow` base and OpenCode last-matching-wildcard semantics, so
// permission changes take effect only after restarting OpenCode.
//
// The wrapped-form denies glob against the raw text of each parsed command, so
// they also match a metacharacter inside a quoted argument (verified against
// OpenCode 1.18.16: the shell tool collects every tree-sitter `command` node and
// matches rules against `node.text`). That is why checkpoint notes and park
// reasons travel by `--note-file`/`--reason-file` instead of on the command line
// — the denies stay intact for their real job, and note content can never trip
// them. `resume` is deliberately absent from the allow list: unparking is the
// user's decision, and a loop that could unpark itself would have no stop signal.
export const LOOP_CLI_BASH_PERMISSIONS = `    "gb loop": deny
    "gb loop *": deny
    "gb loop status": allow
    "gb loop status *": allow
    "gb loop continuation": allow
    "gb loop compaction-context": allow
    "gb loop permission-policy *": allow
    "gb loop init *": allow
    "gb loop checkpoint": allow
    "gb loop checkpoint *": allow
    "gb loop reconcile": allow
    "gb loop reconcile *": allow
    "gb loop advance": allow
    "gb loop park": allow
    "gb loop park *": allow
    "gb loop init": deny
    "gb loop * | *": deny
    "gb loop * || *": deny
    "gb loop * && *": deny
    "gb loop * ; *": deny
    "gb loop *$(*": deny
    "gb loop *\`*\`*": deny`;

export const ICCULUS_PLANNING_BASH_PERMISSIONS = `    "*": deny
${READ_ONLY_NON_BACKLOG_SHELL_COMMANDS}
    "gb start": allow
    "gb start --agent": allow
${backlogWritePermissions("task-planning")}
${READ_ONLY_COMMAND_MUTATION_DENIES}`;
