import { expect, test, type Locator, type Page } from "@playwright/test";
import { addDays, nowIn, startOfWeek, toTimeInput } from "../../src/lib/days";
import { openWorkspace, watchErrors } from "./helpers";

// The browser runs in this time zone, so this is the workspace's today.
const today = nowIn("Europe/London").day;
// Next week is empty of sample blocks, whatever day the tests run.
const monday = addDays(startOfWeek(today), 7);
const tuesday = addDays(monday, 1);
const thursday = addDays(monday, 3);
// The hours an empty week draws.
const DAY_START = 480;
const DAY_LENGTH = 840;

const column = (page: Page, day: string) => page.getByTestId(`day-${day}`);
const block = (page: Page, title: string) => page.getByRole("button", { name: new RegExp(`^Study block, ${title}`) });
const field = (page: Page, label: string) => page.getByRole("dialog").getByLabel(label, { exact: true });

async function openNextWeek(page: Page, kind: "sample" | "empty" = "empty") {
  await openWorkspace(page, kind);
  await page.goto(`/planner?week=${monday}`);
  await page.waitForLoadState("networkidle");
}

/** How many pixels these minutes take in the week. */
async function tall(page: Page, day: string, minutes: number) {
  return ((await column(page, day).boundingBox())!.height * minutes) / DAY_LENGTH;
}

/** The first click can come before the page is awake, so it tries again. */
async function openAt(page: Page, day: string, minute: number) {
  await expect(async () => {
    await column(page, day).click({ position: { x: 60, y: await tall(page, day, minute - DAY_START) } });
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1500 });
  }).toPass();
}

/** Clicks an empty spot in the week, which opens the dialog, and saves a block. */
async function addBlockAt(page: Page, day: string, minute: number, title: string) {
  await openAt(page, day, minute);
  await field(page, "Name").fill(title);
  await page.getByRole("button", { name: "Add study block" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(block(page, title)).toBeVisible();
}

async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  const box = (await from.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + Math.min(10, box.height / 2) };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + to.x, start.y + to.y, { steps: 8 });
  await page.mouse.up();
}

test("adds a study block where you click, snapped to 15 minutes", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openNextWeek(page);
  await openAt(page, tuesday, 622);
  await expect(field(page, "Start")).toHaveValue("10:15");
  await expect(field(page, "End")).toHaveValue("11:15");
  await expect(field(page, "Day")).toHaveValue(tuesday);
  await field(page, "Name").fill("Read chapter 3");
  await page.getByRole("button", { name: "Add study block" }).click();
  await expect(column(page, tuesday).getByRole("button", { name: "Study block, Read chapter 3, Tuesday, 10:15 to 11:15" })).toBeVisible();
  noErrors();
});

test("edits a block with the keyboard only", async ({ page }) => {
  await openNextWeek(page);
  await addBlockAt(page, tuesday, 600, "Essay");
  await block(page, "Essay").focus();
  await page.keyboard.press("Enter");
  await field(page, "Day").fill(thursday);
  await field(page, "Start").fill("14:00");
  await field(page, "End").fill("15:30");
  await field(page, "End").press("Enter");
  await expect(column(page, thursday).getByRole("button", { name: "Study block, Essay, Thursday, 14:00 to 15:30" })).toBeVisible();
});

test("drags a block to another day and time, and it stays there", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openNextWeek(page);
  await addBlockAt(page, tuesday, 600, "Essay");
  const width = (await column(page, tuesday).boundingBox())!.width;
  await drag(page, block(page, "Essay"), { x: width * 2, y: await tall(page, tuesday, 122) });
  const moved = column(page, thursday).getByRole("button", { name: "Study block, Essay, Thursday, 12:00 to 13:00" });
  await expect(moved).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(moved).toBeVisible();
  noErrors();
});

test("Escape cancels a drag", async ({ page }) => {
  await openNextWeek(page);
  await addBlockAt(page, tuesday, 600, "Essay");
  const box = (await block(page, "Essay").boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 20, box.y + 90, { steps: 5 });
  await expect(page.getByTestId("lifted")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("lifted")).toHaveCount(0);
  await page.mouse.up();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(block(page, "Essay")).toHaveAccessibleName(/10:00 to 11:00/);
});

test("changes the length by dragging the lower edge", async ({ page }) => {
  await openNextWeek(page);
  await addBlockAt(page, tuesday, 600, "Essay");
  await drag(page, column(page, tuesday).locator("[data-resize]"), { x: 0, y: await tall(page, tuesday, 45) });
  await expect(block(page, "Essay")).toHaveAccessibleName(/10:00 to 11:45/);
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(block(page, "Essay")).toHaveAccessibleName(/10:00 to 11:45/);
});

test("deletes a block and can bring it back", async ({ page }) => {
  await openNextWeek(page);
  await addBlockAt(page, tuesday, 600, "Essay");
  await block(page, "Essay").click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(block(page, "Essay")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(block(page, "Essay")).toBeVisible();
});

test("says what is wrong with the times", async ({ page }) => {
  await openNextWeek(page);
  await openAt(page, tuesday, 600);
  await field(page, "Name").fill("Essay");
  await field(page, "End").fill("09:00");
  await page.getByRole("button", { name: "Add study block" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText("The end must be after the start");
  await field(page, "End").fill("");
  await page.getByRole("button", { name: "Add study block" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText("Pick an end time");
});

test("a task fills in the name and the subject", async ({ page }) => {
  await openNextWeek(page, "sample");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("menuitem", { name: "Study block" }).click();
  await field(page, "Task (optional)").click();
  await page.getByRole("option", { name: "Outline essay on the Suez Crisis" }).click();
  await expect(field(page, "Name")).toHaveValue("Outline essay on the Suez Crisis");
  await expect(field(page, "Subject")).toContainText("History");
});

test("adds a class and shows it in the week and the timetable", async ({ page }) => {
  const noErrors = watchErrors(page);
  await openNextWeek(page, "sample");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("menuitem", { name: "Class" }).click();
  await field(page, "Subject").click();
  await page.getByRole("option", { name: "English" }).click();
  await field(page, "Every").click();
  await page.getByRole("option", { name: "Thursday" }).click();
  await field(page, "Start").fill("15:00");
  await field(page, "End").fill("16:15");
  await field(page, "Room (optional)").fill("Library");
  await page.getByRole("button", { name: "Add class" }).click();
  await expect(column(page, thursday).getByRole("button", { name: "Class, English, 15:00 to 16:15, Library" })).toBeVisible();

  await page.getByRole("link", { name: "Timetable" }).click();
  const thursdays = page.getByRole("region", { name: "Thursday" });
  await expect(thursdays.getByRole("button", { name: /^15:00/ })).toContainText("English");
  await expect(thursdays.getByRole("button", { name: /^15:00/ })).toContainText("Library, until 16:15");
  noErrors();
});

test("printing keeps only the timetable", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/planner?view=timetable");
  await page.evaluate(() => {
    window.print = () => document.body.setAttribute("data-printed", "yes");
  });
  await page.getByRole("button", { name: "Print" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-printed", "yes");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("region", { name: "Monday" })).toBeVisible();
  for (const nav of await page.getByRole("navigation", { includeHidden: true }).all()) await expect(nav).toBeHidden();
  await expect(page.getByTestId("window")).toBeHidden();
  await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
  const ink = await page.getByRole("heading", { name: "Timetable" }).evaluate((title) => [getComputedStyle(title).color, getComputedStyle(document.body).backgroundColor]);
  expect(ink).toEqual(["rgb(0, 0, 0)", "rgb(255, 255, 255)"]);
});

test("a class needs a subject first", async ({ page }) => {
  await openNextWeek(page);
  await page.getByRole("button", { name: "Add a class" }).click();
  await expect(page.getByRole("dialog")).toContainText("Every class belongs to a subject");
  await page.getByRole("link", { name: "Go to subjects" }).click();
  await page.waitForURL("**/subjects");
});

test("adds an exam and counts down to it", async ({ page }) => {
  await openNextWeek(page);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("menuitem", { name: "Exam" }).click();
  await field(page, "Name").fill("Physics final");
  await field(page, "Day").fill(addDays(today, 20));
  await field(page, "Start (optional)").fill(toTimeInput(570));
  await page.getByRole("button", { name: "Add exam" }).click();
  await page.getByRole("button", { name: "Physics final in 20 days" }).click();
  const countdown = page.getByRole("list", { name: "Upcoming exams" }).getByRole("link", { name: /Physics final/ });
  await expect(countdown).toContainText("in 20 days");
  await countdown.click();
  await page.waitForURL(`**/planner?week=${startOfWeek(addDays(today, 20))}`);
  await expect(page.getByRole("button", { name: /^Exam, Physics final/ })).toBeVisible();
});

test("a block shows its end and its subject when you reach it with the keyboard", async ({ page }) => {
  await openNextWeek(page, "sample");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("menuitem", { name: "Study block" }).click();
  await field(page, "Name").fill("Essay");
  await field(page, "Day").fill(thursday);
  await field(page, "Subject").click();
  await page.getByRole("option", { name: "History" }).click();
  await page.getByRole("button", { name: "Add study block" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(block(page, "Essay").getByText("History")).toBeHidden();
  await expect(async () => {
    await page.keyboard.press("Tab");
    await expect(block(page, "Essay")).toBeFocused({ timeout: 100 });
  }).toPass();
  await expect(block(page, "Essay").getByText("History")).toBeVisible();
  await expect(block(page, "Essay").getByText("to 17:00")).toBeVisible();
});

test("walks through the weeks and shows now on today", async ({ page }) => {
  await openWorkspace(page);
  await page.goto("/planner");
  await expect(column(page, today)).toBeVisible();
  await expect(page.getByRole("link", { name: "This week" })).toHaveCount(0);
  await page.getByRole("link", { name: "Next week" }).click();
  await page.waitForURL(`**/planner?week=${monday}`);
  await expect(column(page, monday)).toBeVisible();
  await expect(page.getByTestId("now")).toHaveCount(0);
  await page.getByRole("link", { name: "Previous week" }).click();
  await expect(column(page, today)).toBeVisible();
  await page.getByRole("link", { name: "Previous week" }).click();
  await expect(column(page, addDays(monday, -14))).toBeVisible();
  await page.getByRole("link", { name: "This week" }).click();
  await expect(column(page, today)).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("shows one day at a time without sideways scrolling", async ({ page }) => {
    const noErrors = watchErrors(page);
    await openNextWeek(page, "sample");
    await expect(column(page, monday)).toBeVisible();
    await expect(column(page, tuesday)).toBeHidden();
    await page.locator(`button[data-day="${tuesday}"]`).tap();
    await expect(column(page, tuesday)).toBeVisible();
    await expect(column(page, monday)).toBeHidden();
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await overflow()).toBe(0);
    await page.goto("/planner?view=timetable");
    await expect(page.getByRole("heading", { name: "Monday" })).toBeVisible();
    expect(await overflow()).toBe(0);
    noErrors();
  });

  test("holding a block moves it, swiping over it scrolls the page", async ({ page }) => {
    await openNextWeek(page);
    await page.locator(`button[data-day="${tuesday}"]`).tap();
    await column(page, tuesday).tap({ position: { x: 60, y: await tall(page, tuesday, 125) } });
    await field(page, "Name").fill("Essay");
    await page.getByRole("button", { name: "Add study block" }).tap();
    await expect(block(page, "Essay")).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();

    const touch = await page.context().newCDPSession(page);
    const swipe = async (dy: number, holdMs: number) => {
      const box = (await block(page, "Essay").boundingBox())!;
      const x = box.x + 80;
      const y = box.y + 25;
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await page.waitForTimeout(holdMs);
      for (let i = 1; i <= 10; i++) {
        await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + (dy * i) / 10 }] });
        await page.waitForTimeout(16);
      }
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };

    const scrolled = await page.evaluate(() => window.scrollY);
    await swipe(await tall(page, tuesday, 60), 450);
    await expect(block(page, "Essay")).toHaveAccessibleName(/11:00 to 12:00/);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);

    await swipe(-150, 0);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrolled + 50);
    await expect(block(page, "Essay")).toHaveAccessibleName(/11:00 to 12:00/);
  });
});
