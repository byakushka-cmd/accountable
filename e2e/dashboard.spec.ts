import { expect, test } from "@playwright/test";
import { resetData, watchConsole } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetData(page);
});

test("dashboard figures change after a win and a follow-up", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/");
  const dashboard = await page.request.get("http://127.0.0.1:8010/api/dashboard");
  const figures = await dashboard.json();
  await expect(page.locator(".hero-figures .figure").nth(0).locator(".value")).toHaveText(
    `$${Number(figures.open_pipeline).toLocaleString("en-US")}`,
  );
  await expect(page.locator(".hero-figures .figure").nth(3).locator(".value")).toHaveText(String(figures.deals_won));
  const won = page.locator(".hero-figures .figure").nth(3).locator(".value");
  const before = Number(await won.textContent());
  await page.goto("/deals");
  await page.getByRole("row", { name: /Intake upgrade/ }).click();
  await page.getByLabel("Stage").selectOption("won");
  await page.goto("/");
  await expect(won).toHaveText(String(before + 1));

  await page.goto("/deals");
  await page.getByRole("row", { name: /Holiday POS/ }).click();
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByLabel("Description").fill("New dashboard follow-up");
  await page.getByLabel("Follow-up date").fill(new Date().toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Save" }).click();
  await page.goto("/");
  await expect(page.getByRole("cell", { name: "New dashboard follow-up", exact: true })).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});
