import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsReport } from "@/components/analytics/AnalyticsReport";
import { Button } from "@/components/ui/button";
import { buildReport, parseRange, periodOf } from "@/lib/analytics";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: PageProps<"/analytics">) {
  const { user, day } = await getToday();
  const period = periodOf(day, parseRange((await searchParams).range));
  const userId = user.id;

  const [sessions, tasks, subjects, first] = await Promise.all([
    db.focusSession.findMany({
      where: { userId, day: { gte: period.previousFrom, lte: period.to } },
      select: { day: true, startedAt: true, minutes: true, subjectId: true },
    }),
    db.task.findMany({
      where: { userId, dueOn: { gte: period.from, lte: period.to } },
      select: { dueOn: true, completedOn: true },
    }),
    db.subject.findMany({ where: { userId }, select: { id: true, name: true } }),
    db.focusSession.findFirst({ where: { userId }, orderBy: { day: "asc" }, select: { day: true } }),
  ]);

  if (!first && tasks.length === 0) {
    return (
      <section aria-labelledby="empty-title" className="flex min-h-[70svh] flex-col items-center justify-center text-center">
        <h1 className="sr-only">Analytics</h1>
        <p id="empty-title" className="text-[clamp(2.25rem,6vw,4.25rem)] leading-[1.05] font-extralight tracking-[-0.035em]">Nothing to show yet</p>
        <Button asChild className="mt-8 h-14 rounded-full px-10 text-lg transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]">
          <Link href="/focus">Start a focus session</Link>
        </Button>
      </section>
    );
  }

  const report = buildReport({
    sessions, tasks, subjects, period, timezone: user.timezone, goalMinutes: user.dailyGoalMinutes, firstDay: first?.day ?? null,
  });
  return (
    <>
      <h1 className="sr-only">Analytics</h1>
      <AnalyticsReport report={report} />
    </>
  );
}
