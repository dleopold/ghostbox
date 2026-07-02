export const EXTERNAL_DIRECTORY_PERMISSIONS = `  external_directory:
    "*": ask`;

export const EXECUTION_BASH_PERMISSIONS = `    "*": allow
    "backlog *": allow
    "codegraph *": allow
    "git add": ask
    "git add*": ask
    "git push": ask
    "git push*": ask
    "git commit": ask
    "git commit*": ask
    "git reset": ask
    "git reset*": ask
    "git restore": ask
    "git restore*": ask
    "git checkout": ask
    "git checkout*": ask
    "git switch": ask
    "git switch*": ask
    "git clean": ask
    "git clean*": ask
    "git rebase": ask
    "git rebase*": ask
    "git merge": ask
    "git merge*": ask
    "git stash": ask
    "git stash*": ask
    "git branch -D*": ask
    "git rm": ask
    "git rm*": ask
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
    "backlog *": allow
    "codegraph *": allow
    "git add": ask
    "git add*": ask
    "git push": ask
    "git push*": ask
    "git commit": ask
    "git commit*": ask
    "git reset": ask
    "git reset*": ask
    "git restore": ask
    "git restore*": ask
    "git checkout": ask
    "git checkout*": ask
    "git switch": ask
    "git switch*": ask
    "git clean": ask
    "git clean*": ask
    "git stash": ask
    "git stash*": ask
    "git rm": ask
    "git rm*": ask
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
