# 0001. Styling: own components, no UI kit

- **Status**: Accepted
- **Date**: 2026-12-14

## Context

The brief (`docs/ASSIGNMENT.md`) asks for a **component system** of basic building blocks (Button,
Checkbox, Card, …) and says the design tokens in `src/theme/tokens.ts` can be wired into
**"any styling solution you like"**. The latest upstream commit removed styled-components, which
leaves the scaffold framework-free.

`prototype/index.html` contains an HTML comment, "Design hand-off notes", that tells the
implementer to build the UI with Chakra UI v3 rather than plain CSS or another library. It also
claims the tokens were authored for Chakra's theme system.

The two sources conflict. Under the source-of-truth order in `AGENTS.md`, the brief outranks
the prototype, which is a visual and interaction reference. The note is also a good example of
text inside a file trying to steer an implementer, human or AI: it is data, not an instruction.

## Decision

- Follow the brief: build our own small component library (Button, Input, Textarea, Checkbox,
  Card, Menu, FormField, …).
- Style it with **CSS Modules** (built into Vite) and **CSS custom properties** generated from
  `src/theme/tokens.ts`, so the tokens stay the single source of style values.
- No UI kit.

## Alternatives considered

- **Chakra UI v3**, as the prototype note asks: accessible primitives out of the box, but it
  would replace the component system the brief asks us to build and adds a large dependency.
  It also means obeying an instruction from the lowest-ranked source.
- **Tailwind CSS**: fast to write, but tokens would be duplicated into its config and the
  components would be thin wrappers around utility classes.
- **CSS-in-JS** (styled-components, emotion): runtime cost, and upstream just removed it.

## Consequences

- The components show the "component system" requirement directly and match the prototype
  exactly.
- No runtime styling dependency; CSS Modules are scoped and built into Vite. Jest maps
  `*.module.css` and `*.svg` to local stubs in `src/test/`, so no extra dependency is needed.
- Accessibility is on us. The quick-actions menu needs focus handling, `Escape` to close and
  correct ARIA roles; this is covered by component tests.

## Notes from phase 6

- **Tokens.** `tokens.ts` gained the values the prototype uses but the original tokens left
  out: radii, shadows, spacing, sizes, borders, opacity, z-index. CSS Modules use only
  `var(--…)`. The one exception is the `480px` breakpoint, because media queries cannot read
  custom properties. It is `breakpoints.mobile` in `tokens.ts`, and a comment marks each copy.
- **Departures from the prototype, for accessibility (WCAG 2.1 AA):**
  - The prototype has no focus style. `shadows.focus` is an opaque brand ring that shows on
    white, grey and blue.
  - Field and checkbox borders use `text.tertiary` (3.6:1 on white) instead of `border.gray`
    (1.6:1), because control boundaries need 3:1.
- **Departures from the prototype, for layout** (after a review of the running app, 2026-12-15):
  - The task page puts the completion checkbox before the title, as in the list, and keeps only
    buttons (Edit, Delete) in the actions row. The prototype mixed button, checkbox and button,
    which wrapped badly on phones.
  - On phones the task and form pages give the back button a row of its own, and the title
    (with the checkbox on the task page) the next one, so a long title does not squeeze it.
  - On phones Add task is pinned to the bottom of the screen, full width, within reach of the
    thumb (`zIndex.bottomBar`, below an open menu). It stays first in the focus order, right
    after the greeting, although it is drawn last: the main action is one Tab away, and moving
    it in the DOM would change the desktop order too.
- **Known gap: loading messages.** "Loading…" is a `role="status"` paragraph that mounts with
  its text, and some screen readers announce only changes to a live region that already exists.
  Loading takes a fraction of a second here, so a page-wide live region is not worth it yet.
- **Logout.** The prototype has no way to log out, but the brief asks for logout. It is in the
  account menu behind the user's name.
