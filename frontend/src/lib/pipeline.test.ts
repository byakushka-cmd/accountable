import { describe, expect, it } from "vitest";
import {
  containerOf,
  findCard,
  isStageId,
  moveDeal,
  placeOver,
} from "./pipeline";
import type { Deal, PipelineBoard } from "./types";

function card(
  id: number,
  stage: Deal["stage"],
  value: number,
  probability: number,
): Deal {
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    main_contact_id: 1,
    stage,
    value,
    probability,
    close_date: "2026-12-30",
    position: 0,
    expected_revenue: Math.round((value * probability) / 100),
    late: false,
    days_late: null,
    set_by_hand: false,
  };
}

function board(): PipelineBoard {
  return {
    today: "2026-12-21",
    open_value: 0,
    open_count: 0,
    expected_revenue: 0,
    columns: [
      {
        stage: "new",
        label: "New",
        cards: [card(1, "new", 10000, 10), card(2, "new", 20000, 10)],
        count: 2,
        value: 0,
        expected_revenue: 0,
        this_quarter: false,
      },
      {
        stage: "qualified",
        label: "Qualified",
        cards: [card(3, "qualified", 8000, 25)],
        count: 1,
        value: 0,
        expected_revenue: 0,
        this_quarter: false,
      },
      {
        stage: "proposal",
        label: "Proposal",
        cards: [],
        count: 0,
        value: 0,
        expected_revenue: 0,
        this_quarter: false,
      },
      {
        stage: "negotiation",
        label: "Negotiation",
        cards: [],
        count: 0,
        value: 0,
        expected_revenue: 0,
        this_quarter: false,
      },
      {
        stage: "won",
        label: "Won",
        cards: [],
        count: 0,
        value: 0,
        expected_revenue: 0,
        this_quarter: true,
      },
      {
        stage: "lost",
        label: "Lost",
        cards: [],
        count: 0,
        value: 0,
        expected_revenue: 0,
        this_quarter: true,
      },
    ],
  };
}

describe("pipeline placement", () => {
  it("moves a card to a chosen slot in another column", () => {
    const next = moveDeal(board(), 2, "qualified", 0);
    expect(next.columns[1].cards.map((item) => item.id)).toEqual([2, 3]);
    expect(next.columns[1].cards[0].probability).toBe(25);
    expect(next.open_value).toBe(38000);
  });

  it("places a card over another card or onto an empty column", () => {
    const overCard = placeOver(board(), "1", "3");
    expect(overCard.columns[1].cards.map((item) => item.id)).toEqual([1, 3]);
    const empty = placeOver(board(), "2", "proposal");
    expect(empty.columns[2].cards.map((item) => item.id)).toEqual([2]);
    const reorder = placeOver(board(), "2", "1");
    expect(reorder.columns[0].cards.map((item) => item.id)).toEqual([2, 1]);
  });

  it("keeps the board unchanged for unknown cards and same-slot drops", () => {
    const current = board();
    expect(isStageId("new")).toBe(true);
    expect(isStageId("card-1")).toBe(false);
    expect(findCard(current, "99")).toBeNull();
    expect(containerOf(current, "qualified")).toBe("qualified");
    expect(containerOf(current, "3")).toBe("qualified");
    expect(containerOf(current, "missing")).toBeNull();
    expect(moveDeal(current, 99, "won", 0)).toBe(current);
    expect(placeOver(current, "99", "new")).toBe(current);
    expect(placeOver(current, "1", "missing")).toBe(current);
    expect(placeOver(current, "1", "1")).toBe(current);
    const ontoColumn = placeOver(current, "2", "new");
    expect(ontoColumn.columns[0].cards.map((item) => item.id)).toEqual([1, 2]);
  });

  it("keeps a hand-set probability and clears lateness when a deal is closed", () => {
    const current = board();
    current.columns[0].cards[0] = {
      ...current.columns[0].cards[0],
      set_by_hand: true,
      probability: 40,
      late: true,
      days_late: 3,
    };
    const moved = moveDeal(current, 1, "won", 0);
    expect(moved.columns[4].cards[0].probability).toBe(40);
    expect(moved.columns[4].cards[0].late).toBe(false);
    expect(moved.columns[4].cards[0].days_late).toBeNull();
    const sameStage = moveDeal(current, 1, "new", 1);
    expect(sameStage.columns[0].cards.map((item) => item.id)).toEqual([2, 1]);
  });
});
