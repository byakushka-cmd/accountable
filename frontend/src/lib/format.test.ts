import { describe, expect, it } from "vitest";
import {
  dateLabel,
  dateTime,
  money,
  nowLocalInput,
  percent,
  toLocalInput,
  websiteHref,
} from "./format";

describe("format", () => {
  it("formats money, dates, date-times and percentages", () => {
    expect(money(12500)).toBe("$12,500");
    expect(money(0)).toBe("$0");
    expect(dateLabel("2026-12-21")).toBe("2026-12-21");
    expect(percent(25)).toBe("25%");
    expect(dateTime("2026-12-21T14:30:00")).toBe("2026-12-21 14:30");
  });

  it("adds https to a website that has no scheme", () => {
    expect(websiteHref("northline.example")).toBe("https://northline.example");
    expect(websiteHref("https://northline.example")).toBe(
      "https://northline.example",
    );
    expect(websiteHref("HTTP://northline.example")).toBe(
      "HTTP://northline.example",
    );
  });

  it("keeps unreadable dates and builds datetime-local values", () => {
    expect(dateTime("not-a-date")).toBe("not-a-date");
    expect(toLocalInput("not-a-date-value")).toBe(
      "not-a-date-value".slice(0, 16),
    );
    expect(toLocalInput("2026-12-21T14:30:00")).toBe("2026-12-21T14:30");
    expect(nowLocalInput()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
