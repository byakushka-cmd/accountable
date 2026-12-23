# Plan: dark mode

This plan builds the change in `docs/changes/dark-mode/intent.md`, as `docs/spec.md` describes it. If the two disagree, the intent wins. No code is written in this step.

The plan has two firm limits:

- **No new dependencies.** Contrast is checked with a short WCAG formula. Screen comparison uses the Playwright already installed.
- **No backend change.** The mode is a display preference kept in the browser.

Decided on 2026-12-24: in dark mode, chart marks and controls must reach 3:1. In light mode, chart marks keep today's brand colors, so light mode does not change. The intent and `spec.md` 1.8 have been updated to say so.

Open, with a default: the Recharts tooltip writes each value in its series color. In light mode that is Sea Green on white (1.89:1) for deals won and Cerulean on white (3.96:1) for revenue, which fails the 4.5:1 text rule. Changing it would change light mode. Default: treat tooltip values as part of the light-mode chart-mark exception and leave them as they are. In dark mode they pass on black. If the owner prefers ink-colored tooltip text in both modes, only `--chart-tooltip-value` changes.

## Files that change

**Docs**

| File | Change |
|---|---|
| `docs/spec.md` | Already updated to describe dark mode. No further change unless the work finds a gap |
| `docs/changes/dark-mode/intent.md` | Already updated with the chart-mark decision |
| `docs/changes/dark-mode/*.png` | New: `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` |
| `docs/STATUS.md` | Says dark mode is done and how the toggle works |

**Frontend**

| File | Change |
|---|---|
| `frontend/index.html` | Adds a small blocking script that sets `data-mode="dark"` on `<html>` when the saved value is exactly `dark`. Adds a `<link>` to `tokens.css`, so the colors load before the app's JavaScript does. No colors are written in this file |
| `frontend/src/main.tsx` | Drops the `tokens.css` import, which `index.html` now loads |
| `frontend/src/styles/tokens.css` | The light tokens stay as they are, and new tokens are added (table below). Adds a `:root[data-mode="dark"]` block with every dark value and `color-scheme: dark`. Adds `html { background: var(--page) }` so the page is the right color before `app.css` loads. `--mist` is renamed `--quiet`, because in dark mode the quiet fill is no longer Sea Mist |
| `frontend/src/styles/app.css` | Replaces the colors typed directly in the file with tokens: `#fff` twice, `#f7fbfb`, and the two Midnight `rgb()` values. `.btn-primary` gets `color: var(--on-accent)`, which keeps Midnight text on Sea Green in both modes. Adds Recharts tooltip, axis and cursor rules that use tokens, and styles for the toggle. Form fields and `.btn` get `box-shadow: inset 0 0 0 1px var(--field-edge)`. The edge is transparent in light mode, so light mode doesn't change, and it gives dark-mode controls a 3:1 edge. A shadow is used instead of a border, so the layout doesn't move |
| `frontend/src/lib/mode.ts` | New. `readMode()`, `saveMode()` and `applyMode()`, with the storage key `accountable-mode`. Anything other than `dark` means light. If storage cannot be read or written, the page falls back to light without a console error |
| `frontend/src/lib/contrast.ts` | New. The WCAG relative-luminance formula and a `contrast(a, b)` function |
| `frontend/src/ui/ModeToggle.tsx` | New. A `.btn` that names the mode it switches to: "Dark mode" or "Light mode". The label alone states the mode, so there is no `aria-pressed` |
| `frontend/src/ui/Topbar.tsx` | Puts `ModeToggle` at the right end of the top bar, after the nav |
| `frontend/src/pages/Dashboard.tsx` | Sets token colors on both `<Tooltip>`s (box, border, label, cursor), on the axis lines and tick text, and on the line chart's active dot. The light values match the current Recharts 3.11 defaults: `#fff` box, `#ccc` border and cursor, `#000` label, `#666` axis, `#fff` active-dot ring |
| `frontend/src/ui/PipelineColumn.tsx` | The Lost dot uses `var(--quiet)` |

**Tests**

| File | Change |
|---|---|
| `frontend/src/lib/mode.test.ts` | New |
| `frontend/src/lib/contrast.test.ts` | New |
| `frontend/src/styles/tokens.test.ts` | New. Reads `tokens.css` and checks the values and contrast in both modes |
| `frontend/src/ui/ModeToggle.test.tsx` | New |
| `frontend/src/ui/Topbar.test.tsx` | Checks that the toggle is in the top bar |
| `e2e/mode.spec.ts` | New |

**Not changed:** `backend/`, `package.json`, `docs/BRAND.md`, `README.md`, the mockups.

### Tokens

The light values below are the ones used today, now named. The ratios come from the WCAG formula. Brand fills are the same in both modes: Sea Green `#06D6A0`, Marigold `#FFC145`, Coral `#F78C6B`, Cerulean `#118AB2` and Raspberry `#EF476F`.

| Token | Light | Dark | Pair checked, dark ratio |
|---|---|---|---|
| `--page` | `#F0F4F5` | `#04232E` | |
| `--panel` | `#FFFFFF` | `#000000` | |
| `--ink` | `#073B4C` | `#CDD8DB` | on panel 14.44, on page 11.24, on late 11.06, on today 9.88, on soon 9.86 |
| `--muted` | `#4F6D77` | `#8FA9B0` | on panel 8.47, on page 6.59, on hover 5.71, on late 6.49, on today 5.79, on soon 5.79 |
| `--sea-text` | `#05775A` | `#5EE3BF` | on panel 13.22, on soon 9.03 |
| `--raspberry-text` | `#C42850` | `#FF8AA5` | on panel 9.43, on late 7.22 |
| `--late` | `#FDE8EE` | `#3A1424` | |
| `--today` | `#FFF4D6` | `#33290A` | |
| `--today-text` | `#8A5D00` | `#FFD27A` | on today 10.09 |
| `--soon` | `#E5F8F3` | `#06302A` | |
| `--line` | `#E7EEEF` | `#163540` | Grid lines only, not text |
| `--quiet` (was `--mist`) | `#CDD8DB` | `#5F7B84` | Lost dot on panel 4.65, on page 3.62 |
| `--hover` (new) | `#F7FBFB` | `#0B2F3B` | Column under a dragged card |
| `--on-ink` (new) | `#FFFFFF` | `#073B4C` | Active nav and Done button, on Sea Mist 8.30 |
| `--on-accent` (new) | `#073B4C` | `#073B4C` | On Sea Green 6.40, on Marigold 7.46, on Coral 5.13 |
| `--overlay` (new) | `rgb(7 59 76 / 35%)` | `rgb(0 0 0 / 65%)` | Dialog backdrop |
| `--shadow` (new) | `rgb(7 59 76 / 16%)` | `rgb(0 0 0 / 70%)` | Dragged card |
| `--chart-tooltip` (new) | `#FFFFFF` | `#000000` | |
| `--chart-tooltip-line` (new) | `#CCCCCC` | `#3C5560` | |
| `--chart-axis` (new) | `#666666` | `#8FA9B0` | Axis text on panel 8.47 |
| `--chart-cursor` (new) | `#CCCCCC` | `#163540` | |
| `--chart-tooltip-label` (new) | `#000000` | `#CDD8DB` | on tooltip 14.44 |
| `--chart-tooltip-value` (new) | the series color | the series color | Light left as today (see Open). Dark: lowest is Cerulean, 5.30 |
| `--chart-active-dot` (new) | `#FFFFFF` | `#000000` | Ring around the hovered point |
| `--field-edge` (new) | `transparent` | `#5F7B84` | Control edge on panel 4.65, on page 3.62 |

In dark mode the chart marks on black measure: Sea Green 11.13, Marigold 12.97, Coral 8.92, Cerulean 5.30, Raspberry 5.80 and Won (`--sea-text`) 13.22, all above 3:1.

## Order of work

Each phase ends with `npm run check:quick` passing.

**Phase 0: light baseline**

1. On the current commit, before any frontend change, capture light-mode screenshots at 1440×900 on reset sample data:
   - Dashboard, Organizations, Contacts, Deals and Pipeline
   - One organization, one contact and one deal page
   - An open edit dialog and an open delete dialog
   - The dashboard with a chart tooltip showing
2. Use a throwaway folder `e2e/capture/`, listed in `.git/info/exclude` so it never shows in git. It holds a config that reuses `e2e/playwright.config.ts` and its servers and reset, with `testMatch: "*.capture.ts"`, so the normal suite never runs it. It lives inside the repo so that `@playwright/test` resolves. It is deleted at the end of the change.
3. Capture the baseline twice and compare the two runs. They must match exactly before the baseline is trusted. That rules out chart animation and seed data that changes between runs. If they don't match, turn off chart animation in the capture run only, or wait for it to finish, and record which.

**Phase 1: tokens only, light unchanged**

1. Add the new tokens with their light values.
2. Replace the colors typed directly in `app.css` and the Recharts defaults with tokens, and rename `--mist` to `--quiet`.
3. Move the `tokens.css` load into `index.html`. Check that Vite serves it under `npm run dev` and bundles it in a build.
4. Write `contrast.ts` and `tokens.test.ts` (light values and light text pairs).
5. Compare against the Phase 0 baseline with zero tolerance. Any difference is fixed before Phase 2.

**Phase 2: dark tokens**

1. Add the `:root[data-mode="dark"]` block and `color-scheme: dark`.
2. Extend `tokens.test.ts` with the dark pairs from the table.
3. Look at every section with `data-mode="dark"` set by hand in DevTools, and adjust any value that looks wrong. The test keeps the ratios honest.

**Phase 3: the toggle**

1. Write `mode.ts` with its tests.
2. Write `ModeToggle.tsx` with its tests, and add it to the `Topbar` and `Topbar.test.tsx`.
3. Add the blocking script to `index.html`, using the same key and attribute as `mode.ts`.

**Phase 4: end-to-end**

1. Write `e2e/mode.spec.ts`.
2. Run `npm test`.

**Phase 5: finish**

1. Compare light mode with the Phase 0 baseline again, masking only the top bar, where the toggle now sits. Check the top bar by eye.
2. Do a full browser pass in dark mode, by eye:
   - Every section and record page
   - Add, edit and delete dialogs, including a blocked contact delete
   - Field errors, empty states and the no-server message
   - Chart tooltips
   - Pipeline drag, and the late styling on cards and in the Deals table
   - Native inputs, selects and date pickers
   - A clean console
3. Save the four screenshots in `docs/changes/dark-mode/`, at 1440×900 on fresh sample data, using the Phase 0 throwaway setup.
4. Update `docs/STATUS.md`.
5. Run `npm run check`.

## Risks

| Risk | What we do |
|---|---|
| The light-mode refactor shifts a pixel: a token that doesn't match, or a Recharts default copied wrong | Phase 0 baseline and a zero-tolerance comparison after Phase 1 and again at the end. Unit test that every light token keeps its current value |
| Switching `--ink` to Sea Mist breaks text that inherits it on fills. `.btn-primary` inherits ink today, which would put Sea Mist on Sea Green | `--on-accent` and `--on-ink` tokens, with the pairs in the contrast test |
| The page flashes light before the app loads. `tokens.css` is currently imported from JavaScript, so in dev nothing is styled until the module runs | Blocking script plus a `<link>` in `index.html`, and an `html` background in `tokens.css`. An end-to-end test that holds `main.tsx` and checks the background is already dark |
| The `index.html` script and `mode.ts` drift apart on the key or attribute name | The flash test fails if they disagree. A comment in both points to the other |
| Black panels on `#04232E` measure only 1.29:1, so panels may blend into the page, and the brand forbids outlines | Follow BRAND.md as agreed. Judge it on the dark screenshots and raise it with the owner if it reads badly, rather than adding outlines |
| Midnight shadows and backdrops vanish on black | Black `--overlay` and `--shadow` with more opacity. Check by eye in Phase 5 |
| Recharts styles some parts inline (tooltip, cursor, axis), so they ignore the stylesheet | Set them through props that use tokens. Check by eye in both modes |
| Native form controls stay light in dark mode | `color-scheme: dark` in the dark block |
| Local storage is blocked or holds a strange value | `mode.ts` and the boot script catch errors and treat anything other than `dark` as light. Unit tests cover both cases |
| The contrast test only checks the pairs it lists, so a future pair could slip through | The pair list sits next to the tokens in one test file. New tokens are added to it in the same change |
| Sample-data dates move every day, so screenshots taken on different days differ | Take the baseline and the comparison on the same day, after a fresh reset |
| Pre-push needs a clean checkout | The capture setup lives in `e2e/capture/`, which is excluded from git and deleted at the end. Only the four PNGs are committed |
| Tooltip values in light mode fail 4.5:1 today | Left as they are by default, as recorded under Open. Raised with the owner |
| Dark-mode controls need a 3:1 edge, but fields today are a page-colored fill with no edge (1.29:1 on black) | A `--field-edge` inset shadow that is transparent in light mode. Checked in the contrast test |

## Proof

**Unit tests (Vitest)**

- `contrast.test.ts`:
  - Black on white is 21:1.
  - A color against itself is 1:1.
  - A known pair matches a published ratio, for example `#777777` on white at 4.48.
  - Three-digit and six-digit hex give the same result.
- `tokens.test.ts`:
  - Every light token keeps today's value.
  - Every token in the light block also has a dark value.
  - Every text pair in the table meets 4.5:1 in both modes.
  - Every dark chart mark, and the dark `--field-edge`, meets 3:1 on both the panel and the page.
- `mode.test.ts`:
  - The default is light.
  - A saved `dark` reads back as dark, and any other saved value reads as light.
  - `saveMode` writes the value and `applyMode` sets or removes `data-mode`.
  - Reading and writing storage that throws falls back to light without errors.
- `ModeToggle.test.tsx`:
  - The label says "Dark mode" in light and "Light mode" in dark.
  - A click switches the mode, saves it and changes the label.
  - It starts from the saved mode.
- `Topbar.test.tsx`: the toggle is in the top bar next to the nav.
- Coverage stays at 80% or more.

**End-to-end tests (Playwright, `e2e/mode.spec.ts`)**

- A first visit is in light mode. The toggle switches to dark, the page background becomes `#04232E` and panels become black, and dark mode is still on after a reload.
- Switching back to light is also kept after a reload.
- The toggle is visible in every section (Dashboard, Organizations, Contacts, Deals, Pipeline) and on a record page, and the mode carries across navigation.
- With dark mode saved and `main.tsx` held back, the page background is already dark before the app runs.
- In dark mode, an opened dialog and a dashboard chart use dark surfaces.
- A whole pass through the sections in dark mode leaves no console errors.
- Every existing end-to-end test still passes unchanged in light mode.

**By eye, and the other success criteria**

- `npm run check` passes.
- Light mode matches the Phase 0 baseline outside the top bar.
- The Phase 5 dark pass is done.
- The four screenshots are saved in `docs/changes/dark-mode/`.
