import { describe, expect, it } from "vitest";
import { matchesSearch, rowText } from "./search";

describe("search", () => {
  it("ignores case and matches visible text", () => {
    expect(matchesSearch(rowText(["Atlas Freight", "Negotiation"]), "atlas")).toBe(true);
    expect(matchesSearch("Proposal", "xyz")).toBe(false);
  });
});
