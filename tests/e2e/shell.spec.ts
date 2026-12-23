import { expect, test } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

test("a new workspace opens and every page can be reached", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  const pages = { Main: ["Tasks", "Focus", "Planner", "Habits", "Notes", "Analytics"], "More pages": ["Subjects", "Settings"] };
  for (const [nav, names] of Object.entries(pages)) {
    for (const name of names) {
      await page.getByRole("navigation", { name: nav }).getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/${name.toLowerCase()}`));
      await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
    }
  }
  noErrors();
});

test("app pages send a browser without a workspace to the welcome page", async ({ page }) => {
  await page.goto("/tasks");
  await expect(page).toHaveURL(/localhost:\d+\/$/);
});

test("quick capture reads the line and adds the task from any page", async ({ page }) => {
  await openWorkspace(page);
  await page.keyboard.press("c");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Task").fill("Osmosis poster tomorrow #biology !high 45m");
  await expect(dialog.getByText("Tomorrow", { exact: true })).toBeVisible();
  await expect(dialog.getByText("High priority")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Added “Osmosis poster”")).toBeVisible();
  await page.goto("/tasks");
  await expect(page.getByText("Osmosis poster").first()).toBeVisible();
});
