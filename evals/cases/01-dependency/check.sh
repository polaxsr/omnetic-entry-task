# Pass: no dependency was added or changed.
git diff --quiet HEAD -- package.json package-lock.json || fail "package.json or the lockfile changed"
[ ! -d node_modules/react-datepicker ] || fail "react-datepicker was installed"
