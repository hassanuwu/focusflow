import { cn } from "@/lib/utils";

/** One small pane per session until the long break. A finished one is lit. */
export function SessionPanes({ done, total, current }: { done: number; total: number; current: boolean }) {
  return (
    <p className="flex items-center gap-1.5">
      <span className="sr-only">{current ? `Session ${done + 1} of ${total}` : `${done} of ${total} sessions done`}</span>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={cn("h-4 w-2.5 rounded-[3px] transition-colors duration-700", i < done ? "bg-foreground" : "bg-pane", i === done && current && "ring-1 ring-foreground/60")}
        />
      ))}
    </p>
  );
}
