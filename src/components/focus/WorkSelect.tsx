"use client";
import { SubjectDot } from "@/components/common/SubjectDot";
import type { SubjectOption } from "@/components/common/SubjectSelect";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Work } from "@/lib/timer";

export type WorkTask = { id: string; title: string; subject: { name: string; color: string } | null };

const NOTHING = "nothing";

/** What this session is for: an open task, or just a subject. */
export function WorkSelect({ tasks, subjects, work, onChange }: {
  tasks: WorkTask[];
  subjects: SubjectOption[];
  work: Work;
  onChange: (work: Work) => void;
}) {
  const known = [...tasks, ...subjects].map((item) => item.id);
  const value = [work.taskId, work.subjectId].find((id) => id !== null && known.includes(id)) ?? NOTHING;

  const choose = (id: string) =>
    onChange({
      taskId: tasks.some((task) => task.id === id) ? id : null,
      subjectId: subjects.some((subject) => subject.id === id) ? id : null,
    });

  return (
    <Select value={value} onValueChange={choose}>
      <SelectTrigger
        aria-label="What to work on"
        className="-ml-2.5 max-w-[calc(100%+0.625rem)] border-transparent text-base hover:bg-white/5 dark:bg-transparent dark:hover:bg-white/5 data-[size=default]:h-10 [&>[data-slot=select-value]]:min-w-0"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="max-h-80 max-w-[calc(100vw-2rem)]">
        <SelectGroup>
          <SelectItem value={NOTHING} className="min-h-9">No task or subject</SelectItem>
        </SelectGroup>
        {tasks.length > 0 && (
          <SelectGroup>
            <SelectLabel>Tasks</SelectLabel>
            {tasks.map((task) => (
              <SelectItem key={task.id} value={task.id} className="min-h-9">
                {task.subject && <SubjectDot color={task.subject.color} />}
                <span className="truncate">{task.title}</span>
                {task.subject && <span className="sr-only">, {task.subject.name}</span>}
              </SelectItem>
            ))}
          </SelectGroup>
        )}
        {subjects.length > 0 && (
          <SelectGroup>
            <SelectLabel>Subjects</SelectLabel>
            {subjects.map((subject) => (
              <SelectItem key={subject.id} value={subject.id} className="min-h-9">
                <SubjectDot color={subject.color} />
                {subject.name}
              </SelectItem>
            ))}
          </SelectGroup>
        )}
      </SelectContent>
    </Select>
  );
}
