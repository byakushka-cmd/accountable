import { expect, test, type Page } from "@playwright/test";
import { resetData, watchConsole } from "./helpers";

const DARK_PAGE = "rgb(4, 35, 46)";
const LIGHT_PAGE = "rgb(240, 244, 245)";
const BLACK = "rgb(0, 0, 0)";
const WHITE = "rgb(255, 255, 255)";

const SECTIONS = ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"];

function background(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => getComputedStyle(el).backgroundColor);
}

async function switchTo(page: Page, mode: "Dark mode" | "Light mode") {
  await page.getByRole("button", { name: mode }).click();
}

test.beforeEach(async ({ page }) => {
  await resetData(page);
});

test("dark mode switches on and is kept after a reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".panel").first()).toBeVisible();
  expect(await background(page, "html")).toBe(LIGHT_PAGE);
  expect(await background(page, ".panel")).toBe(WHITE);

  await switchTo(page, "Dark mode");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  expect(await background(page, "html")).toBe(DARK_PAGE);
  expect(await background(page, ".panel")).toBe(BLACK);

  await page.reload();
  await expect(page.getByRole("button", { name: "Light mode" })).toBeVisible();
  expect(await background(page, "html")).toBe(DARK_PAGE);
  expect(await background(page, ".panel")).toBe(BLACK);
});

test("switching back to light is kept after a reload", async ({ page }) => {
  await page.goto("/");
  await switchTo(page, "Dark mode");
  await switchTo(page, "Light mode");
  await expect(page.locator("html")).not.toHaveAttribute("data-mode");
  await page.reload();
  await expect(page.getByRole("button", { name: "Dark mode" })).toBeVisible();
  expect(await background(page, "html")).toBe(LIGHT_PAGE);
});

test("the toggle is in every section and the mode carries across them", async ({ page }) => {
  await page.goto("/");
  await switchTo(page, "Dark mode");
  for (const section of SECTIONS) {
    await page.getByRole("navigation").getByRole("link", { name: section }).click();
    await expect(page.getByRole("banner").getByRole("button", { name: "Light mode" })).toBeVisible();
    expect(await background(page, "html")).toBe(DARK_PAGE);
  }
  await page.getByRole("navigation").getByRole("link", { name: "Organizations" }).click();
  await page.locator("tbody tr").first().click();
  await expect(page).toHaveURL(/\/organizations\/\d+/);
  await expect(page.getByRole("banner").getByRole("button", { name: "Light mode" })).toBeVisible();
  expect(await background(page, "html")).toBe(DARK_PAGE);
});

test("a saved dark mode applies before the app runs", async ({ page }) => {
  await page.goto("/");
  await switchTo(page, "Dark mode");
  // Hold the app's script, so only index.html and tokens.css can set the color.
  await page.route("**/src/main.tsx", () => {});
  await page.reload({ waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  await expect.poll(() => background(page, "html")).toBe(DARK_PAGE);
  await expect(page.locator("#root")).toBeEmpty();
});

test("dialogs and charts use dark surfaces", async ({ page }) => {
  await page.goto("/");
  await switchTo(page, "Dark mode");
  const chart = page.locator(".recharts-wrapper").first();
  await expect(chart).toBeVisible();
  const box = await chart.boundingBox();
  if (!box) {
    throw new Error("No chart to hover");
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  await expect(page.locator(".recharts-default-tooltip").first()).toBeVisible();
  expect(await background(page, ".recharts-default-tooltip")).toBe(BLACK);

  await page.getByRole("navigation").getByRole("link", { name: "Organizations" }).click();
  await page.getByRole("button", { name: "Add organization" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await background(page, ".dialog")).toBe(BLACK);
});

test("a pass through every section in dark mode logs no errors", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/");
  await switchTo(page, "Dark mode");
  for (const section of SECTIONS) {
    await page.getByRole("navigation").getByRole("link", { name: section }).click();
    await page.waitForLoadState("networkidle");
  }
  for (const section of ["organizations", "contacts", "deals"]) {
    await page.goto(`/${section}`);
    await page.locator("tbody tr").first().click();
    await expect(page).toHaveURL(new RegExp(`/${section}/\\d+`));
    await page.waitForLoadState("networkidle");
  }
  expect(errors, errors.join("\n")).toEqual([]);
});
