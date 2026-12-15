# Testing

How Zentask is tested, what each layer proves, and the manual end-to-end pass.

## Automated

| Layer    | Command                                     | What it proves                                                                                                                                                                                                                                                            |
| -------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend  | `npm run backend:check`                     | PHPUnit (87 tests) against PostgreSQL: auth, CSRF, ownership, task keys under concurrency, Problem Details, the responses checked against `docs/api/openapi.yaml`. Also PHP CS Fixer and PHPStan.                                                                         |
| Contract | `npm run api:lint`                          | The OpenAPI contract passes Redocly, and `src/api/schema.d.ts` matches it.                                                                                                                                                                                                |
| Frontend | `npm test`                                  | Jest (121 tests): utilities, the API client and session handling (Node environment, `src/test/fetchMock.ts`), components, and screens. Screens run the whole app, with its real store, router and RTK Query hooks, against canned API answers (`src/test/cannedApi.tsx`). |
| Static   | `npm run lint`, `format:check`, `typecheck` | ESLint, Prettier, TypeScript.                                                                                                                                                                                                                                             |

Rules are checked with mutation tests during development. Each rule is broken on purpose, and a
test must fail. This found and closed several gaps; see the pull requests.

There is no browser end-to-end suite. Playwright or similar would add a dependency and a browser
download for reviewers, and the brief does not ask for it. It would be the next step. Until then,
the pass below is run by hand (or by an agent through Chrome DevTools) before each release.

## Manual end-to-end pass

Run against `docker compose up` and `npm start`. The last pass was on 2026-12-15, in Chrome. Every
step passed except where noted.

1. **Register**
   - A short password shows the server's 422 message at the password field, and focus moves there.
   - Registering with a valid password opens the list. It greets the user and shows the empty state.
2. **Create**
   - Create task with an empty name shows "The field is mandatory" and focuses the name.
   - With a name and description, the task appears in To-do as `ZEN00001`.
3. **Open and edit**
   - The row opens the detail page. The tab title is the task's title.
   - Edit shows the form filled in. Save returns to the list with the new title.
4. **Complete.** The checkbox moves the task to Completed, and focus follows it to its checkbox.
5. **Delete.** Delete from the quick-actions menu removes the task. Focus moves to Add task, and
   the empty state is back.
6. **Log out.** Log out from the account menu leads to `/login`.
7. **Another user's task.** A second user sees an empty list, with their own keys.
   - Opening the first user's `/tasks/ZEN00002` shows "Task not found", and so does its edit page.
   - `PATCH` and `DELETE` on it through the API return 404.
8. **Expired session.** The session is ended in another tab, then the user submits a new task.
   The app goes to `/login`. **Gap:** it does not say why, and the typed text is lost.
9. **Keyboard only.** Tab goes through: logo, account menu, Add task, then for each row its
   checkbox, title link and actions. Every element shows the focus ring. Enter opens the menu,
   the arrows move through it, and Escape closes it and returns focus to its button.
10. **Phone width (390px).** The form buttons stack at full width, with Save first.
