# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It describes the product.

Each change has a folder `docs/changes/<branch name>/` with its `intent.md` and `plan.md`. Read only the folder for the current change.

- `docs/STANDARDS.md`: how to write code
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Tests

`npm test` runs every unit and end-to-end test: pytest, Vitest, then Playwright. The command fails if any test fails.

`npm run check` runs the repo checks and fails if any of them fails: Prettier and ESLint, ruff, complexity, tsc, ty, gitleaks, and the tests with unit coverage of at least 80%. `npm run check:quick` runs the same checks without the end-to-end tests. `npm run format` fixes formatting.
