"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDuration, formatTime, type Day } from "@/lib/days";
import type { PlannedSlot } from "@/lib/study-plan";
import { createStudyBlocks } from "@/server/planner";

const CHOICES = [30, 60, 90, 120, 180, 240];

/** Suggested study slots for the free time that is left today. */
export function StudyPlan({
  slots, day, budgetMinutes, dayEndMinute, hasOpenTasks,
}: {
  slots: PlannedSlot[];
  day: Day;
  budgetMinutes: number;
  dayEndMinute: number;
  hasOpenTasks: boolean;
}) {
  const [saving, startSaving] = useTransition();
  const [changing, startChanging] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  const accept = () =>
    startSaving(async () => {
      const result = await createStudyBlocks(
        slots.map(({ taskId, subjectId, title, startMinute, endMinute }) => ({ taskId, subjectId, title, day, startMinute, endMinute })),
      );
      if (result.ok) toast.success("Added to your day");
      else toast.error(result.error);
    });

  return (
    <section aria-labelledby="plan-title" className="rounded-2xl bg-lavender-soft p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="plan-title" className="text-lg font-medium">Study plan</h2>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="plan-time">Time I have</label>
          <Select
            value={String(budgetMinutes)}
            onValueChange={(value) => startChanging(() => router.replace(`${pathname}?time=${value}`, { scroll: false }))}
          >
            <SelectTrigger id="plan-time" className="border-foreground/20 bg-transparent dark:bg-transparent">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[...new Set([...CHOICES, budgetMinutes])].sort((a, b) => a - b).map((minutes) => (
                <SelectItem key={minutes} value={String(minutes)}>{formatDuration(minutes)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {slots.length === 0 ? (
        <p className="mt-3 text-sm">
          {hasOpenTasks
            ? `No free time is left before ${formatTime(dayEndMinute)}, or your open work is already planned.`
            : "No open work to plan. Add a task and a time for it shows up here."}
        </p>
      ) : (
        <>
          <ol className={`mt-3 transition-opacity ${changing ? "opacity-50" : ""}`}>
            {slots.map((slot) => (
              <li key={slot.startMinute} className="grid grid-cols-[3.25rem_1fr_auto] items-baseline gap-x-3 border-t border-foreground/10 py-3">
                <span className="text-sm tabular-nums">{formatTime(slot.startMinute)}</span>
                <span className="min-w-0">
                  <span className="block">{slot.title}</span>
                  <span className="block text-sm text-foreground/75">
                    {slot.reason}, {formatDuration(slot.endMinute - slot.startMinute)}
                  </span>
                </span>
                <Link
                  href={`/focus?task=${slot.taskId}`}
                  className="rounded-md px-2 py-2.5 text-sm font-medium text-lavender underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  aria-label={`Focus on ${slot.title}`}
                >
                  Focus
                </Link>
              </li>
            ))}
          </ol>
          <Button size="lg" className="mt-2 h-10 px-4" disabled={saving} onClick={accept}>
            {saving ? "Adding" : "Add to my day"}
          </Button>
        </>
      )}
    </section>
  );
}
