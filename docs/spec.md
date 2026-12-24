# Accountable

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a sales CRM for one person, running on their own computer. It is the everyday record of organizations, contacts, deals and the work around them. The look follows `docs/BRAND.md`.

Five sections:

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month over the last 12 months, including the current month; the open pipeline and its expected revenue (each deal's value times its probability of close); a sales funnel showing the value, deal count and expected revenue of deals currently in each open stage; recent activity; and the follow-ups that are coming up or overdue. It has a line chart, a bar chart and a visual of the pipeline.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals, and to add a contact or deal already linked to that organization.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage, including Won and Lost. Drag a card to another column to change the deal's stage, or within a column to change its place. A card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each open column shows its own, and the figures change as soon as a card moves. Won and Lost columns show this quarter only, with a link to the rest in Deals, and they do not add to the open totals.

Every page has a light and dark mode toggle in the top bar. Light mode is the default.

This document describes the product as it is.

---

## 1. Requirements

### 1.1 Who and where

- **User:** one salesperson, using the latest Chrome or Edge on their own computer.
- **Screens:** laptop and desktop, designed at 1440×900 and working down to 1280×800. Light mode by default, with a dark mode the user can switch to.
- **Runs locally:** no internet needed to use the app. Data lives in a SQLite file.
- **Start:** after a one-time setup of Node, uv and `npm install`, `npm run dev` starts the app.
- **Saving:** every change saves as it is made. Changes survive a refresh and a restart.

**Not in the product:** sign-in, user accounts or several users; following the device's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; running it for anyone beyond the computer it is on.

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
| Organization | link | Required. Every contact belongs to an organization |
| Status | Lead, Qualified or Customer | Required. New contacts start as Lead |

A lead is a contact with the lead status. There is no separate list of leads. Winning a deal does not change the main contact's status.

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

An activity relates to a contact, a deal, or both. If it is linked to both, it appears on both timelines.

**Stage change.** The app records one each time a deal changes stage: the deal, the old stage, the new stage and when. It cannot be edited. Creating a deal does not record a stage change. The entry reads "Moved from Proposal to Negotiation", and it appears on the deal's timeline and in the dashboard's recent activity.

Every record keeps the time it was created and last updated.

### 1.3 Rules

**Stages and probability**

- Usual probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. These are fixed.
- A deal can change stage on the board, on its own page or in the edit form, including moving a Won or Lost deal back to an open stage. Whichever way it happens:
  1. The probability becomes the new stage's usual one, unless the same save also sets a probability by hand.
  2. A stage change is recorded.
  3. If the new stage is Won or Lost and the close date is empty, the close date becomes today. An existing close date is kept. Reopening a deal keeps its close date, and the date can be edited.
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

Deleting an organization deletes its contacts and deals. An activity linked only to deleted records is deleted. An activity still linked to a remaining contact or deal is kept, with the deleted link removed.

The confirmation asks first and lists everything that will go, with real counts. A blocked contact delete says which deals must get another main contact, or be deleted, first. A delete cannot be undone.

**Moving a contact to another organization.** Allowed. If the contact is the main contact on deals, the save cannot finish until each of those deals has a new main contact from the new organization.

### 1.4 Dashboard figures

**Today** is the computer's local date. Quarters are calendar quarters. Dashboard months for won deals use the close date.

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
| Funnel | For each open stage, New through Negotiation: its value, deal count and expected revenue |

**Recent activity** shows the 10 latest activities and stage changes, newest first.

**Follow-ups** shows overdue first, then coming up, each sorted by date.

### 1.5 Tables

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That is how a new deal, lead or customer is added. Each table's search looks at that table's own visible fields, such as name, email and organization. There is no global search.

Organizations, Contacts and Deals:

- **Search:** filters as you type, ignores case, and matches the text of any column shown on that table.
- **Sort:** click a heading to sort by it. Click again to reverse. An arrow shows the direction.
- **Add:** a button for a new record.
- **Edit and delete:** on every row. Clicking the row opens the record.
- **One page:** all rows are on one page. There is no pagination.

| Table | Columns | Starts sorted by |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Open deals, Open value | Name, A to Z |
| Contacts | Name, Status, Organization, Job title, Email, Phone | Name, A to Z |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Close date, soonest first |

Contacts also have a status filter: All, Lead, Qualified or Customer. It works together with the search. The chosen status is kept in the page address, such as `/contacts?status=lead`, so it stays after a refresh. An unknown status shows All.

From an organization, contact or deal page you can edit and delete that record. From a contact or deal page you can also log, edit and delete activities. From an organization page you can add a contact or deal already linked to that organization.

### 1.6 Pipeline

- Six columns: New, Qualified, Proposal, Negotiation, Won, Lost.
- Open columns show every open deal in that stage. Won and Lost show deals whose close date is in this quarter, with a link to the rest in Deals. Their column totals cover this quarter too, and say so.
- A card shows the deal name, organization, value, expected revenue and close date. Late deals stand out.
- Drag a card to another column to change stage, or within a column to change place. A card can be dropped anywhere in a column and stays there after a refresh.
- A new deal can be added in a column, at that stage. The organization and a main contact from that organization are required.
- The board shows total value and expected revenue of open deals. Each open column shows its own. Won and Lost do not add to the open totals. Figures change as soon as a card moves.

### 1.7 Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts.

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
- **A failed save** says what is missing or invalid, next to the field.
- **Contrast:** in both modes, text meets WCAG AA: at least 4.5:1 for normal text and 3:1 for large text. In dark mode, chart marks and controls also reach at least 3:1 against what is behind them. Light-mode chart marks use the brand colors as they are.

---

## 2. Design

The chosen mockup in section 5 is the look.

### 2.1 Brand applied

**Fonts** (bundled, so the app works offline)

| Font | Used for |
|---|---|
| Instrument Sans | All interface text |
| JetBrains Mono | Money, dates, percentages and counts |
| Instrument Serif | Sparingly: a dashboard line or an empty-state message |

**Colors**

| Token | Light | Dark | Use |
|---|---|---|---|
| Page | `#F0F4F5` | `#04232E` | Page background |
| Panel | `#FFFFFF` | `#000000` | Panels, cards, dialogs and tables |
| Ink | Midnight `#073B4C` | Sea Mist `#CDD8DB` | Text and headings |
| Sea Green | `#06D6A0`, Midnight text | same | Main buttons, active navigation |
| Sea Green text | darkened Sea Green | lightened Sea Green | Sea Green as small text or links |
| Marigold | `#FFC145`, Midnight text | same | Second series or stage |
| Coral | `#F78C6B`, Midnight text | same | Third series or stage |
| Cerulean | `#118AB2` | same | Fourth series or stage |
| Raspberry | `#EF476F` | same | Late and overdue |
| Quiet fill | Sea Mist `#CDD8DB` | `#5F7B84` | Quiet fills, Lost |

When three things sit side by side, use Sea Green, Marigold and Coral, then Cerulean, then Raspberry. Raspberry is kept mainly for alerts. Cerulean and Raspberry are darkened when used behind small white text.

Every color is a named token, defined once for each mode. Screens, charts, dialogs and messages use only the tokens, so the whole app changes together when the mode changes.

**Surfaces.** Light mode: page background `#F0F4F5`, white panels and cards. Dark mode: page background `#04232E`, black panels and cards, Sea Mist text. Sea Green and Marigold are darkened as small text in light mode and lightened in dark mode. Panels are rounded with no outline. No borders on one edge of panels, no single-line borders at the top of the page, and no over-use of gradient fills.

### 2.2 Layout

- A top bar with the product name, links to Dashboard, Organizations, Contacts, Deals and Pipeline, and the light and dark mode toggle at its right end.
- The dashboard is the landing page.
- Record pages show the record, its linked records, and on contacts and deals the timeline.
- Forms and delete confirmations open as dialogs.
- Designed for a laptop or desktop. No phone layout.

### 2.3 Screens

**Dashboard.** Figures for open pipeline and expected revenue; line chart of revenue won; bar chart of deals won; pipeline visual of the funnel; recent activity; coming up and overdue follow-ups, each with a way to mark done.

**Organizations.** Table, search, sort, add, edit, delete. The organization page lists contacts and deals, and can add a contact or deal already linked to that organization.

**Contacts.** Table with status filter. The contact page shows the organization, the deals they are main contact on, and the timeline. Activities can be logged, edited and deleted here.

**Deals.** Table. Late deals stand out. The deal page shows details, linked organization and main contact, and the timeline. Stage can be changed here. Activities can be logged, edited and deleted here.

**Pipeline.** The board described in 1.6. Stage name, count, totals and Add deal sit on the same rows in every column. Inside each card, value and expected revenue sit on one row, and close date and probability sit on the next. Money sits left, expected revenue and probability sit right, and dates line up under the values.

### 2.4 Light and dark mode

- The toggle in the top bar switches between light and dark mode on any page. It says which mode it switches to.
- Light mode is the default. The choice is remembered in this browser and kept after a refresh or restart.
- A saved dark mode applies before the page draws, so the page never shows light first.
- The mode does not follow the device's own dark mode setting.
- Charts, the pipeline board, dialogs, empty states and messages all follow the mode.
- Light mode looks the same as it did before dark mode existed, apart from the toggle.

### 2.5 Messages

- Delete confirmation names the record and lists linked records that will go.
- A blocked contact delete names the deals in the way.
- A failed save says what is missing or invalid, next to the field.
- Reset from the command line asks before wiping data.

---

## 3. Architecture

- **Frontend:** React and TypeScript with Vite, in `frontend/`. It talks to the backend JSON API.
- **Backend:** Python 3.12, FastAPI, uv, in `backend/`. `pyproject.toml` and `uv.lock` sit at the repo root.
- **Database:** a local SQLite file. SQLAlchemy Core, no raw SQL. Sample data is inserted when the database is new.
- **Libraries:** TanStack Table, Recharts and dnd-kit. The frontend does not hand-roll tables, charts or drag-and-drop.
- **Commands** in the root `package.json`, with `frontend/` as an npm workspace:
  - `npm run dev` starts backend and frontend together
  - `npm test` runs all tests and fails if any fail
  - `npm run seed` resets to the sample data after confirmation
- **Mode:** the light or dark choice is saved in the browser's local storage. It is a display preference, not data, so it is not in the database or the API. Colors live as tokens in one stylesheet, with one set for each mode.
- **API:** JSON resources for organizations, contacts, deals, activities, stage changes, dashboard figures and pipeline order. The frontend does not keep a second copy of the truth.
- **Tests:** Vitest for the frontend, pytest for the backend, Playwright Test with installed Google Chrome in `e2e/`. Tests use their own database.
- **Docs:** `docs/STATUS.md` says how to run the app. `README.md` stays as it is.

---

## 4. Checking the product

Tests are necessary. Someone also uses the app end to end in the latest Chrome or Edge, the way a salesperson would: every section and every action, each screen checked by eye, with no errors in the browser console.

| What | How it is checked |
|---|---|
| Start and land on the dashboard, with sample data on every screen | `npm run dev`, then open the app |
| Tables, search, sort, edit, delete, persist, reset | Unit tests for the rules; end-to-end tests for the table actions, refresh, restart and seed |
| Status filter and linked records | End-to-end tests on Contacts and on each record page |
| Pipeline drag, stage, probability, order, totals, late deals | Unit tests for probability and totals; end-to-end tests for drag, refresh and late styling |
| Activities, timelines, follow-ups | End-to-end tests for logging, shared activities, stage-change entries, dashboard follow-ups and mark done |
| Dashboard figures match the data | Unit tests for the figures; an end-to-end check after marking a deal won and adding a follow-up |
| Brand and dashboard charts | Checked by eye against `docs/BRAND.md` and the chosen mockup, in both modes |
| Light and dark mode | End-to-end test that the toggle switches the mode and that the choice is kept after a reload; contrast checked against 1.8 |

Negative paths that tests cover: delete confirmation and cancel; blocked contact delete; deal save without organization or main contact; contact move that still needs a new main contact; activity with neither contact nor deal; search with no matches.

---

## 5. Chosen mockup

Chosen on 2026-12-21: `docs/mockups/mockup-chosen.html`, with screenshots beside it.

- **Dashboard:** mockup 2, Ledger. The serif heading, four figures, full-width revenue line, deals-won bars, stage funnel, recent activity and follow-ups stay as in that mockup.
- **Pipeline:** mockup 3, Studio, restyled to match Ledger. Same top bar, type and white panels. Studio's denser cards stay: value and expected revenue on one row, close date and probability on the next.
- **Alignment:** the six columns share one grid. Stage name, count, totals and Add deal sit on the same rows in every column. Inside each card, money sits left, expected revenue and probability sit right, and dates line up under the values.

The Ledger dashboard is easier to read at a glance, and the Studio pipeline shows more of each deal without crowding. Matching the pipeline to the dashboard keeps the two screens looking like one product.

The mockup is in light mode. Dark mode keeps the same layout and swaps in the dark surfaces and ink from 2.1.
