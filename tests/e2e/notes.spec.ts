import { expect, test, type Page } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const body = (page: Page) => page.getByRole("textbox", { name: "Note", exact: true });
const title = (page: Page) => page.getByRole("textbox", { name: "Title" });
const note = (page: Page) => page.getByRole("region", { name: "Open note" });
/** Every note: the page itself, or the sheet that slides over an open note. */
const list = (page: Page) => page.getByRole("region", { name: "All notes" }).or(page.getByRole("dialog", { name: "All notes" }));
const openList = (page: Page) => page.getByRole("button", { name: "All notes" }).click();
const saved = (page: Page) => expect(note(page).getByText("Saved", { exact: true })).toBeVisible();

/** Waits until the page listens, so nothing typed is lost to a slow start. */
async function open(page: Page, address = "/notes") {
  await page.goto(address, { waitUntil: "networkidle" });
}

async function newNote(page: Page, name: string, text: string) {
  const before = page.url();
  await page.getByRole("button", { name: "New note" }).first().click();
  await page.waitForURL((url) => url.href !== before && url.searchParams.has("note"));
  await expect(title(page)).toHaveValue("");
  await title(page).fill(name);
  await body(page).fill(text);
}

async function pickNote(page: Page, name: string) {
  if (await note(page).isVisible()) await openList(page);
  await list(page).getByRole("link", { name: new RegExp(name) }).click();
  await expect(note(page).getByRole("heading", { level: 2, name })).toBeVisible();
  await expect(list(page)).toBeHidden();
}

test("writes a note, saves it by itself and keeps it after a reload", async ({ page }) => {
  const check = watchErrors(page);
  await openWorkspace(page, "empty");
  await open(page);
  await expect(page.getByText("No notes yet")).toBeVisible();
  await newNote(page, "Lab safety", "Goggles **first**");
  await saved(page);
  await openList(page);
  await expect(list(page).getByRole("link", { name: /Lab safety/ })).toContainText("Goggles first");
  await page.reload({ waitUntil: "networkidle" });
  await expect(note(page).getByRole("heading", { name: "Lab safety" })).toBeVisible();
  await expect(note(page).locator("strong")).toHaveText("first");
  check();
});

test("typing goes on without a break while earlier text is being saved", async ({ page }) => {
  await openWorkspace(page, "empty");
  await open(page);
  await newNote(page, "Speed", "");
  await body(page).click();
  const text = "The quick brown fox jumps over the lazy dog. ";
  await page.keyboard.type(text, { delay: 25 });
  await page.waitForTimeout(820); // the save has just started
  await page.keyboard.type(text, { delay: 40 });
  await expect(body(page)).toBeFocused();
  await expect(body(page)).toHaveValue(text + text);
  await saved(page);
  await page.reload({ waitUntil: "networkidle" });
  await expect(note(page)).toContainText((text + text).trim());
});

test("switching notes right after typing keeps both texts", async ({ page }) => {
  await openWorkspace(page);
  await open(page);
  await pickNote(page, "Hash maps in one page");
  await page.getByRole("button", { name: "Write" }).click();
  await body(page).press("Control+End");
  await page.keyboard.type(" LAST WORDS ONE");
  await pickNote(page, "Gene expression");
  await page.getByRole("button", { name: "Write" }).click();
  await body(page).press("Control+End");
  await page.keyboard.type(" LAST WORDS TWO");
  await pickNote(page, "Hash maps in one page");
  await expect(note(page)).toContainText("LAST WORDS ONE");
  await expect(note(page)).not.toContainText("LAST WORDS TWO");
  await pickNote(page, "Gene expression");
  await expect(note(page)).toContainText("LAST WORDS TWO");
  await saved(page);
  await page.reload({ waitUntil: "networkidle" });
  await expect(note(page)).toContainText("LAST WORDS TWO");
  await pickNote(page, "Hash maps in one page");
  await expect(note(page)).toContainText("LAST WORDS ONE");
});

test("reloading or leaving right after typing loses nothing", async ({ page }) => {
  await openWorkspace(page, "empty");
  await open(page);
  await newNote(page, "Reload", "typed and reloaded at once");
  await page.reload({ waitUntil: "networkidle" });
  await expect(note(page)).toContainText("typed and reloaded at once");
  await saved(page);

  // A note that was still empty on the server when the page loaded opens ready to write.
  if (!(await body(page).isVisible())) await page.getByRole("button", { name: "Write" }).click();
  await body(page).fill("typed and left at once");
  await page.getByRole("link", { name: "Tasks" }).click();
  await page.waitForURL("**/tasks");
  await open(page);
  await pickNote(page, "Reload");
  await expect(note(page)).toContainText("typed and left at once");
});

test("says when saving fails, and saves on the next try", async ({ page, context }) => {
  await openWorkspace(page, "empty");
  await open(page);
  await newNote(page, "Offline", "before");
  await saved(page);
  await page.route("**/notes?*", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await body(page).fill("written without a connection");
  await expect(note(page).getByText("Not saved.")).toBeVisible();
  await page.unroute("**/notes?*");
  await note(page).getByRole("button", { name: "Try again" }).click();
  await saved(page);
  const other = await context.newPage();
  await open(other, page.url());
  await expect(note(other)).toContainText("written without a connection");
});

test("two tabs never overwrite each other without asking", async ({ page, context }) => {
  await openWorkspace(page, "empty");
  await open(page);
  await newNote(page, "Shared", "start");
  await saved(page);
  const other = await context.newPage();
  await open(other, page.url());
  await other.getByRole("button", { name: "Write" }).click();
  await body(page).fill("from the first tab");
  await saved(page);
  await body(other).fill("from the second tab");
  await expect(note(other).getByRole("alert")).toContainText("also changed in another tab");
  await note(other).getByRole("button", { name: "Keep this text" }).click();
  await saved(other);
  await page.reload({ waitUntil: "networkidle" });
  await expect(note(page)).toContainText("from the second tab");
});

test("search finds words in titles and bodies and marks them", async ({ page }) => {
  await openWorkspace(page);
  await open(page);
  const search = page.getByRole("searchbox", { name: "Search notes" });
  await search.fill("RIBOSOMES");
  await expect(list(page).getByRole("link")).toHaveCount(1);
  await expect(page).toHaveURL(/q=RIBOSOMES/);
  await expect(list(page).locator("mark").first()).toHaveText("ribosomes");
  await search.fill("britain suez");
  await expect(list(page).getByRole("link", { name: /Suez Crisis/ })).toBeVisible();
  await expect(list(page).getByRole("link")).toHaveCount(1);
  await search.fill("50%");
  await expect(page.getByText("No note has “50%” in it.")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(list(page).getByRole("link")).toHaveCount(4);
});

test("the list slides over an open note, searches there and gives the focus back", async ({ page }) => {
  await openWorkspace(page);
  await open(page);
  await pickNote(page, "Gene expression");
  await page.keyboard.press("/");
  const search = list(page).getByRole("searchbox", { name: "Search notes" });
  await expect(search).toBeFocused();
  await search.fill("suez");
  await expect(list(page).getByRole("link")).toHaveCount(1);
  await expect(page).toHaveURL(/note=.*q=suez/);
  // Still there behind the sheet, where only the sheet can be reached.
  await expect(page.locator("section", { hasText: "Gene expression" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "All notes" })).toBeFocused();
  await page.keyboard.press("Enter");
  await list(page).getByRole("link", { name: /Suez/ }).press("Enter");
  await expect(note(page).getByRole("heading", { level: 2 })).toBeFocused();
  await expect(page).toHaveURL(/q=suez/);
});

test("what is around the text leaves while you write, and the keyboard brings it back", async ({ page }) => {
  await openWorkspace(page, "empty");
  await open(page);
  await newNote(page, "Quiet", "");
  await body(page).click();
  const shown = () => page.getByRole("button", { name: "Delete note" }).evaluate((button) => Number(getComputedStyle(button.parentElement!).opacity));
  await expect.poll(shown).toBe(1);
  await page.keyboard.type("a");
  await expect.poll(shown).toBe(0);
  await saved(page);
  await page.keyboard.press("Shift+Tab");
  await expect.poll(shown).toBe(1);
  await page.waitForTimeout(3200);
  expect(await shown()).toBe(0);
  await page.getByRole("button", { name: "Delete note" }).focus();
  await page.keyboard.press("Shift");
  await page.waitForTimeout(3200);
  expect(await shown()).toBe(1);
});

test("a new note is ready to type, from the list beside a note too", async ({ page }) => {
  await openWorkspace(page);
  await open(page);
  await pickNote(page, "Gene expression");
  await openList(page);
  const before = page.url();
  await list(page).getByRole("button", { name: "New note" }).click();
  await page.waitForURL((url) => url.href !== before);
  await expect(list(page)).toBeHidden();
  await expect(title(page)).toBeFocused();
  await page.keyboard.type("Typed at once");
  await page.keyboard.press("Enter");
  await expect(body(page)).toBeFocused();
  await expect(title(page)).toHaveValue("Typed at once");
});

test("pinned notes stay on top", async ({ page }) => {
  await openWorkspace(page);
  await open(page);
  const first = list(page).getByRole("link").first();
  await expect(first).toContainText("Integration by parts");
  await pickNote(page, "Integration by parts");
  await page.getByRole("button", { name: "Unpin note" }).click();
  await expect(page.getByRole("button", { name: "Pin note", exact: true })).toBeVisible();
  await openList(page);
  await expect(list(page).getByText("Pinned")).toHaveCount(0);
  await list(page).getByRole("link", { name: /Suez Crisis/ }).click();
  await expect(note(page).getByRole("heading", { level: 2, name: "Suez Crisis: argument notes" })).toBeVisible();
  await page.getByRole("button", { name: "Pin note", exact: true }).click();
  await openList(page);
  await expect(first).toContainText("Suez Crisis");
  await expect(first).toContainText("Pinned");
  await open(page);
  await expect(first).toContainText("Suez Crisis");
});

test("changes the subject", async ({ page }) => {
  await openWorkspace(page);
  await open(page);
  await pickNote(page, "Hash maps in one page");
  await page.getByRole("combobox", { name: "Subject" }).click();
  await page.getByRole("option", { name: "History" }).click();
  await openList(page);
  await expect(list(page).getByRole("link", { name: /Hash maps/ })).toContainText("History");
});

test("asks before deleting", async ({ page }) => {
  await openWorkspace(page);
  await open(page);
  await pickNote(page, "Gene expression");
  await page.getByRole("button", { name: "Delete note" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Gene expression");
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Delete note" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete note" }).click();
  await expect(page).toHaveURL(/\/notes$/);
  await expect(list(page).getByRole("link")).toHaveCount(3);
  await expect(list(page).getByText("Gene expression")).toHaveCount(0);
});

test("reads tables and tasks, and keeps HTML as text", async ({ page }) => {
  const check = watchErrors(page);
  await openWorkspace(page, "empty");
  await open(page);
  await newNote(
    page,
    "Mixed",
    '<script>window.hacked = true</script>\n\n<img src=x onerror="window.hacked = true">\n\n[bad](javascript:alert(1)) [good](https://example.com)\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n- [ ] open task\n- [x] done task',
  );
  await page.getByRole("button", { name: "Read" }).click();
  await expect(note(page).getByRole("cell", { name: "2" })).toBeVisible();
  await expect(note(page)).toContainText("<script>window.hacked = true</script>");
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  await expect(note(page).locator("script, img")).toHaveCount(0);
  await expect(note(page).getByRole("link", { name: "good" })).toHaveAttribute("rel", "noopener noreferrer");
  expect(await note(page).getByText("bad", { exact: true }).getAttribute("href")).not.toContain("javascript");

  const boxes = note(page).getByRole("checkbox");
  await expect(boxes.nth(0)).not.toBeChecked();
  await expect(boxes.nth(1)).toBeChecked();
  await boxes.nth(0).click();
  await expect(boxes.nth(0)).toBeChecked();
  await saved(page);
  await page.reload({ waitUntil: "networkidle" });
  await expect(boxes.nth(0)).toBeChecked();
  check();
});

test("helps with bold, italic and lists", async ({ page }) => {
  await openWorkspace(page, "empty");
  await open(page);
  await newNote(page, "Keys", "");
  await body(page).click();
  await page.keyboard.type("- milk");
  await page.keyboard.press("Enter");
  await page.keyboard.type("eggs");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("word");
  await page.keyboard.press("Shift+Home");
  await page.keyboard.press("Control+b");
  await expect(body(page)).toHaveValue("- milk\n- eggs\n**word**");
  await page.keyboard.press("Control+z");
  await expect(body(page)).toHaveValue("- milk\n- eggs\nword");
  await page.keyboard.press("End");
  await page.keyboard.type(" ");
  await page.keyboard.press("Control+i");
  await page.keyboard.type("soft");
  await expect(body(page)).toHaveValue("- milk\n- eggs\nword _soft_");
});

test("shows the list or one note on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openWorkspace(page);
  await open(page);
  const noSideways = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await expect(note(page)).toHaveCount(0);
  await noSideways();
  await pickNote(page, "Gene expression");
  await noSideways();
  await page.getByRole("button", { name: "Write" }).click();
  await noSideways();
  await openList(page);
  await expect(list(page)).toBeVisible();
  await noSideways();
  await list(page).getByRole("button", { name: "Close" }).click();
  await expect(list(page)).toBeHidden();
});

test("a deleted or foreign note says so", async ({ page }) => {
  await openWorkspace(page);
  await open(page, "/notes?note=00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("This note is gone")).toBeVisible();
  await page.getByRole("link", { name: "See all notes" }).click();
  await expect(list(page).getByRole("link")).toHaveCount(4);
});
