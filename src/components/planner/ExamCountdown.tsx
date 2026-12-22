import Link from "next/link";
import { SubjectDot } from "@/components/common/SubjectDot";
import { daysBetween, formatDay, formatDuration, formatTime, startOfWeek, type Day } from "@/lib/days";

export type CountdownExam = {
  id: string;
  title: string;
  day: Day;
  startMinute: number | null;
  room: string | null;
  subject: { name: string; color: string } | null;
  /** Study time planned until the exam. Left out where it is not known. */
  plannedMinutes?: number;
};

/** Upcoming exams with the days left. Rows in a narrow place, side by side in a wide one. */
export function ExamCountdown({ exams, today }: { exams: CountdownExam[]; today: Day }) {
  return (
    <div className="@container">
      <ul aria-label="Upcoming exams" className="divide-y @2xl:grid @2xl:grid-cols-3 @2xl:gap-x-6 @2xl:divide-y-0">
        {exams.map((exam) => (
          <li key={exam.id}>
            <Exam exam={exam} daysLeft={daysBetween(today, exam.day)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Exam({ exam, daysLeft }: { exam: CountdownExam; daysLeft: number }) {
  const when = [formatDay(exam.day, { weekday: "short", month: "short", day: "numeric" }), exam.startMinute !== null && formatTime(exam.startMinute), exam.room];
  return (
    <Link
      href={`/planner?week=${startOfWeek(exam.day)}`}
      className="group flex gap-4 rounded-lg py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="w-12 shrink-0">
        {daysLeft === 0 ? (
          <span className="font-medium">Today</span>
        ) : (
          <>
            <span className="block text-3xl leading-8 font-medium tracking-tight tabular-nums">{daysLeft}</span>{" "}
            <span className="text-xs text-muted-foreground">{daysLeft === 1 ? "day" : "days"}</span>
          </>
        )}
      </span>
      <span className="min-w-0 text-sm">
        <span className="block truncate font-medium underline-offset-4 group-hover:underline">{exam.title}</span>
        <span className="block text-muted-foreground tabular-nums">{when.filter(Boolean).join(", ")}</span>
        {exam.subject && (
          <span className="flex flex-wrap gap-x-3 text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <SubjectDot color={exam.subject.color} />
              {exam.subject.name}
            </span>
            {exam.plannedMinutes !== undefined && (
              <span className="tabular-nums">{exam.plannedMinutes > 0 ? `${formatDuration(exam.plannedMinutes)} planned` : "Nothing planned"}</span>
            )}
          </span>
        )}
      </span>
    </Link>
  );
}
