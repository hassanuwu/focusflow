import { expect, test } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

// A plan only exists while the study day has time left, so run where it is about 9:00 now.
// "Etc/GMT-3" is three hours AHEAD of UTC: the sign in these names is reversed.
const offset = ((9 - new Date().getUTCHours() + 36) % 24) - 12;
test.use({ timezoneId: offset === 0 ? "Etc/GMT" : `Etc/GMT${offset > 0 ? "-" : "+"}${Math.abs(offset)}` });

test("the plan fits the chosen time and can be added to the day", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  const plan = page.getByRole("region", { name: "Study plan" });
  await plan.getByLabel("Time I have").click();
  await page.getByRole("option", { name: "2h", exact: true }).click();
  await expect(page).toHaveURL(/time=120/);
  const slots = await plan.getByRole("listitem").count();
  expect(slots).toBeGreaterThan(1);

  const day = page.getByRole("region", { name: "Your day" }).getByRole("listitem");
  const before = await day.count();
  await plan.getByRole("button", { name: "Add to my day" }).click();
  await expect(page.getByText("Added to your day")).toBeVisible();
  await expect(day).toHaveCount(before + slots);
  noErrors();
});

test("ticking a task due today raises the focus score", async ({ page }) => {
  await openWorkspace(page);
  const score = page.getByRole("region", { name: "Focus score" });
  await expect(score.getByText("1 of 3 done", { exact: false })).toBeVisible();
  await page.getByRole("checkbox", { name: "Read chapter 11 on gene expression" }).click();
  await expect(score.getByText("2 of 3 done", { exact: false })).toBeVisible();
});

test("Start begins a session on the task that is up next", async ({ page }) => {
  await openWorkspace(page);
  const next = page.getByRole("region", { name: "Next up" });
  await expect(next).toContainText("Read chapter 11 on gene expression");
  await next.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.getByRole("timer")).toHaveText(/^24:5\d$/);
  await expect(page.getByRole("combobox", { name: "What to work on" })).toContainText("Read chapter 11");
  // The window clears while you study, and the controls leave until you move.
  await expect(page.locator("html[data-quiet]")).toBeAttached({ timeout: 6000 });
  await page.mouse.move(200, 200);
  await expect(page.locator("html[data-quiet]")).toHaveCount(0);
});

test("an empty workspace explains itself and fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page, "empty");
  await expect(page.getByText("Nothing is due today")).toBeVisible();
  await expect(page.getByText("No open work to plan.", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
