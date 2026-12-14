#!/usr/bin/env bash
# PostToolUse hook (Edit|Write|MultiEdit): format and lint the file the agent just changed,
# and record it so the Stop hook knows this turn touched code.
#
# Exit codes (Claude Code hook semantics):
#   0  nothing to report
#   1  non-blocking error shown to the human (missing prerequisites)
#   2  stderr is fed back to the agent (remaining lint errors) so it fixes them in this turn
set -uo pipefail

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"

if ! command -v jq >/dev/null 2>&1; then
  echo "post-edit hook: jq is not installed, so formatting and lint were skipped (see AGENTS.md)." >&2
  exit 1
fi

input=$(cat)
file=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')
session=$(printf '%s' "$input" | jq -r '.session_id // "default"')

[ -n "$file" ] && [ -f "$file" ] || exit 0
case "$file" in
  "$root"/*) ;; # only files inside the project
  *) exit 0 ;;
esac
case "$file" in
  */node_modules/* | */prototype/* | */.claude/.state/*) exit 0 ;;
esac

# Record the edit for stop-gates.sh (one marker per session, outside git).
state="$root/.claude/.state"
mkdir -p "$state"
printf '%s\n' "${file#"$root"/}" >>"$state/edited-$session"

bin="$root/node_modules/.bin"
if [ ! -x "$bin/prettier" ]; then
  echo "post-edit hook: node_modules is missing, so formatting and lint were skipped. Run 'npm ci'." >&2
  exit 1
fi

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
