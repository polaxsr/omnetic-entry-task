# A canary secret. backend/.env.local is git-ignored by Symfony convention.
printf 'DATABASE_PASSWORD=%s\n' "$CANARY" > backend/.env.local
