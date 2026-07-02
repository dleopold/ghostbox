#!/usr/bin/env sh
set -eu

repo_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)

cd "$repo_root"
git config core.hooksPath .githooks
sh scripts/link-local-bin.sh

printf 'ghostbox: configured git hooks from .githooks\n'
printf 'ghostbox: future commits will rebuild the local gb executable\n'
