import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const section = (page: Page, name: string) => page.getByRole("region", { name });

/** "Saved" shows on the line that was changed. */
const saved = (region: Locator, label: string) =>
  expect(region.locator("[data-line]").filter({ has: region.page().getByLabel(label, { exact: true }) }).getByText("Saved", { exact: true })).toHaveCount(1);

test("saves the profile, the study day and the timer by itself", async ({ page }) => {
  const check = watchErrors(page);
  await openWorkspace(page, "empty");
  await page.goto("/settings", { waitUntil: "networkidle" });

  const profile = section(page, "Profile");
  await profile.getByLabel("Name").fill("  Ana  ");
  await profile.getByLabel("Name").press("Enter");
  await saved(profile, "Name");
  await expect(profile.getByLabel("Name")).toHaveValue("Ana");
  await profile.getByLabel("Time zone").selectOption("Asia/Tokyo");
  await saved(profile, "Time zone");

  const day = section(page, "Study day");
  await day.getByLabel("Day starts").fill("09:30");
  await day.getByLabel("Day ends").fill("00:00");
  await day.getByLabel("Daily focus goal").fill("90");
  await day.getByLabel("Daily focus goal").press("Tab");
  await saved(day, "Daily focus goal");

  const timer = section(page, "Focus timer");
  await timer.getByLabel("Focus", { exact: true }).fill("50");
  await timer.getByLabel("Long break after").fill("3");
  await timer.getByLabel("Long break after").blur();
  await saved(timer, "Long break after");

  await page.reload();
  await expect(profile.getByLabel("Name")).toHaveValue("Ana");
  await expect(profile.getByLabel("Time zone")).toHaveValue("Asia/Tokyo");
  await expect(day.getByLabel("Day starts")).toHaveValue("09:30");
  await expect(day.getByLabel("Day ends")).toHaveValue("00:00");
  await expect(day.getByLabel("Daily focus goal")).toHaveValue("90");
  await expect(timer.getByLabel("Focus", { exact: true })).toHaveValue("50");
  await expect(timer.getByLabel("Long break after")).toHaveValue("3");
  check();
});

test("says what is wrong next to the field and does not save it", async ({ page }) => {
  await openWorkspace(page, "empty");
  await page.goto("/settings", { waitUntil: "networkidle" });
  const day = section(page, "Study day");
  await day.getByLabel("Day ends").fill("11:59");
  await day.getByLabel("Day ends").press("Enter");
  await expect(day.getByRole("alert")).toHaveText("End at least 4 hours after the start");
  await expect(day.getByLabel("Day ends")).toBeFocused();
  await expect(day.getByLabel("Day ends")).toHaveAttribute("aria-invalid", "true");
  await page.reload({ waitUntil: "networkidle" });
  await expect(day.getByLabel("Day ends")).toHaveValue("22:00");
  await day.getByLabel("Day ends").fill("11:59");
  await day.getByLabel("Day ends").press("Enter");
  await day.getByLabel("Day ends").fill("12:00");
  await expect(day.getByRole("alert")).toHaveCount(0);
  await day.getByLabel("Day ends").press("Enter");
  await saved(day, "Day ends");

  const timer = section(page, "Focus timer");
  await timer.getByLabel("Focus", { exact: true }).fill("0");
  await timer.getByLabel("Break", { exact: true }).fill("ten");
  await timer.getByLabel("Long break", { exact: true }).fill("20");
  await timer.getByLabel("Long break", { exact: true }).press("Enter");
  await expect(timer.getByRole("alert")).toHaveText(["Enter 1 to 180 minutes", "Enter 1 to 60 minutes"]);
  await saved(timer, "Long break");
  await page.reload();
  await expect(timer.getByLabel("Focus", { exact: true })).toHaveValue("25");
  await expect(timer.getByLabel("Break", { exact: true })).toHaveValue("5");
  await expect(timer.getByLabel("Long break", { exact: true })).toHaveValue("20");
});

test("keeps what was typed when the connection is lost", async ({ page }) => {
  await openWorkspace(page, "empty");
  await page.goto("/settings", { waitUntil: "networkidle" });
  const timer = section(page, "Focus timer");
  await page.route("**/settings", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await timer.getByLabel("Focus", { exact: true }).fill("40");
  await timer.getByLabel("Focus", { exact: true }).press("Enter");
  await expect(page.getByText("Not saved.")).toBeVisible();
  await expect(timer.getByLabel("Focus", { exact: true })).toHaveValue("40");
  await page.unroute("**/settings");
  await timer.getByLabel("Focus", { exact: true }).press("Enter");
  await saved(timer, "Focus");
});

test("the two sounds are off until you turn them on, and stay on", async ({ page }) => {
  const check = watchErrors(page);
  await openWorkspace(page, "empty");
  await page.goto("/settings", { waitUntil: "networkidle" });
  const rain = page.getByRole("switch", { name: "Rain while you focus" });
  const end = page.getByRole("switch", { name: "Soft sound at the end" });
  await expect(rain).not.toBeChecked();
  await expect(end).not.toBeChecked();
  await rain.click();
  await end.press("Space");
  await expect(rain).toBeChecked();
  await expect(end).toBeChecked();
  await page.reload();
  await expect(rain).toBeChecked();
  await expect(end).toBeChecked();
  await rain.click();
  await expect(rain).not.toBeChecked();
  check();
});

test("downloads everything without secrets", async ({ page, context }) => {
  await openWorkspace(page);
  await page.goto("/settings", { waitUntil: "networkidle" });
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download my data" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^focusflow-\d{4}-\d{2}-\d{2}\.json$/);
  const text = await readFile(await download.path(), "utf8");
  const token = (await context.cookies()).find((cookie) => cookie.name === "focusflow_session")!.value;
  expect(text).not.toContain(token);
  expect(text).not.toMatch(/sessionToken|userId/);
  const data = JSON.parse(text);
  expect(data.notes).toHaveLength(4);
  expect(data.settings.timezone).toBe("Europe/London");
  for (const key of ["subjects", "tasks", "classes", "studyBlocks", "focusSessions", "exams", "habits"]) {
    expect(data[key].length, key).toBeGreaterThan(0);
  }
  expect(data.habits[0].checks.length).toBeGreaterThan(0);
});

test("clears everything and brings the sample term back", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/settings", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Clear everything" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("4 notes");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Clear everything" }).click();
  await dialog.getByRole("button", { name: "Clear everything" }).click();
  await expect(page.getByText("The workspace is empty")).toBeVisible();
  await page.goto("/notes");
  await expect(page.getByText("No notes yet")).toBeVisible();

  await page.goto("/settings", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Load the sample term" }).click();
  await expect(dialog).toContainText("nothing is lost");
  await dialog.getByRole("button", { name: "Load the sample term" }).click();
  await expect(page.getByText("The sample term is back")).toBeVisible();
  await page.goto("/notes");
  await expect(page.getByRole("link", { name: /Gene expression/ })).toBeVisible();
});

test("fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page);
  await page.goto("/settings", { waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: "Clear everything" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
