"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { resetWorkspace } from "@/server/workspace";
import { ConfirmSheet } from "./ConfirmSheet";
import { plainWord } from "./looks";

export type Counts = {
  subjects: number; classes: number; tasks: number; studyBlocks: number;
  sessions: number; exams: number; habits: number; notes: number;
};

const count = (amount: number, one: string, many: string) => (amount === 0 ? null : `${amount} ${amount === 1 ? one : many}`);

/** "5 subjects, 23 tasks and 4 notes". Null when there is nothing. */
function listOf(counts: Counts): string | null {
  const parts = [
    count(counts.subjects, "subject", "subjects"),
    count(counts.classes, "class in the timetable", "classes in the timetable"),
    count(counts.tasks, "task", "tasks"),
    count(counts.studyBlocks, "planned study block", "planned study blocks"),
    count(counts.sessions, "focus session", "focus sessions"),
    count(counts.exams, "exam", "exams"),
    count(counts.habits, "habit with its history", "habits with their history"),
    count(counts.notes, "note", "notes"),
  ].filter((part) => part !== null);
  return parts.length === 0 ? null : new Intl.ListFormat("en-GB").format(parts);
}

export function ResetButtons({ counts }: { counts: Counts }) {
  const lost = listOf(counts);
  return (
    <>
      <Reset sample button="Load the sample term" title="Replace everything with the sample term?" done="The sample term is back" lost={lost} />
      <Reset sample={false} button="Clear everything" title="Clear everything?" done="The workspace is empty" lost={lost} />
    </>
  );
}

function Reset({ sample, button, title, done, lost }: { sample: boolean; button: string; title: string; done: string; lost: string | null }) {
  const [resetting, startResetting] = useTransition();
  const reset = () =>
    startResetting(async () => {
      const result = await resetWorkspace({ sample });
      if (result.ok) toast.success(done);
      else toast.error(result.error);
    });

  return (
    <ConfirmSheet
      title={title}
      text={`${lost ? `This deletes ${lost}. You cannot get them back.` : "There is nothing here yet, so nothing is lost."} Your settings stay.`}
      cancel="Cancel"
      action={button}
      destructive={lost !== null}
      onConfirm={reset}
    >
      <button type="button" disabled={resetting} className={plainWord}>
        {button}
      </button>
    </ConfirmSheet>
  );
}
