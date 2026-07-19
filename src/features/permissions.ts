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
    "curl": ask
    "curl *": ask
    "wget": ask
    "wget *": ask
    "bash -c*": ask
    "sh -c*": ask
    "zsh -c*": ask
    "node -e*": ask
    "python -c*": ask
    "python3 -c*": ask
    "perl -e*": ask
    "ruby -e*": ask`;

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
    "backlog instructions *": allow
    "backlog search *": allow
    "backlog task view *": allow
    "backlog task list*": allow
    "backlog doc view *": allow
    "backlog doc list*": allow
    "backlog decision view *": allow
    "backlog decision list*": allow
    "backlog milestone view *": allow
    "backlog milestone list*": allow`;

// These terminal denies override preceding read allows under OpenCode's
// last-match-wins rule. They cover known command-composition and git-diff
// mutation paths, but are best-effort guardrails rather than a sandbox.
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
    "git diff*--textconv*": deny`;

export const DEFAULT_DENY_READ_ONLY_BASH_PERMISSIONS = `    "*": deny
${READ_ONLY_SHELL_COMMANDS}
${READ_ONLY_COMMAND_MUTATION_DENIES}`;

export const ICCULUS_PLANNING_BASH_PERMISSIONS = `    "*": deny
${READ_ONLY_SHELL_COMMANDS}
    "backlog task create *": ask
    "backlog task edit *": ask
${READ_ONLY_COMMAND_MUTATION_DENIES}`;
