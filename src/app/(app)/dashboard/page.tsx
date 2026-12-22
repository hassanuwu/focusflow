import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { DayLine } from "@/components/dashboard/DayLine";
import { ScorePanel } from "@/components/dashboard/ScorePanel";
import { StudyPlan } from "@/components/dashboard/StudyPlan";
import { TodayTasks } from "@/components/dashboard/TodayTasks";
import { ExamCountdown } from "@/components/planner/ExamCountdown";
import { formatDay } from "@/lib/days";
import { loadToday } from "@/server/today";

export const metadata: Metadata = { title: "Today" };

function readBudget(time: string | string[] | undefined): number | null {
  const minutes = Number(time);
  return Number.isInteger(minutes) && minutes >= 15 && minutes <= 600 ? minutes : null;
}

function greeting(minute: number, name: string): string {
  const part = minute < 720 ? "Good morning" : minute < 1080 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}` : part;
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const today = await loadToday(readBudget((await searchParams).time));

  return (
    <>
      <PageHeader title={formatDay(today.day, { weekday: "long", month: "long", day: "numeric" })} note={greeting(today.minute, today.name)} />

      <DayLine
        items={today.items}
        focus={today.focus}
        nowMinute={today.minute}
        startMinute={Math.min(today.dayStartMinute, ...today.items.map((item) => item.startMinute))}
        endMinute={Math.max(today.dayEndMinute, ...today.items.map((item) => item.endMinute))}
      />

      <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="tasks-title">
            <h2 id="tasks-title" className="text-lg font-medium">Due today</h2>
            {today.todayTasks.length === 0 ? (
              <EmptyState title="Nothing is due today" text="Press C to add a task, or get ahead with the study plan below." />
            ) : (
              <TodayTasks tasks={today.todayTasks} today={today.day} subjects={today.subjects} />
            )}
          </section>
          <StudyPlan slots={today.plan} day={today.day} budgetMinutes={today.budgetMinutes} dayEndMinute={today.dayEndMinute} hasOpenTasks={today.openCount > 0} />
          {today.upcoming.length > 0 && (
            <section aria-labelledby="next-title">
              <div className="flex items-baseline justify-between">
                <h2 id="next-title" className="text-lg font-medium">Coming up</h2>
                <Link href="/tasks" className="rounded-md py-2 text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                  All tasks
                </Link>
              </div>
              <TodayTasks tasks={today.upcoming} today={today.day} subjects={today.subjects} />
            </section>
          )}
        </div>

        <div className="grid content-start gap-12 sm:max-lg:grid-cols-2">
          <ScorePanel
            score={today.score}
            focusMinutes={today.focusMinutes}
            goalMinutes={today.goalMinutes}
            tasksDone={today.tasksDone}
            tasksExpected={today.tasksExpected}
            weekMinutes={today.weekMinutes}
          />
          {today.exams.length > 0 && (
            <section aria-labelledby="exams-title">
              <h2 id="exams-title" className="text-lg font-medium">Exams</h2>
              <ExamCountdown exams={today.exams} today={today.day} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
