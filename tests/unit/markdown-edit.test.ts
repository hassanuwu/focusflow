import { describe, expect, it } from "vitest";
import { continueList, toggleMark, toggleTask, type TextEdit } from "@/lib/markdown-edit";

function apply(text: string, edit: TextEdit | null) {
  if (!edit) return null;
  const result = text.slice(0, edit.from) + edit.insert + text.slice(edit.to);
  return { result, selected: result.slice(...edit.select) };
}
const enter = (text: string, caret = text.length) => apply(text, continueList(text, caret))?.result ?? null;

describe("toggleMark", () => {
  it("wraps the selection and leaves outer spaces outside", () => {
    expect(apply("a word here", toggleMark("a word here", 2, 7, "**"))).toEqual({ result: "a **word** here", selected: "word" });
  });
  it("takes the mark away again, selected or not", () => {
    expect(apply("a **word** b", toggleMark("a **word** b", 4, 8, "**"))).toEqual({ result: "a word b", selected: "word" });
    expect(apply("a **word** b", toggleMark("a **word** b", 2, 10, "**"))).toEqual({ result: "a word b", selected: "word" });
  });
  it("puts the caret between the marks when nothing is selected", () => {
    expect(toggleMark("", 0, 0, "_")).toEqual({ from: 0, to: 0, insert: "__", select: [1, 1] });
  });
});

describe("continueList", () => {
  it("starts the next item of every kind of list", () => {
    expect(enter("- one")).toBe("- one\n- ");
    expect(enter("  * one")).toBe("  * one\n  * ");
    expect(enter("9. nine")).toBe("9. nine\n10. ");
    expect(enter("- [x] done")).toBe("- [x] done\n- [ ] ");
    expect(enter("> said")).toBe("> said\n> ");
  });
  it("splits an item in the middle", () => {
    expect(enter("- onetwo", 5)).toBe("- one\n- two");
  });
  it("ends the list on an empty item", () => {
    expect(enter("- one\n- ")).toBe("- one\n");
    expect(enter("- [ ] ")).toBe("");
  });
  it("leaves normal lines alone", () => {
    expect(enter("text")).toBeNull();
    expect(enter("-no space")).toBeNull();
    expect(enter("- one", 0)).toBeNull();
    expect(enter("")).toBeNull();
  });
});

describe("toggleTask", () => {
  it("changes only the task that was clicked", () => {
    const text = "- [ ] one\n- [x] two";
    expect(toggleTask(text, 0)).toBe("- [x] one\n- [x] two");
    expect(toggleTask(text, 10)).toBe("- [ ] one\n- [ ] two");
  });
});
