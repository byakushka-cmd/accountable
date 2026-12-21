# Plan: building the Accountable MVP

This plan builds the MVP from `docs/intent.md` and `docs/spec.md`. If they disagree, `docs/intent.md` wins, except where a spec concern was decided otherwise. The look follows `docs/mockups/mockup-chosen.html`, its screenshots, and `docs/BRAND.md`. No code is written in this step.

A fresh session should be able to build from this file, the spec and the chosen mockup. Where the spec leaves a build detail open, this plan settles it.

Working rules: keep the stack in `docs/TECH_STACK.md`; use SQLAlchemy Core with no raw SQL; prefer TanStack Table, Recharts and dnd-kit; leave `README.md` as it is.

## Structure

The MVP stays small. The backend is one FastAPI app, not a layer cake.

```
backend/
  app/
    __init__.py
    main.py    FastAPI app and every /api route
    db.py      SQLite engine, tables, queries, business rules
    seed.py    sample data
  tests/
    conftest.py
    test_app.py
frontend/
  src/
    main.tsx, App.tsx, api.ts
    styles/
      tokens.css
      app.css
    pages/
    ui/
    lib/
e2e/
scripts/
  seed.mjs
data/
```

`main.py` handles HTTP. `db.py` owns the schema, queries and rules. `seed.py` fills the database. That is enough for one salesperson and four kinds of record.

This is also the base for later work. When quotes, invoices or sign-in arrive, they become new modules beside `main.py`. We do not add `routes/`, repositories, services or a `rules.py` until a second real use appears.

Frontend pages stay separate because each screen is a real route. Shared UI stays in `ui/` because tables, dialogs and timelines are used more than once.

### Frontend classes and components

React uses function components, not class components. TypeScript types live in `lib/`, named after the records: `Organization`, `Contact`, `Deal`, `Activity`. Closed sets such as status, stage and activity type are union types, not loose strings.

CSS follows the chosen mockup and `docs/BRAND.md`:

- Brand values live only in `tokens.css` as custom properties: `--page`, `--panel`, `--ink`, `--muted`, `--sea`, `--sea-text`, `--marigold`, `--coral`, `--cerulean`, `--raspberry`, `--raspberry-text`, `--late`.
- Class names are plain and stable: `.app`, `.topbar`, `.panel`, `.figure`, `.table`, `.card`, `.dialog`, `.btn`, `.tag`.
- State is a modifier on the same class: `.btn-primary`, `.card-late`, `.tag-overdue`, `.nav-link.is-active`.
- Money, dates and counts use `.num` with JetBrains Mono.
- Components do not hard-code brand hex values. Pages compose shared classes.
- No CSS-in-JS, no utility framework, no class per mockup pixel.

## Files that change

Everything below is new, except `docs/STATUS.md`. `README.md`, `docs/intent.md`, `docs/spec.md`, `docs/TECH_STACK.md`, `docs/BRAND.md` and `docs/mockups/` stay as they are.

### Repo root

| File | What it holds |
|---|---|
| `package.json` | npm workspace `frontend/`. Scripts below. Dev dependencies: `concurrently`, `@playwright/test` |
| `package-lock.json` | Locked npm versions |
| `pyproject.toml` | Python 3.12 project. Runtime: `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`. Dev: `pytest`, `httpx`. Package root `backend`, so `uv run` can import `app` |
| `uv.lock` | Locked Python versions |
| `.python-version` | `3.12` |
| `scripts/seed.mjs` | Asks the user to type `yes`, then runs the Python seed. Uses Node `readline`, so it works on Mac, Linux and Windows |
| `e2e/playwright.config.ts` | Chrome channel, one worker, viewport 1440×900, own servers and database |
| `docs/STATUS.md` | How to run the app, and what is done |

Root scripts, with no Unix-only shell syntax and no inline environment variables:

| Script | Does |
|---|---|
| `dev` | Starts the API on `127.0.0.1:8000` and Vite on `127.0.0.1:5173` together. Vite proxies `/api` to the API |
| `dev:api` | `uv run uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir backend` |
| `dev:web` | `npm run dev --workspace frontend` |
| `seed` | `node scripts/seed.mjs` |
| `test` | pytest, then Vitest, then Playwright. Any failure fails the command |
| `test:backend` | `uv run pytest` |
| `test:frontend` | `npm run test --workspace frontend` |
| `test:e2e` | `playwright test -c e2e/playwright.config.ts` |

### Backend

| File | What it holds |
|---|---|
| `backend/app/__init__.py` | Package marker |
| `backend/app/main.py` | FastAPI app. Mounts every `/api` route. Turns rule breaks into JSON errors. On startup, creates `data/`, creates missing tables, and fills a new database with sample data. A database whose tables already exist is left as it is, even if every row was deleted |
| `backend/app/db.py` | Engine, `PRAGMA foreign_keys=ON` on every connection, the five tables, indexes, queries, delete previews, stage changes, dashboard figures and pipeline totals. `today()` is the computer's local date and is the only place the backend reads the calendar |
| `backend/app/seed.py` | Builds the sample set for a given day and writes it. `python -m app.seed` wipes and refills the database named by `ACCOUNTABLE_DB` |
| `backend/tests/conftest.py` | A fresh temporary database for each test, and a FastAPI `TestClient` |
| `backend/tests/test_app.py` | The pytest cases in Proof |

### Frontend

Start from Vite's `react-ts` template and remove the demo files.

| File | What it holds |
|---|---|
| `frontend/package.json` | React, React Router, TanStack Table, Recharts, dnd-kit, and Fontsource packages for Instrument Sans, Instrument Serif and JetBrains Mono. Dev: Vite, TypeScript, Vitest, Testing Library, jsdom |
| `frontend/vite.config.ts` | Port 5173, `strictPort`, host `127.0.0.1`, `/api` proxy, Vitest in jsdom |
| `frontend/index.html`, `tsconfig*.json` | Page title "Accountable", strict TypeScript |
| `frontend/src/main.tsx` | Bundled fonts, styles, router |
| `frontend/src/App.tsx` | Routes: `/`, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline` |
| `frontend/src/api.ts` | `fetch` wrapper. JSON in and out. Field errors from a failed save. An unreachable error when the API is down |
| `frontend/src/styles/tokens.css`, `app.css` | Brand tokens and shared classes |
| `frontend/src/lib/types.ts` | Record types and closed unions |
| `frontend/src/lib/format.ts` | `$12,500`, `$0`, `2026-12-21`, `2026-12-21 14:30`, `25%`, website links with `https://` added when missing |
| `frontend/src/lib/search.ts` | Case-insensitive match against the text a table row shows |
| `frontend/src/pages/Dashboard.tsx` | Ledger dashboard from the chosen mockup |
| `frontend/src/pages/Organizations.tsx`, `Organization.tsx` | Table and record page |
| `frontend/src/pages/Contacts.tsx`, `Contact.tsx` | Table with status filter, and record page |
| `frontend/src/pages/Deals.tsx`, `Deal.tsx` | Table with late rows, and record page with stage change |
| `frontend/src/pages/Pipeline.tsx` | Board page |
| `frontend/src/ui/Topbar.tsx` | Product name and the five section links, matching the chosen mockup |
| `frontend/src/ui/DataTable.tsx` | Search, sort, row click, edit, delete, empty state |
| `frontend/src/ui/Dialog.tsx` | Shared dialog. Escape closes it |
| `frontend/src/ui/ConfirmDelete.tsx` | Confirmation that lists what will go, or names the deals blocking a contact delete |
| `frontend/src/ui/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `ActivityForm.tsx` | Create and edit forms. Field errors sit next to the field |
| `frontend/src/ui/Timeline.tsx` | Newest-first activities and stage changes. Follow-ups can be marked done or not done |
| `frontend/src/ui/PipelineBoard.tsx`, `PipelineColumn.tsx`, `DealCard.tsx` | dnd-kit board matching the chosen pipeline |
| `frontend/src/ui/EmptyState.tsx`, `NoServer.tsx` | Plain empty and no-server messages |
| `frontend/src/**/*.test.ts(x)` | The Vitest cases in Proof |

### End-to-end

| File | What it holds |
|---|---|
| `e2e/playwright.config.ts` | `channel: "chrome"`, `workers: 1`, `reuseExistingServer: false`. Test API on port 8010 with `ACCOUNTABLE_DB=data/accountable-e2e.db`. Test web on port 5183, proxying to 8010 |
| `e2e/helpers.ts` | Reset the e2e database, watch the console, drag a card in several mouse steps |
| `e2e/*.spec.ts` | The Playwright cases in Proof |

## Data and API

App database: `data/accountable.db`. pytest uses a temporary file. Playwright uses `data/accountable-e2e.db`. `ACCOUNTABLE_DB` chooses the file. Tests never open `data/accountable.db`.

A new database, meaning one whose tables do not exist yet, is filled with sample data on startup. `npm run seed` asks for confirmation, then replaces all data with the sample set.

### Tables

- `organizations`: id, name, website, industry, notes, created_at, updated_at
- `contacts`: id, name, email, phone, job_title, organization_id, status, created_at, updated_at
- `deals`: id, name, organization_id, main_contact_id, stage, value, probability, close_date, position, created_at, updated_at
- `activities`: id, type, description, contact_id, deal_id, happened_at, follow_up_date, done, created_at, updated_at
- `stage_changes`: id, deal_id, from_stage, to_stage, changed_at

`activities.contact_id` and `activities.deal_id` may each be empty, but not both. Foreign keys are enforced. Stage, status and activity type are stored as the lowercase keys `new`, `lead`, `note` and so on. The frontend shows the names.

Checks: required names after trim; email shape if filled; value a whole number 0 or more; probability 0 to 100; close date required; done only when a follow-up date is set.

### JSON API, all under `/api`

- `GET /meta` returns today's local date, the six stages and their usual probabilities
- `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{id}`
- `GET/POST /contacts`, `GET/PATCH/DELETE /contacts/{id}`
- `GET/POST /deals`, `GET/PATCH/DELETE /deals/{id}`
- `GET/POST /activities`, `PATCH/DELETE /activities/{id}`
- `GET /organizations` includes contact count, open deal count and open value
- `GET /organizations/{id}` includes that organization's contacts and deals
- `GET /contacts/{id}` includes the organization, the deals they are main contact on, and the timeline
- `GET /deals/{id}` includes organization, main contact, expected revenue, days late, set-by-hand, and the timeline
- `GET /dashboard` returns the four figures, both chart series, the funnel, 10 recent items and the follow-up lists
- `GET /pipeline` returns the six columns, cards in position order, column totals and open totals
- `PATCH /deals/{id}/move` takes `stage` and `position`
- `GET /organizations/{id}/delete-preview`, and the same for contacts and deals, returns the records the confirmation must list
- Contact `PATCH` that changes organization also takes the new main contact for each affected deal
- `POST /test/reset` wipes and reseeds. It is mounted only when `ACCOUNTABLE_DB` is a test database, never for `data/accountable.db`

The frontend loads each full list and uses TanStack Table for search and sort. Spec 1.5 says every row is on one page.

Errors:

- 422: `{"errors": {"field": "message"}}` for a missing or invalid field
- 409: `{"detail": "..."}` for a blocked contact delete or a contact move that still needs new main contacts
- 404: `{"detail": "..."}` for an unknown id
- 500: JSON, never a stack trace

### Rules the API enforces

- New contacts start as Lead. New deals start at New, or at the pipeline column they were added in, and go to the top of that column.
- A deal's main contact belongs to the deal's organization. Changing the organization requires a contact from the new one.
- One function changes a deal's stage, whether the change comes from the board, the deal page or the edit form. It sets the usual probability unless the same save also sets a probability by hand, writes a stage-change row, and sets an empty close date to today on Won or Lost. Creating a deal does not write a stage change. A move within a column changes only position. Reopening keeps the close date.
- A hand-set probability is kept through edits and moves within a column, and replaced at the next stage change. When it differs from the stage default, the deal shows "Set by hand".
- Late means open, with close date before today. Days late is today minus the close date.
- Expected revenue of one deal is value × probability ÷ 100, rounded half up. A total adds first, then rounds once at the end.
- Positions are whole numbers, 0 at the top. A drop renumbers that column.
- Won and Lost columns show deals whose close date is in this calendar quarter, with a link to the rest in Deals. Board totals count open deals only.
- Organization delete removes its contacts and deals. Contact delete is blocked while they are a main contact. Deal delete removes that deal's stage changes. An activity loses a deleted link and is deleted only when no contact or deal remains.
- A contact timeline shows activities linked to that contact; activities and stage changes of deals linked through a shared activity; and stage changes of deals where they are the main contact, labeled with the deal name. A deal timeline shows its activities and stage changes. Organizations have no timeline.
- Overdue follow-ups are dated before today and not done. Coming up is today through the next 7 days. A follow-up due today shows "Today". Later unfinished follow-ups stay off the dashboard. A follow-up can be marked done on the dashboard or a timeline, and marked not done again on the timeline.
- Winning a deal does not change the main contact's status.

### Sample data

About 12 organizations, 30 contacts, 40 deals and 80 activities. Every status and stage appears. Dates count back from the day the data is created. Names are made up. The seed is deterministic for a given day.

The set includes deals won and lost over past months, deals expected to close later, a few late deals, at least one probability set by hand, at least one shared activity, follow-ups overdue, due today, due in the next 7 days, later, and already done. Won and Lost columns must have something to show this quarter, and Deals must have at least one older closed deal for the "see earlier" link.

## Decisions the build follows

- **Today** is the computer's local date, from `GET /api/meta` on the frontend and from `db.today()` on the backend. Times are stored in UTC and shown as `2026-12-21 14:30`.
- **Ports.** Dev uses 8000 and 5173. Playwright uses 8010 and 5183, so `npm test` can run while `npm run dev` is already up. Both servers use strict ports.
- **Look.** Dashboard is Ledger. Pipeline is Studio restyled to Ledger. Top bar, type, white panels, six aligned columns, Studio card rows. Designed at 1440×900 and usable down to 1280×800. Light mode only.
- **Dashboard figures** follow the chosen mockup: Open pipeline, Expected revenue, Revenue won in 12 months, Deals won in 12 months. Line chart is revenue won by month. Bar chart is deals won by month. Funnel is the four open stages, each with value, deal count and expected revenue.
- **Tables.** Organizations: Name, Industry, Website, Contacts, Open deals, Open value, starting Name A to Z. Contacts: Name, Status, Organization, Job title, Email, Phone, starting Name A to Z. Deals: Name, Organization, Main contact, Stage, Value, Probability, Close date, starting Close date soonest first. Clicking a row opens the record. Search ignores case and matches the visible columns.
- **Forms** open as dialogs. Required fields are marked. A failed save shows the message next to the field. Changing a deal's stage in the form fills in the usual probability, and today as the close date for Won or Lost if the date is empty.
- **After every save**, the current screen refetches. The frontend does not keep a second copy of the truth. A failed pipeline move puts the card back.
- **Empty states** say so in plain words and offer the matching add action. If the API is down, the page says so in plain words.
- **Fonts** are bundled. The running app makes no request to Google Fonts.
- **Tone** is plain business English. No exclamation marks.

## Order of work

Each phase ends with its tests passing and `docs/STATUS.md` updated. The agent does not commit.

### Phase 1: Foundation

Root scripts, Python project, the three backend modules, schema, seed, Vite shell, brand CSS, bundled fonts, five routes with the chosen top bar, `GET /api/meta`, Playwright config, and one test of each kind.

Done when `npm run dev` starts both sides, the dashboard shell opens, `/api/organizations` returns seeded rows, a new database fills itself, `npm run seed` refuses without `yes`, and Phase 1 tests pass.

### Phase 2: Records, tables and record pages

Organizations, contacts and deals: tables with the spec columns, search, sort, add, edit, delete; status filter; record pages; organization page can add a linked contact or deal. Enforce required fields, link rules, delete rules and the contact-move rule. Website shows as a link. Empty search and empty tables have a plain message.

Done when a new record survives refresh and a backend restart, delete confirmations list what will go, and Phase 2 tests pass.

### Phase 3: Activities, timelines and follow-ups

Log, edit and delete activities on a contact, a deal, or both. Timelines newest first, including the contact-timeline rules above. Stage changes from the deal form or page write a timeline entry. Follow-ups can be marked done and not done. Activity type starts as Note. When starts as now.

Done when a shared activity appears on both timelines, a stage change appears on the deal timeline, and Phase 3 tests pass.

### Phase 4: Pipeline

Six-column board matching the chosen mockup. Drag changes stage or place. Drop anywhere in a column. Add a deal in a column. Open totals update at once. Won and Lost show this quarter, say so, and link to the rest in Deals. Late cards stand out. Order survives refresh. A failed move puts the card back.

Done when Phase 4 tests pass.

### Phase 5: Dashboard, look and full proof

Ledger dashboard: four figures, revenue line chart, deals-won bar chart, stage funnel, recent activity, overdue and coming-up follow-ups with Mark done. Then run the full Proof list, compare with the chosen mockup at 1440×900 and 1280×800, and write the run command into `docs/STATUS.md`.

Done when `npm test` passes and the success criteria can be walked in Chrome or Edge.

## Risks

- **Drag-and-drop order.** Store `position` and rewrite that column on every drop. Prove it with Playwright and a reload. Playwright drags with several mouse moves, because a single jump often fails to start a dnd-kit drag.
- **Delete and unlink.** Organization delete cascades. Contact delete is blocked while they are a main contact. A shared activity stays if the other link remains. The confirmation list comes from the server.
- **Contact organization change.** Update the contact and the affected deals in one request, or the main-contact rule breaks.
- **Contact timeline.** Shared activities pull the other deal's history onto the contact. Miss that rule and success criterion 5 fails.
- **Local dates.** Today, the 12-month window, this quarter, late deals and the 7-day follow-up window use the computer's local date. Tests compute dates the same way. Seed dates move with the calendar, so assert counts and relationships.
- **Test database.** Tests never open `data/accountable.db`. Playwright uses its own ports, so it can run beside the dev servers.
- **Console errors.** A 404 after delete, or a failed fetch, shows in Chrome. Remove a deleted record from the screen before refetching it. Every Playwright test fails on a console error.
- **Restart.** Changes live in the SQLite file. A pytest case opens a second app on the same file.
- **Offline fonts.** Bundle fonts. Do not load Google Fonts at runtime.
- **Windows.** Root npm scripts must not use Unix-only shell syntax. Seed confirmation is a Node script.
- **Python import.** `pyproject.toml` must make `app` importable for uvicorn, pytest and seed from the repo root.
- **Empty database file.** Seed when tables are missing, including an empty file left by a crash. Do not refill a database the user emptied by hand.
- **Scope creep.** No sign-in, dark mode, phone layout, import, extra currencies or editable stages. No pipeline search, greeting, win-rate tile or period picker: those are not in this spec or the chosen mockup.
- **Early split of backend files.** Do not add a routes package during the MVP. Split only when a later intent adds a new area.
- **Frontend class drift.** If a page needs a new look, add a shared class or token first.

What this plan decided against: a folder per business area on the backend; copying another student's product rules such as optional organizations, making a contact a customer on win, or showing Won and Lost for the last 90 days; pagination; a test clock freeze for the salesperson's own `npm run dev`.

## Proof

`npm test` runs every test below and fails if any fail. Passing tests are necessary. Success criterion 8 still needs a real-browser pass.

### Backend, pytest in `backend/tests/test_app.py`

- New database seeds about 12 organizations, 30 contacts, 40 deals and 80 activities, with every status and stage, one shared activity, one late deal, one overdue follow-up, one follow-up due today, one probability set by hand, and one closed deal older than this quarter.
- Seed refuses without confirmation and restores the sample set with confirmation. A database emptied by hand is not refilled on restart.
- Create, read, update and delete for organizations, contacts and deals. Required fields, email format, deal without organization or main contact, and a main contact from another organization are rejected. New contacts start as Lead.
- Contact organization move is rejected until affected deals get a new main contact from the new organization.
- Organization delete removes its contacts and deals. Contact delete is blocked while they are a main contact. Deal delete removes stage changes. A shared activity stays if the other link remains, and is deleted when no link remains. Delete previews match what the delete does.
- Stage move sets the default probability, keeps a hand-set probability until the next stage change, writes a stage-change row, sets an empty close date to today on Won or Lost, and allows reopen. A save that changes stage and probability keeps the saved probability. Creating a deal writes no stage change.
- Reorder within a column persists. Move to another column updates stage and position. A new deal in a column starts at that stage and at the top.
- Pipeline: six columns, cards in order, Won and Lost this quarter only, open totals ignore closed deals.
- Dashboard figures: open pipeline, expected revenue rounded at the end, 12-month won counts and revenue, funnel by open stage with value, count and expected revenue, 10 recent activities, overdue versus coming up through day 7.
- Contact timeline includes main-contact stage changes labeled with the deal name, and the history of a deal linked through a shared activity.
- Follow-up done needs a follow-up date, and can be marked not done.
- Late means open with close date before today. Won or lost deals are not late.
- A change is still there when a second app opens the same database file.
- `POST /api/test/reset` is absent when the app uses `data/accountable.db`.

### Frontend, Vitest

- Format money, dates, date-times and percentages as `$12,500`, `2026-12-21`, `2026-12-21 14:30` and `25%`. A website without `https://` gets it added.
- Table search ignores case; sort toggles; contact status filter combines with search; a search with no matches shows the empty state.
- Deal form requires organization and a main contact from that organization. Changing stage fills the usual probability.
- Delete dialog lists linked records; blocked contact delete names the deals in the way.
- Late label shows days late; a probability that differs from the stage default shows "Set by hand".
- Follow-ups group into overdue, today and next 7 days; later dates stay off the dashboard. Today shows "Today".
- Dashboard payload maps to line-chart months, bar-chart months and funnel rows.
- An unreachable API becomes the no-server message.

### End-to-end, Playwright with Google Chrome

Every test starts from fresh sample data on the e2e database and fails on a console error.

- App opens on the dashboard with sample data; no console errors on the five sections.
- Organizations, contacts and deals: add, search, sort, edit, delete with confirm and cancel; change survives reload. Tables show the spec columns.
- Contacts filter by status; contact page shows organization, deals and timeline.
- Organization page lists contacts and deals, can add a linked contact and deal, and shows the website as a link.
- Deal page can change stage, including reopen from Won; late deals stand out in the table.
- Pipeline: drag to another column updates stage and probability; drop higher or lower in the same column survives reload; column add uses that stage; open totals change after a move; Won and Lost show this quarter and link to Deals; late cards stand out.
- Activities on a contact, a deal, or both; edit and delete; timeline newest first; stage move appears on the deal timeline and in recent activity.
- Follow-ups show on the dashboard and can be marked done there or on the timeline, and not done again on the timeline.
- Dashboard figures match the seed; marking a deal won changes won revenue; adding a follow-up changes the list.
- Negative paths: delete cancel; blocked main-contact delete; deal save without required links; contact move without new main contacts; activity with neither contact nor deal; search with no matches.
- With the API stopped, the page shows the no-server message.
- After UI changes, confirmed seed restores the sample data. The test run never touches `data/accountable.db`.
- No request leaves the local machine for fonts.

### Manual check

After `npm test` passes, start the app, use it as a salesperson in Chrome or Edge, compare the dashboard and pipeline with the chosen mockup at laptop width, stop and start the app to confirm changes remain, and confirm the console stays clean.

### Success criteria

| Criterion | Proved by |
|---|---|
| 1. Start and land on the dashboard | Phase 1, Playwright open test, `docs/STATUS.md` |
| 2. Tables, persist, delete rules, reset | pytest record tests, table Vitest, Playwright table tests, restart test |
| 3. Status filter and linked records | pytest, Playwright contacts and record pages |
| 4. Pipeline drag, stage, probability, order, totals, late | pytest stage and pipeline tests, Playwright pipeline tests |
| 5. Activities, timelines, follow-ups | pytest activity tests, Playwright activity and follow-up tests |
| 6. Dashboard figures match the data | pytest dashboard tests, Playwright dashboard tests |
| 7. Brand and dashboard charts | Manual comparison with the chosen mockup |
| 8. Real browser pass | Manual run of every section and action, console open |
