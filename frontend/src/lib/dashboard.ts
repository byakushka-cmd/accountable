import type { DashboardData } from "./types";

const MONTH_TICKS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function monthTick(value: string | number) {
  const text = String(value);
  const month = Number(text.slice(5, 7));
  return MONTH_TICKS[month - 1] ?? text;
}

export function lineChartRows(data: DashboardData) {
  return data.months.map((month, index) => ({
    month,
    revenue: data.revenue_by_month[index] ?? 0,
  }));
}

export function barChartRows(data: DashboardData) {
  return data.months.map((month, index) => ({
    month,
    deals: data.deals_won_by_month[index] ?? 0,
  }));
}

export function funnelRows(data: DashboardData) {
  return data.funnel;
}
