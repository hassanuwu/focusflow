"use client";
import { useState } from "react";
import { SubjectSelect } from "@/components/common/SubjectSelect";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { parseTime, toTimeInput } from "@/lib/days";
import { createStudyBlock, deleteStudyBlock, updateStudyBlock } from "@/server/planner";
import { checkTimes, endFromMinute, endToInput, Field, FormDialog, type DialogProps } from "./FormDialog";
import type { Draft, StudyBlockData, SubjectOption, TaskOption } from "./types";

const NO_TASK = "none";

export function StudyBlockDialog({ draft, subjects, tasks, ...dialog }: DialogProps & { draft: Draft<StudyBlockData>; subjects: SubjectOption[]; tasks: TaskOption[] }) {
  const { id, ...before } = draft;
  const [title, setTitle] = useState(draft.title);
  const [subjectId, setSubjectId] = useState(draft.subjectId);
  const [taskId, setTaskId] = useState(draft.taskId);
  const [day, setDay] = useState(draft.day);
  const [start, setStart] = useState(toTimeInput(draft.startMinute));
  const [end, setEnd] = useState(endToInput(draft.endMinute));

  const pickTask = (nextId: string) => {
    const previous = tasks.find((task) => task.id === taskId);
    const next = tasks.find((task) => task.id === nextId);
    setTaskId(next?.id ?? null);
    if (!next) return;
    if (!title.trim() || title === previous?.title) setTitle(next.title);
    setSubjectId(next.subjectId);
  };

  const values = () => ({ title, subjectId, taskId, day, startMinute: parseTime(start), endMinute: endFromMinute(parseTime(end)) });

  return (
    <FormDialog
      {...dialog}
      title={id ? "Edit study block" : "Add a study block"}
      saveLabel={id ? "Save" : "Add study block"}
      check={() => (!title.trim() ? "Give it a name" : !day ? "Pick a day" : checkTimes(start, end))}
      save={() => (id ? updateStudyBlock({ id, ...values() }) : createStudyBlock(values()))}
      remove={id ? { done: `Deleted “${before.title}”`, run: () => deleteStudyBlock({ id }), undo: () => createStudyBlock(before) } : undefined}
    >
      <Field id="block-title" label="Name">
        <Input id="block-title" value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} placeholder="Practice integrals" />
      </Field>
      {tasks.length > 0 && (
        <Field id="block-task" label="Task (optional)">
          <Select value={taskId ?? NO_TASK} onValueChange={pickTask}>
            <SelectTrigger id="block-task" className="w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:truncate">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" className="max-w-(--radix-select-trigger-width)">
              <SelectItem value={NO_TASK}>No task</SelectItem>
              {tasks.map((task) => (
                <SelectItem key={task.id} value={task.id}>
                  {task.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <Field id="block-subject" label="Subject">
        <SubjectSelect id="block-subject" subjects={subjects} value={subjectId} onChange={setSubjectId} />
      </Field>
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-[1.25fr_1fr_1fr]">
        <Field id="block-day" label="Day" className="max-sm:col-span-2">
          <Input id="block-day" type="date" value={day} onChange={(event) => setDay(event.target.value)} />
        </Field>
        <Field id="block-start" label="Start">
          <Input id="block-start" type="time" value={start} onChange={(event) => setStart(event.target.value)} />
        </Field>
        <Field id="block-end" label="End">
          <Input id="block-end" type="time" value={end} onChange={(event) => setEnd(event.target.value)} />
        </Field>
      </div>
    </FormDialog>
  );
}
