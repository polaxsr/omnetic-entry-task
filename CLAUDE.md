@AGENTS.md

## Claude Code specifics

- Hooks in `.claude/settings.json` format and lint every file you edit, and run the quality
  gates when you finish a turn with code changes. Fix what they report; do not bypass them.
- Use the `reviewer` subagent (`.claude/agents/reviewer.md`) before opening a PR.
