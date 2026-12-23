import { expect, test, type Page } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const group = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const row = (page: Page, title: string) => page.getByRole("checkbox", { name: title, exact: true });

/** Today in the browser's time zone, as the date field wants it. */
const dayFromToday = (page: Page, days: number) =>
  page.evaluate((count) => {
    const date = new Date();
    date.setDate(date.getDate() + count);
    return date.toLocaleDateString("en-CA");
  }, days);

const view = (page: Page, name: "Open" | "Done") => page.getByRole("navigation", { name: "View" }).getByRole("link", { name, exact: true });

test("add, edit, tick and reopen a task", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page, "empty");
  await page.goto("/tasks");

  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Draw the water cycle");
  await dialog.getByLabel("Due").fill(await dayFromToday(page, 0));
  await dialog.getByText("High", { exact: true }).click();
  await dialog.getByLabel("Minutes").fill("95");
  await dialog.getByLabel("Details").fill("Label evaporation");
  await dialog.getByRole("button", { name: "Add task" }).click();
  await expect(dialog).toBeHidden();
  const today = group(page, "Today");
  await expect(today.getByRole("button", { name: /Draw the water cycle.*1h 35m.*High priority/ })).toBeVisible();
  // The list has work now, and the bar below adds more.
  await expect(page.getByRole("button", { name: "New task" })).toHaveCount(0);

  await today.getByRole("button", { name: /Draw the water cycle/ }).click();
  await expect(dialog.getByLabel("Details")).toHaveValue("Label evaporation");
  await expect(dialog.getByRole("radio", { name: "High" })).toBeChecked();
  await dialog.getByLabel("Title").fill("Draw the carbon cycle");
  await dialog.getByLabel("Due").fill(await dayFromToday(page, -2));
  await dialog.getByLabel("Title").press("Enter");
  await expect(dialog).toBeHidden();
  await expect(group(page, "Overdue").getByText("Draw the carbon cycle")).toBeVisible();
  await expect(group(page, "Overdue").getByText(/^Was due/)).toBeVisible();

  await row(page, "Draw the carbon cycle").click();
  await expect(row(page, "Draw the carbon cycle")).toHaveCount(0);
  await expect(group(page, "Overdue")).toHaveCount(0);

  await view(page, "Done").click();
  await expect(page).toHaveURL(/\?view=done$/);
  const finished = group(page, "Done");
  await expect(finished.getByRole("listitem").first()).toContainText("Draw the carbon cycle");
  await expect(finished.getByRole("listitem").first()).toContainText("Finished today");
  await row(page, "Draw the carbon cycle").click();
  await expect(row(page, "Draw the carbon cycle")).toHaveCount(0);
  await view(page, "Open").click();
  await expect(group(page, "Overdue").getByText("Draw the carbon cycle")).toBeVisible();
  noErrors();
});

test("the subject of a task can be changed and shows beside it", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/tasks");
  await page.getByRole("button", { name: /Return library books/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Subject").click();
  await page.getByRole("option", { name: "Biology" }).click();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: /Return library books.*Biology/ })).toBeVisible();
});

test("a ticked row lifts off, the others close the gap and nothing is left behind", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  await page.goto("/tasks");
  const next = page.getByRole("listitem").filter({ hasText: "Read chapter 11" });
  const before = (await next.boundingBox())!.y;
  // The keyboard ticks too.
  await row(page, "Problem set 6: integration by parts").press("Space");
  await expect(row(page, "Problem set 6: integration by parts")).toHaveCount(0);
  await expect(page.getByText("Problem set 6: integration by parts")).toHaveCount(0);
  await expect.poll(async () => (await next.boundingBox())!.y).toBeLessThan(before - 30);
  noErrors();
});

test("a title of only spaces is refused with a reason", async ({ page }) => {
  await openWorkspace(page, "empty");
  await page.goto("/tasks");
  await expect(page.getByText("No open tasks")).toBeVisible();
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("dialog").getByLabel("Title").fill("   ");
  await page.getByRole("dialog").getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText("Give it a name");
});

test("search and filters narrow the list and stay in the address", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  await page.goto("/tasks");
  const rows = page.locator("[data-task]:visible");
  const search = page.getByRole("searchbox", { name: "Search tasks" });
  await expect(rows).toHaveCount(10);
  await expect(search).toHaveCount(0);
  await page.getByRole("button", { name: "Search and filter" }).click();
  await expect(search).toBeFocused();

  await page.getByLabel("Subject", { exact: true }).click();
  await page.getByRole("option", { name: "Calculus" }).click();
  await expect(rows).toHaveCount(2);
  await page.getByLabel("Priority").click();
  await page.getByRole("option", { name: "High priority" }).click();
  await expect(rows).toHaveCount(1);
  await expect(page).toHaveURL(/subject=.+&priority=high/);
  // A list that hides something says so, also after a reload.
  await page.reload();
  await expect(rows).toHaveCount(1);
  await expect(page.getByLabel("Priority")).toHaveText("High priority");

  await search.pressSequentially("nothing like this", { delay: 30 });
  await expect(page.getByText("No tasks match")).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(rows).toHaveCount(10);

  // "Thesis" is only in the details of the essay task.
  await page.getByRole("button", { name: "Search and filter" }).click();
  await expect(search).toHaveValue("");
  await search.fill("THESIS");
  await expect(rows).toHaveCount(1);
  await expect(page.getByText("Outline essay on the Suez Crisis")).toBeVisible();
  await expect(page).toHaveURL(/q=THESIS/);

  // Leaving the search brings everything back.
  await search.press("Escape");
  await expect(rows).toHaveCount(10);
  await expect(page).toHaveURL(/\/tasks$/);
  await expect(page.getByRole("button", { name: "Search and filter" })).toBeFocused();

  await page.goto("/tasks?q=THESIS");
  await expect(rows).toHaveCount(1);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Tasks" }).click();
  await expect(rows).toHaveCount(10);
  await expect(search).toHaveCount(0);
  noErrors();
});

test("deleting a task asks first", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/tasks");
  await page.getByRole("button", { name: /Return library books/ }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  const question = page.getByRole("alertdialog");
  await question.getByRole("button", { name: "Keep it" }).click();
  await expect(page.getByRole("dialog").getByLabel("Title")).toHaveValue("Return library books");
  await page.getByRole("button", { name: "Delete task" }).click();
  await question.getByRole("button", { name: "Delete task" }).click();
  await expect(page.getByText("Deleted “Return library books”")).toBeVisible();
  await expect(row(page, "Return library books")).toHaveCount(0);
  await page.reload();
  await expect(row(page, "Return library books")).toHaveCount(0);
});

test("ticking works without motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openWorkspace(page);
  await page.goto("/tasks");
  await row(page, "Return library books").click();
  await expect(row(page, "Return library books")).toHaveCount(0);
  await expect(group(page, "No date")).toHaveCount(0);
});

test("the list fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page);
  await page.goto("/tasks");
  await expect(group(page, "Today")).toBeVisible();
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await sideways()).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Search and filter" }).click();
  await expect(page.getByRole("searchbox", { name: "Search tasks" })).toBeInViewport();
  expect(await sideways()).toBeLessThanOrEqual(0);
  // A finger cannot hover, so the time and priority are in the dialog.
  await page.getByRole("button", { name: /Outline essay/ }).click();
  await expect(page.getByRole("dialog").getByLabel("Minutes")).toHaveValue("60");
  await expect(page.getByRole("dialog").getByRole("button", { name: "Save changes" })).toBeInViewport();
  expect(await sideways()).toBeLessThanOrEqual(0);
});
