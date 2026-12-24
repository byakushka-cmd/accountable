import { expect, test } from "@playwright/test";
import { resetData, watchConsole } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetData(page);
});

test("organizations, contacts and deals can be added, searched, edited and deleted", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/organizations");
  for (const column of ["Name", "Industry", "Website", "Contacts", "Open deals", "Open value"]) {
    await expect(page.getByRole("columnheader", { name: new RegExp(column) })).toBeVisible();
  }
  const firstName = page.locator("tbody tr").first().locator("td").first();
  const beforeSort = await firstName.textContent();
  await page.getByRole("columnheader", { name: /Name/ }).click();
  await expect(firstName).not.toHaveText(beforeSort ?? "");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByLabel("Name").fill("Northwind Test");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByLabel("Search").fill("Northwind Test");
  await expect(page.getByText("Northwind Test")).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).first().click();
  await page.getByLabel("Industry").fill("Testing");
  await page.getByRole("button", { name: "Save" }).click();
  await page.reload();
  await page.getByLabel("Search").fill("Northwind Test");
  await expect(page.getByText("Testing")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).first().click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Northwind Test")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete organization" }).click();
  await expect(page.getByRole("row", { name: /Northwind Test/ })).toHaveCount(0);
  await expect(page.getByText('No matches for "Northwind Test".')).toBeVisible();

  await page.goto("/contacts");
  for (const column of ["Name", "Status", "Organization", "Job title", "Email", "Phone"]) {
    await expect(page.getByRole("columnheader", { name: new RegExp(column) })).toBeVisible();
  }
  await page.getByRole("button", { name: "Add contact" }).click();
  await page.getByLabel("Name").fill("Casey Quinn");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByLabel("Search").fill("Casey Quinn");
  await expect(page.getByRole("row", { name: /Casey Quinn/ })).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).first().click();
  await page.getByLabel("Job title").fill("Buyer");
  await page.getByRole("button", { name: "Save" }).click();
  await page.reload();
  await page.getByLabel("Search").fill("Casey Quinn");
  await expect(page.getByText("Buyer")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete contact" }).click();
  await expect(page.getByRole("row", { name: /Casey Quinn/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Lead", exact: true }).click();
  await expect(page.getByText("Lead").first()).toBeVisible();
  await expect(page).toHaveURL(/\/contacts\?status=lead$/);
  await page.reload();
  await expect(page.getByRole("button", { name: "Lead", exact: true })).toHaveClass(/btn-primary/);
  await expect(page.locator("tbody tr").first()).toContainText("Lead");
  await expect(page.locator("tbody tr").filter({ hasNotText: "Lead" })).toHaveCount(0);
  await page.getByRole("button", { name: "All" }).click();
  await page.getByLabel("Search").fill("no-such-contact");
  await expect(page.getByText('No matches for "no-such-contact".')).toBeVisible();

  await page.goto("/deals");
  for (const column of ["Name", "Organization", "Main contact", "Stage", "Value", "Probability", "Close date"]) {
    await expect(page.getByRole("columnheader", { name: new RegExp(column) })).toBeVisible();
  }
  await expect(page.locator(".row-late").first()).toBeVisible();
  await page.getByRole("button", { name: "Add deal" }).click();
  await page.getByLabel("Name").fill("Table deal");
  await page.getByLabel("Value").fill("4500");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByLabel("Search").fill("Table deal");
  await expect(page.getByRole("row", { name: /Table deal/ })).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).first().click();
  await page.getByLabel("Value").fill("4600");
  await page.getByRole("button", { name: "Save" }).click();
  await page.reload();
  await page.getByLabel("Search").fill("Table deal");
  await expect(page.getByText("$4,600")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete deal" }).click();
  await expect(page.getByRole("row", { name: /Table deal/ })).toHaveCount(0);
  expect(errors, errors.join("\n")).toEqual([]);
});

test("record pages show linked records and website links", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/organizations");
  await page.getByRole("row", { name: /Atlas Freight/ }).click();
  await expect(page.getByRole("heading", { name: "Atlas Freight" })).toBeVisible();
  await expect(page.getByRole("link", { name: "atlasfreight.example" })).toHaveAttribute("href", "https://atlasfreight.example");
  await page.getByRole("button", { name: "Add contact" }).first().click();
  await page.getByLabel("Name").fill("Linked Person");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Linked Person")).toBeVisible();
  await page.getByRole("button", { name: "Add deal" }).first().click();
  await page.getByLabel("Name").fill("Linked Deal");
  await page.getByLabel("Value").fill("12000");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Linked Deal")).toBeVisible();

  await page.goto("/contacts");
  await page.getByRole("row", { name: /Rita Gomez/ }).click();
  await expect(page.getByRole("heading", { name: "Rita Gomez" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Atlas Freight" })).toBeVisible();
  await expect(page.getByRole("link", { name: "TMS rollout" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Timeline" })).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});

test("a new organization can take a contact and then a deal", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByLabel("Name").fill("Fresh Org");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("row", { name: /Fresh Org/ }).click();
  await page.getByRole("button", { name: "Add contact" }).first().click();
  await page.getByLabel("Name").fill("Fresh Person");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("link", { name: "Fresh Person" })).toBeVisible();
  await page.getByRole("button", { name: "Add deal" }).first().click();
  await expect(page.getByLabel("Main contact")).toContainText("Fresh Person");
  await page.getByLabel("Name").fill("Fresh Deal");
  await page.getByLabel("Value").fill("8000");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("link", { name: "Fresh Deal" })).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});

test("contact move without a new main contact is blocked", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("row", { name: /Rita Gomez/ }).click();
  await expect(page.getByRole("heading", { name: "Rita Gomez" })).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).first().click();
  await page.getByLabel("Organization").selectOption({ label: "Harbor and Pine" });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/Give a new main contact from the new organization/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rita Gomez" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Atlas Freight" })).toBeVisible();
});

test("blocked contact delete and required deal links", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByLabel("Search").fill("Rita Gomez");
  await page.getByRole("button", { name: "Delete" }).first().click();
  await expect(page.getByText(/main contact/)).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  await page.getByLabel("Name").fill("Incomplete deal");
  await page.getByLabel("Main contact").selectOption("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Choose a main contact")).toBeVisible();
});
