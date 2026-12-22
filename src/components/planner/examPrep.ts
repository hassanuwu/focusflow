import type { Day } from "@/lib/days";

type PlannedBlock = { subjectId: string | null; day: Day; startMinute: number; endMinute: number };

/** Study minutes still planned for the exam's subject, from now until the exam starts. */
export function minutesPlannedBefore(
  exam: { subjectId: string | null; day: Day; startMinute: number | null },
  blocks: PlannedBlock[],
  now: { day: Day; minute: number },
): number {
  return blocks
    .filter((block) => block.subjectId !== null && block.subjectId === exam.subjectId)
    .filter((block) => block.day > now.day || (block.day === now.day && block.endMinute > now.minute))
    .filter((block) => block.day < exam.day || (block.day === exam.day && exam.startMinute !== null && block.endMinute <= exam.startMinute))
    .reduce((sum, block) => sum + block.endMinute - block.startMinute, 0);
}
