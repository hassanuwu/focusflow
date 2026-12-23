"use client";
import Link from "next/link";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDay, formatDuration, formatTime, startOfWeek, type Day } from "@/lib/days";
import { daysAway } from "./names";

export type UpcomingExam = {
  id: string;
  title: string;
  day: Day;
  startMinute: number | null;
  room: string | null;
  subject: { name: string } | null;
  /** Study time planned for its subject until the exam. */
  plannedMinutes: number;
};

/** The next exam in one sentence. All of them are behind it. */
export function UpcomingExams({ exams, today }: { exams: UpcomingExam[]; today: Day }) {
  const [open, setOpen] = useState(false);
  const [next, ...later] = exams;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="-mx-2 min-h-10 rounded-lg px-2 text-left text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:text-foreground">
        {next.title} {daysAway(next.day, today)}
        {later.length > 0 && `, and ${later.length} more`}
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="max-h-(--radix-popover-content-available-height) w-[min(25rem,calc(100vw-2.5rem))] overflow-y-auto rounded-3xl bg-black/70 p-3 text-base shadow-[inset_0_1px_0_rgb(255_255_255/0.26),0_24px_48px_rgb(0_0_0/0.4)] backdrop-blur-2xl">
        <ul aria-label="Upcoming exams">
          {exams.map((exam) => (
            <li key={exam.id}>
              <Link
                href={`/planner?week=${startOfWeek(exam.day)}`}
                onClick={() => setOpen(false)}
                className="block rounded-2xl px-3 py-2.5 outline-none transition-colors duration-200 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex items-baseline justify-between gap-4">
                  <span>{exam.title}</span>
                  <span className="shrink-0 tabular-nums">{daysAway(exam.day, today)}</span>
                </span>
                <span className="block text-sm text-muted-foreground tabular-nums">{details(exam)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function details({ day, startMinute, room, subject, plannedMinutes }: UpcomingExam): string {
  return [
    formatDay(day, { weekday: "short", month: "short", day: "numeric" }),
    startMinute !== null && formatTime(startMinute),
    room,
    subject && (plannedMinutes > 0 ? `${formatDuration(plannedMinutes)} of ${subject.name} planned` : `no ${subject.name} planned yet`),
  ].filter(Boolean).join(", ");
}
