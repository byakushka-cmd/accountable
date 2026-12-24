# Intent: keep the Contacts status filter

## Problem

On Contacts, choosing a status filter and then refreshing the page puts the filter back to All.

## Proposed outcome

The chosen status stays after a refresh.

## Constraints

- The status lives in the page address, as `?status=lead`, `qualified` or `customer`. All has no parameter.
- An unknown or wrongly cased value shows All.
- Choosing a filter replaces the address rather than adding a history entry, so Back still leaves the page.
- No backend change. Search and sort are not part of this change.

## Success criteria

1. `npm run check` passes.
2. A unit test starts from the address, and an end-to-end test keeps the filter across a reload.
