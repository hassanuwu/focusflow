import Link from "next/link";
import { RANGES, type Range } from "@/lib/analytics";

/** The range lives in the address, so a view can be bookmarked and the back button works. */
export function RangeLinks({ current }: { current: Range }) {
  return (
    <nav aria-label="Time range" className="flex">
      {RANGES.map((range) => (
        <Link
          key={range}
          href={`/analytics?range=${range}`}
          scroll={false}
          aria-current={range === current ? "true" : undefined}
          className="flex h-10 items-center rounded-full px-2.5 text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current]:text-foreground max-md:first:-ml-2.5 md:px-3"
        >
          {range} days
        </Link>
      ))}
    </nav>
  );
}
