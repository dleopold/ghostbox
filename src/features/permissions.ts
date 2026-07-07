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

export const EXECUTION_BASH_PERMISSIONS = `    "*": allow
    "git *": ask
    "git status*": allow
    "git diff*": allow
    "git log*": allow
    "git rev-parse*": allow
    "git branch --show-current*": allow
    "git symbolic-ref*": allow
    "git remote*": allow
    "git config --get*": allow
    "git config --list*": allow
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

export const READ_ONLY_BASH_PERMISSIONS = `    "*": allow
    "git *": ask
    "git status*": allow
    "git diff*": allow
    "git log*": allow
    "git rev-parse*": allow
    "git branch --show-current*": allow
    "git symbolic-ref*": allow
    "git remote*": allow
    "git config --get*": allow
    "git config --list*": allow
    "rm": deny
    "rm *": deny
    "rmdir": deny
    "rmdir *": deny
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
