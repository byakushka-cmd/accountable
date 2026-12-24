# Review: dark-mode

Reviewed `main..HEAD` against `docs/REVIEW.md` on 2026-12-24, after the review fixes. The first review of this branch was not saved, so this is a second review and its findings may differ from the ones that were fixed.

## Important

None.

## Bugs

None found. Blocked storage falls back to light in both `mode.ts` and the `index.html` script. Any saved value other than `dark` means light. The flash test holds `main.tsx`, which works because the end-to-end servers run Vite's dev server.

## Security

None found. The mode is the only thing stored, in local storage. There is no backend change.

## Matches spec.md and plan.md

1. **The plan's light tooltip label value is wrong, and the code is right.** `plan.md` gives `--chart-tooltip-label` a light value of `#000000`, as "the Recharts default". Recharts doesn't set a label color, so today's label inherits `--ink` (`#073B4C`). `tokens.css` uses `#073b4c`, which keeps light mode unchanged. `plan.md` still says `#000000`.
2. **Dark values differ from the plan's token table.** `--overlay` is `rgb(4 35 46 / 85%)` against the plan's `rgb(0 0 0 / 65%)`. Phase 2 allows values to change by eye, but `plan.md` wasn't updated, so its table no longer describes the code.
3. **The bar chart cursor gains a stroke.** `Dashboard.tsx` gives the bar chart's hover cursor `stroke: var(--chart-cursor)` as well as a fill. Recharts drew it with no stroke before. In light mode the stroke has the same color as the fill, so it only widens the band by about a pixel, and only while hovering. The plan's Phase 0 baseline names "a chart tooltip" without saying which chart, so this may not have been compared.

Nothing in the change is outside what `spec.md` describes.

## Standards

No findings. The new functions are short, every color is a token (no hex or `rgb()` remains outside `tokens.css` and the tests), and the tests cover the default, saved, invalid and blocked-storage cases.

## Nits

1. `TOOLTIP_STYLE` in `Dashboard.tsx` also carries `labelFormatter`, which isn't styling. Something like `TOOLTIP_PROPS` would say what it holds.
