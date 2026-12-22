"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { resetWorkspace } from "@/server/workspace";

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
      <Reset
        sample
        text="Replace everything with the sample term, to look around again."
        button="Load the sample term"
        title="Replace everything with the sample term?"
        done="The sample term is back"
        lost={lost}
      />
      <Reset
        sample={false}
        text="Delete everything and start with an empty workspace."
        button="Clear everything"
        title="Clear everything?"
        done="The workspace is empty"
        lost={lost}
      />
    </>
  );
}

function Reset({
  sample, text, button, title, done, lost,
}: {
  sample: boolean;
  text: string;
  button: string;
  title: string;
  done: string;
  lost: string | null;
}) {
  const [resetting, startResetting] = useTransition();
  const reset = () =>
    startResetting(async () => {
      const result = await resetWorkspace({ sample });
      if (result.ok) toast.success(done);
      else toast.error(result.error);
    });

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 last:pb-0">
      <p className="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">{text}</p>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant={sample ? "outline" : "destructive"} className="h-10 px-3 md:h-9" disabled={resetting}>
            {button}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>
              {lost ? `This deletes ${lost}. You cannot get them back.` : "There is nothing here yet, so nothing is lost."} Your settings stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 md:h-9">Cancel</AlertDialogCancel>
            <AlertDialogAction variant={lost ? "destructive" : "default"} className="h-10 md:h-9" onClick={reset}>
              {button}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
