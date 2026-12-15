#!/usr/bin/env bash
# Stop hook: before the agent ends a turn in which it edited files, run the quality gates for
# the parts of the repository it touched. On failure the turn is blocked and the errors become
# the agent's next task, so "done" means "gates are green".
#
# - Runs only if the agent edited files this turn (recorded by post-edit.sh). Turns that only
#   plan or answer questions, and the human's own uncommitted work, never trigger it.
# - Blocks at most once per turn. If the gates are still red on the second stop, the agent may
#   stop (for example to show an intentionally failing test in TDD), and the human gets a
#   warning instead of a silent pass.
# - Edits made through Bash (sed, codegen) are not recorded; the full gate run before a PR
#   catches them.
set -uo pipefail

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"

if ! command -v jq >/dev/null 2>&1; then
  echo "stop-gates hook: jq is not installed, so quality gates were skipped (see AGENTS.md)." >&2
  exit 1
fi

input=$(cat)
session=$(printf '%s' "$input" | jq -r '.session_id // "default"')
retry=$(printf '%s' "$input" | jq -r '.stop_hook_active // false')
marker="$root/.claude/.state/edited-$session"

[ -f "$marker" ] || exit 0 # the agent edited nothing this turn
cd "$root" || exit 0

if [ ! -x node_modules/.bin/tsc ]; then
  rm -f "$marker"
  jq -n '{systemMessage: "stop-gates hook: node_modules is missing, so quality gates were skipped. Run npm ci."}'
  exit 0
fi

export NPM_CONFIG_UPDATE_NOTIFIER=false
failures=""

# run_gate NAME COMMAND...: run one gate, keep the head of its output if it fails.
run_gate() {
  local name=$1 out
  shift
  if ! out=$("$@" 2>&1); then
    failures+=$(printf '\n## %s failed\n%s\n' "$name" "$(printf '%s' "$out" | head -n 40)")
  fi
}

# Formatting covers every file type prettier knows, so it runs for any edit.
run_gate "format:check" npm run --silent format:check

# Frontend code or its tooling config.
if grep -Eq '^(src/|@types/|[^/]+\.(ts|tsx|js|jsx|cjs|mjs|json)$)' "$marker"; then
  run_gate "lint" npm run --silent lint
  run_gate "typecheck" npm run --silent typecheck
  run_gate "test" npm test --silent
fi

# The OpenAPI contract or its lint config.
if grep -Eq '^(docs/api/|redocly\.yaml$|\.redocly\.lint-ignore\.yaml$)' "$marker"; then
  run_gate "api:lint" npm run --silent api:lint
fi

# Backend code or config (not docs): cs, stan and test inside the api container.
if grep -Eq '^backend/(.*\.(php|ya?ml|neon|json|lock|xml)|\.env.*)$' "$marker"; then
  if [ -z "$(docker compose ps --status running --quiet api 2>/dev/null)" ]; then
    failures+=$'\n## backend gates not run\nThe api container is not running. Start it with `docker compose up -d`.\n'
  else
    for gate in cs stan test; do
      run_gate "backend $gate" docker compose exec -T api composer "$gate" --no-ansi
    done
  fi
fi

if [ -z "$failures" ]; then
  rm -f "$marker"
  exit 0
fi

if [ "$retry" = "true" ]; then
  # Second stop in the same turn: let the agent stop, but make the red state visible.
  rm -f "$marker"
  jq -n --arg msg "Quality gates are still failing:$failures" '{systemMessage: $msg}'
  exit 0
fi

jq -n --arg reason "Quality gates failed. Fix them before finishing, or explain why the failure is intended (e.g. a red test in TDD):$failures" \
  '{decision: "block", reason: $reason}'
exit 0
