import { expect, test } from "@playwright/test";
import { resetData, watchConsole } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetData(page);
});

test("opens on the dashboard with sample data and a clean console", async ({ page }) => {
  const errors = watchConsole(page);
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sales this month" })).toBeVisible();
  await expect(page.getByText("Open pipeline", { exact: true })).toBeVisible();
  for (const label of ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]) {
    await page.getByRole("link", { name: label }).click();
    await expect(page.getByRole("heading", { name: label === "Dashboard" ? "Sales this month" : label })).toBeVisible();
  }
  expect(errors, errors.join("\n")).toEqual([]);
  expect(requests.some((url) => url.includes("fonts.googleapis.com"))).toBeFalsy();
});

test("shows a no-server message when the API is down", async ({ page }) => {
  await page.route("**/api/**", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "The server is not running" })).toBeVisible();
});
