"use client";
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Report } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { DeadlineSection } from "./DeadlineSection";
import { GoalSection } from "./GoalSection";
import { HoursSection } from "./HoursSection";
import { StudySection } from "./StudySection";
import { SubjectSection } from "./SubjectSection";

/** One lead chart with room, then the details in pairs. One switch turns every chart into its numbers. */
export function AnalyticsReport({ report }: { report: Report }) {
  const [asTable, setAsTable] = useState(false);
  // A line of one or two weeks says nothing, and for 7 days the lead chart already has the goal in it.
  const hasGoalLine = report.range !== 7 && report.goal.weeks.length > 1;
  return (
    <>
      <StudySection report={report} asTable={asTable} withGoal={!hasGoalLine}>
        <div className="flex min-h-10 items-center gap-2">
          <Switch id="as-table" checked={asTable} onCheckedChange={setAsTable} />
          <Label htmlFor="as-table" className="flex min-h-10 items-center font-normal text-muted-foreground">Show as table</Label>
        </div>
      </StudySection>
      <div className="mt-12 grid gap-12 border-t pt-10 lg:grid-cols-[3fr_2fr] lg:gap-16">
        <SubjectSection data={report.subjects} asTable={asTable} />
        <DeadlineSection data={report.deadlines} range={report.range} asTable={asTable} />
      </div>
      <div className={cn("mt-12 grid gap-12 border-t pt-10 lg:gap-16", hasGoalLine && "lg:grid-cols-[2fr_3fr]")}>
        {hasGoalLine && <GoalSection data={report.goal} goalMinutes={report.goalMinutes} asTable={asTable} />}
        <HoursSection data={report.hours} asTable={asTable} />
      </div>
    </>
  );
}
