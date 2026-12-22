import { expect, test } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

test("add a subject, refuse a name twice, edit it", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page, "empty");
  await page.goto("/subjects");
  await expect(page.getByText("No subjects yet")).toBeVisible();

  const dialog = page.getByRole("dialog");
  const add = async (name: string) => {
    await page.getByRole("button", { name: "New subject" }).click();
    await dialog.getByLabel("Name").fill(name);
    await dialog.getByLabel("Teacher").fill("Dr. Sato");
    await dialog.getByRole("button", { name: "Add subject" }).click();
  };
  await add("Chemistry");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("link", { name: /Chemistry.*Dr\. Sato.*No open tasks.*No focus this week.*No exam planned/ })).toBeVisible();

  await add("chemistry");
  await expect(dialog.getByRole("alert")).toHaveText("You already have Chemistry. Pick another name.");
  await expect(dialog.getByLabel("Name")).toBeFocused();
  await expect(dialog.getByRole("radio", { name: "Green" })).toBeChecked(); // violet is taken
  await dialog.getByLabel("Name").fill("Physics");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Add subject" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("link", { name: /Physics/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Physics" })).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).click();
  await dialog.getByLabel("Name").fill("Astrophysics");
  await dialog.getByText("Rose").click();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Astrophysics" })).toBeVisible();
  noErrors();
});

test("a subject page shows its tasks, exams, classes and notes", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  await page.goto("/subjects");
  await page.getByRole("link", { name: /Biology.*2 open tasks.*Cell biology midterm in 6 days/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Biology" })).toBeVisible();
  await expect(page).toHaveTitle(/Biology/);
  await expect(page.locator("[data-task]:visible")).toHaveCount(2);
  const main = page.getByRole("main");
  await expect(main.getByText(/at 10:00, Hall 1/)).toBeVisible();
  await expect(main.getByText("11:00 to 12:30")).toBeVisible();
  await expect(main.getByRole("link", { name: /Gene expression/ })).toHaveAttribute("href", /\/notes\?note=[0-9a-f-]{36}$/);

  await page.getByRole("button", { name: "New task" }).click();
  await expect(page.getByRole("dialog").getByLabel("Subject")).toHaveText("Biology");
  await page.getByRole("dialog").getByLabel("Title").fill("Sketch a neuron");
  await page.getByRole("dialog").getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("region", { name: "No date" }).getByText("Sketch a neuron")).toBeVisible();
  await page.getByRole("checkbox", { name: "Sketch a neuron" }).click();
  await expect(page.getByRole("checkbox", { name: "Sketch a neuron" })).toHaveCount(0);
  noErrors();
});

test("deleting a subject asks first and keeps its tasks", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  await page.goto("/subjects");
  await page.getByRole("link", { name: /Biology/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  const question = page.getByRole("alertdialog");
  await expect(question).toContainText("without a subject");
  await question.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/subjects$/);
  await expect(page.getByRole("link", { name: /Calculus/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Biology/ })).toHaveCount(0);
  await page.goto("/tasks?subject=none");
  await expect(page.getByText("Write up enzyme lab results")).toBeVisible();
  noErrors();
});

test("another workspace's subject is not found", async ({ page, browser }) => {
  await openWorkspace(page);
  await page.goto("/subjects");
  await page.getByRole("link", { name: /Biology/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Biology" })).toBeVisible();
  const stranger = await browser.newPage();
  await openWorkspace(stranger);
  await stranger.goto(page.url());
  await expect(stranger.getByText("This subject is not here")).toBeVisible();
  await stranger.close();
});

test("both subject pages fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page);
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.goto("/subjects");
  await expect(page.getByRole("link", { name: /Biology/ })).toBeVisible();
  expect(await sideways()).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: /Biology/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Biology" })).toBeVisible();
  expect(await sideways()).toBeLessThanOrEqual(0);
});
