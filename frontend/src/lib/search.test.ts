import { describe, expect, it } from "vitest";
import { matchesSearch, rowText } from "./search";

describe("search", () => {
  it("ignores case and matches visible text", () => {
    expect(
      matchesSearch(rowText(["Atlas Freight", "Negotiation"]), "atlas"),
    ).toBe(true);
    expect(matchesSearch("Proposal", "xyz")).toBe(false);
    expect(rowText(["Atlas", null, "", undefined, 2])).toBe("Atlas 2");
    expect(matchesSearch("Atlas", "  ATLAS  ")).toBe(true);
  });
});
