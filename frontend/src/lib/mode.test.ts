import { afterEach, describe, expect, it, vi } from "vitest";
import { applyMode, MODE_KEY, readMode, saveMode } from "./mode";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  delete document.documentElement.dataset.mode;
});

describe("readMode", () => {
  it("is light when nothing is saved", () => {
    expect(readMode()).toBe("light");
  });

  it("reads a saved dark mode", () => {
    localStorage.setItem(MODE_KEY, "dark");
    expect(readMode()).toBe("dark");
  });

  it.each(["light", "Dark", "dark ", "", "true"])(
    "treats a saved %j as light",
    (value) => {
      localStorage.setItem(MODE_KEY, value);
      expect(readMode()).toBe("light");
    },
  );

  it("falls back to light when storage cannot be read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readMode()).toBe("light");
  });
});

describe("saveMode", () => {
  it("writes the mode", () => {
    saveMode("dark");
    expect(localStorage.getItem(MODE_KEY)).toBe("dark");
    saveMode("light");
    expect(localStorage.getItem(MODE_KEY)).toBe("light");
  });

  it("does not throw when storage cannot be written", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(() => saveMode("dark")).not.toThrow();
  });
});

describe("applyMode", () => {
  it("sets data-mode for dark and removes it for light", () => {
    applyMode("dark");
    expect(document.documentElement).toHaveAttribute("data-mode", "dark");
    applyMode("light");
    expect(document.documentElement).not.toHaveAttribute("data-mode");
  });
});
