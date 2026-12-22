import Link from "next/link";
import { RANGES, type Range } from "@/lib/analytics";

/** The range lives in the address, so a view can be bookmarked and the back button works. */
export function RangeLinks({ current }: { current: Range }) {
  return (
    <nav aria-label="Time range" className="flex rounded-lg border bg-card p-0.5">
      {RANGES.map((range) => (
        <Link
          key={range}
          href={`/analytics?range=${range}`}
          scroll={false}
          aria-current={range === current ? "true" : undefined}
          className="flex h-10 items-center rounded-md px-3 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:bg-muted aria-[current]:font-medium aria-[current]:text-foreground"
        >
          {range} days
        </Link>
      ))}
    </nav>
  );
}
