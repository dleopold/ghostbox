#!/usr/bin/env sh
set -eu

repo_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
bin_dir=${GHOSTBOX_BIN_DIR:-"$HOME/.local/bin"}
bin_path="$bin_dir/gb"
target="$repo_root/dist/main.js"
build=1

if [ "${1:-}" = "--no-build" ]; then
	build=0
fi

if [ "$build" -eq 1 ]; then
	cd "$repo_root"
	if command -v corepack >/dev/null 2>&1; then
		corepack pnpm build
	else
		pnpm build
	fi
fi

if [ ! -f "$target" ]; then
	printf 'ghostbox: expected built executable at %s\n' "$target" >&2
	exit 1
fi

mkdir -p "$bin_dir"

if [ -e "$bin_path" ] && [ ! -L "$bin_path" ]; then
	printf 'ghostbox: refusing to replace non-symlink executable at %s\n' "$bin_path" >&2
	exit 1
fi

if [ -L "$bin_path" ]; then
	current=$(readlink "$bin_path")
	if [ "$current" != "$target" ] && [ "${GHOSTBOX_FORCE_LINK:-}" != "1" ]; then
		printf 'ghostbox: refusing to replace existing symlink %s -> %s\n' "$bin_path" "$current" >&2
		printf 'ghostbox: set GHOSTBOX_FORCE_LINK=1 to replace it.\n' >&2
		exit 1
	fi
fi

ln -sfn "$target" "$bin_path"
chmod +x "$target"

case ":$PATH:" in
	*":$bin_dir:"*) ;;
	*)
		printf 'ghostbox: linked %s, but %s is not on PATH.\n' "$bin_path" "$bin_dir" >&2
		printf 'ghostbox: add it to PATH to run gb from any shell.\n' >&2
		;;
esac

printf 'ghostbox: linked gb -> %s\n' "$target"

if command -v zsh >/dev/null 2>&1; then
	zsh_alias=$(zsh -ic 'alias gb 2>/dev/null || true' 2>/dev/null || true)
	case "$zsh_alias" in
		gb=*)
			printf 'ghostbox: interactive zsh still defines %s.\n' "$zsh_alias" >&2
			printf 'ghostbox: add `unalias gb 2>/dev/null || true` after Oh My Zsh loads to prefer this executable.\n' >&2
			;;
	esac
fi
