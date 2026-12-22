import { expect, test, type Locator, type Page } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const today = (page: Page) => page.getByRole("region", { name: "Today" });
const history = (page: Page) => page.getByRole("region", { name: "Last 8 weeks" });

async function addHabit(page: Page, name: string, leaveOut: string[] = []) {
  await page.getByRole("button", { name: "Add habit" }).click();
  const dialog = page.getByRole("dialog", { name: "Add a habit" });
  await dialog.getByLabel("Name").fill(name);
  for (const day of leaveOut) await dialog.getByRole("button", { name: day }).click();
  await dialog.getByRole("button", { name: "Add habit" }).click();
  await expect(dialog).toBeHidden();
}

/** The mark changes at once, before it is saved. A reload is only fair after the server has answered. */
async function clickAndSave(page: Page, tick: Locator) {
  const saved = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith("/habits"));
  await tick.click();
  await (await saved).finished();
}

test("add, tick, untick, edit and delete a habit", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page, "empty");
  await page.goto("/habits");
  await expect(page.getByText("No habits yet")).toBeVisible();
  await addHabit(page, "Read 20 pages");

  const tick = today(page).getByRole("checkbox", { name: "Read 20 pages" });
  await clickAndSave(page, tick);
  await expect(tick).toBeChecked();
  await expect(today(page).getByText("1 of 1 done")).toBeVisible();
  await expect(today(page).getByText("1 day in a row")).toBeVisible();

  // Yesterday, from the history. The streak grows with it.
  const days = history(page).getByRole("group", { name: "Read 20 pages, last seven days" }).getByRole("checkbox");
  await expect(days).toHaveCount(7);
  await clickAndSave(page, days.nth(5));
  await expect(today(page).getByText("2 days in a row")).toBeVisible();
  await page.reload();
  await expect(days.nth(5)).toBeChecked();
  await expect(days.nth(6)).toBeChecked();

  await clickAndSave(page, tick);
  await expect(tick).not.toBeChecked();
  await page.reload();
  await expect(tick).not.toBeChecked();
  await expect(today(page).getByText("1 day in a row")).toBeVisible();

  await page.getByRole("button", { name: "Edit Read 20 pages" }).click();
  const edit = page.getByRole("dialog", { name: "Edit habit" });
  await edit.getByLabel("Name").fill("Read 30 pages");
  await edit.getByRole("button", { name: "Sunday" }).click();
  await edit.getByRole("button", { name: "Saturday" }).click();
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(edit).toBeHidden();
  await expect(history(page).getByText("Weekdays")).toBeVisible();

  await page.getByRole("button", { name: "Edit Read 30 pages" }).click();
  await edit.getByRole("button", { name: "Delete habit" }).click();
  const sure = page.getByRole("alertdialog");
  await expect(sure).toContainText("1 ticked day");
  await sure.getByRole("button", { name: "Delete habit" }).click();
  await expect(page.getByText("No habits yet")).toBeVisible();
  noErrors();
});

test("a habit needs a name and a day", async ({ page }) => {
  await openWorkspace(page, "empty");
  await page.goto("/habits");
  await page.getByRole("button", { name: "Add habit" }).click();
  const dialog = page.getByRole("dialog");
  const add = dialog.getByRole("button", { name: "Add habit" });
  await expect(add).toBeDisabled();
  await dialog.getByLabel("Name").fill("Stretch");
  await expect(add).toBeEnabled();
  for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]) await dialog.getByRole("button", { name: day }).click();
  await expect(add).toBeDisabled();
});

test("the history names every day, and the server refuses a future one", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/habits");
  const older = history(page).getByRole("group", { name: "Read 20 pages, earlier days" }).getByRole("listitem");
  await expect(older).toHaveCount(49);
  expect((await older.allTextContents()).every((text) => /, (done|missed|not planned)$/.test(text))).toBe(true);

  // Send the page's own request again with a day that has not come yet.
  await page.route("**/habits", async (route) => {
    const body = route.request().postData();
    if (route.request().method() !== "POST" || !body) return route.continue();
    await route.continue({ postData: body.replace(/\d{4}-\d{2}-\d{2}/, "2099-01-01") });
  });
  const tick = today(page).getByRole("checkbox").first();
  const before = await tick.getAttribute("aria-checked");
  await tick.click();
  await expect(page.getByText("Only today and the six days before it can be ticked")).toBeVisible();
  await expect(tick).toHaveAttribute("aria-checked", before!);
});

test("fits a phone without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page);
  await page.goto("/habits");
  await expect(history(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
