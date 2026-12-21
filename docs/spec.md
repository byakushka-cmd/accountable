# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that `docs/plan.md` can be built from. If the two disagree, `docs/intent.md` wins, except where a concern below has been decided otherwise. The chosen mockup will be recorded in section 5 after the look is chosen.

There is no brand skill in this repo. The look follows `docs/BRAND.md`.

## Concerns

These were raised when the spec was drafted. Each recommendation was agreed on 2026-12-21. The rest of the spec follows them.

1. **Won and Lost columns show this quarter only.**
   - **Decision:** each has a link to the rest in Deals. Their column totals cover this quarter too, and say so. The board's own totals count open deals only.
   - **Why:** otherwise every deal ever closed would sit on the board.

2. **Close date when a deal is won or lost.**
   - **Decision:** if the close date is empty, set it to today. Keep an existing date. Dashboard months use that close date. Reopening keeps the date, and it can be edited. Close date is required on every deal, so a new deal always has one.
   - **Why:** the dashboard needs a date to place won revenue in a month.

3. **The funnel shows the value in each open stage.**
   - **Decision:** for New to Negotiation, each stage shows its value, deal count and expected revenue.
   - **Why:** that matches the pipeline's open-column totals, so the two screens agree.

4. **Required fields.**
   - **Decision:** organization name; contact name, organization and status; deal name, organization, main contact, stage, value and close date. Email, phone, website, industry, notes and job title are optional. New contacts start as Lead. New deals start at New unless added in a pipeline column.
   - **Why:** the tables and the dashboard need those fields to be useful on day one.

5. **Moving a contact to another organization.**
   - **Decision:** allow it, and require a new main contact from the new organization on each affected deal before the save can finish.
   - **Why:** every deal's main contact must belong to the deal's organization.

6. **An activity linked to both a contact and a deal.**
   - **Decision:** deleting one record removes that link. The activity stays if it is still linked to the other record. The activity is deleted only when it has no remaining contact or deal.
   - **Why:** a shared activity is part of both timelines.

7. **Record pages can change data.**
   - **Decision:** from organization, contact and deal pages: edit and delete that record, open linked records, and on contact and deal pages log, edit and delete activities. From an organization page, add a contact or deal already linked to that organization.
   - **Why:** a salesperson working one account should not have to go back to the tables for every change.

8. **Reset and sample data.**
   - **Decision:** `npm run seed` asks for confirmation, then replaces all data with the sample set. Sample data: about 12 organizations, 30 contacts, 40 deals and 80 activities.
   - **Why:** reset is destructive, and a modest set is enough for every screen to look alive.

9. **A few design choices the intent left open.**
   - **Today** is the computer's local date.
   - Fonts are bundled with the app, because it must work with no internet.
   - Winning a deal does not change the main contact's status.
   - `npm run dev` is the one command after a one-time setup of Node, uv and `npm install`.
   - Sea Green and Marigold are darkened when used as small text, as the brand requires. Cerulean and Raspberry are darkened when used behind small white text.

---

## 1. Requirements

### 1.1 Who and where

- **User:** one salesperson, using the latest Chrome or Edge on their own computer.
- **Screens:** laptop and desktop, designed at 1440×900 and working down to 1280×800. Light mode only.
- **Runs locally:** no internet needed to use the app. Data lives in a SQLite file.
- **Saving:** every change saves as it is made. Changes survive a refresh and a restart.
- **Out of scope:** everything listed as not in the MVP in `docs/intent.md`.

### 1.2 Records

**Organization**

| Field | Type | Rules |
|---|---|---|
| Name | text | Required |
| Website | text | Optional. Shown as a link, with `https://` added if it is missing |
| Industry | text | Optional |
| Notes | long text | Optional |

**Contact**

| Field | Type | Rules |
|---|---|---|
| Name | text | Required. One field for the full name |
| Email | text | Optional. Must look like an email address if filled in |
| Phone | text | Optional. Any format |
| Job title | text | Optional |
| Organization | link | Required |
| Status | Lead, Qualified or Customer | Required. New contacts start as Lead |

**Deal**

| Field | Type | Rules |
|---|---|---|
| Name | text | Required |
| Organization | link | Required |
| Main contact | link | Required. Must belong to the deal's organization |
| Stage | New, Qualified, Proposal, Negotiation, Won, Lost | Required. New deals start at New, or at the stage of the column they are added in |
| Value | whole US dollars, 0 or more | Required |
| Probability | whole percent, 0 to 100 | Comes from the stage and can be changed. A hand-set value is kept until the stage changes |
| Close date | date | Required. The expected date while the deal is open, the actual date once it is won or lost |
| Position | number | The deal's place in its pipeline column. Not shown as a field |

**Activity**

| Field | Type | Rules |
|---|---|---|
| Type | Note, Call or Email | Required. Starts as Note |
| Description | long text | Required |
| Contact | link | Optional if a deal is set |
| Deal | link | Optional if a contact is set. At least one of contact or deal is required |
| When | date and time | Required. Starts as now |
| Follow-up date | date | Optional |
| Done | yes or no | Only applies when there is a follow-up date. Starts as not done |

**Stage change.** The app records one each time a deal changes stage: the deal, the old stage, the new stage and when. It cannot be edited. Creating a deal does not record a stage change.

Every record keeps the time it was created and last updated.

### 1.3 Rules

**Stages and probability**

- Usual probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. These are fixed.
- A deal can change stage on the board, on its own page or in the edit form, including moving a Won or Lost deal back to an open stage. Whichever way it happens:
  1. The probability becomes the new stage's usual one, unless the same save also sets a probability by hand.
  2. A stage change is recorded, and appears as "Moved from Proposal to Negotiation".
  3. If the new stage is Won or Lost and the close date is empty, the close date becomes today.
- A probability set by hand is kept through edits and moves within a column, and replaced at the next stage change. When a deal's probability differs from its stage's usual one, it shows "Set by hand".
- Moving a card within its column changes only its position.
- Changing a deal's organization requires picking a main contact from the new organization.

**Late deals.** A deal is late when it is open (New to Negotiation) and its close date is before today. It stands out in the Deals table and on its pipeline card, with the number of days late.

**Timelines** (newest first)

- **A deal's timeline:** its activities and stage changes.
- **A contact's timeline:** activities linked to that contact, and activities and stage changes of deals the contact is linked to through a shared activity. Stage changes of deals where they are the main contact also appear, labeled with the deal's name.
- **Organizations** have no timeline. Their page lists their contacts and deals.

**Follow-ups**

- An activity with a follow-up date that is not done is an open follow-up.
- Overdue: follow-up date before today.
- Coming up: today through the next 7 days. A follow-up due today shows "Today".
- Later unfinished follow-ups stay off the dashboard.
- A follow-up can be marked done on the dashboard or on a timeline, and marked not done again on the timeline.

**Deleting**

| Deleting | Blocked when | What happens |
|---|---|---|
| Organization | Never | Its contacts and deals are deleted. Activities lose those links and are deleted if nothing remains |
| Contact | The contact is the main contact on one or more deals | Activities lose the contact link and are deleted if nothing remains |
| Deal | Never | Activities lose the deal link and are deleted if nothing remains. Stage changes of the deal are deleted |
| Activity | Never | Only that activity is deleted |

The confirmation asks first and lists everything that will go, with real counts. A blocked contact delete says which deals must get another main contact, or be deleted, first. A delete cannot be undone.

**Moving a contact to another organization.** If the contact is the main contact on deals, the save cannot finish until each of those deals has a new main contact from the new organization.

### 1.4 Dashboard figures

**"Today"** is the computer's local date. Quarters are calendar quarters.

**Won figures** cover the last 12 months, including the current month:

| Figure | How it is worked out |
|---|---|
| Deals won, month by month | Count of Won deals whose close date falls in each of those months |
| Revenue won, month by month | Total value of those deals in each month |
| Line chart | Revenue won month by month |
| Bar chart | Deals won month by month |

**Open figures** always show what is open today:

| Figure | How it is worked out |
|---|---|
| Open pipeline | Total value of open deals, and how many there are |
| Expected revenue | Sum of value × probability across open deals, rounded to whole dollars at the end |
| Funnel | For each open stage: its value, deal count and expected revenue |

**Recent activity** shows the 10 latest activities and stage changes, newest first.

**Follow-ups** shows overdue first, then coming up, each sorted by date.

The dashboard is visually stunning. The exact layout is the chosen mockup's call, as long as it has a line chart, a bar chart and a visual of the pipeline.

### 1.5 Tables

Organizations, Contacts and Deals all behave the same way:

- **Search:** filters as you type, ignores case, and matches the text of any column shown on that table. There is no global search.
- **Sort:** click a heading to sort by it. Click again to reverse. An arrow shows the direction.
- **Add:** a button for a new record.
- **Edit and delete:** on every row. Clicking the row opens the record.
- **One page:** all rows are on one page. No pagination in the MVP.

| Table | Columns | Starts sorted by |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Open deals, Open value | Name, A to Z |
| Contacts | Name, Status, Organization, Job title, Email, Phone | Name, A to Z |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Close date, soonest first |

Contacts also have a status filter: All, Lead, Qualified or Customer. It works together with the search.

### 1.6 Pipeline

- Six columns: New, Qualified, Proposal, Negotiation, Won, Lost.
- Open columns show every open deal in that stage. Won and Lost show deals whose close date is in this quarter, with a link to the rest in Deals.
- A card shows the deal name, organization, value, expected revenue and close date. Late deals stand out.
- Drag a card to another column to change stage, or within a column to change place. A card can be dropped anywhere in a column and stays there after a refresh.
- A new deal can be added in a column, at that stage. The organization and a main contact from that organization are required.
- The board shows total value and expected revenue of open deals. Each open column shows its own. Won and Lost columns show this quarter's totals and say so. Figures change as soon as a card moves.

### 1.7 Sample data

- About 12 organizations in several industries, 30 contacts, 40 deals and 80 activities.
- Every contact status and every deal stage appears.
- Deals won and lost over the past months, deals expected to close in the months ahead, and a few running late.
- Activities with some follow-ups overdue, some due today, some due in the next 7 days, some later, and some already done.
- At least one activity linked to both a contact and a deal.
- Names are made up.
- Dates count back from the day the data is created, so the dashboard always has a current month.
- A new database fills itself the first time the app starts.
- `npm run seed` asks for confirmation, then replaces all data with the sample set.

### 1.8 Formats and quality

- **Dates:** `2026-12-21`. Date and time: `2026-12-21 14:30`, on a 24-hour clock.
- **Money:** `$12,500`, in whole dollars, always with the currency.
- **Percentages:** `25%`.
- **Tone:** plain business English. Short labels, no jargon, no exclamation marks.
- **Errors:** none in the browser console on any screen.
- **Empty states:** a table or list with nothing in it says so in plain words and offers the matching add action.
- **No server:** if the backend is not running, the page says so in plain words.

---

## 2. Design

The chosen mockup in section 5 settles the look. This section fixes what the build must follow.

### 2.1 Brand applied

**Fonts** (bundled, so the app works offline)

| Font | Used for |
|---|---|
| Instrument Sans | All interface text |
| JetBrains Mono | Money, dates, percentages and counts |
| Instrument Serif | Sparingly: a dashboard line or an empty-state message |

**Colors**

| Token | Value | Use |
|---|---|---|
| Page | `#F0F4F5` | Page background |
| Panel | `#FFFFFF` | Panels, cards, dialogs and tables |
| Ink | Midnight `#073B4C` | Text and headings |
| Sea Green | `#06D6A0`, Midnight text | Main buttons, active navigation |
| Sea Green text | darkened Sea Green | Sea Green as small text or links |
| Marigold | `#FFC145`, Midnight text | Second series or stage |
| Coral | `#F78C6B`, Midnight text | Third series or stage |
| Cerulean | `#118AB2` | Fourth series or stage |
| Raspberry | `#EF476F` | Late and overdue |
| Sea Mist | `#CDD8DB` | Quiet fills, Lost |

When three things sit side by side, use Sea Green, Marigold and Coral, then Cerulean, then Raspberry. Raspberry is kept mainly for alerts.

**Surfaces.** Light mode only. Page background `#F0F4F5`, white panels and cards. Panels are rounded with no outline. No borders on one edge of panels, no single-line borders at the top of the page, and no over-use of gradient fills.

### 2.2 Layout

- A top bar with the product name and links to Dashboard, Organizations, Contacts, Deals and Pipeline.
- The dashboard is the landing page.
- Record pages show the record, its linked records, and on contacts and deals the timeline.
- Forms and delete confirmations open as dialogs.
- Designed for a laptop or desktop. No phone layout.

### 2.3 Screens

**Dashboard.** Figures for open pipeline and expected revenue; line chart of revenue won; bar chart of deals won; pipeline visual of the funnel; recent activity; coming up and overdue follow-ups, each with a way to mark done.

**Organizations.** Table, search, sort, add, edit, delete. The organization page lists contacts and deals, and can add a contact or deal already linked to that organization.

**Contacts.** Table with status filter. The contact page shows the organization, the deals they are main contact on, and the timeline. Activities can be logged, edited and deleted here.

**Deals.** Table. Late deals stand out. The deal page shows details, linked organization and main contact, and the timeline. Stage can be changed here. Activities can be logged, edited and deleted here.

**Pipeline.** The board described in 1.6.

### 2.4 Messages

- Delete confirmation names the record and lists linked records that will go.
- A blocked contact delete names the deals in the way.
- A failed save says what is missing or invalid, next to the field.
- Reset from the command line asks before wiping data.

---

## 3. Architecture

- **Frontend:** React and TypeScript with Vite, in `frontend/`. It talks to the backend JSON API.
- **Backend:** Python 3.12, FastAPI, uv, in `backend/`. `pyproject.toml` and `uv.lock` sit at the repo root.
- **Database:** a local SQLite file. SQLAlchemy Core, no raw SQL. Sample data is inserted when the database is new.
- **Libraries:** popular, well-supported ones for tables, charts and drag-and-drop. Do not hand-roll what a mature library does well.
- **Commands** in the root `package.json`, with `frontend/` as an npm workspace:
  - `npm run dev` starts backend and frontend together
  - `npm test` runs all tests and fails if any fail
  - `npm run seed` resets to the sample data after confirmation
- **API:** JSON resources for organizations, contacts, deals, activities, stage changes, dashboard figures and pipeline order. The frontend does not keep a second copy of the truth.
- **Tests:** Vitest for the frontend, pytest for the backend, Playwright Test with installed Google Chrome in `e2e/`. Tests use their own database.
- **Docs:** `docs/STATUS.md` says how to run the app. Leave `README.md` as it is.

Suggested libraries, unless the plan makes a better case: a table library such as TanStack Table, a chart library such as Recharts, and a drag-and-drop library such as dnd-kit.

---

## 4. Verification

Each success criterion in `docs/intent.md` is checked as follows. Passing tests is necessary. Someone still uses the app end to end in Chrome or Edge, as criterion 8 says.

| Criterion | How it is checked |
|---|---|
| 1. Start and land on the dashboard | `npm run dev`, open the app, sample data on every screen |
| 2. Tables, search, sort, edit, delete, persist, reset | Unit tests for rules; end-to-end tests for the table actions, refresh, restart and seed |
| 3. Status filter and linked records | End-to-end tests on Contacts and on each record page |
| 4. Pipeline drag, stage, probability, order, totals, late deals | Unit tests for probability and totals; end-to-end tests for drag, refresh and late styling |
| 5. Activities, timelines, follow-ups | End-to-end tests for logging, shared activities, stage-change entries, dashboard follow-ups and mark done |
| 6. Dashboard figures match the data | Unit tests for the figures; end-to-end check after marking a deal won and adding a follow-up |
| 7. Brand and dashboard charts | Checked by eye against `docs/BRAND.md` and the chosen mockup |
| 8. Real browser pass | Manual run of every section and action, with the console open |

Negative paths that tests must cover: delete confirmation and cancel; blocked contact delete; deal save without organization or main contact; contact move that still needs a new main contact; activity with neither contact nor deal; search with no matches.

---

## 5. Chosen mockup

Chosen on 2026-12-21: `docs/mockups/mockup-chosen.html`, with screenshots beside it.

- **Dashboard:** mockup 2, Ledger. The serif heading, four figures, full-width revenue line, deals-won bars, stage funnel, recent activity and follow-ups stay as in that mockup.
- **Pipeline:** mockup 3, Studio, restyled to match Ledger. Same top bar, type and white panels. Studio’s denser cards stay: value and expected revenue on one row, close date and probability on the next.
- **Alignment:** the six columns share one grid. Stage name, count, totals and Add deal sit on the same rows in every column. Inside each card, money sits left, expected revenue and probability sit right, and dates line up under the values.

Why this combination: the Ledger dashboard is easier to read at a glance, and the Studio pipeline shows more of each deal without crowding. Matching the pipeline to the dashboard keeps the two screens looking like one product.
