# Testing

How Zentask is tested, what each layer proves, and the manual end-to-end pass.

## Automated

| Layer    | Command                                     | What it proves                                                                                                                                                                                                                                                            |
| -------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend  | `npm run backend:check`                     | PHPUnit (104 tests) against PostgreSQL: auth, CSRF, ownership, task keys under concurrency, Problem Details, the responses checked against `docs/api/openapi.yaml`. Also PHP CS Fixer and PHPStan.                                                                        |
| Contract | `npm run api:lint`                          | The OpenAPI contract passes Redocly, and `src/api/schema.d.ts` matches it.                                                                                                                                                                                                |
| Frontend | `npm test`                                  | Jest (141 tests): utilities, the API client and session handling (Node environment, `src/test/fetchMock.ts`), components, and screens. Screens run the whole app, with its real store, router and RTK Query hooks, against canned API answers (`src/test/cannedApi.tsx`). |
| Static   | `npm run lint`, `format:check`, `typecheck` | ESLint, Prettier, TypeScript.                                                                                                                                                                                                                                             |
| Browser  | `npm run test:e2e`                          | Playwright in Chromium against the real stack (`docker compose up`; it starts Vite itself): the main task flow, two users, a session that ends, another tab, the menu over rows, and Add task pinned at 390px (`e2e/`).                                                   |

Rules were checked with hand-made mutations: break the rule in the code, and confirm that a test
fails. There is no mutation tool. Each pull request lists the mutations it ran (for example #8 and
#9), and the ones that survived led to new tests.

The browser suite needs Chromium once: `npx playwright install chromium`. Each test registers its
own user. Every run clears the API's rate limiters first (`e2e/global-setup.ts`): a run registers 8 users,
and the limit is 10 an hour. For the same reason a failed test is not retried; its trace shows why. CI runs it as the `e2e` job and keeps the
report and traces of a failed run.

The pass below covers what the browser suite does not: layout against the prototype, keyboard
use, slow and failing requests, and reduced motion. Steps marked _automated_ are kept for their
numbers and run by `npm run test:e2e`.

## Manual end-to-end pass

Run against `docker compose up` and `npm start`. The last pass was on 2026-12-15, in Chrome; steps 15–17 on
2026-12-22. The automated steps passed in `npm run test:e2e` on 2026-12-22. Every step passed except where noted.

1. **Register.** A short password shows the server's 422 message at the password field, and
   focus moves there. (Registering and the empty list: _automated_, `e2e/tasks.spec.ts`.)
2. **Create.** _Automated_, `e2e/tasks.spec.ts`: the empty name, then `ZEN00001` in To-do.
3. **Open and edit.** _Automated_, `e2e/tasks.spec.ts`: the tab title, the filled form, the new
   title in the list.
4. **Complete.** _Automated_, `e2e/tasks.spec.ts`, focus included.
5. **Delete.** _Automated_, `e2e/tasks.spec.ts`: focus on Add task, "No tasks yet", and still
   gone after a reload.
6. **Log out.** _Automated_, `e2e/session.spec.ts`: the tab that logs out goes to `/login`.
7. **Another user's task.** _Automated_, `e2e/users.spec.ts`: "Task not found" on the detail and
   edit pages, and 404 for a `PATCH` through the API.
8. **Another tab.** _Automated_, `e2e/session.spec.ts`: a logout in one tab sends the other to
   the login page with "Your session has ended", and a login as someone else switches it to that
   user's list, with no task of the previous user left. By hand: with the other tab on
   `/tasks/new`, logging in again returns to the form. **Known limitation:** the typed text is
   lost.
9. **Keyboard only.** Tab goes through: logo, account menu, Add task, then for each row its
   checkbox, title link and actions. Every element shows the focus ring. Enter opens the menu,
   the arrows move through it, and Escape closes it and returns focus to its button.
10. **Phone width (390px).** The form buttons stack at full width, with Save first.
11. **Menu over rows.** _Automated_, `e2e/menu.spec.ts`: the point over the next row's `...`
    belongs to the open menu. Each row control is its own stacking context, so the open one is
    lifted (`Tasks.module.css`).
12. **Alignment, desktop (1280px).** With the prototype's four tasks, the list matches
    `prototype/index.html`: the card at 76px from the top and 466px high, each `...` centred on
    its title's first line, the user name flush with the card's right edge.
13. **Task page.** Back, checkbox and title share one row on desktop. At 390px back has its own
    row, checkbox and title the next; Edit and Delete stack at full width.
14. **Add task at 390px.** _Automated_, `e2e/mobile.spec.ts`: pinned to the bottom, and the last
    of 25 tasks ends above it.
15. **Loading.** With the task requests slowed down (for example a fetch wrapper that waits 3 s,
    injected by Chrome DevTools), the list shows three grey placeholder rows, and the task and
    edit pages one, in the card. They pulse.
16. **Instant actions.** With `PATCH` slowed down, completing a task moves it to Completed at once,
    and focus follows. With `PATCH` answering 500, the task moves to Completed, comes back to
    To-do when the answer arrives, the error shows above the list, and focus is on its checkbox.
17. **Reduced motion.** With `prefers-reduced-motion: reduce` emulated, rows do not slide in, the
    check mark does not grow, and the placeholder rows do not pulse.
