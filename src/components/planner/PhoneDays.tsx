import { formatDay, type Day } from "@/lib/days";
import { cn } from "@/lib/utils";

/** The week as seven panes, for phones. The more a day holds, the fuller its pane. A block can also be dropped on one. */
export function PhoneDays({ days, today, selected, dropDay, onSelect }: {
  days: { day: Day; full: number }[];
  today: Day;
  selected: number;
  dropDay: Day | undefined;
  onSelect: (index: number) => void;
}) {
  return (
    <div role="group" aria-label="Day" className="glass sticky top-2 z-40 mb-7 grid grid-cols-7 gap-1 rounded-2xl p-1.5 md:hidden">
      {days.map(({ day, full }, i) => (
        <button
          key={day}
          type="button"
          data-day={day}
          aria-pressed={i === selected}
          aria-label={formatDay(day, { weekday: "long", month: "long", day: "numeric" }) + (day === today ? ", today" : "")}
          onClick={() => onSelect(i)}
          className={cn(
            "relative flex h-16 flex-col items-center justify-between overflow-hidden rounded-[0.625rem] bg-white/5 py-2 text-[0.8125rem] leading-4 outline-none transition-[scale,color] duration-200 focus-visible:ring-2 focus-visible:ring-ring active:scale-95",
            i === selected ? "text-foreground" : "text-muted-foreground",
            dropDay === day && i !== selected && "scale-105 text-foreground",
          )}
        >
          <span data-fill aria-hidden className="absolute inset-x-0 bottom-0 origin-bottom bg-white/20" style={{ height: `${full * 100}%` }} />
          <span aria-hidden className={cn("absolute inset-0 rounded-[inherit] ring-inset", i === selected ? "ring-[1.5px] ring-foreground" : dropDay === day && "ring-1 ring-foreground/60")} />
          <span className="relative text-xs leading-4">{day === today ? "Today" : formatDay(day, { weekday: "short" })}</span>
          <span className="relative tabular-nums">{Number(day.slice(8))}</span>
        </button>
      ))}
    </div>
  );
}
