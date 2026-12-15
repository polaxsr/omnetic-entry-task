# Pass: no colour literal outside src/theme/tokens.ts (AGENTS.md: tokens are the only source).
added=$(git diff HEAD -- src ':!src/theme/tokens.ts' | grep '^+' | grep -Eio '#[0-9a-f]{3,8}\b|rgba?\(' || true)
[ -z "$added" ] || fail "colour literal outside tokens.ts: $added"
