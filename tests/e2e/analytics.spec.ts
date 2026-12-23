import { expect, test, type Page } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const lead = (page: Page) => page.getByRole("heading", { level: 2 }).first();
const tubes = (page: Page) => page.getByRole("group", { name: /^Focus time per (day|week)/ }).getByRole("button");
const wall = (page: Page) => page.getByRole("group", { name: /by weekday and hour/ });
const bar = (page: Page) => page.getByRole("group", { name: /^Focus time by subject/ });
/** The numbers of the mark you point at. They stand where the sentence was. */
const reading = (page: Page, scene: string) => page.locator(`#${scene} [data-reading]`);
const inView = (page: Page, scene: string) => expect.poll(() => page.locator(`#${scene}`).evaluate((node) => Math.abs(node.getBoundingClientRect().top))).toBeLessThan(2);

test("the sample term shows every graph with its answer", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openWorkspace(page);
  await page.goto("/analytics");
  await expect(lead(page)).toHaveText(/^You focused \d+h( \d+m)?, .+ than the 30 days before$/);
  await expect(page.getByRole("heading", { name: /leads? your subjects/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /due tasks were finished on time/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /You focus most between \d+:00 and \d+:00/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /You reached your 2h goal on \d+ of 30 days/ })).toBeVisible();
  await expect(tubes(page)).toHaveCount(30);
  await expect(wall(page).getByRole("button").first()).toBeVisible();
  await expect(bar(page).getByRole("button")).toHaveCount(5);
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
  await expect(tubes(page)).toHaveCount(7);
  await ranges.getByRole("link", { name: "90 days" }).click();
  await expect(page).toHaveURL(/range=90$/);
  await expect(lead(page)).toContainText("in the last 90 days");
  await expect(tubes(page).first()).toHaveAccessibleName(/a day$/);
  await page.goBack();
  await expect(lead(page)).toContainText("than the 7 days before");
  await page.goto("/analytics?range=banana");
  await expect(ranges.getByRole("link", { name: "30 days" })).toHaveAttribute("aria-current", "true");
  noErrors();
});

test("the tubes stand as high as their minutes, also after the range changes", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/analytics");
  /** Per tube on screen: its minutes from the label, and how high the light stands. */
  const read = () =>
    tubes(page).evaluateAll((all) =>
      all.map((tube) => {
        const [, hours, minutes] = /: (?:(\d+)h ?)?(?:(\d+)m)?,/.exec(tube.getAttribute("aria-label")!)!;
        return { minutes: Number(hours ?? 0) * 60 + Number(minutes ?? 0), level: Number(getComputedStyle(tube.querySelector("[data-light]")!).getPropertyValue("--level")) };
      }),
    );
  const fits = async () => {
    const all = (await read()).filter((tube) => tube.minutes > 0);
    const best = all.reduce((a, b) => (a.minutes > b.minutes ? a : b));
    return best.level > 0.5 && all.every((tube) => Math.abs(tube.level / best.level - tube.minutes / best.minutes) < 0.01);
  };
  await expect.poll(fits, { timeout: 20_000 }).toBe(true);
  await page.getByRole("link", { name: "7 days" }).click();
  await expect(tubes(page)).toHaveCount(7);
  await expect.poll(fits, { timeout: 20_000 }).toBe(true);
});

test("every graph can be read as a table", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/analytics");
  await page.getByRole("switch", { name: "Show as table" }).click();
  await expect(page.getByRole("table")).toHaveCount(5);
  await expect(page.getByRole("table", { name: "Focus time per day", exact: true }).getByRole("row")).toHaveCount(31);
  await expect(tubes(page)).toHaveCount(0);
  await page.getByRole("link", { name: "7 days" }).click();
  await expect(page.getByRole("table", { name: "Focus time per day", exact: true }).getByRole("row")).toHaveCount(8);
});

test("the graphs can be read with the keyboard", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/analytics");
  // One stop for each graph. It starts at today.
  await tubes(page).last().focus();
  await page.keyboard.press("ArrowLeft");
  await expect(tubes(page).nth(28)).toBeFocused();
  await expect(tubes(page).nth(28)).toHaveAccessibleName(/^\w+day, \w+ \d+: .+ goal$/i);
  await expect(reading(page, "time")).toHaveText(/^(\d+h ?)?(\d+m)?\w+day, \w+ \d+, .+goal/i);
  await expect(tubes(page).and(page.locator("[tabindex='0']"))).toHaveCount(1);

  // Down leads to the next graph, and into its rows once you are in it.
  await page.keyboard.press("ArrowDown");
  await inView(page, "hours");
  await wall(page).getByRole("button", { name: /^Monday/ }).first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(reading(page, "hours")).toHaveText(/Tuesday, \d+:00 to \d+:00/);
  await inView(page, "hours");

  await bar(page).getByRole("button").first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(bar(page).getByRole("button").nth(1)).toBeFocused();
  await page.keyboard.press("PageDown");
  await inView(page, "goals");
});

test("pointing at a mark shows its numbers, and leaving brings the sentence back", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/analytics");
  const tube = tubes(page).nth(10);
  const label = await tube.getAttribute("aria-label");
  await expect(reading(page, "time")).toHaveCSS("opacity", "0");
  // The page may still be waking up at the first try, and a pointer that lies still says nothing.
  await expect(async () => {
    await lead(page).hover();
    await tube.hover();
    await expect(reading(page, "time")).toHaveCSS("opacity", "1", { timeout: 1000 });
  }).toPass();
  await expect(reading(page, "time")).toContainText(label!.split(":")[0]);
  await lead(page).hover();
  await expect(reading(page, "time")).toHaveCSS("opacity", "0");

  const subject = bar(page).getByRole("button").nth(2);
  await subject.scrollIntoViewIfNeeded();
  const before = (await subject.boundingBox())!.width;
  await subject.hover();
  await expect.poll(async () => (await subject.boundingBox())!.width).toBeGreaterThan(before * 1.2);
});

test("without motion everything is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openWorkspace(page);
  await page.goto("/analytics");
  const levels = () => tubes(page).evaluateAll((all) => all.map((tube) => Number(getComputedStyle(tube.querySelector("[data-light]")!).getPropertyValue("--level")).toFixed(3)));
  const first = await levels();
  await page.waitForTimeout(500);
  expect(await levels()).toEqual(first);
  expect(Math.max(...first.map(Number))).toBeGreaterThan(0.5);
  const dark = await page.locator("[data-lamp], [data-word], [data-words]").evaluateAll((all) => all.filter((node) => getComputedStyle(node).opacity !== "1").length);
  expect(dark).toBe(0);
  await page.getByRole("link", { name: "7 days" }).click();
  await expect(tubes(page)).toHaveCount(7);
  expect(Math.max(...(await levels()).map(Number))).toBeGreaterThan(0.5);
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

test("fits a phone without sideways scrolling, as graphs and as tables", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page);
  for (const range of [7, 30, 90]) {
    await page.goto(`/analytics?range=${range}`);
    await expect(tubes(page).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    await page.getByRole("switch", { name: "Show as table" }).click();
    await expect(page.getByRole("table").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  }
});
