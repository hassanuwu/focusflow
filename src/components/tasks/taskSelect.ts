import type { Prisma } from "@/generated/prisma/client";
import type { TaskRowData } from "./TaskRow";

/** What a row shows plus what the edit form needs. */
export type TaskDetails = TaskRowData & { details: string | null; subjectId: string | null };

/** The matching fields for db.task.findMany({ select }). */
export const taskSelect = {
  id: true,
  title: true,
  details: true,
  priority: true,
  dueOn: true,
  estimateMinutes: true,
  completedOn: true,
  subjectId: true,
  subject: { select: { name: true, color: true } },
} satisfies Prisma.TaskSelect;
