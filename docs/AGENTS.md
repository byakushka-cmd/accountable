# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It describes the product.

Each change has a folder `docs/changes/<branch name>/` with its `intent.md` and `plan.md`. Read only the folder for the current change. When the work departs from `plan.md`, for example a value changed by eye, update `plan.md` in the same change so it still describes the code.

- `docs/STANDARDS.md`: how to write code
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

## Screenshots

Take UI screenshots with Playwright at 1440×900 against the end-to-end servers, which reset the sample data. Write a temporary spec in `e2e/`, call `resetData` from `e2e/helpers.ts`, set the mode through local storage (`accountable-mode`), run only that spec with `npx playwright test -c e2e/playwright.config.ts <spec>`, then delete the spec. The sample data's dates move with the calendar, so screenshots that include dates or the dashboard differ from one day to the next. A changed PNG is not a regression unless the layout or colors changed. Compare a before and after taken on the same day.

## Tests

`npm test` runs every unit and end-to-end test: pytest, Vitest, then Playwright. The command fails if any test fails.

`npm run check:quick` runs secret scans, Prettier and ESLint (including security rules), Ruff formatting, lint, complexity, Python security rules, tsc, ty, and unit tests with at least 80% coverage. `npm run check` additionally runs the harness regression suite, online dependency audits and end-to-end tests. `npm run format` fixes formatting.

Use `npm run hooks:install` to install and verify both Git hooks after checking out the project. Local dependency installation also runs this setup. Pre-commit formats staged source files and runs static checks and staged secret scanning. Pre-push requires a clean checkout of the outgoing commit and runs the full check. CI runs the same full check, with an early secret scan before dependencies are installed.

Run `npm run check:harness` to test the secret scanner, installed hooks, and security lint using disposable fixtures. Agent hooks in `.cursor/hooks.json` and `.codex/hooks.json` protect environment-file edits and request one retry when the quick check fails. Codex requires the project hooks to be reviewed and trusted before dispatching them.
