# Plan: keep the Contacts status filter

## Files that change

| File | Change |
|---|---|
| `frontend/src/pages/Contacts.tsx` | `useStatusFilter` reads and writes `status` with `useSearchParams`, replacing the `useState` |
| `frontend/src/pages/Contacts.test.tsx` | Tests for the address |
| `e2e/tables.spec.ts` | Reloads with Lead chosen |
| `docs/spec.md` | 1.5 Tables: the status is kept in the address |
| `docs/STATUS.md` | Says it is done |

## Order of work

1. Write the unit tests and see the new ones fail.
2. Change `Contacts.tsx`.
3. Extend the end-to-end test.
4. Update the docs and run `npm run check`.

## Risks

| Risk | What we do |
|---|---|
| A hand-typed value such as `?status=Lead` or `?status=x` filters out everything | Only the three known values are used; anything else means All, with a unit test |
| Each click adds a history entry, so Back steps through filters | `replace: true` |

## Proof

- Unit: choosing Lead sets `?status=lead`, choosing All clears it; `/contacts?status=lead` starts on Lead; `bogus`, `Lead` and an empty value show All.
- End-to-end: with Lead chosen, a reload keeps Lead and shows only leads.
