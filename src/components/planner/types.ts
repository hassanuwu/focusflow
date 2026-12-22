import type { SubjectOption } from "@/components/common/SubjectSelect";
import type { Day } from "@/lib/days";

export type { SubjectOption };
export type TaskOption = { id: string; title: string; subjectId: string | null };

export type StudyBlockData = {
  id: string;
  title: string;
  subjectId: string | null;
  taskId: string | null;
  day: Day;
  startMinute: number;
  endMinute: number;
};

export type ClassData = {
  id: string;
  subjectId: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
  room: string | null;
};

export type ExamData = {
  id: string;
  title: string;
  subjectId: string | null;
  day: Day;
  startMinute: number | null;
  room: string | null;
};

/** Something without an id is new. */
export type Draft<T extends { id: string }> = Omit<T, "id"> & { id?: string };

export type DialogContents =
  | { kind: "block"; draft: Draft<StudyBlockData> }
  | { kind: "class"; draft: Draft<Omit<ClassData, "subjectId"> & { subjectId: string | null }> }
  | { kind: "exam"; draft: Draft<ExamData> };
