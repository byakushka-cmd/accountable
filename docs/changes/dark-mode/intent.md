# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice in this browser's local storage. The saved mode applies before the page draws, so a dark page never flashes light. No backend or database change.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in both modes meets WCAG AA: at least 4.5:1 for normal text and 3:1 for large text. In dark mode, chart marks and controls also reach 3:1. Light-mode chart marks keep today's brand colors, so light mode does not change. spec.md gets this rule written in.
- Dark mode follows BRAND.md: page `#04232E`, pure black `#000000` panels and cards, Sea Mist `#CDD8DB` ink, and Sea Green and Marigold lightened for small text.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
