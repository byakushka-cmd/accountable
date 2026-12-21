import { expect, test } from "@playwright/test";
import { resetData, watchConsole } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetData(page);
});

test("activities, timelines, stage changes and follow-ups", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/deals");
  await page.getByRole("row", { name: /TMS rollout/ }).click();
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByLabel("Description").fill("Shared workshop note");
  await page.getByLabel("Contact").selectOption({ label: "Rita Gomez" });
  await page.getByLabel("Follow-up date").fill("2026-12-21");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Shared workshop note")).toBeVisible();

  await page.goto("/contacts");
  await page.getByRole("row", { name: /Rita Gomez/ }).click();
  await expect(page.getByText("Shared workshop note")).toBeVisible();
  await expect(page.getByText(/Moved from/)).toBeVisible();

  await page.locator(".timeline-item", { hasText: "Shared workshop note" }).getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Description").fill("Shared workshop note edited");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Shared workshop note edited")).toBeVisible();

  await page.goto("/deals");
  await page.getByRole("row", { name: /Fleet refresh/ }).click();
  await page.getByLabel("Stage").selectOption("qualified");
  await expect(page.getByText("Moved from New to Qualified")).toBeVisible();
  await page.getByLabel("Stage").selectOption("won");
  await page.getByLabel("Stage").selectOption("proposal");
  await expect(page.getByText("Moved from Won to Proposal")).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Follow-ups" })).toBeVisible();
  const followUps = page.locator(".panel", { has: page.getByRole("heading", { name: "Follow-ups" }) });
  await followUps.getByRole("row", { name: /Call Atlas Freight about TMS rollout \(3\)/ }).getByRole("button", { name: "Mark done" }).click();
  await expect(followUps.getByRole("row", { name: /Call Atlas Freight about TMS rollout \(3\)/ })).toHaveCount(0);
  await page.goto("/contacts");
  await page.getByRole("row", { name: /Rita Gomez/ }).click();
  const follow = page.locator(".timeline-item", { hasText: "Call Atlas Freight about TMS rollout (3)" }).getByRole("checkbox");
  await expect(follow).toBeChecked();
  await follow.click();
  await expect(follow).not.toBeChecked();
  await page.locator(".timeline-item", { hasText: "Shared workshop note edited" }).getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Shared workshop note edited")).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByText("Moved Fleet refresh from Won to Proposal")).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});

test("activity needs a contact or a deal", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("row", { name: /Rita Gomez/ }).click();
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByLabel("Description").fill("Loose note");
  await page.getByLabel("Contact").selectOption("");
  await page.getByLabel("Deal").selectOption("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Link a contact, a deal, or both")).toBeVisible();
});
