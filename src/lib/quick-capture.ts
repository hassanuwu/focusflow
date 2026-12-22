import { addDays, weekdayOf, type Day } from "./days";

export type Captured = {
  title: string;
  dueOn: Day | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
  estimateMinutes: number;
  subjectId: string | null;
};

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** Reads one typed line: "Lab report friday #chem !high 45m". What it understands leaves the title. */
export function parseCapture(text: string, today: Day, subjects: { id: string; name: string }[]): Captured {
  const result: Captured = { title: "", dueOn: null, priority: "MEDIUM", estimateMinutes: 30, subjectId: null };
  const words: string[] = [];

  for (const word of text.trim().split(/\s+/)) {
    const lower = word.toLowerCase();

    const priority = /^!(low|medium|high)$/.exec(lower);
    if (priority) {
      result.priority = priority[1].toUpperCase() as Captured["priority"];
      continue;
    }

    const length = /^(\d{1,3})(m|min|h)$/.exec(lower);
    if (length && Number(length[1]) > 0) {
      const minutes = Number(length[1]) * (length[2] === "h" ? 60 : 1);
      if (minutes <= 600) {
        result.estimateMinutes = Math.max(5, minutes);
        continue;
      }
    }

    if (lower.startsWith("#") && lower.length > 1) {
      const wanted = lower.slice(1);
      const subject = subjects.find((s) => s.name.toLowerCase().replace(/\s+/g, "").startsWith(wanted));
      if (subject) {
        result.subjectId = subject.id;
        continue;
      }
    }

    if (result.dueOn === null) {
      const due = parseDay(lower, today);
      if (due) {
        result.dueOn = due;
        // "Essay due on friday" becomes "Essay".
        while (/^(by|on|due)$/i.test(words.at(-1) ?? "")) words.pop();
        continue;
      }
    }
    words.push(word);
  }

  result.title = words.join(" ");
  return result;
}

function parseDay(word: string, today: Day): Day | null {
  if (word === "today") return today;
  if (word === "tomorrow") return addDays(today, 1);
  const weekday = WEEKDAYS.indexOf(word);
  if (weekday === -1) return null;
  // The next one that comes up. On a Friday, "friday" means a week from now.
  return addDays(today, (weekday - weekdayOf(today) + 7) % 7 || 7);
}
