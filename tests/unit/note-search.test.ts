import { describe, expect, it } from "vitest";
import { excerpt, markMatches, plainText, searchTerms } from "@/lib/note-search";

const long = `${"alpha ".repeat(60)}the Suez canal ${"omega ".repeat(60)}`;

describe("searchTerms", () => {
  it("splits words, ignores case and repeats", () => {
    expect(searchTerms("  Suez  pound suez ")).toEqual(["suez", "pound"]);
    expect(searchTerms("   ")).toEqual([]);
  });
});

describe("plainText", () => {
  it("drops the Markdown signs and keeps the words", () => {
    expect(plainText("# Plan\n\n- [x] **Read** _page 4_\n- [ ] ask\n\n> Why?")).toBe("Plan Read page 4 ask Why?");
    expect(plainText("See [the book](https://example.com/a_b) and `code`")).toBe("See the book and code");
  });
  it("reads a table row by row", () => {
    expect(plainText("| Step | Where |\n|---|---|\n| Copy | Nucleus |")).toBe("Step Where Copy Nucleus");
  });
  it("keeps signs that belong to the text", () => {
    expect(plainText("2 * 3 * 4 and snake_case_name")).toBe("2 * 3 * 4 and snake_case_name");
  });
});

describe("excerpt", () => {
  it("keeps a short note whole", () => {
    expect(excerpt("**Short** note", ["note"])).toBe("Short note");
    expect(excerpt("", ["x"])).toBe("");
  });
  it("shows the text around the match", () => {
    const text = excerpt(long, ["suez"], 80);
    expect(text).toContain("the Suez canal");
    expect(text.startsWith("…alpha")).toBe(true);
    expect(text.endsWith("omega…")).toBe(true);
    expect(text.length).toBeLessThanOrEqual(82);
  });
  it("starts at the beginning without a match", () => {
    expect(excerpt(long, ["missing"], 40)).toMatch(/^alpha .*…$/);
  });
  it("keeps a match at the very end", () => {
    expect(excerpt(`${"word ".repeat(80)}finish`, ["finish"], 60)).toMatch(/finish$/);
  });
  it("copes with one word longer than the excerpt", () => {
    expect(excerpt("x".repeat(300), ["x"], 50)).toBe(`${"x".repeat(50)}…`);
  });
});

describe("markMatches", () => {
  it("marks every match and keeps the case", () => {
    expect(markMatches("Suez and suez", ["suez"])).toEqual([
      { text: "Suez", match: true },
      { text: " and ", match: false },
      { text: "suez", match: true },
    ]);
  });
  it("treats special signs as text", () => {
    expect(markMatches("a (b+c)? 100%", ["(b+c)?"]).filter((piece) => piece.match)).toEqual([{ text: "(b+c)?", match: true }]);
  });
  it("marks the longest word when words overlap", () => {
    expect(markMatches("history", ["his", "history"])).toEqual([{ text: "history", match: true }]);
  });
  it("gives the text back without a search", () => {
    expect(markMatches("text", [])).toEqual([{ text: "text", match: false }]);
    expect(markMatches("", [])).toEqual([]);
  });
});
