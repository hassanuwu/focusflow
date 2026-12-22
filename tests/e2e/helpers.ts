import { expect, type Page } from "@playwright/test";

/** Each test gets its own new workspace, so tests never touch each other's data. */
export async function openWorkspace(page: Page, kind: "sample" | "empty" = "sample") {
  await page.goto("/");
  const name = kind === "sample" ? "Try it with a sample term" : "Start empty";
  await page.getByRole("button", { name }).first().click();
  await page.waitForURL("**/dashboard");
}

/** Fails the test when the page logs an error. Call it before opening pages. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  return () => expect(errors).toEqual([]);
}
