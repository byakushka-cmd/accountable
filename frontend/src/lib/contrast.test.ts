import { describe, expect, it } from "vitest";
import { contrast } from "./contrast";

describe("contrast", () => {
  it("gives 21:1 for black on white, in either order", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 5);
  });

  it("gives 1:1 for a color against itself", () => {
    expect(contrast("#118ab2", "#118ab2")).toBe(1);
  });

  it("matches a published ratio", () => {
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  it("reads three-digit and six-digit hex alike, in any case", () => {
    expect(contrast("#fff", "#07c")).toBe(contrast("#FFFFFF", "#0077cc"));
  });

  it("rejects values that are not hex colors", () => {
    expect(() => contrast("white", "#000")).toThrow("Not a hex color: white");
    expect(() => contrast("#12345", "#000")).toThrow();
  });
});
