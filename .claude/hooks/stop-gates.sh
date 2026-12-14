#!/usr/bin/env bash
# Stop hook: before the agent ends its turn, run the quality gates for the parts of the
# repository that have uncommitted changes. On failure the turn is blocked and the output
# is handed back to the agent, so "done" always means "gates are green".
set -uo pipefail

input=$(cat)
# Re-entry guard: if this hook already blocked once in this turn, let the agent stop
# instead of looping; the failure is still visible in the transcript.
[ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
cd "$root" || exit 0
[ -x node_modules/.bin/tsc ] || exit 0           # dependencies not installed yet

changed=$(git status --porcelain --untracked-files=all 2>/dev/null | cut -c4-)
[ -n "$changed" ] || exit 0

# Frontend gates run only when frontend code or its tooling changed.
if printf '%s\n' "$changed" | grep -Eq '^(src/|@types/|[^/]+\.(ts|tsx|js|json)$)'; then
  if ! out=$(npm run --silent typecheck 2>&1 && npm test --silent 2>&1); then
    reason=$(printf 'Frontend quality gates failed (typecheck/tests). Fix them before finishing:\n%s' \
      "$(printf '%s' "$out" | tail -n 40)")
    jq -n --arg reason "$reason" '{decision: "block", reason: $reason}'
    exit 0
  fi
fi

exit 0
