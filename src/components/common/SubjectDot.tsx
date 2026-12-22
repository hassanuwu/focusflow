import { subjectColor } from "@/lib/subject-colors";
import { cn } from "@/lib/utils";

/** The color mark in front of a subject. Always next to its name, never alone. */
export function SubjectDot({ color, className }: { color: string | null | undefined; className?: string }) {
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", className)} style={{ background: subjectColor(color) }} aria-hidden />;
}
