import { expect, test } from "@playwright/test";
import { dragCard, resetData, watchConsole } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetData(page);
});

test("pipeline drag, totals, quarter columns and late cards", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/pipeline");
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
  await expect(page.getByText("This quarter").first()).toBeVisible();
  await expect(page.getByText("See earlier wins in Deals")).toBeVisible();
  await expect(page.getByText(/Late \d+ days/).first()).toBeVisible();

  const openValue = page.locator(".open-sum .value").first();
  const expected = page.locator(".open-sum .value").nth(1);
  const before = await openValue.textContent();
  const expectedBefore = await expected.textContent();
  const card = page.getByTestId("column-new").locator(".card").first();
  const cardName = await card.locator(".name").textContent();
  await dragCard(page, card, page.getByTestId("column-qualified"));
  await expect(page.getByTestId("column-qualified").getByText(cardName ?? "")).toBeVisible();
  await expect(expected).not.toHaveText(expectedBefore ?? "");
  await page.reload();
  await expect(page.getByTestId("column-qualified").getByText(cardName ?? "")).toBeVisible();

  await page.goto("/deals");
  await page.getByLabel("Search").fill(cardName ?? "");
  await expect(page.getByText("Qualified")).toBeVisible();
  await expect(page.getByText("25%")).toBeVisible();

  await page.goto("/pipeline");
  const first = page.getByTestId("column-proposal").locator(".card").nth(0);
  const second = page.getByTestId("column-proposal").locator(".card").nth(1);
  const secondName = await second.locator(".name").textContent();
  await dragCard(page, second, first);
  await page.reload();
  await expect(page.getByTestId("column-proposal").locator(".card").first().locator(".name")).toHaveText(secondName ?? "");

  await page.getByTestId("column-negotiation").getByRole("button", { name: "Add deal" }).click();
  await page.getByLabel("Name").fill("Board add");
  await page.getByLabel("Value").fill("8000");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("column-negotiation").getByText("Board add")).toBeVisible();
  await expect(page.getByTestId("column-negotiation").locator(".card").first().locator(".name")).toHaveText("Board add");
  await expect(page.getByTestId("column-negotiation").locator(".card").first()).toContainText("75%");
  const after = await openValue.textContent();
  expect(after).not.toEqual(before);
  await page.getByRole("link", { name: "See earlier wins in Deals" }).click();
  await expect(page.getByRole("heading", { name: "Deals" })).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});
