import { describe, expect, it } from "vitest";
import { parseCapture } from "@/lib/quick-capture";

const friday = "2026-12-25";
const subjects = [{ id: "bio", name: "Biology" }, { id: "chem", name: "Chemistry" }, { id: "cs", name: "Computer Science" }];
const read = (text: string, today = friday) => parseCapture(text, today, subjects);

describe("quick capture", () => {
  it("reads everything in one line, in any order", () => {
    const expected = { title: "Lab report", dueOn: "2027-01-01", priority: "HIGH", estimateMinutes: 45, subjectId: "chem" };
    expect(read("Lab report friday #chem !high 45m")).toEqual(expected);
    expect(read("!HIGH 45min #Chem Lab  FRIDAY report")).toEqual(expected);
  });

  it("uses plain defaults", () => {
    expect(read("Return library books")).toEqual({
      title: "Return library books", dueOn: null, priority: "MEDIUM", estimateMinutes: 30, subjectId: null,
    });
  });

  it.each([
    ["today", "2026-12-25"], ["tomorrow", "2026-12-26"], ["saturday", "2026-12-26"], ["monday", "2026-12-28"], ["friday", "2027-01-01"],
  ])("on a Friday, %s is %s", (word, day) => expect(read(`Essay ${word}`).dueOn).toBe(day));

  it("keeps a second day in the title", () => {
    expect(read("Plan monday meeting tomorrow")).toMatchObject({ title: "Plan meeting tomorrow", dueOn: "2026-12-28" });
  });

  it("drops the small word in front of a day, also in the middle", () => {
    expect(read("Essay by friday").title).toBe("Essay");
    expect(read("Essay due on friday").title).toBe("Essay");
    expect(read("Essay by friday chapter 2").title).toBe("Essay chapter 2");
    expect(read("Essay by #bio friday").title).toBe("Essay");
  });

  it("keeps the last word when no day was typed", () => {
    expect(read("Find out what the lights are on").title).toBe("Find out what the lights are on");
    expect(read("List fees due #bio").title).toBe("List fees due");
  });

  it.each([["45m", 45], ["45min", 45], ["2h", 120], ["1m", 5], ["10h", 600]])("%s is %i minutes", (word, minutes) => {
    expect(read(`Essay ${word}`)).toMatchObject({ title: "Essay", estimateMinutes: minutes });
  });

  it.each(["0m", "11h", "601m", "45", "m", "!urgent", "!", "#", "#art", "fridays", "5k"])("leaves %s in the title", (word) => {
    expect(read(`Essay ${word}`)).toEqual({ title: `Essay ${word}`, dueOn: null, priority: "MEDIUM", estimateMinutes: 30, subjectId: null });
  });

  it("finds a subject of two words", () => {
    expect(read("Lab #computersc").subjectId).toBe("cs");
    expect(read("Lab #c").subjectId).toBe("chem");
  });

  it("survives odd input", () => {
    expect(read("").title).toBe("");
    expect(read("   \t ").title).toBe("");
    expect(read("friday")).toMatchObject({ title: "", dueOn: "2027-01-01" });
    expect(read("Læs 📚 (kapitel 3)").title).toBe("Læs 📚 (kapitel 3)");
    expect(read("#(.*").title).toBe("#(.*");
  });
});
