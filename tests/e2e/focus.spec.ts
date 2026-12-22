import { expect, test, type Page } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const MIN = 60_000;

/** The browser clock starts in the past. Jumping ahead then ends at the real now, so the server's time check runs for real. */
const startMinutesAgo = (page: Page, minutes: number) => page.clock.install({ time: Date.now() - minutes * MIN });

const clock = (page: Page) => page.getByRole("timer");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const sessions = (page: Page) => page.getByRole("region", { name: "Today" }).getByRole("listitem");
const sidebarTimer = (page: Page) => page.getByRole("complementary").getByRole("link", { name: /^(Focus|Break|Long break).*\d+:\d\d/ });

async function openFocus(page: Page, kind: "sample" | "empty" = "empty") {
  await openWorkspace(page, kind);
  await page.goto("/focus");
  await expect(button(page, "Start focus")).toBeEnabled();
}

async function chooseWork(page: Page, name: string) {
  await page.getByRole("combobox", { name: "What to work on" }).click();
  await page.getByRole("option", { name }).click();
}

test("start, pause, reload and resume keep the right time", async ({ page }) => {
  const noErrors = watchErrors(page);
  await startMinutesAgo(page, 60);
  await openFocus(page);
  await expect(clock(page)).toHaveText("25:00");
  await expect(sidebarTimer(page)).toHaveCount(0);

  await page.keyboard.press("Space");
  await expect(button(page, "Pause")).toBeVisible();
  await page.clock.fastForward(5 * MIN);
  await expect(clock(page)).toHaveText(/^19:\d\d$/);
  await expect(page).toHaveTitle(/^19:\d\d · Focus · FocusFlow$/);

  await page.reload();
  await expect(clock(page)).toHaveText(/^19:\d\d$/);
  await button(page, "Pause").click();
  const paused = await clock(page).innerText();
  await page.clock.fastForward(10 * MIN);
  await expect(clock(page)).toHaveText(paused);
  await expect(page).toHaveTitle("Focus · FocusFlow");
  await page.reload();
  await expect(clock(page)).toHaveText(paused);

  await button(page, "Resume").click();
  await page.clock.fastForward(2 * MIN);
  await expect(clock(page)).toHaveText(/^17:\d\d$/);
  noErrors();
});

test("a finished session is saved once, then its task can be marked done", async ({ page }) => {
  const noErrors = watchErrors(page);
  await startMinutesAgo(page, 26);
  await openFocus(page, "sample");
  const before = await sessions(page).count();
  await chooseWork(page, "Outline essay on the Suez Crisis");
  await button(page, "Start focus").click();
  await page.clock.fastForward(25 * MIN);

  await expect(page.getByRole("heading", { level: 1, name: "Break" })).toBeVisible();
  await expect(page.getByText("25 minutes done on Outline essay on the Suez Crisis")).toBeVisible();
  await expect(sessions(page)).toHaveCount(before + 1);
  await expect(page.getByText("1 of 4 sessions done")).toBeVisible();
  await page.reload();
  await expect(sessions(page)).toHaveCount(before + 1);

  await button(page, "Mark task done").click();
  await expect(button(page, "Mark task done")).toHaveCount(0);
  await button(page, "Start 5 minute break").click();
  await expect(clock(page)).toHaveText(/^4:5\d$/);
  await button(page, "Skip break").click();
  await expect(page.getByText("Session 2 of 4")).toBeVisible();
  await page.getByRole("combobox", { name: "What to work on" }).click();
  await expect(page.getByRole("option", { name: "Outline essay" })).toHaveCount(0);
  noErrors();
});

test("the sidebar counts on another page and saves the session from there", async ({ page }) => {
  await startMinutesAgo(page, 26);
  await openFocus(page);
  await button(page, "Start focus").click();
  await page.getByRole("complementary").getByRole("link", { name: "Habits" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Habits" })).toBeVisible();
  await expect(sidebarTimer(page)).toContainText(/24:\d\d/);
  await expect(page).toHaveTitle(/^24:\d\d · Habits/);

  await page.clock.fastForward(25 * MIN);
  await expect(page.getByText("Focus session finished")).toBeVisible();
  await expect(sidebarTimer(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("focusflow:timer")!).unsaved.length)).toBe(0);
  await page.goto("/focus");
  await expect(sessions(page)).toHaveCount(1);
  await expect(sessions(page)).toContainText("25m");
});

test("two tabs that see the same session end save it once", async ({ page, context }) => {
  await openFocus(page);
  const second = await context.newPage();
  await second.goto("/dashboard");
  await expect(second.getByRole("complementary")).toBeVisible();
  // A session that began 25 minutes ago and ends in two seconds, seen by both tabs.
  await page.evaluate((MIN) => {
    const endsAt = Date.now() + 2000;
    localStorage.setItem("focusflow:timer", JSON.stringify({
      phase: "focus", round: 3, taskId: null, subjectId: null, startedAt: endsAt - 25 * MIN, minutes: 25, longBreakEvery: 4,
      endsAt, pausedLeft: null, last: null, unsaved: [],
    }));
  }, MIN);
  await expect(page.getByRole("heading", { level: 1, name: "Long break" })).toBeVisible();
  await expect(sessions(page)).toHaveCount(1);
  await expect(second.getByRole("complementary").getByRole("link", { name: /\d:\d\d/ })).toHaveCount(0);
  await page.reload();
  await expect(sessions(page)).toHaveCount(1);
});

test("a session sent twice stays one, and an impossible one is refused", async ({ page }) => {
  await openFocus(page);
  const queue = (unsaved: object[]) =>
    page.evaluate((sessions) => {
      const base = { phase: "focus", round: 0, taskId: null, subjectId: null, startedAt: null, minutes: 0, longBreakEvery: 0, endsAt: null, pausedLeft: null, last: null };
      localStorage.setItem("focusflow:timer", JSON.stringify({ ...base, unsaved: sessions }));
    }, unsaved);
  const session = { startedAt: Date.now() - 30 * MIN, minutes: 25, completed: true, taskId: null, subjectId: null };
  for (let i = 0; i < 2; i++) {
    await queue([session]);
    await page.reload();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("focusflow:timer")!).unsaved.length)).toBe(0);
  }
  await expect(sessions(page)).toHaveCount(1);

  await queue([{ ...session, startedAt: Date.now() - 3 * MIN }]);
  await page.reload();
  await expect(page.getByText("That session has not finished yet")).toBeVisible();
  await expect(sessions(page)).toHaveCount(1);
});

test("ending early saves the minutes, under a minute nothing is saved", async ({ page }) => {
  await startMinutesAgo(page, 20);
  await openFocus(page);
  await button(page, "Start focus").click();
  await button(page, "Cancel").click();
  await expect(clock(page)).toHaveText("25:00");
  await expect(page.getByText("No sessions yet")).toBeVisible();

  await button(page, "Start focus").click();
  await page.clock.fastForward(7 * MIN);
  await button(page, "End early").click();
  await expect(page.getByText("7 minutes done")).toBeVisible();
  await expect(sessions(page)).toHaveCount(1);
  await expect(sessions(page)).toContainText("Ended early");
  await expect(page.getByText("0 of 4 sessions done")).toBeVisible();
});

test("lengths apply to this timer and are remembered", async ({ page }) => {
  await openFocus(page);
  await button(page, "Start focus").click();
  await button(page, "Change lengths").click();
  await page.getByLabel("Focus", { exact: true }).fill("500");
  await button(page, "Save lengths").click();
  await expect(page.getByText("Focus must be a whole number from 1 to 180")).toBeVisible();
  await page.getByLabel("Focus", { exact: true }).fill("40");
  await page.getByLabel("Long break after").fill("3");
  await button(page, "Save lengths").click();
  await expect(clock(page)).toHaveText(/^39:\d\d$/);
  await expect(page.getByText("Session 1 of 3")).toBeVisible();
  await button(page, "Cancel").click();
  await page.reload();
  await expect(clock(page)).toHaveText("40:00");
});

test("a link can choose the task", async ({ page }) => {
  await openFocus(page, "sample");
  await page.getByRole("combobox", { name: "What to work on" }).click();
  await page.getByRole("option", { name: "Write up enzyme lab results" }).click();
  const id = await page.evaluate(() => JSON.parse(localStorage.getItem("focusflow:timer")!).taskId as string);
  await chooseWork(page, "No task or subject");
  await page.goto(`/focus?task=${id}`);
  await expect(page.getByRole("combobox", { name: "What to work on" })).toContainText("Write up enzyme lab results");
  await expect(page).toHaveURL(/\/focus$/);
});

test("fits a phone without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openFocus(page, "sample");
  await chooseWork(page, "Sketch database design for final project");
  await button(page, "Start focus").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
