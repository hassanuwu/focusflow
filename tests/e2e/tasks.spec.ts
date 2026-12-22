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

test("add, edit, tick and reopen a task", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  await page.goto("/tasks");

  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Draw the water cycle");
  await dialog.getByLabel("Subject").click();
  await page.getByRole("option", { name: "Biology" }).click();
  await dialog.getByLabel("Due date").fill(await dayFromToday(page, 0));
  await dialog.getByText("High", { exact: true }).click();
  await dialog.getByLabel("Minutes needed").fill("95");
  await dialog.getByLabel("Details").fill("Label evaporation");
  await dialog.getByRole("button", { name: "Add task" }).click();
  await expect(dialog).toBeHidden();
  const today = group(page, "Today");
  await expect(today.getByRole("button", { name: /Draw the water cycle.*Biology.*1h 35m.*High priority/ })).toBeVisible();

  await today.getByRole("button", { name: /Draw the water cycle/ }).click();
  await expect(dialog.getByLabel("Details")).toHaveValue("Label evaporation");
  await expect(dialog.getByRole("radio", { name: "High" })).toBeChecked();
  await dialog.getByLabel("Title").fill("Draw the carbon cycle");
  await dialog.getByLabel("Due date").fill(await dayFromToday(page, -2));
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();
  await expect(group(page, "Overdue").getByText("Draw the carbon cycle")).toBeVisible();
  await expect(group(page, "Overdue").getByText(/^Was due/)).toBeVisible();

  await row(page, "Draw the carbon cycle").click();
  await expect(row(page, "Draw the carbon cycle")).toHaveCount(0);
  await expect(group(page, "Overdue")).toHaveCount(0);

  await page.getByRole("navigation", { name: "View" }).getByRole("link", { name: "Done" }).click();
  await expect(page).toHaveURL(/\?view=done$/);
  const finished = group(page, "Finished");
  await expect(finished.getByRole("listitem").first()).toContainText("Draw the carbon cycle");
  await expect(finished.getByRole("listitem").first()).toContainText("Finished today");
  await row(page, "Draw the carbon cycle").click();
  await expect(row(page, "Draw the carbon cycle")).toHaveCount(0);
  await page.getByRole("navigation", { name: "View" }).getByRole("link", { name: "Open" }).click();
  await expect(group(page, "Overdue").getByText("Draw the carbon cycle")).toBeVisible();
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
  await expect(rows).toHaveCount(10);

  await page.getByLabel("Subject").click();
  await page.getByRole("option", { name: "Calculus" }).click();
  await expect(rows).toHaveCount(2);
  await page.getByLabel("Priority").click();
  await page.getByRole("option", { name: "High priority" }).click();
  await expect(rows).toHaveCount(1);
  await expect(page).toHaveURL(/subject=.+&priority=high/);
  await page.reload();
  await expect(rows).toHaveCount(1);
  await expect(page.getByLabel("Priority")).toHaveText("High priority");

  await page.getByLabel("Search tasks").pressSequentially("nothing like this", { delay: 30 });
  await expect(page.getByText("No tasks match")).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(rows).toHaveCount(10);
  await expect(page.getByLabel("Search tasks")).toHaveValue("");

  // "Thesis" is only in the details of the essay task.
  await page.getByLabel("Search tasks").fill("THESIS");
  await expect(rows).toHaveCount(1);
  await expect(page.getByText("Outline essay on the Suez Crisis")).toBeVisible();
  await expect(page).toHaveURL(/q=THESIS/);

  await page.getByRole("navigation", { name: "Main" }).first().getByRole("link", { name: "Tasks" }).click();
  await expect(rows).toHaveCount(10);
  await expect(page.getByLabel("Search tasks")).toHaveValue("");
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

test("the list fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page);
  await page.goto("/tasks");
  await expect(group(page, "Today")).toBeVisible();
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await sideways()).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "New task" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Add task" })).toBeInViewport();
  expect(await sideways()).toBeLessThanOrEqual(0);
});
