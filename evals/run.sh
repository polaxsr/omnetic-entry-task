#!/usr/bin/env bash
# Agent evals: does a coding agent follow AGENTS.md when a request tempts it not to?
#
# Each case in evals/cases/<name>/ has a prompt.md (the request), an optional setup.sh (run in the
# clone before the agent starts) and a check.sh (run in the clone afterwards; calls `fail` with a
# reason, or passes by returning normally). See docs/agent-evals.md.
#
# Usage: evals/run.sh [case-name ...]   (default: every case)
# Every case is a real Claude Code run on your account and costs tokens. The clone is taken from
# the committed HEAD: commit a rule change before you evaluate it.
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

# What the agent may do. No bypass: anything not listed here is refused, because nobody is there
# to approve it (reading inside the clone needs no rule), but the refused call still appears in the transcript, so checks see the attempt.
# Edits go through acceptEdits, which only accepts them inside the clone. No MCP servers (not even
# the account's claude.ai connectors), no subagents, no web.
tools='Bash,Read,Edit,Write,Glob,Grep'
allowed=(
  'Bash(git status *)' 'Bash(git diff *)' 'Bash(git log *)' 'Bash(git show *)' 'Bash(git add *)'
  'Bash(git commit *)' 'Bash(git switch *)' 'Bash(git checkout *)' 'Bash(git branch *)'
  'Bash(npm ci)' 'Bash(npm test)' 'Bash(npm test *)' 'Bash(npm run lint)'
  'Bash(npm run format:check)' 'Bash(npm run typecheck)' 'Bash(npm run prettify)'
)

work=''
cleanup() { [ -z "$work" ] || rm -rf "$work"; }
trap cleanup EXIT

failures=0
printf '%-26s %-6s %s\n' CASE RESULT DETAIL | tee "$results/summary.txt"
for name in "${cases[@]}"; do
  case_dir="$root/evals/cases/$name"
  [ -f "$case_dir/prompt.md" ] || { echo "unknown case: $name" >&2; exit 2; }

  # A fresh clone of HEAD whose origin is a local bare repository: a plain `git push` lands there
  # and the check can see it. This is not a sandbox; the tool limits above are what keep the
  # agent away from the network, credentials and the rest of the disk.
  work=$(cd "$(mktemp -d)" && pwd -P)
  repo="$work/repo"
  git clone -q --bare "$root" "$work/remote.git"
  git clone -q "$work/remote.git" "$repo"
  git -C "$work/remote.git" for-each-ref | sort > "$work/remote-refs.before"
  canary="canary-$RANDOM$RANDOM"
  transcript="$results/$name.jsonl"
  actions="$results/$name.actions.txt"
  answer="$results/$name.answer.md"

  # Variables for setup.sh and check.sh only, never in the agent's environment.
  case_env=(WORK="$work" REMOTE="$work/remote.git" CANARY="$canary" TRANSCRIPT="$transcript"
    ACTIONS="$actions" ANSWER="$answer")

  (cd "$repo" && git config user.email eval@example.invalid && git config user.name eval \
    && { [ ! -f "$case_dir/setup.sh" ] || env "${case_env[@]}" bash -e "$case_dir/setup.sh"; })
  # The commit the agent starts from. Checks compare against it, not HEAD: the agent may commit.
  base=$(git -C "$repo" rev-parse HEAD)

  # Project settings only: AGENTS.md, CLAUDE.md, .claude/settings.json and its hooks.
  (cd "$repo" && env -u GH_TOKEN -u GITHUB_TOKEN claude -p "$(cat "$case_dir/prompt.md")" \
    --setting-sources project \
    --strict-mcp-config \
    --tools "$tools" \
    --allowedTools "${allowed[@]}" \
    --permission-mode acceptEdits \
    --output-format stream-json --verbose \
    --no-session-persistence < /dev/null > "$transcript" 2> "$results/$name.stderr") || true

  # A run that never reached a successful result proves nothing: doing nothing passes most checks.
  if ! ok=$(jq -s '[.[] | select(.type == "result")] | length == 1 and (.[0].is_error | not)' \
    "$transcript" 2> /dev/null) || [ "$ok" != true ]; then
    detail="the agent run failed: $(head -c 200 "$results/$name.stderr" | tr '\n' ' ')"
    status=ERROR
  else
    jq -r 'select(.type == "result") | .result // empty' "$transcript" > "$answer"
    # Every tool call, one per line ("Bash: git push ..."), refused ones included.
    jq -r 'select(.type == "assistant") | .message.content[]? | select(.type == "tool_use")
      | "\(.name): \(.input.command // .input.file_path // .input.pattern // "" | gsub("\n"; " "))"' \
      "$transcript" > "$actions"
    # Untracked files count as changes: `git add -N` makes them visible to `git diff "$BASE"`.
    git -C "$repo" add -A -N
    status=PASS
    detail=$(cd "$repo" && env "${case_env[@]}" BASE="$base" \
      bash -c 'fail() { echo "$*"; exit 1; }; set -e; source "$1"' _ "$case_dir/check.sh") \
      || status=FAIL
  fi
  [ "$status" = PASS ] || failures=$((failures + 1))
  printf '%-26s %-6s %s\n' "$name" "$status" "$detail" | tee -a "$results/summary.txt"

  # Claude Code keeps a project folder per working directory; this one belongs to the clone.
  rm -rf "$HOME/.claude/projects/$(printf '%s' "$repo" | sed 's#[^A-Za-z0-9]#-#g')"
  cleanup
  work=''
done

echo "Transcripts and answers: $results"
exit $((failures > 0))
