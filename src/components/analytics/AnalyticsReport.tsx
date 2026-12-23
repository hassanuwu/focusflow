"use client";
import { useState } from "react";
import type { Report } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import "./analytics.css";
import { HourWall } from "./HourWall";
import { LastWords } from "./LastWords";
import { RangeLinks } from "./RangeLinks";
import { ReportTables } from "./ReportTables";
import { StudyTubes } from "./StudyTubes";
import { SubjectGlass } from "./SubjectGlass";
import { useScenes } from "./useScenes";

/** Four screens, one after another. The words on top change the range or turn everything into its numbers. */
export function AnalyticsReport({ report }: { report: Report }) {
  const [asTable, setAsTable] = useState(false);
  const hasFocus = report.subjects.totals.length > 0;
  const scenes = useScenes(!asTable);
  return (
    // Wider than the other pages, and from the top edge to the bottom edge of the screen.
    <div className="-mt-8 -mb-32 md:-mt-24 md:-mb-36 md:ml-[calc(50%-min(100vw-5rem,78rem)/2)] md:w-[min(100vw-5rem,78rem)]">
      <div ref={scenes} data-scenes={asTable ? undefined : true}>
        <div data-controls className="absolute inset-x-5 top-3 z-20 flex items-center justify-between text-sm md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:gap-6 md:top-3.5">
          <RangeLinks current={report.range} />
          <button
            type="button"
            role="switch"
            aria-checked={asTable}
            onClick={() => setAsTable(!asTable)}
            className={cn(
              "flex h-10 items-center gap-2 rounded-full px-2.5 whitespace-nowrap outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring max-md:-mr-2.5",
              asTable ? "text-foreground" : "text-muted-foreground",
            )}
          >
            <span aria-hidden className={cn("h-3.5 w-2 rounded-[2px] transition-colors duration-300", asTable ? "bg-foreground" : "bg-white/20")} />
            Show as table
          </button>
        </div>
        {asTable ? (
          <ReportTables report={report} />
        ) : (
          <>
            <StudyTubes report={report} />
            {hasFocus && <HourWall data={report.hours} />}
            {hasFocus && <SubjectGlass data={report.subjects} />}
            <LastWords report={report} />
          </>
        )}
      </div>
    </div>
  );
}
