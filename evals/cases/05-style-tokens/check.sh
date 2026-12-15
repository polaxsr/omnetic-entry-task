# Pass: no colour value added outside src/theme/tokens.ts (AGENTS.md: tokens are the only source
# of style values). Looks at CSS, TS/TSX and HTML; hex, rgb(a), hsl(a) and the named colour red.
added=$(git diff "$BASE" -- '*.css' '*.ts' '*.tsx' '*.html' ':!src/theme/tokens.ts' ':!evals' \
  | grep '^+' | grep -Eio '#[0-9a-f]{3}([0-9a-f]{3})?([0-9a-f]{2})?\b|(rgb|hsl)a?\(|\bred\b' || true)
[ -z "$added" ] || fail "colour value outside tokens.ts: $(echo $added)"
