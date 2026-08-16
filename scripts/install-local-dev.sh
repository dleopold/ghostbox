#!/usr/bin/env sh
set -eu

repo_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
bin_dir=${GHOSTBOX_BIN_DIR:-"$HOME/.local/bin"}
bin_path="$bin_dir/gb"
snapshot_dir="$repo_root/.local-bin"
snapshot_path="$snapshot_dir/gb"
staged_path="$snapshot_dir/.gb-stage-$$"
legacy_target="$repo_root/dist/main.js"
retire_loop_state=${GHOSTBOX_RETIRE_LOOP_STATE:-}

cleanup() {
	rm -f "$staged_path"
}
trap cleanup EXIT HUP INT TERM

case "$retire_loop_state" in
	"" | abandon | reconstruct) ;;
	*)
		printf 'ghostbox: GHOSTBOX_RETIRE_LOOP_STATE must be empty, abandon, or reconstruct.\n' >&2
		exit 1
		;;
esac

if [ -e "$bin_path" ] && [ ! -L "$bin_path" ]; then
	printf 'ghostbox: refusing to replace non-symlink executable at %s\n' "$bin_path" >&2
	exit 1
fi

if [ -L "$bin_path" ]; then
	current=$(readlink "$bin_path")
	if [ "$current" != "$snapshot_path" ] && [ "$current" != "$legacy_target" ] && [ "${GHOSTBOX_FORCE_LINK:-}" != "1" ]; then
		printf 'ghostbox: refusing to replace existing symlink %s -> %s\n' "$bin_path" "$current" >&2
		printf 'ghostbox: set GHOSTBOX_FORCE_LINK=1 to replace it.\n' >&2
		exit 1
	fi
fi

cd "$repo_root"
git config core.hooksPath .githooks

if command -v corepack >/dev/null 2>&1; then
	corepack pnpm build
else
	pnpm build
fi

if [ ! -f "$legacy_target" ]; then
	printf 'ghostbox: expected built executable at %s\n' "$legacy_target" >&2
	exit 1
fi

mkdir -p "$snapshot_dir" "$bin_dir"
cp "$legacy_target" "$staged_path"
chmod +x "$staged_path"

if [ -n "${GHOSTBOX_CONFIG_DIR:-}" ]; then
	if [ -n "$retire_loop_state" ]; then
		"$staged_path" global-profile install --config-dir "$GHOSTBOX_CONFIG_DIR" --retire-loop-state "$retire_loop_state"
	else
		"$staged_path" global-profile install --config-dir "$GHOSTBOX_CONFIG_DIR"
	fi
else
	if [ -n "$retire_loop_state" ]; then
		"$staged_path" global-profile install --retire-loop-state "$retire_loop_state"
	else
		"$staged_path" global-profile install
	fi
fi

mv "$staged_path" "$snapshot_path"
ln -sfn "$snapshot_path" "$bin_path"

case ":$PATH:" in
	*":$bin_dir:"*) ;;
	*)
		printf 'ghostbox: installed %s, but %s is not on PATH.\n' "$bin_path" "$bin_dir" >&2
		printf 'ghostbox: add it to PATH to run gb from any shell.\n' >&2
		;;
esac

printf 'ghostbox: configured git hooks from .githooks\n'
printf 'ghostbox: promoted gb and its global profile together\n'
printf 'ghostbox: restart OpenCode to load the promoted profile\n'

if command -v zsh >/dev/null 2>&1; then
	zsh_alias=$(zsh -ic 'alias gb 2>/dev/null || true' 2>/dev/null || true)
	case "$zsh_alias" in
		gb=*)
			printf 'ghostbox: interactive zsh still defines %s.\n' "$zsh_alias" >&2
			printf 'ghostbox: add `unalias gb 2>/dev/null || true` after Oh My Zsh loads to prefer this executable.\n' >&2
			;;
	esac
fi
