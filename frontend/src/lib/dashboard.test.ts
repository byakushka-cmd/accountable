import { describe, expect, it } from "vitest";
import {
  barChartRows,
  funnelRows,
  lineChartRows,
  monthTick,
} from "./dashboard";
import type { DashboardData } from "./types";

const data = {
  months: ["2026-11", "2026-12"],
  revenue_by_month: [10, 20],
  deals_won_by_month: [1, 2],
  funnel: [
    { stage: "new", label: "New", value: 100, count: 1, expected_revenue: 10 },
  ],
} as DashboardData;

describe("dashboard mapping", () => {
  it("maps months to chart rows and funnel rows", () => {
    expect(lineChartRows(data)[1]).toEqual({ month: "2026-12", revenue: 20 });
    expect(barChartRows(data)[0]).toEqual({ month: "2026-11", deals: 1 });
    expect(funnelRows(data)[0].label).toBe("New");
    expect(monthTick("2026-12")).toBe("Dec");
    expect(monthTick("later")).toBe("later");
    expect(lineChartRows({ ...data, revenue_by_month: [10] })[1]).toEqual({
      month: "2026-12",
      revenue: 0,
    });
    expect(barChartRows({ ...data, deals_won_by_month: [1] })[1]).toEqual({
      month: "2026-12",
      deals: 0,
    });
  });
});
