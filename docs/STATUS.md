# Status

The product is described in `docs/spec.md`. Coding standards are in `docs/STANDARDS.md`. The MVP intent and plan are in `docs/changes/mvp/`.

The Accountable MVP is built. Start it with `npm run dev`, then open http://127.0.0.1:5173. The first start fills a new database with sample data. Reset to that sample set with `npm run seed`, which asks you to type `yes`. Run every test with `npm test`.

Done: Dashboard, Organizations, Contacts, Deals and Pipeline; search, sort, add, edit and delete; activities, timelines and follow-ups; sample data; persistence across refresh and restart. `npm test` runs pytest, Vitest and Playwright, and fails if any test fails. `npm run check` runs formatting, lint, complexity, types, secrets, and tests with unit coverage of at least 80%, and fails if any of those fails. The dashboard and pipeline were compared with the chosen mockup at 1440×900 and 1280×800. A full browser pass covered every section, including pipeline hold-and-drop and the main buttons.

Dark mode is done (`docs/changes/dark-mode/`). The toggle at the right end of the top bar names the mode it switches to, "Dark mode" or "Light mode". Light is the default. The choice is saved in this browser's local storage under `accountable-mode`, and a small script in `frontend/index.html` applies a saved dark mode before the page draws. Every color is a token in `frontend/src/styles/tokens.css`, with a light set and a `:root[data-mode="dark"]` set. `tokens.test.ts` checks the light values and WCAG contrast in both modes. Light mode was compared pixel for pixel with screenshots taken before the change, and matches outside the top bar. Screenshots of the dashboard and pipeline in both modes are in `docs/changes/dark-mode/`. In light mode, chart tooltip values keep their series colors, as before. They fall short of 4.5:1 on white, and setting `--chart-tooltip-value` in `tokens.css` would give them one color.

GitHub Actions runs `npm run check` on every branch push after scanning the repository for secrets. It uses the runner's installed Chrome and uploads the Playwright HTML report on check failure when a report is available.

Harness security hardening adds shared staged, history and working-tree secret scans, including a supplemental credential rule, executable pre-commit and pre-push setup, agent completion and environment-file hooks, dependency audits, security lint, and disposable harness regression tests. The database reset API requires explicit test mode and a non-default database, and malformed text fields and record IDs return validation errors. The full quality check requires access to the npm and OSV advisory services.

The Contacts status filter is kept in the page address (`/contacts?status=lead`), so it stays after a refresh (`docs/changes/contacts-filter-url/`). Search and sort still reset on a refresh.
