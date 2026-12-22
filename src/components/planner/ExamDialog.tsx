"use client";
import { useState } from "react";
import { SubjectSelect } from "@/components/common/SubjectSelect";
import { Input } from "@/components/ui/input";
import { parseTime, toTimeInput } from "@/lib/days";
import { createExam, deleteExam, updateExam } from "@/server/exams";
import { Field, FormDialog, type DialogProps } from "./FormDialog";
import type { Draft, ExamData, SubjectOption } from "./types";

export function ExamDialog({ draft, subjects, ...dialog }: DialogProps & { draft: Draft<ExamData>; subjects: SubjectOption[] }) {
  const { id, ...before } = draft;
  const [title, setTitle] = useState(draft.title);
  const [subjectId, setSubjectId] = useState(draft.subjectId);
  const [day, setDay] = useState(draft.day);
  const [start, setStart] = useState(draft.startMinute === null ? "" : toTimeInput(draft.startMinute));
  const [room, setRoom] = useState(draft.room ?? "");

  const values = () => ({ title, subjectId, day, startMinute: start ? parseTime(start) : null, room });

  return (
    <FormDialog
      {...dialog}
      title={id ? "Edit exam" : "Add an exam"}
      saveLabel={id ? "Save" : "Add exam"}
      check={() => (!title.trim() ? "Give it a name" : !day ? "Pick a day" : null)}
      save={() => (id ? updateExam({ id, ...values() }) : createExam(values()))}
      remove={id ? { done: `Deleted “${before.title}”`, run: () => deleteExam({ id }), undo: () => createExam(before) } : undefined}
    >
      <Field id="exam-title" label="Name">
        <Input id="exam-title" value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} placeholder="Cell biology midterm" />
      </Field>
      <Field id="exam-subject" label="Subject">
        <SubjectSelect id="exam-subject" subjects={subjects} value={subjectId} onChange={setSubjectId} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="exam-day" label="Day">
          <Input id="exam-day" type="date" value={day} onChange={(event) => setDay(event.target.value)} />
        </Field>
        <Field id="exam-start" label="Start (optional)">
          <Input id="exam-start" type="time" value={start} onChange={(event) => setStart(event.target.value)} />
        </Field>
      </div>
      <Field id="exam-room" label="Room (optional)">
        <Input id="exam-room" value={room} maxLength={80} onChange={(event) => setRoom(event.target.value)} />
      </Field>
    </FormDialog>
  );
}
