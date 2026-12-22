import { describe, expect, it } from "vitest";
import { groupFollowUps } from "./followups";
import type { FollowUp } from "./types";

const items: FollowUp[] = [
  {
    id: 1,
    type: "call",
    description: "Late",
    contact_id: 1,
    deal_id: null,
    happened_at: "2026-12-20T10:00:00Z",
    follow_up_date: "2026-12-16",
    done: false,
    state: "overdue",
    due_label: "2026-12-16",
  },
  {
    id: 2,
    type: "call",
    description: "Today",
    contact_id: 1,
    deal_id: null,
    happened_at: "2026-12-20T10:00:00Z",
    follow_up_date: "2026-12-21",
    done: false,
    state: "coming_up",
    due_label: "Today",
  },
  {
    id: 3,
    type: "call",
    description: "Soon",
    contact_id: 1,
    deal_id: null,
    happened_at: "2026-12-20T10:00:00Z",
    follow_up_date: "2026-12-23",
    done: false,
    state: "coming_up",
    due_label: "2026-12-23",
  },
  {
    id: 4,
    type: "call",
    description: "Later",
    contact_id: 1,
    deal_id: null,
    happened_at: "2026-12-20T10:00:00Z",
    follow_up_date: "2027-01-10",
    done: false,
    state: "coming_up",
    due_label: "2027-01-10",
  },
];

describe("follow-ups", () => {
  it("groups overdue, today and the next 7 days", () => {
    const grouped = groupFollowUps(items, "2026-12-21");
    expect(grouped.overdue).toHaveLength(1);
    expect(grouped.today[0].due_label).toBe("Today");
    expect(grouped.nextWeek).toHaveLength(1);
    expect(grouped.coming.map((item) => item.id)).toEqual([2, 3]);
    expect(
      grouped.overdue.concat(grouped.coming).some((item) => item.id === 4),
    ).toBe(false);
  });

  it("ignores completed follow-ups and items without a date", () => {
    const grouped = groupFollowUps(
      [
        { ...items[0], done: true },
        { ...items[1], follow_up_date: null },
      ],
      "2026-12-21",
    );
    expect(grouped.overdue).toHaveLength(0);
    expect(grouped.coming).toHaveLength(0);
  });
});
