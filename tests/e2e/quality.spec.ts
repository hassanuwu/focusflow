import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openWorkspace, watchErrors } from "./helpers";

const PAGES = ["/dashboard", "/tasks", "/focus", "/planner", "/planner?view=timetable", "/subjects", "/habits", "/notes", "/analytics", "/settings"];

for (const colorScheme of ["light", "dark"] as const) {
  test(`every page passes the accessibility check in ${colorScheme} mode`, async ({ page }) => {
    test.setTimeout(120_000);
    // Without motion the check never catches text halfway through a fade.
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    const problems: string[] = [];
    const check = async (name: string) => {
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      for (const { id, nodes } of violations) problems.push(`${name} ${id}: ${nodes.map((node) => node.target.join(" ")).slice(0, 4).join(" | ")}`);
    };
    await check("/");
    await openWorkspace(page);
    for (const path of PAGES) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await check(path);
    }
    expect(problems).toEqual([]);
  });
}

test("every page works with reduced motion on a phone, without errors or sideways scroll", async ({ page }) => {
  test.setTimeout(90_000);
  const noErrors = watchErrors(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openWorkspace(page);
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
  noErrors();
});
