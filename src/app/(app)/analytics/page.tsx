import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsReport } from "@/components/analytics/AnalyticsReport";
import { RangeLinks } from "@/components/analytics/RangeLinks";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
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
    db.subject.findMany({ where: { userId }, select: { id: true, name: true, color: true } }),
    db.focusSession.findFirst({ where: { userId }, orderBy: { day: "asc" }, select: { day: true } }),
  ]);

  if (!first && tasks.length === 0) {
    return (
      <>
        <PageHeader title="Analytics" />
        <EmptyState title="Nothing to show yet" text="After your first focus session you see here how long you study, when, and for which subject.">
          <Button asChild className="h-10 px-4">
            <Link href="/focus">Start a focus session</Link>
          </Button>
        </EmptyState>
      </>
    );
  }

  const report = buildReport({
    sessions, tasks, subjects, period, timezone: user.timezone, goalMinutes: user.dailyGoalMinutes, firstDay: first?.day ?? null,
  });
  return (
    <>
      <PageHeader title="Analytics">
        <RangeLinks current={period.range} />
      </PageHeader>
      <AnalyticsReport report={report} />
    </>
  );
}
