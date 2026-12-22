import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const section = (page: Page, name: string) => page.getByRole("region", { name });

test("saves the profile, the study day and the timer", async ({ page }) => {
  const check = watchErrors(page);
  await openWorkspace(page, "empty");
  await page.goto("/settings", { waitUntil: "networkidle" });

  const profile = section(page, "Profile");
  await profile.getByLabel("Name").fill("  Ana  ");
  await profile.getByLabel("Time zone").selectOption("Asia/Tokyo");
  await expect(profile.getByText("Not saved yet")).toBeVisible();
  await profile.getByRole("button", { name: "Save" }).click();
  await expect(profile.getByText("Saved", { exact: true })).toBeVisible();
  await expect(profile.getByLabel("Name")).toHaveValue("Ana");

  const day = section(page, "Study day");
  await day.getByLabel("Day starts").fill("09:30");
  await day.getByLabel("Day ends").fill("00:00");
  await day.getByLabel("Daily focus goal").fill("90");
  await day.getByRole("button", { name: "Save" }).click();
  await expect(day.getByText("Saved", { exact: true })).toBeVisible();

  const timer = section(page, "Focus timer");
  await timer.getByLabel("Focus", { exact: true }).fill("50");
  await timer.getByLabel("Long break after").fill("3");
  await timer.getByRole("button", { name: "Save" }).click();
  await expect(timer.getByText("Saved", { exact: true })).toBeVisible();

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

test("says what is wrong next to the field", async ({ page }) => {
  await openWorkspace(page, "empty");
  await page.goto("/settings", { waitUntil: "networkidle" });
  const day = section(page, "Study day");
  await day.getByLabel("Day starts").fill("10:00");
  await day.getByLabel("Day ends").fill("13:59");
  await day.getByRole("button", { name: "Save" }).click();
  await expect(day.getByRole("alert")).toHaveText("End at least 4 hours after the start");
  await expect(day.getByLabel("Day ends")).toBeFocused();
  await expect(day.getByLabel("Day ends")).toHaveAttribute("aria-invalid", "true");
  await day.getByLabel("Day ends").fill("14:00");
  await expect(day.getByRole("alert")).toHaveCount(0);
  await day.getByRole("button", { name: "Save" }).click();
  await expect(day.getByText("Saved", { exact: true })).toBeVisible();

  const timer = section(page, "Focus timer");
  await timer.getByLabel("Focus", { exact: true }).fill("0");
  await timer.getByLabel("Break", { exact: true }).fill("ten");
  await timer.getByRole("button", { name: "Save" }).click();
  await expect(timer.getByRole("alert")).toHaveText(["Enter 1 to 180 minutes", "Enter 1 to 60 minutes"]);
  await page.reload();
  await expect(timer.getByLabel("Focus", { exact: true })).toHaveValue("25");
});

test("the theme changes at once and stays", async ({ page }) => {
  const check = watchErrors(page);
  await openWorkspace(page, "empty");
  await page.goto("/settings", { waitUntil: "networkidle" });
  const html = page.locator("html");
  await page.getByText("Dark", { exact: true }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(12, 18, 38)");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await page.getByText("System", { exact: true }).click();
  await expect(html).not.toHaveAttribute("data-theme");
  await page.reload();
  await expect(page.getByRole("radio", { name: "System" })).toBeChecked();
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
  await expect(page.getByRole("heading", { name: "Your data" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
