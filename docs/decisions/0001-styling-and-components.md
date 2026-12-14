# 0001. Styling: own components, no UI kit

- **Status**: Accepted
- **Date**: 2026-12-14

## Context

The brief (`README.md`) asks for a **component system** of basic building blocks (Button,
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
- No runtime styling dependency; CSS Modules are scoped and built into Vite. Jest needs a
  module mapper for `*.module.css` (a dependency and a config change), added together with the
  first styled component.
- Accessibility is on us. The quick-actions menu needs focus handling, `Escape` to close and
  correct ARIA roles; this is covered by component tests.
