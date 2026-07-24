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

export const SAFE_GIT_BASH_PERMISSIONS = `    "git status*": allow
    "git diff*": allow
    "git log*": allow
    "git show*": allow
    "git blame*": allow
    "git grep*": allow
    "git ls-files*": allow
    "git ls-tree*": allow
    "git check-ignore*": allow
    "git cat-file*": allow
    "git diff-files*": allow
    "git diff-index*": allow
    "git diff-tree*": allow
    "git for-each-ref*": allow
    "git show-ref*": allow
    "git merge-base*": allow
    "git describe*": allow
    "git name-rev*": allow
    "git shortlog*": allow
    "git count-objects*": allow
    "git rev-parse*": allow
    "git branch --show-current*": allow
    "git branch --list*": allow
    "git branch -vv*": allow
    "git symbolic-ref*": allow
    "git tag --list*": allow
    "git stash list*": allow
    "git stash show*": allow
    "git worktree list*": allow
    "git submodule status*": allow
    "git reflog show*": allow
    "git remote": allow
    "git remote -v*": allow
    "git remote get-url*": allow
    "git remote show*": allow
    "git config --get*": allow
    "git config --list*": allow`;

export const EXECUTION_BASH_GUARDRAIL_GUIDANCE =
	"Execution Bash guardrails: remote or package-runner forms (including `npx`, `pnpm dlx`, `npm exec`/`npm x`, `yarn dlx`, and `bunx`/`bun x`) and inline evaluators are ask-gated interactive approval guardrails; OpenCode auto mode may approve ask rules, so these rules do not provide containment or a sandbox guarantee; normal declared package scripts and build, test, lint, and typecheck workflows remain allowed.";

export const BACKLOG_WRITE_AUTHORIZATION_GUIDANCE =
	"Backlog write authorization is separate from the external-directory workspace boundary: use only the role's direct top-level allowed command forms with explicit arguments and one mutation per command. OpenCode applies last matching wildcard rules, so generated-agent permission changes take effect only after restarting OpenCode.";

export const EXECUTION_BASH_PERMISSIONS = `    "*": allow
    "git *": ask
${SAFE_GIT_BASH_PERMISSIONS}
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

export const BACKLOG_READ_BASH_PERMISSIONS = `    "backlog instructions *": allow
    "backlog search *": allow
    "backlog task view *": allow
    "backlog task list*": allow
    "backlog doc view *": allow
    "backlog doc list*": allow
    "backlog decision view *": allow
    "backlog decision list*": allow
    "backlog milestone view *": allow
    "backlog milestone list*": allow`;

const READ_ONLY_SHELL_COMMANDS = `    "pwd": allow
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
${SAFE_GIT_BASH_PERMISSIONS}
${BACKLOG_READ_BASH_PERMISSIONS}`;

// These terminal denies override preceding read allows under OpenCode's
// last-match-wins rule. They cover known command-composition and Git
// diff-capable mutation paths, but are best-effort guardrails rather than a
// sandbox.
// Redirect syntax is intentionally omitted: an allowed wildcard command can
// include a redirect, so Bash permission rules cannot provide containment.
const READ_ONLY_COMMAND_MUTATION_DENIES = `    "* | *": deny
    "* || *": deny
    "* && *": deny
    "* ; *": deny
    "*$(*": deny
    "*\`*\`*": deny
    "git diff*--output*": deny
    "git diff*--ext-diff*": deny
    "git diff*--textconv*": deny
    "git log*--output*": deny
    "git log*--ext-diff*": deny
    "git log*--textconv*": deny
    "git show*--output*": deny
    "git show*--ext-diff*": deny
    "git show*--textconv*": deny
    "git stash*--output*": deny
    "git stash*--ext-diff*": deny
    "git stash*--textconv*": deny
    "git reflog show*--output*": deny
    "git reflog show*--ext-diff*": deny
    "git reflog show*--textconv*": deny`;

export const DEFAULT_DENY_READ_ONLY_BASH_PERMISSIONS = `    "*": deny
${READ_ONLY_SHELL_COMMANDS}
${READ_ONLY_COMMAND_MUTATION_DENIES}`;

export const FORBIN_LOOP_CONTROLLER_BASH_PERMISSIONS = `    "*": deny
${READ_ONLY_SHELL_COMMANDS}
    "gb loop validate-manifest": allow
    "gb loop validate-manifest *": allow
    "gb loop initialize-worktree": allow
    "gb loop initialize-worktree *": allow
    "gb loop evaluate-worktree": allow
    "gb loop evaluate-worktree *": allow
    "gb loop evaluate-remediation": allow
    "gb loop evaluate-remediation *": allow
    "gb loop validate-resume --input *": allow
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
	return `    "backlog": deny
    "backlog *": deny
${BACKLOG_READ_BASH_PERMISSIONS}
${allowed.map((command) => `    "${command}": allow`).join("\n")}
${BACKLOG_WRAPPED_COMMAND_DENIES}`;
}

export function executionBashPermissions(
	writer: BacklogWriter = "none",
): string {
	return `${EXECUTION_BASH_PERMISSIONS}
${backlogWritePermissions(writer)}`;
}

export const ICCULUS_PLANNING_BASH_PERMISSIONS = `    "*": deny
${READ_ONLY_SHELL_COMMANDS}
${backlogWritePermissions("task-planning")}
${READ_ONLY_COMMAND_MUTATION_DENIES}`;
