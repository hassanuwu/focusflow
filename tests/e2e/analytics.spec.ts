import { expect, test, type Page } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const lead = (page: Page) => page.getByRole("heading", { level: 2 }).first();

test("the sample term shows every chart with its answer", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  await page.goto("/analytics");
  await expect(lead(page)).toHaveText(/^You focused \d+h( \d+m)?, .+ than the 30 days before$/);
  await expect(page.getByRole("heading", { name: /leads? your subjects/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /due tasks were finished on time/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /You focus most between \d+:00 and \d+:00/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /You reached your 2h goal on \d+ of 30 days/ })).toBeVisible();
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  noErrors();
});

test("the range is in the address and changes the numbers", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  await page.goto("/analytics");
  const ranges = page.getByRole("navigation", { name: "Time range" });
  await expect(ranges.getByRole("link", { name: "30 days" })).toHaveAttribute("aria-current", "true");
  await ranges.getByRole("link", { name: "7 days" }).click();
  await expect(page).toHaveURL(/range=7$/);
  await expect(lead(page)).toContainText("than the 7 days before");
  await ranges.getByRole("link", { name: "90 days" }).click();
  await expect(page).toHaveURL(/range=90$/);
  await expect(lead(page)).toContainText("in the last 90 days");
  await page.goBack();
  await expect(lead(page)).toContainText("than the 7 days before");
  await page.goto("/analytics?range=banana");
  await expect(ranges.getByRole("link", { name: "30 days" })).toHaveAttribute("aria-current", "true");
  noErrors();
});

test("every chart can be read as a table", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/analytics");
  await page.getByRole("switch", { name: "Show as table" }).click();
  await expect(page.getByRole("table")).toHaveCount(5);
  await expect(page.getByRole("table", { name: "Focus time per day", exact: true }).getByRole("row")).toHaveCount(31);
  await expect(page.locator(".recharts-surface")).toHaveCount(0);
  await page.getByRole("link", { name: "7 days" }).click();
  await expect(page.getByRole("table", { name: "Focus time per day", exact: true }).getByRole("row")).toHaveCount(8);
});

test("the charts can be read with the keyboard", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/analytics");
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  await page.locator(".recharts-surface").first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".recharts-tooltip-wrapper").first()).toContainText(/\w{3}, \w{3} \d+/);
  await page.getByRole("application", { name: /by weekday and hour/ }).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText(/Tuesday, \d+:00 to \d+:00/)).toBeVisible();
});

test("an empty workspace points to the focus timer", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page, "empty");
  await page.goto("/analytics");
  await expect(page.getByText("Nothing to show yet")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);
  await page.getByRole("link", { name: "Start a focus session" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  noErrors();
});

test("fits a phone without sideways scrolling, as charts and as tables", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page);
  for (const range of [7, 30, 90]) {
    await page.goto(`/analytics?range=${range}`);
    await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    await page.getByRole("switch", { name: "Show as table" }).click();
    await expect(page.getByRole("table").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  }
});
