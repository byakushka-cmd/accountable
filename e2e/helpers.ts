import { expect, type Page } from "@playwright/test";

export async function resetData(page: Page) {
  const response = await page.request.post("http://127.0.0.1:8010/api/test/reset");
  expect(response.ok()).toBeTruthy();
}

export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  return errors;
}

export async function dragCard(page: Page, card: ReturnType<Page["locator"]>, target: ReturnType<Page["locator"]>) {
  const from = await card.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) {
    throw new Error("Could not find drag points");
  }
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 24, { steps: 12 });
  await page.mouse.up();
}
