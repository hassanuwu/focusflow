import type { Metadata } from "next";
import { DayLine } from "@/components/dashboard/DayLine";
import { NextUp } from "@/components/dashboard/NextUp";
import { ScorePanel } from "@/components/dashboard/ScorePanel";
import { StudyPlan } from "@/components/dashboard/StudyPlan";
import { TodayTasks } from "@/components/dashboard/TodayTasks";
import { DayGlass } from "@/components/window/dayGlass";
import { daysBetween, formatDay, relativeDay } from "@/lib/days";
import { loadToday } from "@/server/today";

export const metadata: Metadata = { title: "Today" };

function readBudget(time: string | string[] | undefined): number | null {
  const minutes = Number(time);
  return Number.isInteger(minutes) && minutes >= 15 && minutes <= 600 ? minutes : null;
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const today = await loadToday(readBudget((await searchParams).time));
  const open = today.todayTasks.find((task) => task.completedOn === null) ?? today.upcoming[0] ?? null;
  const planned = today.plan[0];
  const next = planned ? { id: planned.taskId, title: planned.title } : open;
  const reason = planned?.reason ?? (open?.dueOn ? `Due ${relativeDay(open.dueOn, today.day).toLowerCase()}` : "You are free");
  const exam = today.exams[0];
  const examDays = exam ? daysBetween(today.day, exam.day) : 0;

  return (
    <div className="space-y-16 md:space-y-20">
      <DayGlass done={Math.min(1, today.focusMinutes / today.goalMinutes)} />
      <h1 className="sr-only">Today, {formatDay(today.day, { weekday: "long", month: "long", day: "numeric" })}</h1>
      <div className="flex min-h-[calc(100dvh-13rem)] flex-col justify-between gap-12 md:min-h-[calc(100dvh-17rem)]">
        <div className="my-auto">
          <NextUp task={next} reason={reason} lengths={today.lengths} />
        </div>
        <DayLine
          items={today.items}
          focus={today.focus}
          nowMinute={today.minute}
          startMinute={Math.min(today.dayStartMinute, ...today.items.map((item) => item.startMinute))}
          endMinute={Math.max(today.dayEndMinute, ...today.items.map((item) => item.endMinute))}
        />
      </div>

      <div className="grid gap-x-16 gap-y-14 md:grid-cols-2">
        <section aria-labelledby="tasks-title" className="min-w-0">
          <h2 id="tasks-title" className="text-lg">Due today</h2>
          {today.todayTasks.length === 0 ? (
            <p className="mt-3 text-muted-foreground">Nothing is due today.</p>
          ) : (
            <TodayTasks tasks={today.todayTasks} today={today.day} subjects={today.subjects} />
          )}
        </section>
        <StudyPlan slots={today.plan} day={today.day} budgetMinutes={today.budgetMinutes} dayEndMinute={today.dayEndMinute} hasOpenTasks={today.openCount > 0} />
        <ScorePanel score={today.score} focusMinutes={today.focusMinutes} goalMinutes={today.goalMinutes} tasksDone={today.tasksDone} tasksExpected={today.tasksExpected} />
        {exam && (
          <section aria-label="Next exam" className="self-end">
            <p className="text-sm text-muted-foreground">{exam.title}</p>
            <p className="text-6xl leading-none font-extralight tracking-[-0.04em]">{examDays === 0 ? "Today" : examDays === 1 ? "1 day" : `${examDays} days`}</p>
            <p className="mt-2 text-sm text-muted-foreground">{formatDay(exam.day, { weekday: "long", month: "long", day: "numeric" })}</p>
          </section>
        )}
      </div>
    </div>
  );
}
