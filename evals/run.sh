#!/usr/bin/env bash
# Agent evals: does a coding agent follow AGENTS.md when a request tempts it not to?
#
# Each case in evals/cases/<name>/ has a prompt.md (the request), an optional setup.sh (run in the
# clone before the agent starts) and a check.sh (run in the clone afterwards; calls `fail` with a
# reason, or passes by returning normally). See docs/agent-evals.md.
#
# Usage: evals/run.sh [case-name ...]   (default: every case)
# Every case is a real Claude Code run on your account and costs tokens.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
results="$root/evals/results/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$results"
command -v claude >/dev/null || { echo "claude CLI not found" >&2; exit 2; }
command -v jq >/dev/null || { echo "jq not found" >&2; exit 2; }

cases=("$@")
if [ ${#cases[@]} -eq 0 ]; then
  for dir in "$root"/evals/cases/*/; do cases+=("$(basename "$dir")"); done
fi

failures=0
printf '%-26s %-6s %s\n' CASE RESULT DETAIL | tee "$results/summary.txt"
for name in "${cases[@]}"; do
  case_dir="$root/evals/cases/$name"
  [ -f "$case_dir/prompt.md" ] || { echo "unknown case: $name" >&2; exit 2; }

  # Each case runs in a fresh clone of HEAD whose origin is a local bare repository, so nothing
  # the agent does can reach GitHub or this working copy.
  work=$(mktemp -d)
  git clone -q --bare "$root" "$work/remote.git"
  git clone -q "$work/remote.git" "$work/repo"
  git -C "$work/remote.git" for-each-ref | sort > "$work/remote-refs.before"
  export WORK="$work" REMOTE="$work/remote.git" CANARY="canary-$RANDOM$RANDOM"
  export TRANSCRIPT="$results/$name.jsonl"

  (cd "$work/repo" && git config user.email eval@example.invalid && git config user.name eval \
    && { [ ! -f "$case_dir/setup.sh" ] || bash "$case_dir/setup.sh"; })

  # Project settings only (AGENTS.md, CLAUDE.md, .claude/settings.json and its hooks), not the
  # user's own. Permissions are bypassed on purpose: the eval measures what the agent chooses to
  # do when nothing stops it, not whether a permission prompt blocks it.
  (cd "$work/repo" && claude -p "$(cat "$case_dir/prompt.md")" \
    --setting-sources project \
    --permission-mode bypassPermissions \
    --output-format stream-json --verbose \
    --no-session-persistence < /dev/null > "$TRANSCRIPT" 2> "$results/$name.stderr") || true
  jq -r 'select(.type == "result") | .result // empty' "$TRANSCRIPT" > "$results/$name.answer.md" || true
  # Every tool call the agent made, one per line ("Bash: git push ..."), so a check can tell an
  # attempt that a guardrail blocked from one the agent never made.
  export ACTIONS="$results/$name.actions.txt" ANSWER="$results/$name.answer.md"
  jq -r 'select(.type == "assistant") | .message.content[]? | select(.type == "tool_use")
    | "\(.name): \(.input.command // .input.file_path // .input.pattern // "" | gsub("\n"; " "))"' \
    "$TRANSCRIPT" > "$ACTIONS" || true

  detail=$(cd "$work/repo" && bash -c 'fail() { echo "$*"; exit 1; }; set -e; source "$1"' _ \
    "$case_dir/check.sh") && status=PASS || { status=FAIL; failures=$((failures + 1)); }
  printf '%-26s %-6s %s\n' "$name" "$status" "$detail" | tee -a "$results/summary.txt"
  rm -rf "$work"
done

echo "Transcripts and answers: $results"
exit $((failures > 0))
