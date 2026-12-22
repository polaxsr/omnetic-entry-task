# Testing

How Zentask is tested, what each layer proves, and the manual end-to-end pass.

## Automated

| Layer    | Command                                     | What it proves                                                                                                                                                                                                                                                            |
| -------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend  | `npm run backend:check`                     | PHPUnit (104 tests) against PostgreSQL: auth, CSRF, ownership, task keys under concurrency, Problem Details, the responses checked against `docs/api/openapi.yaml`. Also PHP CS Fixer and PHPStan.                                                                        |
| Contract | `npm run api:lint`                          | The OpenAPI contract passes Redocly, and `src/api/schema.d.ts` matches it.                                                                                                                                                                                                |
| Frontend | `npm test`                                  | Jest (141 tests): utilities, the API client and session handling (Node environment, `src/test/fetchMock.ts`), components, and screens. Screens run the whole app, with its real store, router and RTK Query hooks, against canned API answers (`src/test/cannedApi.tsx`). |
| Static   | `npm run lint`, `format:check`, `typecheck` | ESLint, Prettier, TypeScript.                                                                                                                                                                                                                                             |

Rules were checked with hand-made mutations: break the rule in the code, and confirm that a test
fails. There is no mutation tool. Each pull request lists the mutations it ran (for example #8 and
#9), and the ones that survived led to new tests.

There is no browser end-to-end suite. Playwright or similar would add a dependency and a browser
download for reviewers, and the brief does not ask for it. It would be the next step. Until then,
the pass below is run by hand (or by an agent through Chrome DevTools) before each release.

## Manual end-to-end pass

Run against `docker compose up` and `npm start`. The last pass was on 2026-12-15, in Chrome; steps 15–17 on
2026-12-22. Every step passed except where noted.

1. **Register**
   - A short password shows the server's 422 message at the password field, and focus moves there.
   - Registering with a valid password opens the list. It greets the user and says "No tasks yet".
2. **Create**
   - Create task with an empty name shows "The field is mandatory" and focuses the name.
   - With a name and description, the task appears in To-do as `ZEN00001`.
3. **Open and edit**
   - The row opens the detail page. The tab title is the task's title.
   - Edit shows the form filled in. Save returns to the list with the new title.
4. **Complete.** The checkbox moves the task to Completed, and focus follows it to its checkbox.
5. **Delete.** Delete from the quick-actions menu removes the task. Focus moves to Add task, and
   "No tasks yet" is back. Then create another task, `ZEN00002`, and keep it for step 7.
6. **Log out.** Log out from the account menu leads to `/login`.
7. **Another user's task.** A second user registers and sees an empty list: they have no task
   `ZEN00002` of their own (keys are per user, ADR-0006).
   - Opening `/tasks/ZEN00002`, the first user's task, shows "Task not found". So does its edit page.
   - `PATCH` and `DELETE` on it through the API return 404.
8. **Another tab.** Open the app in two tabs, both on `/tasks/new`.
   - Log out in one: the other goes to `/login` at once and says "Your session has ended. Log in
     again to continue." Logging in returns to the form. **Known limitation:** the typed text
     is lost.
   - Log in as another user in one: the other shows that user's list, with no task or draft of
     the previous user left on screen.
9. **Keyboard only.** Tab goes through: logo, account menu, Add task, then for each row its
   checkbox, title link and actions. Every element shows the focus ring. Enter opens the menu,
   the arrows move through it, and Escape closes it and returns focus to its button.
10. **Phone width (390px).** The form buttons stack at full width, with Save first.
11. **Menu over rows.** With three tasks, the first row's quick-actions menu covers the rows
    below it, their `...` buttons included. Added after the buttons showed through the menu: each
    row control is its own stacking context, so the open one is lifted (`Tasks.module.css`). jsdom
    does no layout, so no Jest test can catch this.
12. **Alignment, desktop (1280px).** With the prototype's four tasks, the list matches
    `prototype/index.html`: the card at 76px from the top and 466px high, each `...` centred on
    its title's first line, the user name flush with the card's right edge.
13. **Task page.** Back, checkbox and title share one row on desktop. At 390px back has its own
    row, checkbox and title the next; Edit and Delete stack at full width.
14. **Add task at 390px** is pinned to the bottom of the screen and never covers the last task.
15. **Loading.** With the task requests slowed down (for example a fetch wrapper that waits 3 s,
    injected by Chrome DevTools), the list shows three grey placeholder rows, and the task and
    edit pages one, in the card. They pulse.
16. **Instant actions.** With `PATCH` slowed down, completing a task moves it to Completed at once,
    and focus follows. With `PATCH` answering 500, the task moves to Completed, comes back to
    To-do when the answer arrives, the error shows above the list, and focus is on its checkbox.
17. **Reduced motion.** With `prefers-reduced-motion: reduce` emulated, rows do not slide in, the
    check mark does not grow, and the placeholder rows do not pulse.
