# 0002. Agent configuration lives in the repository

- **Status**: Accepted
- **Date**: 2026-12-14

## Context

This project is built with AI coding agents. Agents start every session cold; their output is
only as good as the context and the feedback they get. Rules kept in someone's head, or in one
tool's private settings, do not reach the next session, the next tool or the next teammate.

## Decision

The agent setup is versioned with the code:

- **`AGENTS.md`** is the single source of rules, readable by any agent (Claude Code, Codex,
  Cursor). `CLAUDE.md` only imports it and adds Claude-specific notes. Subtrees with their own
  stack (`backend/`) get a nested `AGENTS.md`.
- **Hooks** (`.claude/settings.json`, `.claude/hooks/`) are deterministic feedback loops:
  format and lint every edited file, and run the quality gates before an agent may finish a
  turn in which it edited files. Rules that must never be broken are checked by tools, not left
  to prompts. Hooks and permission rules prevent accidents; they are not a security boundary,
  so the full gates also run before every PR (and in CI once it exists).
- **A `reviewer` subagent** (`.claude/agents/reviewer.md`) reviews each branch with a fresh
  context: the author does not review its own work. It is instructed not to change files; its
  tools allow running tests and git, so "read-only" is a rule, not a sandbox.
- **MCP servers** (`.mcp.json`): context7 for current library docs instead of model memory,
  Playwright for checking the UI in a real browser.
- **Skills** are added only when a workflow has been done by hand at least once and is about to
  repeat, so each one encodes real experience rather than guesses. A skill must also fix a failure
  we have seen: first a fresh agent does the task without it, and the skill is written only if
  that agent gets something wrong. After the backend phases, an `add-api-endpoint` skill was
  tested this way. A fresh agent with only `AGENTS.md` added `GET /api/tasks/stats` correctly:
  contract first, a failing test, contract assertions, a mutation check on the ownership test,
  and a route clash with `/api/tasks/{key}` that it noticed itself. So no skill was added. It
  would only repeat `AGENTS.md`, and two copies of a rule drift apart. The subtle defects of the
  later phases (a NUL byte, resolver order, `$` before a newline) were found by the reviewer,
  which no recipe would list in advance.
- **Lessons learned**: when an agent makes a mistake, the fix includes a rule in `AGENTS.md`,
  so the same mistake is less likely next time.

## Alternatives considered

- **Prompting ad hoc, no shared config**: fastest to start, but nothing accumulates and results
  depend on whoever wrote the prompt.
- **Tool-specific config only** (`CLAUDE.md` with all rules): locks the rules to one tool.

## Consequences

- Any contributor, human or agent, gets the same rules and the same gates.
- The setup is reviewable in PRs like any other code.
- It costs upkeep: rules must be pruned when they stop being true, or agents follow stale ones.
