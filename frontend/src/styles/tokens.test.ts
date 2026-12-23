/// <reference types="node" />
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrast } from "../lib/contrast";

// Read from disk: Vitest does not load CSS, even with ?raw.
const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "tokens.css"), "utf8");

type Tokens = Record<string, string>;

function block(selector: string): Tokens {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) {
    throw new Error(`No block for ${selector}`);
  }
  const body = css.slice(start, css.indexOf("}", start));
  const tokens: Tokens = {};
  for (const [, name, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    tokens[name] = value.trim().toLowerCase();
  }
  return tokens;
}

const light = block(":root");
const darkOverrides = block(':root[data-mode="dark"]');
const dark = { ...light, ...darkOverrides };

// Brand fills are the same in both modes, so the dark block leaves them out.
const SHARED = ["sea", "marigold", "coral", "cerulean", "raspberry"];

// Chart marks and control edges. In dark mode each needs 3:1 on both surfaces.
const DARK_GRAPHICS = [...SHARED, "sea-text", "quiet", "field-edge"];

// Today's light colors. Light mode must not change with dark mode.
const LIGHT: Tokens = {
  page: "#f0f4f5",
  panel: "#ffffff",
  ink: "#073b4c",
  muted: "#4f6d77",
  sea: "#06d6a0",
  "sea-text": "#05775a",
  marigold: "#ffc145",
  coral: "#f78c6b",
  cerulean: "#118ab2",
  raspberry: "#ef476f",
  "raspberry-text": "#c42850",
  late: "#fde8ee",
  quiet: "#cdd8db",
  line: "#e7eeef",
  today: "#fff4d6",
  "today-text": "#8a5d00",
  soon: "#e5f8f3",
  hover: "#f7fbfb",
  "on-ink": "#ffffff",
  "on-accent": "#073b4c",
  overlay: "rgb(7 59 76 / 35%)",
  shadow: "rgb(7 59 76 / 16%)",
  "chart-tooltip": "#ffffff",
  "chart-tooltip-line": "#cccccc",
  "chart-tooltip-label": "#073b4c",
  "chart-axis": "#666666",
  "chart-cursor": "#cccccc",
  "chart-active-dot": "#ffffff",
  "field-edge": "transparent",
};

// Text and the fills it sits on. Every pair needs 4.5:1 in both modes.
// Light tooltip values keep their series color, as agreed in the plan.
const TEXT_PAIRS: [string, string[]][] = [
  ["ink", ["panel", "page", "late", "today", "soon"]],
  ["muted", ["panel", "page", "hover", "late", "today", "soon"]],
  ["sea-text", ["panel", "soon"]],
  ["raspberry-text", ["panel", "late"]],
  ["today-text", ["today"]],
  ["on-ink", ["ink"]],
  ["on-accent", ["sea", "marigold", "coral"]],
  ["chart-tooltip-label", ["chart-tooltip"]],
  ["chart-axis", ["panel"]],
];

function textCases(tokens: Tokens) {
  return TEXT_PAIRS.flatMap(([text, backgrounds]) =>
    backgrounds.map((background) => ({
      text,
      background,
      ratio: contrast(tokens[text], tokens[background]),
    })),
  );
}

describe("light tokens", () => {
  it("keep today's values", () => {
    expect(light).toEqual(LIGHT);
  });

  it.each(textCases(light))("$text on $background meets 4.5:1", ({ ratio }) => {
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});

describe("dark tokens", () => {
  it("give every light token a dark value, apart from the brand fills", () => {
    const expected = Object.keys(light).filter((n) => !SHARED.includes(n));
    expect(Object.keys(darkOverrides).sort()).toEqual(expected.sort());
  });

  it("use the BRAND.md surfaces and ink", () => {
    expect(dark).toMatchObject({
      page: "#04232e",
      panel: "#000000",
      ink: "#cdd8db",
    });
  });

  it("switch native controls to dark", () => {
    expect(css).toMatch(/:root\[data-mode="dark"\] \{\s*color-scheme: dark;/);
  });

  it.each(textCases(dark))("$text on $background meets 4.5:1", ({ ratio }) => {
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["cerulean", "sea"])("tooltip values in %s meet 4.5:1", (series) => {
    expect(
      contrast(dark[series], dark["chart-tooltip"]),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it.each(
    DARK_GRAPHICS.flatMap((mark) =>
      ["panel", "page"].map((surface) => ({ mark, surface })),
    ),
  )("$mark on $surface meets 3:1", ({ mark, surface }) => {
    expect(contrast(dark[mark], dark[surface])).toBeGreaterThanOrEqual(3);
  });
});
