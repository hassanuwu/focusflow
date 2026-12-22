import "server-only";
import { addDays, nowIn, startOfWeek, weekdayOf } from "@/lib/days";
import type { Prisma } from "@/generated/prisma/client";

/** Small repeatable random numbers, so the sample looks natural but is the same every time. */
function makeRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** A believable term for a new workspace, built around today. Everything can be edited or cleared. */
export async function addSampleData(tx: Prisma.TransactionClient, userId: string, timezone: string) {
  const today = nowIn(timezone).day;
  const random = makeRandom(4711);

  const subjects = await tx.subject.createManyAndReturn({
    data: [
      { userId, name: "Calculus", color: "violet", teacher: "Dr. Okafor" },
      { userId, name: "Biology", color: "green", teacher: "Ms. Lindqvist" },
      { userId, name: "History", color: "copper", teacher: "Mr. Baptiste" },
      { userId, name: "Computer Science", color: "blue", teacher: "Dr. Rahman" },
      { userId, name: "English", color: "rose", teacher: "Ms. Moreau" },
    ],
  });
  const id = Object.fromEntries(subjects.map((subject) => [subject.name, subject.id]));

  const slot = (subject: string, weekday: number, start: number, end: number, room: string) => ({
    userId, subjectId: id[subject], weekday, startMinute: start * 60, endMinute: end * 60, room,
  });
  await tx.classSlot.createMany({
    data: [
      slot("Calculus", 1, 9, 10, "B204"), slot("Biology", 1, 11, 12.5, "Lab 2"), slot("English", 1, 14, 15, "A110"),
      slot("Computer Science", 2, 9, 10.5, "C301"), slot("History", 2, 13, 14, "A215"),
      slot("Calculus", 3, 9, 10, "B204"), slot("Biology", 3, 11, 12, "B120"), slot("English", 3, 14, 15, "A110"),
      slot("Computer Science", 4, 9, 10.5, "C301"), slot("History", 4, 13, 14, "A215"),
      slot("Calculus", 5, 10, 11, "B204"), slot("Biology", 5, 12, 13, "B120"),
    ],
  });

  type Row = [string, string, "LOW" | "MEDIUM" | "HIGH", number | null, number, string?];
  const open: Row[] = [
    ["Problem set 6: integration by parts", "Calculus", "HIGH", 0, 75, "Questions 1 to 14. Show every step for 9 and 12."],
    ["Read chapter 11 on gene expression", "Biology", "MEDIUM", 0, 40],
    ["Outline essay on the Suez Crisis", "History", "HIGH", 1, 60, "Thesis, three arguments, one source for each."],
    ["Fix failing tests in linked list lab", "Computer Science", "MEDIUM", 2, 50],
    ["Annotate Beloved, chapters 4 to 6", "English", "MEDIUM", 3, 45],
    ["Write up enzyme lab results", "Biology", "HIGH", 4, 90],
    ["Revise derivative rules flashcards", "Calculus", "LOW", 5, 25],
    ["Find two more sources for term paper", "History", "LOW", 8, 40],
    ["Sketch database design for final project", "Computer Science", "MEDIUM", 11, 60],
    ["Return library books", "", "LOW", null, 15],
  ];
  await tx.task.createMany({
    data: open.map(([title, subject, priority, due, estimateMinutes, details]) => ({
      userId, title, priority, estimateMinutes, details,
      subjectId: subject ? id[subject] : null,
      dueOn: due === null ? null : addDays(today, due),
    })),
  });

  const past: [string, string][] = [
    ["Email Ms. Moreau about the reading list", "English"], ["Problem set 5: substitution", "Calculus"],
    ["Label the cell diagram", "Biology"], ["Read the Nasser speech", "History"],
    ["Recursion exercises", "Computer Science"], ["Essay draft: unreliable narrators", "English"],
    ["Quiz corrections", "Calculus"], ["Microscope safety form", "Biology"],
    ["Timeline of the Cold War", "History"], ["Binary search lab", "Computer Science"],
    ["Vocabulary list 9", "English"], ["Limits worksheet", "Calculus"],
    ["Photosynthesis summary", "Biology"], ["Source analysis: Truman Doctrine", "History"],
    ["Read chapter 7 on hash maps", "Computer Science"], ["Practice exam, part 1", "Calculus"],
    ["Peer review for Jonas", "English"], ["Osmosis lab questions", "Biology"],
  ];
  await tx.task.createMany({
    data: past.map(([title, subject], i) => {
      const doneOn = addDays(today, i === 0 ? 0 : -Math.ceil(i * 1.6));
      // Every fifth one was a day late, so the on-time rate is honest.
      const dueOn = addDays(doneOn, i % 5 === 3 ? -1 : i % 3);
      return {
        userId, title, subjectId: id[subject], dueOn, estimateMinutes: 30 + (i % 4) * 15,
        completedOn: doneOn, completedAt: new Date(`${doneOn}T07:30:00Z`), createdAt: new Date(`${addDays(doneOn, -4)}T09:00:00Z`),
      };
    }),
  });

  const sessions: Prisma.FocusSessionCreateManyInput[] = [];
  for (let back = 55; back >= 1; back--) {
    const day = addDays(today, -back);
    const weekday = weekdayOf(day);
    const planned = weekday === 6 ? 1 : weekday === 0 ? 2 : 3 + Math.round((55 - back) / 40);
    for (let i = 0; i < planned; i++) {
      if (random() < 0.22) continue;
      const completed = random() > 0.12;
      sessions.push({
        userId, day, completed,
        subjectId: subjects[Math.floor(random() * subjects.length)].id,
        startedAt: new Date(`${day}T${String(14 + i).padStart(2, "0")}:${String(Math.floor(random() * 50)).padStart(2, "0")}:00Z`),
        minutes: completed ? (random() > 0.7 ? 50 : 25) : 8 + Math.floor(random() * 12),
      });
    }
  }
  // Today's two sessions end shortly before now, so nothing finished lies in the future.
  for (const [minutesAgo, minutes] of [[80, 25], [40, 25]]) {
    const startedAt = new Date(Date.now() - minutesAgo * 60_000);
    if (nowIn(timezone, startedAt).day === today) {
      sessions.push({ userId, day: today, startedAt, minutes, completed: true, subjectId: id.Calculus });
    }
  }
  await tx.focusSession.createMany({ data: sessions });

  const createdOn = addDays(today, -48);
  const habits = await tx.habit.createManyAndReturn({
    data: [
      { userId, name: "Review today's notes", weekdays: [1, 2, 3, 4, 5], createdOn },
      { userId, name: "Read 20 pages", weekdays: [0, 1, 2, 3, 4, 5, 6], createdOn },
      { userId, name: "Phone away by 22:30", weekdays: [0, 1, 2, 3, 4], createdOn },
      { userId, name: "Go for a run", weekdays: [2, 4, 6], createdOn },
    ],
  });
  await tx.habitCheck.createMany({
    data: habits.flatMap((habit, h) =>
      Array.from({ length: 48 }, (_, i) => addDays(today, -(i + 1)))
        .filter((day, i) => habit.weekdays.includes(weekdayOf(day)) && (i < 6 + h * 2 || random() > 0.2 + h * 0.07))
        .map((day) => ({ habitId: habit.id, day }))
        .concat(h === 1 ? [{ habitId: habit.id, day: today }] : []),
    ),
  });

  await tx.exam.createMany({
    data: [
      { userId, subjectId: id.Biology, title: "Cell biology midterm", day: addDays(today, 6), startMinute: 600, room: "Hall 1" },
      { userId, subjectId: id.Calculus, title: "Integration exam", day: addDays(today, 13), startMinute: 540, room: "B204" },
      { userId, subjectId: id.History, title: "Cold War paper test", day: addDays(today, 24), startMinute: 780, room: "A215" },
    ],
  });

  const monday = startOfWeek(today);
  await tx.studyBlock.createMany({
    data: [
      { userId, subjectId: id.Calculus, title: "Practice integrals", day: addDays(monday, 0), startMinute: 960, endMinute: 1020 },
      { userId, subjectId: id.Biology, title: "Midterm review", day: addDays(monday, 2), startMinute: 960, endMinute: 1050 },
      { userId, subjectId: id["Computer Science"], title: "Lab work", day: addDays(monday, 3), startMinute: 930, endMinute: 1020 },
      { userId, subjectId: id.Biology, title: "Flashcards", day: addDays(monday, 5), startMinute: 660, endMinute: 720 },
    ],
  });

  // createdAt and updatedAt a minute apart keep the list order stable.
  const notes: [string, string, string, boolean][] = [
    ["Integration by parts", "Calculus", "Pick **u** in this order: logs, inverse trig, algebra, trig, exponentials.\n\n## Formula\n\n`∫ u dv = uv − ∫ v du`\n\n## Where I slip up\n\n- Forgetting to differentiate `u`\n- Losing the minus sign on the second round\n- Stopping before the constant\n\n## Practice\n\n- [x] ∫ x·eˣ dx\n- [x] ∫ x·ln(x) dx\n- [ ] ∫ eˣ·sin(x) dx", true],
    ["Gene expression", "Biology", "DNA is copied to mRNA in the nucleus, then read by ribosomes in the cytoplasm.\n\n| Step | Where | Makes |\n|---|---|---|\n| Transcription | Nucleus | mRNA |\n| Translation | Ribosome | Protein |\n\n> Ask in class: what decides when a gene is switched off?", false],
    ["Suez Crisis: argument notes", "History", "**Thesis:** 1956 showed that Britain and France could no longer act without the United States.\n\n1. The canal and who paid for it\n2. The secret agreement at Sèvres\n3. American pressure on the pound", false],
    ["Hash maps in one page", "Computer Science", "A hash function turns a key into an index.\n\n```ts\nconst index = hash(key) % buckets.length;\n```\n\nTwo keys can land on the same index. Keep a list in each bucket and search it.", false],
  ];
  const now = Date.now();
  await tx.note.createMany({
    data: notes.map(([title, subject, body, pinned], i) => ({
      userId, title, body, pinned, subjectId: id[subject],
      createdAt: new Date(now - (i + 1) * 86_400_000), updatedAt: new Date(now - i * 7_200_000),
    })),
  });
}
