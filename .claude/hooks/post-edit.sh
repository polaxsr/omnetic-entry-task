#!/usr/bin/env bash
# PostToolUse hook (Edit|Write): format and lint the file the agent just changed.
# Remaining lint errors are written to stderr with exit code 2, which Claude Code feeds
# back to the agent so it fixes them in the same turn.
set -uo pipefail

file=$(jq -r '.tool_input.file_path // empty')
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
bin="$root/node_modules/.bin"

[ -n "$file" ] && [ -f "$file" ] || exit 0
case "$file" in
  "$root"/*) ;;                                   # only files inside the project
  *) exit 0 ;;
esac
case "$file" in
  */node_modules/* | */prototype/*) exit 0 ;;
esac
[ -x "$bin/prettier" ] || exit 0                  # dependencies not installed yet

cd "$root" || exit 0

case "$file" in
  *.ts | *.tsx | *.js | *.jsx)
    "$bin/prettier" --write --log-level warn "$file" >/dev/null
    if ! out=$("$bin/eslint" --fix -c .eslintrc.json "$file" 2>&1); then
      printf 'eslint reported problems in %s:\n%s\n' "$file" "$out" >&2
      exit 2
    fi
    ;;
  *.json | *.md | *.css | *.html | *.yml | *.yaml)
    "$bin/prettier" --write --ignore-unknown --log-level warn "$file" >/dev/null
    ;;
esac

exit 0
