"use client";
import Link from "next/link";
import { useState } from "react";
import { SubjectDot } from "@/components/common/SubjectDot";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { parseTime, toTimeInput } from "@/lib/days";
import { createClass, deleteClass, updateClass } from "@/server/planner";
import { checkTimes, endFromMinute, endToInput, Field, FormDialog, type DialogProps } from "./FormDialog";
import type { DialogContents, SubjectOption } from "./types";
import { WEEKDAYS } from "./weekdays";

type ClassDraft = Extract<DialogContents, { kind: "class" }>["draft"];

export function ClassDialog({ subjects, draft, ...dialog }: DialogProps & { draft: ClassDraft; subjects: SubjectOption[] }) {
  if (subjects.length === 0) return <NeedsSubject {...dialog} />;
  return <ClassForm {...dialog} subjects={subjects} draft={draft} />;
}

function NeedsSubject({ open, onClose, onClosed }: DialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="p-5"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClosed();
        }}
      >
        <DialogHeader>
          <DialogTitle>Add a subject first</DialogTitle>
          <DialogDescription>Every class belongs to a subject, and you have none yet.</DialogDescription>
        </DialogHeader>
        <Button asChild className="h-10 justify-self-start px-4">
          <Link href="/subjects">Go to subjects</Link>
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function ClassForm({ draft, subjects, ...dialog }: DialogProps & { draft: ClassDraft; subjects: SubjectOption[] }) {
  const { id } = draft;
  const [subjectId, setSubjectId] = useState(draft.subjectId ?? "");
  const [weekday, setWeekday] = useState(draft.weekday);
  const [start, setStart] = useState(toTimeInput(draft.startMinute));
  const [end, setEnd] = useState(endToInput(draft.endMinute));
  const [room, setRoom] = useState(draft.room ?? "");

  const values = () => ({ subjectId, weekday, startMinute: parseTime(start), endMinute: endFromMinute(parseTime(end)), room });
  const restore = () => createClass({ subjectId: draft.subjectId!, weekday: draft.weekday, startMinute: draft.startMinute, endMinute: draft.endMinute, room: draft.room });

  return (
    <FormDialog
      {...dialog}
      title={id ? "Edit class" : "Add a weekly class"}
      saveLabel={id ? "Save" : "Add class"}
      check={() => (!subjectId ? "Pick a subject" : checkTimes(start, end))}
      save={() => (id ? updateClass({ id, ...values() }) : createClass(values()))}
      remove={id ? { done: `Deleted the ${subjects.find((s) => s.id === draft.subjectId)?.name} class`, run: () => deleteClass({ id }), undo: restore } : undefined}
    >
      <Field id="class-subject" label="Subject">
        <Select value={subjectId} onValueChange={setSubjectId}>
          <SelectTrigger id="class-subject" className="w-full">
            <SelectValue placeholder="Pick a subject" />
          </SelectTrigger>
          <SelectContent position="popper">
            {subjects.map((subject) => (
              <SelectItem key={subject.id} value={subject.id}>
                <SubjectDot color={subject.color} />
                {subject.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-[1.25fr_1fr_1fr]">
        <Field id="class-weekday" label="Every" className="max-sm:col-span-2">
          <Select value={String(weekday)} onValueChange={(value) => setWeekday(Number(value))}>
            <SelectTrigger id="class-weekday" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {WEEKDAYS.map((day) => (
                <SelectItem key={day.weekday} value={String(day.weekday)}>
                  {day.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id="class-start" label="Start">
          <Input id="class-start" type="time" value={start} onChange={(event) => setStart(event.target.value)} />
        </Field>
        <Field id="class-end" label="End">
          <Input id="class-end" type="time" value={end} onChange={(event) => setEnd(event.target.value)} />
        </Field>
      </div>
      <Field id="class-room" label="Room (optional)">
        <Input id="class-room" value={room} maxLength={80} onChange={(event) => setRoom(event.target.value)} />
      </Field>
    </FormDialog>
  );
}
