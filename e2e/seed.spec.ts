import { spawnSync } from "node:child_process";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { resetData, watchConsole } from "./helpers";

const root = path.resolve(__dirname, "..");
const dbFile = path.join(root, "data", "accountable-e2e.db");

test.beforeEach(async ({ page }) => {
  await resetData(page);
});

test("confirmed seed restores the sample data", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByLabel("Name").fill("Temporary Seed Org");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Temporary Seed Org")).toBeVisible();

  const refused = spawnSync("node", ["scripts/seed.mjs"], {
    cwd: root,
    input: "no\n",
    encoding: "utf8",
    env: { ...process.env, ACCOUNTABLE_DB: dbFile },
  });
  expect(refused.status).not.toBe(0);
  await page.reload();
  await expect(page.getByText("Temporary Seed Org")).toBeVisible();

  const restored = spawnSync("node", ["scripts/seed.mjs"], {
    cwd: root,
    input: "yes\n",
    encoding: "utf8",
    env: { ...process.env, ACCOUNTABLE_DB: dbFile },
  });
  expect(restored.status).toBe(0);
  await page.reload();
  await expect(page.getByText("Temporary Seed Org")).toHaveCount(0);
  await expect(page.getByText("Atlas Freight")).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});
